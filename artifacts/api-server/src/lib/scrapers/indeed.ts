import axios from "axios";
import * as cheerio from "cheerio";
import type { InsertJob } from "@workspace/db";
import { logger } from "../logger";

export async function scrapeIndeed(keywords: string, location: string): Promise<InsertJob[]> {
  const jobs: InsertJob[] = [];
  try {
    const q = encodeURIComponent(keywords || "software engineer");
    const l = encodeURIComponent(location || "");
    const url = `https://www.indeed.com/rss?q=${q}&l=${l}&fromage=7&limit=20`;

    const res = await axios.get(url, {
      timeout: 10000,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; JobSwipe/1.0)" },
    });

    const $ = cheerio.load(res.data, { xmlMode: true });

    $("item").each((_, el) => {
      const title = $(el).find("title").first().text().trim();
      const link = $(el).find("link").first().text().trim() || $(el).find("guid").text().trim();
      const description = $(el).find("description").first().text().trim().replace(/<[^>]+>/g, " ");
      const pubDate = $(el).find("pubDate").first().text().trim();

      // Extract company from title (Indeed format: "Job Title - Company Name")
      const parts = title.split(" - ");
      const jobTitle = parts[0]?.trim() ?? title;
      const company = parts[1]?.trim() ?? "Unknown";

      if (jobTitle && link) {
        jobs.push({
          title: jobTitle,
          company,
          description: description.slice(0, 3000),
          url: link,
          sourceType: "indeed",
          sourceName: "Indeed",
          location: location || null,
          salaryRange: null,
          postedAt: pubDate || null,
          matchScore: null,
          matchReason: null,
          status: "new",
        });
      }
    });

    logger.info({ count: jobs.length }, "Indeed scrape complete");
  } catch (err) {
    logger.warn({ err }, "Indeed scrape failed");
  }
  return jobs;
}
