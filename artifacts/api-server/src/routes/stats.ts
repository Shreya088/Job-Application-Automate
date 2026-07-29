import { Router, type IRouter } from "express";
import { db, jobsTable } from "@workspace/db";
import { eq, count, avg, and, gte, desc } from "drizzle-orm";
import { GetStatsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stats", async (_req, res): Promise<void> => {
  const [totals] = await db
    .select({ total: count() })
    .from(jobsTable);

  const [newCount] = await db
    .select({ count: count() })
    .from(jobsTable)
    .where(eq(jobsTable.status, "new"));

  const [appliedCount] = await db
    .select({ count: count() })
    .from(jobsTable)
    .where(eq(jobsTable.status, "applied"));

  const [passedCount] = await db
    .select({ count: count() })
    .from(jobsTable)
    .where(eq(jobsTable.status, "passed"));

  const [avgScore] = await db
    .select({ avg: avg(jobsTable.matchScore) })
    .from(jobsTable);

  // Counts per source type
  const sourceCounts = await db
    .select({ source: jobsTable.sourceType, count: count() })
    .from(jobsTable)
    .groupBy(jobsTable.sourceType);

  // Top matched jobs not yet actioned
  const topMatchJobs = await db
    .select()
    .from(jobsTable)
    .where(and(eq(jobsTable.status, "new"), gte(jobsTable.matchScore, 50)))
    .orderBy(desc(jobsTable.matchScore))
    .limit(5);

  res.json(
    GetStatsResponse.parse({
      totalJobs: totals?.total ?? 0,
      newJobs: newCount?.count ?? 0,
      appliedJobs: appliedCount?.count ?? 0,
      passedJobs: passedCount?.count ?? 0,
      avgMatchScore: avgScore?.avg != null ? Math.round(Number(avgScore.avg)) : null,
      bySource: sourceCounts.map((r) => ({ source: r.source, count: r.count })),
      topMatchJobs: topMatchJobs.map((j) => ({
        ...j,
        matchScore: j.matchScore ?? null,
        scrapedAt: j.scrapedAt.toISOString(),
      })),
    })
  );
});

export default router;
