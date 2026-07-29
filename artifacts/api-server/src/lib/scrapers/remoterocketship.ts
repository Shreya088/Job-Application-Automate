import axios from "axios";
import * as cheerio from "cheerio";
import type { InsertJob } from "@workspace/db";

const BASE_URL = "https://remoterocketship.com";

export async function scrapeRemoteRocketship(
  keywords: string,
  _location: string,
): Promise<InsertJob[]> {
  const jobs: InsertJob[] = [];

  try {
    // Build search URL — remoterocketship supports /jobs?q=... filtering
    const q = encodeURIComponent(keywords || "software engineer");
    const url = `${BASE_URL}/jobs?q=${q}`;

    const { data: html } = await axios.get<string>(url, {
      timeout: 12000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    const $ = cheerio.load(html);

    // RemoteRocketship job card selectors (best-effort — site may update)
    const cardSelectors = [
      "a[href*='/jobs/']",
      "[class*='job-card']",
      "[class*='JobCard']",
      "[class*='job-item']",
      "article",
      "li[class*='job']",
    ];

    const cards = $(cardSelectors.join(", "));

    cards.each((_, el) => {
      const $el = $(el);

      // Title
      const title =
        $el.find("h2, h3, [class*='title'], [class*='Title']").first().text().trim() ||
        $el.attr("aria-label") ||
        $el.text().split("\n")[0].trim();

      // Company
      const company =
        $el.find("[class*='company'], [class*='Company'], [class*='employer']").first().text().trim() ||
        "";

      // Location / remote label
      const location =
        $el.find("[class*='location'], [class*='Location'], [class*='remote']").first().text().trim() ||
        "Remote";

      // Href
      let href = $el.attr("href") || $el.find("a").first().attr("href") || "";
      if (!href.startsWith("http")) {
        href = href ? `${BASE_URL}${href}` : "";
      }

      if (!title || title.length < 3 || !href) return;
      if (!href.includes("remoterocketship.com") && !href.startsWith(BASE_URL)) return;

      // Skip duplicate hrefs
      if (jobs.some((j) => j.url === href)) return;

      jobs.push({
        title,
        company: company || "Unknown",
        url: href,
        sourceType: "rocketship",
        sourceName: "Remote Rocketship",
        location: location || "Remote",
        description: null,
        salaryRange: null,
        postedAt: null,
        status: "new",
        matchScore: null,
        matchReason: null,
      } as InsertJob);
    });
  } catch (err) {
    console.error("[scrapeRemoteRocketship] error:", err instanceof Error ? err.message : err);
  }

  return jobs;
}
