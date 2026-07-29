import { Router, type IRouter } from "express";
import { db, jobSourcesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateSourceBody,
  CreateSourceResponse,
  DeleteSourceParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/sources", async (_req, res): Promise<void> => {
  const sources = await db.select().from(jobSourcesTable);
  res.json(
    sources.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    }))
  );
});

router.post("/sources", async (req, res): Promise<void> => {
  const parsed = CreateSourceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [source] = await db
    .insert(jobSourcesTable)
    .values({ name: parsed.data.name, url: parsed.data.url })
    .returning();

  res.status(201).json(CreateSourceResponse.parse({
    ...source!,
    createdAt: source!.createdAt.toISOString(),
  }));
});

router.delete("/sources/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteSourceParams.safeParse({ id: Number(raw) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(jobSourcesTable)
    .where(eq(jobSourcesTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Source not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
