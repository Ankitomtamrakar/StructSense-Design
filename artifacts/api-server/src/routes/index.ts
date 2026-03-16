import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import slabRouter from "./slab.js";
import beamRouter from "./beam.js";
import columnRouter from "./column.js";
import footingRouter from "./footing.js";
import designsRouter from "./designs.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/slab", slabRouter);
router.use("/beam", beamRouter);
router.use("/column", columnRouter);
router.use("/footing", footingRouter);
router.use("/designs", designsRouter);

export default router;
