import { Router, type IRouter } from "express";
import healthRouter from "./health";
import listingsRouter from "./listings";
import categoriesRouter from "./categories";
import enquiriesRouter from "./enquiries";
import reviewsRouter from "./reviews";
import usersRouter from "./users";
import statsRouter from "./stats";
import authRouter from "./auth";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(authRouter);
router.use(healthRouter);
router.use(listingsRouter);
router.use(categoriesRouter);
router.use(enquiriesRouter);
router.use(reviewsRouter);
router.use(usersRouter);
router.use(statsRouter);
router.use(adminRouter);

export default router;
