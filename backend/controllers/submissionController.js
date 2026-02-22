import mongoose from "mongoose";
import axios from "axios";
import Submission from "../models/Submission.js";
import { getNeoSession } from "../config/neo4jDriver.js";
import { recordTestResult } from "./studentTestController.js";

export const submitTestResults = async (req, res) => {
  console.log("SUBMISSION REQUEST RECEIVED:", JSON.stringify(req.body, null, 2));
  const { studentId, testType, topicId, score, totalQuestions, results, weakTopics, aiPlan } = req.body;

  try {
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      console.error("Invalid Student ID:", studentId);
      return res.status(400).json({ msg: "Invalid Student ID format" });
    }

    // Call ML Backend for predictions
    let mlPredictions = null;
    try {
        const mlResponse = await axios.post("http://127.0.0.1:8000/predict", {
            student_id: studentId.toString(),
            topic_scores: { [topicId]: score / totalQuestions }
        });
        mlPredictions = mlResponse.data.predictions;
        console.log("ML Predictions obtained from FastAPI ✅");
    } catch (mlErr) {
        console.warn("⚠️ Failed to reach ML Backend:", mlErr.message);
    }

    const newSubmission = new Submission({
      studentId: new mongoose.Types.ObjectId(studentId),
      testType,
      topicId,
      score,
      totalQuestions,
      results,
      weakTopics,
      aiPlan: Array.isArray(aiPlan) ? aiPlan : [],
      predictions: mlPredictions
    });

    console.log("Saving submission to MongoDB...");
    await newSubmission.save();
    console.log("Submission saved to MongoDB ✅");

    const neoSession = getNeoSession();
    if (neoSession && (score / totalQuestions) >= 0.6) {
      try {
        console.log("Updating Neo4j...");
        await neoSession.run(
          `
          MERGE (s:Student {studentId: $studentId})
          SET s.lastUpdated = datetime()
          MERGE (t:Topic {topicId: $topicId})
          MERGE (s)-[r:COMPLETED]->(t)
          SET r.date = datetime(), r.score = $score
          `,
          { studentId: studentId.toString(), topicId, score }
        );
        console.log(`Knowledge Graph updated for student ${studentId} on topic ${topicId}`);
      } catch (neoErr) {
        console.warn("⚠️ Neo4j update failed:", neoErr.message);
      }
    }

    await recordTestResult({
      studentId,
      subject: "Data Structures",
      chapter: topicId,
      testType,
      score,
      totalMarks: totalQuestions * 10,
      btlLevelAtAttempt: req.body.btlLevel || 1,
      isCorrect: (score / totalQuestions) >= 0.5,
      consecutiveCorrect: req.body.consecutiveCorrect || 0
    });

    res.status(201).json({ msg: "Submission saved successfully", submission: newSubmission });
  } catch (err) {
    console.error("Submission Error Details:", err);
    res.status(500).json({ msg: "Error saving submission", error: err.message });
  }
};

export const getStudentSubmissions = async (req, res) => {
  const { studentId } = req.params;
  try {
    const submissions = await Submission.find({ studentId }).sort({ submittedAt: -1 });
    res.json(submissions);
  } catch (err) {
    console.error("Fetch Submissions Error:", err);
    res.status(500).json({ msg: "Error fetching submissions" });
  }
};
