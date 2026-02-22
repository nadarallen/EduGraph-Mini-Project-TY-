// backend/routes/aiQuestionRoutes.js
import express from "express";
import { generateAndStoreQuestions, handleGenerateAdaptiveQuestion, getQuestions } from "../controllers/aiQuestionController.js";

const router = express.Router();

// GET /api/ai/questions - Fetch questions with filters
router.get("/questions", getQuestions);

// POST /api/ai/generate - Legacy/Batch endpoint
router.post("/generate", generateAndStoreQuestions);

// POST /api/ai/generate-question - NEW Adaptive endpoint
router.post("/generate-question", handleGenerateAdaptiveQuestion);

export default router;
