import axios from "axios";
import * as cheerio from "cheerio";
import type { InsertJob } from "@workspace/db";
import { logger } from "../logger";

export async function scrapeLinkedIn(keywords: string, location: string): Promise<InsertJob[]> {
  const jobs: InsertJob[] = [];
  try {
    const q = encodeURIComponent(keywords || "software engineer");
    const l = encodeURIComponent(location || "");
    // LinkedIn public jobs search (no auth, last 7 days)
    const url = `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${l}&f_TPR=r604800&position=1&pageNum=0`;

    const res = await axios.get(url, {
      timeout: 12000,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    const $ = cheerio.load(res.data);

    $("div.base-card, li.result-card, div.job-search-card").each((_, el) => {
      const title = $(el).find("h3.base-search-card__title, h3.result-card__title, .job-search-card__title").first().text().trim();
      const company = $(el).find("h4.base-search-card__subtitle, .result-card__subtitle, .job-search-card__company-name").first().text().trim();
      const loc = $(el).find(".job-search-card__location, .result-card__location").first().text().trim();
      const link = $(el).find("a.base-card__full-link, a.result-card__full-card-link, a.job-search-card__list-date").first().attr("href") ?? $(el).find("a").first().attr("href");
      const postedAt = $(el).find("time").first().attr("datetime");

      if (title && link) {
        jobs.push({
          title,
          company: company || "Unknown",
          description: null,
          url: link.split("?")[0]!, // strip tracking params
          sourceType: "linkedin",
          sourceName: "LinkedIn",
          location: loc || location || null,
          salaryRange: null,
          postedAt: postedAt || null,
          matchScore: null,
          matchReason: null,
          status: "new",
        });
      }
    });

    logger.info({ count: jobs.length }, "LinkedIn scrape complete");
  } catch (err) {
    logger.warn({ err }, "LinkedIn scrape failed");
  }
  return jobs;
}
