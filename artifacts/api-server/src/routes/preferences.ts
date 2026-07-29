import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userPreferencesTable } from "@workspace/db";

const router: IRouter = Router();

/** GET /preferences — return the single preferences row (or defaults) */
router.get("/preferences", async (_req, res): Promise<void> => {
  try {
    const [prefs] = await db.select().from(userPreferencesTable).limit(1);
    if (!prefs) {
      // Return default prefs without persisting yet
      res.json({
        id: 0,
        jobTitle: "",
        location: "",
        openToRemote: true,
        companyType: "any",
        companySize: "any",
        experienceLevel: "any",
        additionalKeywords: "",
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    res.json({ ...prefs, updatedAt: prefs.updatedAt.toISOString() });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch preferences" });
  }
});

/** PUT /preferences — upsert the preferences row */
router.put("/preferences", async (req, res): Promise<void> => {
  try {
    const {
      jobTitle = "",
      location = "",
      openToRemote = true,
      companyType = "any",
      companySize = "any",
      experienceLevel = "any",
      additionalKeywords = "",
    } = req.body as Record<string, unknown>;

    const data = {
      jobTitle: String(jobTitle),
      location: String(location),
      openToRemote: Boolean(openToRemote),
      companyType: String(companyType),
      companySize: String(companySize),
      experienceLevel: String(experienceLevel),
      additionalKeywords: String(additionalKeywords),
    };

    const [existing] = await db.select().from(userPreferencesTable).limit(1);

    let saved;
    if (existing) {
      [saved] = await db
        .update(userPreferencesTable)
        .set(data)
        .returning();
    } else {
      [saved] = await db.insert(userPreferencesTable).values(data).returning();
    }

    res.json({ ...saved, updatedAt: saved!.updatedAt.toISOString() });
  } catch (err) {
    res.status(500).json({ error: "Failed to save preferences" });
  }
});

export default router;
