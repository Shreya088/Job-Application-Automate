import axios from "axios";
import * as cheerio from "cheerio";
import type { InsertJob } from "@workspace/db";
import { logger } from "../logger";

export async function scrapeNaukri(keywords: string, location: string): Promise<InsertJob[]> {
  const jobs: InsertJob[] = [];
  try {
    const q = keywords?.replace(/\s+/g, "-") || "software-engineer";
    const l = location?.replace(/\s+/g, "-") || "";

    const urlPath = l ? `${q}-jobs-in-${l}` : `${q}-jobs`;
    const url = `https://www.naukri.com/${urlPath}?jobAge=7`;

    const res = await axios.get(url, {
      timeout: 12000,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept": "text/html,application/xhtml+xml",
      },
    });

    const $ = cheerio.load(res.data);

    $("article.jobTuple, div.jobTupleHeader, div[class*='srp-jobtuple']").each((_, el) => {
      const title = $(el).find("a.title, .jobTitle, [class*='title']").first().text().trim();
      const company = $(el).find("a.subTitle, .companyName, [class*='company']").first().text().trim();
      const loc = $(el).find("[class*='location'], .locWdth").first().text().trim();
      const salary = $(el).find("[class*='salary'], .salary").first().text().trim();
      const link = $(el).find("a.title, a[href*='/job-listings']").first().attr("href");

      if (title && link) {
        const fullLink = link.startsWith("http") ? link : `https://www.naukri.com${link}`;
        jobs.push({
          title,
          company: company || "Unknown",
          description: null,
          url: fullLink,
          sourceType: "naukri",
          sourceName: "Naukri",
          location: loc || location || null,
          salaryRange: salary || null,
          postedAt: null,
          matchScore: null,
          matchReason: null,
          status: "new",
        });
      }
    });

    logger.info({ count: jobs.length }, "Naukri scrape complete");
  } catch (err) {
    logger.warn({ err }, "Naukri scrape failed");
  }
  return jobs;
}
