/**
 * Enhanced resume ↔ JD matcher with:
 * - IT/Engineering domain gating (non-tech jobs score 0)
 * - Job-title similarity bonus
 * - TF-IDF keyword overlap baseline
 */

// ---------------------------------------------------------------------------
// Stop words
// ---------------------------------------------------------------------------
const STOP_WORDS = new Set([
  "a","an","the","and","or","but","in","on","at","to","for","of","with",
  "is","are","was","were","be","been","being","have","has","had","do","does",
  "did","will","would","could","should","may","might","shall","can","need",
  "this","that","these","those","i","we","you","he","she","it","they",
  "me","us","him","her","them","my","our","your","his","its","their",
  "what","which","who","whom","how","when","where","why","all","each",
  "both","few","more","most","other","some","such","no","not","only",
  "same","so","than","too","very","just","as","if","then","than","while",
  "experience","work","working","using","use","ability","skills","strong",
  "excellent","good","years","year","including","required","must","team",
  "join","looking","seeking","opportunity","position","role","job","company",
]);

// ---------------------------------------------------------------------------
// IT / Engineering domain gating
// A job title must contain at least one of these terms to pass the domain gate.
// ---------------------------------------------------------------------------
const IT_DOMAIN_PATTERNS = [
  // Engineering titles
  /\b(software|backend|frontend|front[\s-]end|back[\s-]end|full[\s-]stack|fullstack)\b/i,
  /\b(engineer|developer|programmer|coder)\b/i,
  /\b(devops|sre|reliability|platform|infrastructure|infra)\b/i,
  /\b(web|mobile|ios|android|flutter|react\s*native)\b/i,
  /\b(cloud|aws|azure|gcp)\s*(engineer|architect|developer)\b/i,
  /\b(data\s*engineer|data\s*scientist|ml\s*engineer|ai\s*engineer|machine\s*learning)\b/i,
  /\b(security\s*engineer|appsec|devsecops)\b/i,
  /\b(qa\s*engineer|sdet|test\s*engineer|automation\s*engineer)\b/i,
  /\b(architect|tech\s*lead|lead\s*engineer|principal\s*engineer|staff\s*engineer)\b/i,
  // Tech roles
  /\b(product\s*manager|technical\s*product|program\s*manager)\b/i,
  /\b(ui|ux|product\s*designer)\b/i,
  /\b(database|dba|sql|nosql)\s*(admin|engineer|developer)?\b/i,
  /\b(network\s*engineer|systems?\s*admin|it\s*admin)\b/i,
  /\b(blockchain|smart\s*contract|web3|solidity)\b/i,
  /\b(analyst|business\s*analyst|systems?\s*analyst)\b/i,
  // General IT
  /\b(it\s*support|technical\s*support|help\s*desk)\b/i,
  /\b(scrum|agile|product\s*owner)\b/i,
  // Technologies mentioned in title
  /\b(react|angular|vue|node|python|java|golang|go|rust|kotlin|swift|typescript|javascript|php|ruby|scala|elixir|c\+\+|\.net)\b/i,
];

// B.Tech / engineering education keywords — boost score when present in JD
const BTECH_REQUIRED_PATTERNS = [
  /\bb\.?tech\b/i,
  /\bb\.?e\.?\b/i,
  /\bcomputer\s*(science|engineering)\b/i,
  /\binformation\s*technology\b/i,
  /\bengineering\s*degree\b/i,
  /\bbs\s*(cs|it|cse)\b/i,
  /\bbackground\s*in\s*(cs|engineering|technology)\b/i,
];

// ---------------------------------------------------------------------------
// Title expansion: related job titles a candidate might care about
// ---------------------------------------------------------------------------
const TITLE_FAMILY: Record<string, string[]> = {
  "full stack":    ["fullstack", "backend", "frontend", "software engineer", "web developer", "node", "react"],
  "fullstack":     ["full stack", "backend", "frontend", "software engineer", "web developer"],
  "frontend":      ["front end", "front-end", "ui engineer", "react developer", "angular developer", "vue developer", "web developer"],
  "backend":       ["back end", "back-end", "api developer", "server-side", "node developer", "python developer"],
  "software engineer": ["swe", "software developer", "software dev", "programmer", "full stack", "backend", "frontend"],
  "devops":        ["platform engineer", "sre", "infrastructure engineer", "cloud engineer", "ci/cd"],
  "data engineer": ["data developer", "etl engineer", "data platform", "analytics engineer"],
  "data scientist":["ml engineer", "machine learning", "ai engineer", "research engineer"],
  "mobile":        ["ios developer", "android developer", "flutter developer", "react native"],
  "ios":           ["swift developer", "mobile developer", "apple developer"],
  "android":       ["kotlin developer", "mobile developer"],
};

