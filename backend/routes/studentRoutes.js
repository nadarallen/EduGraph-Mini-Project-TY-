import express from "express";
import { getAllStudents, getCompletedTopics, getDetailedProgress, getStudentSubmissions } from "../controllers/studentController.js";

const router = express.Router();

router.get("/", getAllStudents);
router.get("/:studentId/submissions", getStudentSubmissions);
router.get("/:studentId/completed-topics", getCompletedTopics);
router.get("/:studentId/detailed-progress", getDetailedProgress);

export default router;
