// backend/routes/studentTestRoutes.js
import express from "express";
import { getMyTestsData, handleGenerateStudyPlan } from "../controllers/studentTestController.js";

const router = express.Router();

// GET /api/student-tests/my-tests/:studentId
router.get("/my-tests/:studentId", getMyTestsData);

// POST /api/student-tests/ai/study-plan
router.post("/ai/study-plan", handleGenerateStudyPlan);

export default router;
