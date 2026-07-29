import axios from "axios";
import * as cheerio from "cheerio";
import type { InsertJob } from "@workspace/db";
import { logger } from "../logger";

export async function scrapeCompanyPage(
  sourceId: number,
  sourceName: string,
  url: string,
  keywords: string,
): Promise<InsertJob[]> {
  const jobs: InsertJob[] = [];
  try {
    const res = await axios.get(url, {
      timeout: 12000,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    const $ = cheerio.load(res.data);
    const kwLower = (keywords || "").toLowerCase();
    const kwTokens = kwLower.split(/\s+/).filter(Boolean);

    // Generic career page patterns
    const selectors = [
      "a[href*='job'], a[href*='career'], a[href*='position'], a[href*='opening'], a[href*='role']",
      "li[class*='job'], li[class*='position'], li[class*='opening']",
      "div[class*='job-item'], div[class*='job-listing'], div[class*='position']",
      "tr[class*='job']",
    ];

    const seen = new Set<string>();

    for (const selector of selectors) {
      $(selector).each((_, el) => {
        const titleEl = $(el).is("a") ? $(el) : $(el).find("a, h2, h3, h4, [class*='title']").first();
        const title = titleEl.text().trim();
        const href = $(el).is("a") ? $(el).attr("href") : $(el).find("a").first().attr("href");

        if (!title || title.length < 4 || !href) return;

        // Filter by keywords if provided
        if (kwTokens.length > 0) {
          const titleLower = title.toLowerCase();
          const hasMatch = kwTokens.some((kw) => titleLower.includes(kw));
          if (!hasMatch) return;
        }

        const link = href.startsWith("http") ? href : new URL(href, url).toString();

        if (seen.has(link)) return;
        seen.add(link);

        const location = $(el).find("[class*='location'], [class*='city']").first().text().trim();

        jobs.push({
          title,
          company: sourceName,
          description: null,
          url: link,
          sourceType: "company",
          sourceName,
          location: location || null,
          salaryRange: null,
          postedAt: null,
          matchScore: null,
          matchReason: null,
          status: "new",
        });
      });

      if (jobs.length >= 20) break;
    }

    logger.info({ sourceName, count: jobs.length }, "Company page scrape complete");
  } catch (err) {
    logger.warn({ err, sourceName, url }, "Company page scrape failed");
  }
  return jobs;
}
