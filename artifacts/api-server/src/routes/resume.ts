import { Router, type IRouter } from "express";
import { db, resumesTable } from "@workspace/db";
import { UploadResumeBody, UploadResumeResponse, GetResumeResponse } from "@workspace/api-zod";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/resume", async (req, res): Promise<void> => {
  const [resume] = await db
    .select()
    .from(resumesTable)
    .orderBy(desc(resumesTable.createdAt))
    .limit(1);

  if (!resume) {
    res.status(404).json({ error: "No resume uploaded yet" });
    return;
  }

  res.json(GetResumeResponse.parse({
    ...resume,
    createdAt: resume.createdAt.toISOString(),
    updatedAt: resume.updatedAt.toISOString(),
  }));
});

router.post("/resume", async (req, res): Promise<void> => {
  const parsed = UploadResumeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { fileName, rawText } = parsed.data;

  // Delete old resumes and insert new one
  await db.delete(resumesTable);

  const [resume] = await db
    .insert(resumesTable)
    .values({
      fileName: fileName ?? "resume.txt",
      rawText,
      parsedSkills: null,
    })
    .returning();

  res.status(201).json(UploadResumeResponse.parse({
    ...resume!,
    createdAt: resume!.createdAt.toISOString(),
    updatedAt: resume!.updatedAt.toISOString(),
  }));
});

export default router;
