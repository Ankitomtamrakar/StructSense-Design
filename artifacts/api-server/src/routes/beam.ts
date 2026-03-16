import { Router, type IRouter } from "express";
import { DesignBeamBody } from "@workspace/api-zod";
import { designBeam } from "../lib/beam-design.js";

const router: IRouter = Router();

router.post("/design", (req, res) => {
  try {
    const parsed = DesignBeamBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input", details: parsed.error.message });
      return;
    }
    const result = designBeam(parsed.data as Parameters<typeof designBeam>[0]);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Calculation error";
    res.status(400).json({ error: "Design calculation failed", details: message });
  }
});

export default router;
