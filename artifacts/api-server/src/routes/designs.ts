import { Router, type IRouter } from "express";
import { db, designsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SaveDesignBody, GetDesignParams, DeleteDesignParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  try {
    const designs = await db.select().from(designsTable).orderBy(designsTable.createdAt);
    res.json(designs);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    res.status(500).json({ error: "Failed to fetch designs", details: message });
  }
});

router.post("/", async (req, res) => {
  try {
    const parsed = SaveDesignBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.message });
      return;
    }
    const [design] = await db.insert(designsTable).values({
      name: parsed.data.name,
      type: parsed.data.type,
      inputData: parsed.data.inputData,
      resultData: parsed.data.resultData,
    }).returning();
    res.status(201).json(design);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    res.status(500).json({ error: "Failed to save design", details: message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const parsed = GetDesignParams.safeParse({ id: Number(req.params.id) });
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }
    const [design] = await db.select().from(designsTable).where(eq(designsTable.id, parsed.data.id));
    if (!design) {
      res.status(404).json({ error: "Design not found" });
      return;
    }
    res.json(design);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    res.status(500).json({ error: "Failed to fetch design", details: message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const parsed = DeleteDesignParams.safeParse({ id: Number(req.params.id) });
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }
    await db.delete(designsTable).where(eq(designsTable.id, parsed.data.id));
    res.json({ success: true, message: "Design deleted successfully" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    res.status(500).json({ error: "Failed to delete design", details: message });
  }
});

export default router;
