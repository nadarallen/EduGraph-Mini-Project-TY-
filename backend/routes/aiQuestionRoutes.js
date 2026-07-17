// backend/routes/aiQuestionRoutes.js
import express from "express";
import { generateAndStoreQuestions, handleGenerateAdaptiveQuestion, getQuestions, facultyGenerateBank, updateQuestionStatus, getApprovalSummary } from "../controllers/aiQuestionController.js";

const router = express.Router();

// GET /api/ai/questions - Fetch questions with filters
router.get("/questions", getQuestions);

// GET /api/ai/approval-summary - Count approved/pending/rejected for a bank
router.get("/approval-summary", getApprovalSummary);

// POST /api/ai/generate - Legacy/Batch endpoint
router.post("/generate", generateAndStoreQuestions);

// POST /api/ai/generate-question - NEW Adaptive endpoint
router.post("/generate-question", handleGenerateAdaptiveQuestion);

// POST /api/ai/faculty-generate-bank - Bulk create 40 Qs
router.post("/faculty-generate-bank", facultyGenerateBank);

// PUT /api/ai/questions/:id/status - Approve/Reject
router.put("/questions/:id/status", updateQuestionStatus);

export default router;
