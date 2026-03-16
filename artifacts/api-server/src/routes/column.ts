import { Router, type IRouter } from "express";
import { DesignColumnBody } from "@workspace/api-zod";
import { designColumn } from "../lib/column-design.js";

const router: IRouter = Router();

router.post("/design", (req, res) => {
  try {
    const parsed = DesignColumnBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.message });
      return;
    }
    const result = designColumn(parsed.data as Parameters<typeof designColumn>[0]);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Calculation error";
    res.status(400).json({ error: "Design calculation failed", details: message });
  }
});

export default router;
