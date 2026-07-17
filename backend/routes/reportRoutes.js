// backend/routes/reportRoutes.js
import express from "express";
import Test from "../models/Test.js";
import User from "../models/User.js";
import Submission from "../models/Submission.js";
import StudentTestRecord from "../models/StudentTestRecord.js";
import AIGeneratedQuestion from "../models/AIGeneratedQuestion.js";

const router = express.Router();

/**
 * GET /api/reports/class/:testId
 * Class-wide report for a completed test.
 * Returns: average score, score distribution, top/bottom performers,
 *          per-BTL-level breakdown, per-question accuracy.
 */
router.get("/class/:testId", async (req, res) => {
  try {
    const { testId } = req.params;
    const test = await Test.findById(testId).lean();
    if (!test) return res.status(404).json({ error: "Test not found" });

    // Pull all submissions for this test's chapter + type
    const records = await Submission.find({
      testType: test.type,
      topicId: test.chapter,
    })
      .sort({ score: -1 })
      .lean();

    // Enrich with student names
    const studentIds = [...new Set(records.map(r => r.studentId?.toString()))];
    const students = await User.find({ _id: { $in: studentIds } })
      .select("name email")
      .lean();
    const studentMap = Object.fromEntries(students.map(s => [s._id.toString(), s]));

    if (records.length === 0) {
      return res.status(200).json({
        test,
        totalAttempts: 0,
        averageScore: 0,
        averagePercentage: 0,
        passCount: 0,
        failCount: 0,
        distribution: [],
        topPerformers: [],
        bottomPerformers: [],
        perStudentRows: [],
      });
    }

    const percentages = records.map(r =>
      r.totalQuestions ? Math.round((r.score / r.totalQuestions) * 100) : 0
    );
    const avg = Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length);
    const passCount = percentages.filter(p => p >= 50).length;

    // Score distribution buckets: 0-9, 10-19, …, 90-100
    const buckets = Array.from({ length: 10 }, (_, i) => ({
      range: `${i * 10}–${i * 10 + 9}%`,
      count: 0,
    }));
    percentages.forEach(p => {
      const idx = Math.min(Math.floor(p / 10), 9);
      buckets[idx].count += 1;
    });

    const enriched = records.map((r, i) => ({
      studentId: r.studentId,
      studentName: studentMap[r.studentId?.toString()]?.name || "Unknown",
      email: studentMap[r.studentId?.toString()]?.email || "",
      score: r.score,
      totalQuestions: r.totalQuestions,
      percentage: percentages[i],
      submittedAt: r.submittedAt,
    }));

    const sorted = [...enriched].sort((a, b) => b.percentage - a.percentage);

    return res.status(200).json({
      test,
      totalAttempts: records.length,
      averageScore: avg,
      averagePercentage: avg,
      passCount,
      failCount: records.length - passCount,
      distribution: buckets,
      topPerformers: sorted.slice(0, 5),
      bottomPerformers: sorted.slice(-5).reverse(),
      perStudentRows: enriched,
    });
  } catch (err) {
    console.error("Class report error:", err);
    res.status(500).json({ error: "Failed to generate class report" });
  }
});

/**
 * GET /api/reports/student/:testId/:studentId
 * Per-student detailed report for a specific test.
 * Returns: score, BTL3 vs BTL4 breakdown, question-level results.
 */
router.get("/student/:testId/:studentId", async (req, res) => {
  try {
    const { testId, studentId } = req.params;
    const test = await Test.findById(testId).lean();
    if (!test) return res.status(404).json({ error: "Test not found" });

    const student = await User.findById(studentId).select("name email").lean();

    // Get the submission for this student & test
    const submission = await Submission.findOne({
      studentId,
      testType: test.type,
      topicId: test.chapter,
    })
      .sort({ submittedAt: -1 })
      .lean();

    // Get all approved questions for this test to map question results
    const questions = await AIGeneratedQuestion.find({
      chapter: test.chapter,
      type: test.type,
      status: "approved",
    })
      .select("questionText btlLevel correctAnswer options")
      .lean();

    // Parse per-question results from submission.results if available
    const questionResults = [];
    if (submission?.results && Array.isArray(submission.results)) {
      submission.results.forEach((r, i) => {
        const q = questions[i];
        questionResults.push({
          questionText: q?.questionText || r.questionText || `Q${i + 1}`,
          btlLevel: q?.btlLevel || r.btlLevel,
          isCorrect: r.isCorrect ?? (r.studentAnswer === r.correctAnswer),
          studentAnswer: r.studentAnswer,
          correctAnswer: q?.correctAnswer || r.correctAnswer,
        });
      });
    } else if (questions.length > 0) {
      // Fallback: show questions without per-question answers
      questions.forEach(q => {
        questionResults.push({
          questionText: q.questionText,
          btlLevel: q.btlLevel,
          isCorrect: null,
          studentAnswer: null,
          correctAnswer: q.correctAnswer,
        });
      });
    }

    const btl3Results = questionResults.filter(q => q.btlLevel === 3);
    const btl4Results = questionResults.filter(q => q.btlLevel === 4);
    const btl3Correct = btl3Results.filter(q => q.isCorrect).length;
    const btl4Correct = btl4Results.filter(q => q.isCorrect).length;

    const totalQuestions = submission?.totalQuestions || 0;
    const score = submission?.score || 0;
    const percentage = totalQuestions ? Math.round((score / totalQuestions) * 100) : 0;

    return res.status(200).json({
      test,
      student: { id: studentId, name: student?.name, email: student?.email },
      score,
      totalQuestions,
      percentage,
      submittedAt: submission?.submittedAt,
      btl3: { total: btl3Results.length, correct: btl3Correct, percentage: btl3Results.length ? Math.round((btl3Correct / btl3Results.length) * 100) : 0 },
      btl4: { total: btl4Results.length, correct: btl4Correct, percentage: btl4Results.length ? Math.round((btl4Correct / btl4Results.length) * 100) : 0 },
      questionResults,
    });
  } catch (err) {
    console.error("Student report error:", err);
    res.status(500).json({ error: "Failed to generate student report" });
  }
});

/**
 * GET /api/reports/tests/:facultyId
 * List all tests owned by a faculty member (Scheduled + Completed).
 */
router.get("/tests/:facultyId", async (req, res) => {
  try {
    const tests = await Test.find({
      facultyId: req.params.facultyId,
      status: { $in: ["Scheduled", "Completed"] },
    }).sort({ createdAt: -1 }).lean();
    res.status(200).json(tests);
  } catch (err) {
    console.error("Tests list error:", err);
    res.status(500).json({ error: "Failed to fetch tests" });
  }
});

export default router;
