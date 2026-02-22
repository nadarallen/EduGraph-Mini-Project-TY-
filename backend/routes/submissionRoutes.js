import express from "express";
import { submitTestResults, getStudentSubmissions } from "../controllers/submissionController.js";

const router = express.Router();

router.post("/", submitTestResults);

export default router;
