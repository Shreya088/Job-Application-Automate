import axios from "axios";
import * as cheerio from "cheerio";
import type { InsertJob } from "@workspace/db";
import { logger } from "../logger";

export async function scrapeWellfound(keywords: string, location: string): Promise<InsertJob[]> {
  const jobs: InsertJob[] = [];
  try {
    const q = encodeURIComponent(keywords || "software engineer");
    const l = encodeURIComponent(location || "");
    const url = `https://wellfound.com/jobs?q=${q}&l=${l}`;

    const res = await axios.get(url, {
      timeout: 12000,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    const $ = cheerio.load(res.data);

    // Wellfound's HTML structure
    $("[class*='JobListing'], [data-test='JobListing'], div[class*='job-listing']").each((_, el) => {
      const title = $(el).find("[class*='title'], h2, h3").first().text().trim();
      const company = $(el).find("[class*='company'], [class*='startup']").first().text().trim();
      const loc = $(el).find("[class*='location']").first().text().trim();
      const salaryEl = $(el).find("[class*='salary'], [class*='compensation']").first().text().trim();
      const link = $(el).find("a").first().attr("href");

      if (title && link) {
        const fullLink = link.startsWith("http") ? link : `https://wellfound.com${link}`;
        jobs.push({
          title,
          company: company || "Unknown",
          description: null,
          url: fullLink,
          sourceType: "wellfound",
          sourceName: "Wellfound",
          location: loc || location || null,
          salaryRange: salaryEl || null,
          postedAt: null,
          matchScore: null,
          matchReason: null,
          status: "new",
        });
      }
    });

    logger.info({ count: jobs.length }, "Wellfound scrape complete");
  } catch (err) {
    logger.warn({ err }, "Wellfound scrape failed");
  }
  return jobs;
}
