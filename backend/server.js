// backend/server.js
import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import neo4j from 'neo4j-driver';
import authRoutes from "./routes/auth.js";
import compilerRoutes from "./routes/compiler.js";
import aiQuestionRoutes from "./routes/aiQuestionRoutes.js";
import studentTestRoutes from "./routes/studentTestRoutes.js";
import { recordTestResult } from "./controllers/studentTestController.js";
import User from "./models/User.js";



dotenv.config();


const app = express();

// 1. CORS FIRST (Ensure it covers everything)
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:5173", "http://localhost:5174", "http://localhost:5175"],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// 2. Request Logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.use(express.json());

// ✅ Neo4j - Make optional (won't crash if not running)
let driver = null;
let neoSession = null;

try {
  driver = neo4j.driver(
    'neo4j://127.0.0.1:7687',
    neo4j.auth.basic('neo4j', 'hrutu2005')
  );
  neoSession = driver.session({ database: "neo4j" });
  console.log("Neo4j driver initialized");
} catch (err) {
  console.warn("⚠️ Neo4j init failed:", err.message);
}

// ---------------- ROUTES ----------------
app.use("/api/auth", authRoutes);
app.use("/api/compile", compilerRoutes);
app.use("/api/ai", aiQuestionRoutes);
app.use("/api/student-tests", studentTestRoutes);


