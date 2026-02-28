// backend/controllers/studentTestController.js
import StudentTestRecord from "../models/StudentTestRecord.js";
import StudentChapterProgress from "../models/StudentChapterProgress.js";
import StudentAIPlan from "../models/StudentAIPlan.js";
import { generateStudyPlan } from "../services/aiQuestionService.js";
import mongoose from "mongoose";

/**
 * Get all performance data for "My Tests" section
 */
export const getMyTestsData = async (req, res) => {
    const { studentId } = req.params;

    try {
        // 1. Get chapter progress summary
        const progress = await StudentChapterProgress.find({ studentId });

        // 2. Get recent test records
        const recentTests = await StudentTestRecord.find({ studentId })
            .sort({ attemptedAt: -1 })
            .limit(10);

        // 3. Get latest AI plans
        const aiPlans = await StudentAIPlan.find({ studentId })
            .sort({ generatedAt: -1 });

        res.json({
            progress,
            recentTests,
            aiPlans
        });
    } catch (error) {
        console.error("Error fetching My Tests data:", error);
        res.status(500).json({ error: "Failed to fetch student performance data" });
    }
};

/**
 * Generate and store AI Study Plan
 */
export const handleGenerateStudyPlan = async (req, res) => {
    const { studentId, subject, chapter } = req.body;

    try {
        // 1. Fetch student progress for context
        const progress = await StudentChapterProgress.findOne({ studentId, subject, chapter });

        const avgScore = progress ? progress.averageScore : 0;
        const btl = progress ? progress.currentBTLLevel : 1;

        // 2. Call AI Service
        const planData = await generateStudyPlan(subject, chapter, avgScore, btl);

        // 3. Save to database
        const newPlan = new StudentAIPlan({
            studentId,
            subject,
            chapter,
            ...planData
        });

        const savedPlan = await newPlan.save();
        res.status(201).json(savedPlan);

    } catch (error) {
        console.error("Error generating AI study plan:", error);
        res.status(500).json({ error: "Failed to generate AI study plan" });
    }
};

/**
 * INTERNAL HELPER: Update performance records after a test
 * This should be called by your existing evaluation logic.
 */
export const recordTestResult = async (data) => {
    let {
        studentId, subject, chapter, testType,
        score, totalMarks, btlLevelAtAttempt,
        isCorrect, consecutiveCorrect
    } = data;

    // Normalize testType to match Mongoose Enum ["MCQ", "Descriptive", "Coding"]
    if (testType) {
        if (testType.toLowerCase() === 'mcq') testType = 'MCQ';
        else if (testType.toLowerCase() === 'descriptive') testType = 'Descriptive';
        else if (testType.toLowerCase() === 'coding') testType = 'Coding';
    }

    const percentage = (score / totalMarks) * 100;

    try {
        // 1. Create Test Record
        const record = new StudentTestRecord({
            studentId, subject, chapter, testType,
            score, totalMarks, percentage,
            btlLevelAtAttempt, correctStreak: consecutiveCorrect
        });
        await record.save();

        // 2. Update Chapter Progress
        const existingProgress = await StudentChapterProgress.findOne({ studentId, subject, chapter });

        if (existingProgress) {
            const newTotalTests = existingProgress.totalTestsAttempted + 1;
            const newAvgScore = ((existingProgress.averageScore * existingProgress.totalTestsAttempted) + percentage) / newTotalTests;

            // Adaptive BTL Logic (can be refined)
            let nextBTL = existingProgress.currentBTLLevel;
            if (isCorrect && consecutiveCorrect >= 2) {
                nextBTL = Math.min(4, nextBTL + 1);
            } else if (!isCorrect) {
                nextBTL = Math.max(1, nextBTL - 1);
            }

            existingProgress.totalTestsAttempted = newTotalTests;
            existingProgress.averageScore = newAvgScore;
            existingProgress.currentBTLLevel = nextBTL;
            existingProgress.lastUpdated = Date.now();
            await existingProgress.save();
        } else {
            const newProgress = new StudentChapterProgress({
                studentId, subject, chapter,
                totalTestsAttempted: 1,
                averageScore: percentage,
                currentBTLLevel: btlLevelAtAttempt // Initialize with attempt level
            });
            await newProgress.save();
        }

        return { success: true };
    } catch (error) {
        console.error("Error recording test result:", error);
        return { success: false, error };
    }
};
