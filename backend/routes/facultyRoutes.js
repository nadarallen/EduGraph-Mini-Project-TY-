import express from "express";
import { getStudentsSummary, getFacultyStudents, getClassStats } from "../controllers/facultyController.js";

const router = express.Router();

router.get("/students-summary", getStudentsSummary);
router.get("/students", getFacultyStudents);
router.get("/class-stats", getClassStats);

export default router;
