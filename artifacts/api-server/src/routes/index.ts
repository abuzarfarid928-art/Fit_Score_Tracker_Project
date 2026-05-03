import { Router, type IRouter } from "express";
import healthRouter from "./health";
import analyzeRouter from "./analyze";
import modelInfoRouter from "./model-info";

const router: IRouter = Router();

router.use(healthRouter);
router.use(analyzeRouter);
router.use(modelInfoRouter);

export default router;