// ✅ GET ALL STUDENTS WITH SUMMARY PROGRESS
app.get("/api/faculty/students-summary", async (req, res) => {
  try {
    // 1. Get all students from MongoDB
    const students = await User.find({ role: "student" }).select("name email fullName").lean();

    // 2. Get completion counts from Neo4j
    let completionMap = {};
    let totalModules = 6;
    if (neoSession) {
      try {
        const neoResult = await neoSession.run(
          `MATCH (s:Student)-[:COMPLETED]->(t:Topic {type: 'module'}) 
           RETURN s.studentId AS sid, count(t) AS completedCount`
        );
        neoResult.records.forEach(r => {
          completionMap[r.get('sid')] = r.get('completedCount').toNumber();
        });

        const countRes = await neoSession.run(`MATCH (t:Topic {type: 'module'}) RETURN count(t) AS total`);
        totalModules = countRes.records[0].get('total').toNumber() || 6;
      } catch (e) { console.warn("Neo4j summary fetch failed", e.message); }
    }

    // 3. Get latest submission score for each
    const latestSubs = await Submission.aggregate([
      { $sort: { submittedAt: -1 } },
      {
        $group: {
          _id: "$studentId",
          lastScore: { $first: "$score" },
          totalQ: { $first: "$totalQuestions" },
          lastDate: { $first: "$submittedAt" }
        }
      }
    ]);

    const subMap = {};
    latestSubs.forEach(s => {
      subMap[s._id.toString()] = s;
    });

    // 4. Build summary
    const summary = students.map(s => {
      const sidStr = s._id.toString();
      const completed = completionMap[sidStr] || 0;
      const progress = Math.round((completed / totalModules) * 100);
      const sub = subMap[sidStr];

      return {
        id: sidStr,
        _id: sidStr,
        name: s.name || s.fullName || "Anonymous",
        email: s.email,
        progress: progress,
        lastScore: sub ? `${sub.lastScore}/${sub.totalQ}` : "No attempts",
        lastAttempt: sub ? new Date(sub.lastDate).toLocaleDateString() : "Never",
        status: progress > 0 ? "active" : "pending"
      };
    });

    res.json(summary);
  } catch (err) {
    console.error("Summary error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ✅ GET ALL STUDENTS
app.get("/api/students", async (req, res) => {
  try {
    const students = await User.find({ role: "student" }).select("-password").lean();
    res.json(students);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching students" });
  }
});

// ✅ GET STUDENTS BY FACULTY SUBJECT
app.get("/api/faculty/students", async (req, res) => {
  const facultySubject = req.query.subject;
  const facultyId = req.query.facultyId;

  console.log(`GET /api/faculty/students called - Subject: "${facultySubject}", FacultyId: "${facultyId}"`);

  try {
    // Get the faculty member's subject if not provided in query but facultyId is
    let subjectToFilter = facultySubject;
    if (facultyId && !subjectToFilter) {
      const faculty = await User.findById(facultyId);
      if (faculty) {
        subjectToFilter = faculty.subject;
      }
    }

    // Fetch all students, filter by subject if provided
    let query = { role: "student" };
    if (subjectToFilter) {
      // Case-insensitive subject matching
      query.subject = { $regex: new RegExp(subjectToFilter, "i") };
    }

    console.log("MongoDB Query:", JSON.stringify(query));

    const students = await User.find(query).select("-password");
    console.log(`Students Found for subject "${subjectToFilter}":`, students.length);

    res.json(students);
  } catch (err) {
    console.error("Error fetching faculty students:", err);
    res.status(500).json({ msg: "Error fetching students" });
  }
});

// ✅ GET CLASS STATISTICS FOR FACULTY
app.get("/api/faculty/class-stats", async (req, res) => {
  try {
    const facultyId = req.query.facultyId;

    // Get faculty subject
    let facultySubject = req.query.subject;

    if (facultyId && !facultySubject) {
      const faculty = await User.findById(facultyId);
      if (faculty) {
        facultySubject = faculty.subject;
      }
    }

    // Get all students with matching subject
    let query = { role: "student" };
    if (facultySubject) {
      query.subject = facultySubject; // Exact match for stats? Or regex? Let's keep consistent
    }

    const students = await User.find(query);

    res.json({
      totalStudents: students.length,
      averageProgress: 75,
      classCompletion: 65
    });
  } catch (err) {
    console.error("Error fetching class stats:", err);
    res.status(500).json({ msg: "Error fetching class stats" });
  }
});

import Submission from "./models/Submission.js";

// ✅ SUBMIT TEST RESULTS
app.post("/api/submissions", async (req, res) => {
  console.log("SUBMISSION REQUEST RECEIVED:", JSON.stringify(req.body, null, 2));
  const { studentId, testType, topicId, score, totalQuestions, results, weakTopics, aiPlan } = req.body;

  try {
    // Validate studentId
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      console.error("Invalid Student ID:", studentId);
      return res.status(400).json({ msg: "Invalid Student ID format" });
    }

    // 1. Save to MongoDB
    console.log("Creating new submission document...");
    const newSubmission = new Submission({
      studentId: new mongoose.Types.ObjectId(studentId),
      testType,
      topicId,
      score,
      totalQuestions,
      results,
      weakTopics,
      aiPlan: Array.isArray(aiPlan) ? aiPlan : []
    });

    console.log("Saving submission to MongoDB...");
    await newSubmission.save();
    console.log("Submission saved to MongoDB ✅");

    // 2. Update Neo4j Knowledge Graph (if score is passing, e.g., > 60%)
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

    // 3. NEW: Record performance for "My Tests" section
    await recordTestResult({
      studentId,
      subject: "Data Structures",
      chapter: topicId, // Map topicId to chapter name if needed, or use as is
      testType,
      score,
      totalMarks: totalQuestions * 10, // Assuming 10 marks per question
      btlLevelAtAttempt: req.body.btlLevel || 1,
      isCorrect: (score / totalQuestions) >= 0.5,
      consecutiveCorrect: req.body.consecutiveCorrect || 0
    });

    res.status(201).json({ msg: "Submission saved successfully", submission: newSubmission });
  } catch (err) {
    console.error("Submission Error Details:", err);
    res.status(500).json({ msg: "Error saving submission", error: err.message });
  }
});

// ✅ GET SUBMISSIONS FOR A STUDENT
app.get("/api/student/:studentId/submissions", async (req, res) => {
  const { studentId } = req.params;
  try {
    const submissions = await Submission.find({ studentId }).sort({ submittedAt: -1 });
    res.json(submissions);
  } catch (err) {
    console.error("Fetch Submissions Error:", err);
    res.status(500).json({ msg: "Error fetching submissions" });
  }
});

// ✅ GET COMPLETED TOPIC IDS FOR A STUDENT
app.get("/api/student/:studentId/completed-topics", async (req, res) => {
  const { studentId } = req.params;

  if (!neoSession) {
    return res.json([]);
  }

  try {
    const result = await neoSession.run(
      `
            MATCH (s:Student {studentId: $studentId})-[:COMPLETED]->(t:Topic)
            RETURN t.topicId as topicId
            `,
      { studentId }
    );

    const completedIds = result.records.map(record => record.get('topicId'));
    res.json(completedIds);
  } catch (error) {
    console.error("Neo4j completed topics error:", error);
    res.status(500).json({ error: "Failed to fetch completed topics" });
  }
});

app.get("/api/course/:courseId/score/:studentId", async (req, res) => {
  const { courseId, studentId } = req.params;

  // Check if Neo4j is available
  if (!neoSession) {
    console.warn("Neo4j not available - returning default values");
    return res.json({ totalTopics: 6, completedTopics: 0, graphScore: 0 });
  }

  try {
    const result = await neoSession.run(
      `
      MATCH (c:Course {courseId: $courseId})-[:HAS_TOPIC]->(t:Topic)
      WITH count(t) AS totalTopics
      MATCH (s:Student {studentId: $studentId})-[:COMPLETED]->(ct:Topic)
      RETURN totalTopics, count(ct) AS completedTopics,
             (count(ct) * 100.0 / totalTopics) AS graphScore
      `,
      { courseId, studentId }
    );

    if (result.records.length === 0) {
      // Fallback: Check if topics exist at all
      const topicsCheck = await neoSession.run("MATCH (t:Topic) RETURN count(t) as count");
      const total = topicsCheck.records[0].get('count').toNumber();
      return res.json({ totalTopics: total, completedTopics: 0, graphScore: 0 });
    }

    const record = result.records[0].toObject();
    // Neo4j integers need conversion
    res.json({
      totalTopics: record.totalTopics.toNumber ? record.totalTopics.toNumber() : record.totalTopics,
      completedTopics: record.completedTopics.toNumber ? record.completedTopics.toNumber() : record.completedTopics,
      graphScore: record.graphScore
    });
  } catch (error) {
    console.error("Neo4j query error:", error);
    res.status(500).json({ error: "Neo4j query failed" });
  }
});

const FALLBACK_PROGRESS = [
  {
    moduleId: "ds-intro",
    moduleName: "01. Intro to DS",
    isCompleted: false,
    prerequisites: [
      { id: "p1", title: "Basic Programming", description: "Control flow (if/else), loops, and syntax.", isCompleted: false },
      { id: "p2", title: "Data Types", description: "Primitives: int, float, char, boolean.", isCompleted: false },
      { id: "p3", title: "Arrays", description: "Contiguous memory allocation and indexing.", isCompleted: false },
      { id: "p4", title: "Loops", description: "Iterative logic construction.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-stacks",
    moduleName: "02. Stacks & Queues",
    isCompleted: false,
    prerequisites: [
      { id: "p1", title: "Basic Programming", description: "Control flow (if/else), loops, and syntax.", isCompleted: false },
      { id: "p3", title: "Arrays", description: "Used for static implementation.", isCompleted: false },
      { id: "p5", title: "Functions", description: "Push, Pop and Peek operations.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-linked",
    moduleName: "03. Linked Lists",
    isCompleted: false,
    prerequisites: [
      { id: "p8", title: "Pointers", description: "Memory addressing and dereferencing.", isCompleted: false },
      { id: "p9", title: "Dynamic Memory", description: "Heap allocation (malloc/new).", isCompleted: false },
      { id: "p10", title: "Structs", description: "Creating custom data types.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-trees",
    moduleName: "04. Trees",
    isCompleted: false,
    prerequisites: [
      { id: "p12", title: "Linked Lists", description: "Tree nodes are linked list nodes with multiple pointers.", isCompleted: false },
      { id: "p13", title: "Recursion", description: "Primary method for tree traversal.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-graphs",
    moduleName: "05. Graphs",
    isCompleted: false,
    prerequisites: [
      { id: "p16", title: "Tree Traversal", description: "Generalization of tree algorithms.", isCompleted: false },
      { id: "p17", title: "Queue & Stack", description: "BFS/DFS data structures.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-search",
    moduleName: "06. Searching",
    isCompleted: false,
    prerequisites: [
      { id: "p3", title: "Arrays", description: "The dataset structure.", isCompleted: false },
      { id: "p21", title: "Algorithms", description: "Step-by-step logic execution.", isCompleted: false }
    ]
  }
];

app.get("/api/student/:studentId/detailed-progress", async (req, res) => {
  const { studentId } = req.params;

  if (!neoSession) {
    console.warn("Neo4j not connected - using fallback progress data");
    return res.json(FALLBACK_PROGRESS);
  }

  try {
    const result = await neoSession.run(
      `
      MATCH (t:Topic)
      WHERE t.type = 'module' OR t.topicId STARTS WITH 'ds-'
      OPTIONAL MATCH (s:Student {studentId: $studentId})-[:COMPLETED]->(t)
      WITH t, s IS NOT NULL AS isCompleted, $studentId AS sid
      
      OPTIONAL MATCH (p:Topic)-[:PRECEDES]->(t)
      OPTIONAL MATCH (s2:Student {studentId: sid})-[:COMPLETED]->(p)
      
      WITH t, isCompleted, p, s2 IS NOT NULL AS prereqCompleted
      ORDER BY t.topicId, p.topicId
      
      RETURN t.topicId AS moduleId, 
             t.name AS moduleName, 
             isCompleted,
             collect(DISTINCT CASE WHEN p IS NOT NULL THEN {
                 id: p.topicId,
                 title: p.name,
                 description: p.description,
                 isCompleted: prereqCompleted
             } END) AS prerequisites
      `,
      { studentId: studentId.toString() }
    );

    if (result.records.length === 0) {
      console.log("No records found in Neo4j - using fallback progress data");
      return res.json(FALLBACK_PROGRESS);
    }

    const data = result.records.map(r => ({
      moduleId: r.get('moduleId'),
      moduleName: r.get('moduleName'),
      isCompleted: r.get('isCompleted'),
      prerequisites: r.get('prerequisites').filter(p => p !== null)
    }));

    res.json(data);
  } catch (error) {
    console.error("Detailed progress error:", error);
    res.json(FALLBACK_PROGRESS); // Fallback on error too
  }
});

// ---------------- START SERVER ----------------
const PORT = 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI not found in .env");
  process.exit(1);
}

console.log("Attempting to connect to MongoDB...");
mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 5000 // Timeout after 5s instead of hanging
})
  .then(() => {
    console.log("MongoDB connected ✅");
    app.listen(PORT, () => console.log(`🔥 Server running on port ${PORT}`));
  })
  .catch(err => {
    console.error("❌ MongoDB connection error:", err.message);
    console.log("Starting server anyway for debugging...");
    app.listen(PORT, () => console.log(`🔥 Server running on port ${PORT} (DB DISCONNECTED)`));
  });
