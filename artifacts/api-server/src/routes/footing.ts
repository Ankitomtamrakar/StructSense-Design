import { Router, type IRouter } from "express";
import { DesignFootingBody } from "@workspace/api-zod";
import { designFooting } from "../lib/footing-design.js";

const router: IRouter = Router();

router.post("/design", (req, res) => {
  try {
    const parsed = DesignFootingBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.message });
      return;
    }
    const result = designFooting(parsed.data as Parameters<typeof designFooting>[0]);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Calculation error";
    res.status(400).json({ error: "Design calculation failed", details: message });
  }
});

export default router;
