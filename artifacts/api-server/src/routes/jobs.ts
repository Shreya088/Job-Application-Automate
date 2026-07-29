import { Router, type IRouter } from "express";
import { db, jobsTable, resumesTable, jobSourcesTable } from "@workspace/db";
import { eq, and, gte, desc, count, SQL } from "drizzle-orm";
import {
  ListJobsQueryParams,
  GetJobParams,
  ApplyJobParams,
  PassJobParams,
  TriggerScrapeBody,
  ListJobsResponse,
  GetJobResponse,
  ApplyJobResponse,
  PassJobResponse,
  TriggerScrapeResponse,
} from "@workspace/api-zod";
import { matchResumeToJD } from "../lib/matcher";
import { scrapeIndeed } from "../lib/scrapers/indeed";
import { scrapeLinkedIn } from "../lib/scrapers/linkedin";
import { scrapeWellfound } from "../lib/scrapers/wellfound";
import { scrapeNaukri } from "../lib/scrapers/naukri";
import { scrapeCompanyPage } from "../lib/scrapers/company";
import { scrapeRemoteRocketship } from "../lib/scrapers/remoterocketship";
import type { InsertJob } from "@workspace/db";

const MIN_MATCH_SCORE = 70;

const router: IRouter = Router();

function serializeJob(j: typeof jobsTable.$inferSelect) {
  return {
    ...j,
    matchScore: j.matchScore ?? null,
    scrapedAt: j.scrapedAt.toISOString(),
  };
}

router.get("/jobs", async (req, res): Promise<void> => {
  const parsed = ListJobsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { status, source, page, limit } = parsed.data;
  // Always enforce 70% floor for the swipe queue; allow explicit override for history views
  const minMatchScore = parsed.data.minMatchScore ?? (status === "new" ? MIN_MATCH_SCORE : undefined);
  const pageNum = page ?? 1;
  const pageLimit = limit ?? 20;
  const offset = (pageNum - 1) * pageLimit;

  const conditions: SQL[] = [];
  if (status) conditions.push(eq(jobsTable.status, status));
  if (source) conditions.push(eq(jobsTable.sourceType, source));
  if (minMatchScore != null) conditions.push(gte(jobsTable.matchScore, minMatchScore));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [jobs, [totalRow]] = await Promise.all([
    db.select().from(jobsTable).where(where).orderBy(desc(jobsTable.matchScore), desc(jobsTable.scrapedAt)).limit(pageLimit).offset(offset),
    db.select({ total: count() }).from(jobsTable).where(where),
  ]);

  res.json(ListJobsResponse.parse({
    jobs: jobs.map(serializeJob),
    total: totalRow?.total ?? 0,
    page: pageNum,
    limit: pageLimit,
  }));
});

router.post("/jobs/scrape", async (req, res): Promise<void> => {
  const parsed = TriggerScrapeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [resume] = await db.select().from(resumesTable).limit(1);
  if (!resume) {
    res.status(400).json({ error: "Please upload your resume first before scraping jobs." });
    return;
  }

  const { keywords = "", location = "", sources } = parsed.data;
  const wantedSources = sources && sources.length > 0 ? sources : ["indeed", "linkedin", "wellfound", "naukri", "rocketship", "company"];

  res.status(202).json(TriggerScrapeResponse.parse({
    message: "Scrape started",
    jobsFound: 0,
  }));

  // Run scraping in background
  (async () => {
    const allJobs: InsertJob[] = [];

    const scrapers: Array<() => Promise<InsertJob[]>> = [];
    if (wantedSources.includes("indeed"))     scrapers.push(() => scrapeIndeed(keywords, location));
    if (wantedSources.includes("linkedin"))   scrapers.push(() => scrapeLinkedIn(keywords, location));
    if (wantedSources.includes("wellfound"))  scrapers.push(() => scrapeWellfound(keywords, location));
    if (wantedSources.includes("naukri"))     scrapers.push(() => scrapeNaukri(keywords, location));
    if (wantedSources.includes("rocketship")) scrapers.push(() => scrapeRemoteRocketship(keywords, location));

    if (wantedSources.includes("company")) {
      const companySources = await db.select().from(jobSourcesTable).where(eq(jobSourcesTable.isActive, true));
      for (const src of companySources) {
        scrapers.push(() => scrapeCompanyPage(src.id, src.name, src.url, keywords));
      }
    }

    const results = await Promise.allSettled(scrapers.map((fn) => fn()));
    for (const r of results) {
      if (r.status === "fulfilled") allJobs.push(...r.value);
    }

    // Deduplicate by URL against existing DB entries
    const existingJobs = await db.select({ url: jobsTable.url }).from(jobsTable);
    const existingUrls = new Set(existingJobs.map((j) => j.url));
    const newJobs = allJobs.filter((j) => !existingUrls.has(j.url));

    // Score every job against resume
    const resumeText = resume.rawText;
    const scored = newJobs.map((job) => {
      const jdText = [job.company, job.description ?? ""].join(" ");
      const { score, reason } = matchResumeToJD(resumeText, jdText, job.title);
      return { ...job, matchScore: score, matchReason: reason };
    });

    // Only persist jobs that meet the 70% bar AND are IT/engineering domain
    const relevant = scored.filter((j) => (j.matchScore ?? 0) >= MIN_MATCH_SCORE);

    for (let i = 0; i < relevant.length; i += 50) {
      const batch = relevant.slice(i, i + 50);
      if (batch.length > 0) {
        await db.insert(jobsTable).values(batch);
      }
    }
  })().catch((_err) => {
    // Background errors don't affect the 202 response
  });
});

router.get("/jobs/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetJobParams.safeParse({ id: Number(raw) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, params.data.id));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  res.json(GetJobResponse.parse(serializeJob(job)));
});

router.post("/jobs/:id/apply", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ApplyJobParams.safeParse({ id: Number(raw) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [job] = await db
    .update(jobsTable)
    .set({ status: "applied" })
    .where(eq(jobsTable.id, params.data.id))
    .returning();

  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  res.json(ApplyJobResponse.parse(serializeJob(job)));
});

router.post("/jobs/:id/pass", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = PassJobParams.safeParse({ id: Number(raw) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [job] = await db
    .update(jobsTable)
    .set({ status: "passed" })
    .where(eq(jobsTable.id, params.data.id))
    .returning();

  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  res.json(PassJobResponse.parse(serializeJob(job)));
});

export default router;
