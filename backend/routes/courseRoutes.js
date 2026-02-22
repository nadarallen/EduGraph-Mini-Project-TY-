import express from "express";
import { getCourseScore } from "../controllers/courseController.js";

const router = express.Router();

router.get("/:courseId/score/:studentId", getCourseScore);

export default router;