function normalizeTitle(t: string) {
  return t.toLowerCase().replace(/[-_]/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Extract the most prominent job title from resume text.
 * Looks for common patterns at the start of the text or after summary headers.
 */
export function extractJobTitleFromResume(resumeText: string): string {
  const lines = resumeText.split(/\n+/).map(l => l.trim()).filter(Boolean);

  // Common section headers to skip
  const headerLines = new Set(["summary", "objective", "profile", "about", "contact"]);

  for (const line of lines.slice(0, 20)) {
    if (headerLines.has(line.toLowerCase())) continue;
    // Skip lines that look like contact info
    if (/\d{5,}|@|https?:|linkedin\.com|github\.com/i.test(line)) continue;
    // If it's a short line (likely a title) and contains tech words
    if (line.length < 80 && IT_DOMAIN_PATTERNS.some(p => p.test(line))) {
      return normalizeTitle(line);
    }
  }

  // Fall back: scan full text for title patterns
  const titlePattern = /(full[\s-]?stack|frontend|backend|software|devops|data\s*(?:engineer|scientist)|mobile|ios|android|web)\s+(developer|engineer|programmer|architect)/i;
  const m = resumeText.match(titlePattern);
  return m ? normalizeTitle(m[0]) : "";
}

/**
 * Compute a 0-1 title-similarity score between the candidate's resume title
 * and the job title, using family expansion.
 */
function titleSimilarityScore(resumeTitle: string, jobTitle: string): number {
  if (!resumeTitle || !jobTitle) return 0;

  const rt = normalizeTitle(resumeTitle);
  const jt = normalizeTitle(jobTitle);

  // Exact or substring match
  if (jt.includes(rt) || rt.includes(jt)) return 1.0;

  // Family match
  for (const [key, aliases] of Object.entries(TITLE_FAMILY)) {
    const inFamily = (t: string) => t.includes(key) || aliases.some(a => t.includes(a));
    if (inFamily(rt) && inFamily(jt)) return 0.7;
  }

  // Any token overlap in titles
  const rtTokens = new Set(rt.split(/\s+/));
  const jtTokens = jt.split(/\s+/);
  const overlap = jtTokens.filter(t => rtTokens.has(t) && t.length > 2).length;
  if (overlap >= 1) return 0.4;

  return 0;
}

// ---------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------
function tokenize(text: string): Map<string, number> {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9#+.\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  const freq = new Map<string, number>();
  for (const tok of tokens) {
    freq.set(tok, (freq.get(tok) ?? 0) + 1);
  }
  return freq;
}

function topKeywords(freq: Map<string, number>, n = 20): string[] {
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([w]) => w);
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------
export function matchResumeToJD(
  resumeText: string,
  jdText: string,
  jobTitle = "",
): { score: number; reason: string } {
  if (!resumeText || !jdText) {
    return { score: 0, reason: "Insufficient data for matching." };
  }

  // --- 1. Domain gate: must be IT/Engineering ---
  const titleToCheck = jobTitle || jdText.slice(0, 200);
  const isITDomain = IT_DOMAIN_PATTERNS.some(p => p.test(titleToCheck));
  if (!isITDomain) {
    return { score: 0, reason: "Not an IT/Engineering role — filtered out." };
  }

  // --- 2. Keyword overlap (TF-IDF baseline) ---
  const resumeFreq = tokenize(resumeText);
  const jdFreq = tokenize(jdText);

  const jdKeywords = topKeywords(jdFreq, 30);
  const resumeKeywords = new Set(topKeywords(resumeFreq, 60));

  const matches = jdKeywords.filter((kw) => resumeKeywords.has(kw));
  const keywordScore = Math.round((matches.length / Math.max(jdKeywords.length, 1)) * 100);

  // --- 3. Title similarity bonus ---
  const resumeTitle = extractJobTitleFromResume(resumeText);
  const titleBonus = titleSimilarityScore(resumeTitle, jobTitle || jobTitle);
  // Title bonus adds up to 20 pts on top of keyword score
  const titlePts = Math.round(titleBonus * 20);

  // --- 4. B.Tech / degree bonus (up to 5 pts) ---
  const btechBonus = BTECH_REQUIRED_PATTERNS.some(p => p.test(jdText)) ? 5 : 0;

  const rawScore = keywordScore + titlePts + btechBonus;
  const score = Math.min(100, rawScore);

  // --- Build reason string ---
  let reason: string;
  if (matches.length === 0) {
    reason = "No keyword overlap found between resume and job description.";
  } else if (score >= 70) {
    const extras = [];
    if (titleBonus >= 0.7) extras.push("strong title match");
    reason = `Strong match on: ${matches.slice(0, 5).join(", ")}${extras.length ? ` (${extras.join(", ")})` : ""}.`;
  } else if (score >= 40) {
    reason = `Partial match on: ${matches.slice(0, 4).join(", ")}.`;
  } else {
    reason = `Weak match — overlaps on: ${matches.slice(0, 3).join(", ")}.`;
  }

  return { score, reason };
}
