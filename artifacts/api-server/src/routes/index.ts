import { Router, type IRouter } from "express";
import healthRouter from "./health";
import resumeRouter from "./resume";
import jobsRouter from "./jobs";
import sourcesRouter from "./sources";
import statsRouter from "./stats";
import preferencesRouter from "./preferences";

const router: IRouter = Router();

router.use(healthRouter);
router.use(resumeRouter);
router.use(jobsRouter);
router.use(sourcesRouter);
router.use(statsRouter);
router.use(preferencesRouter);

export default router;
