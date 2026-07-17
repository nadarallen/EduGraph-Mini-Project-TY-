import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import compilerRoutes from "./routes/compiler.js";
import aiQuestionRoutes from "./routes/aiQuestionRoutes.js";
import studentTestRoutes from "./routes/studentTestRoutes.js";
import facultyRoutes from "./routes/facultyRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import submissionRoutes from "./routes/submissionRoutes.js";
import courseRoutes from "./routes/courseRoutes.js";
import syllabusRoutes from "./routes/syllabusRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import testRoutes from "./routes/testRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import "./config/neo4jDriver.js";

dotenv.config();

const app = express();

// 1. CORS FIRST (Include both localhost and 127.0.0.1)
app.use(cors({
  origin: [
    "http://localhost:3000", "http://127.0.0.1:3000",
    "http://localhost:5173", "http://127.0.0.1:5173",
    "http://localhost:5174", "http://127.0.0.1:5174",
    "http://localhost:5175", "http://127.0.0.1:5175",
    "https://grphedu.netlify.app"
  ],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// 2. Request Logger (Simple for compatibility)
app.use((req, res, next) => {
  console.log(`[API ${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

app.use(express.json());

// ---------------- HEALTH CHECK ----------------
app.use("/api/health", (req, res) => {
  res.status(200).json({ 
    status: "ok", 
    message: "EduGraph API is alive",
    timestamp: new Date().toISOString()
  });
});

// ---------------- ROUTES ----------------
app.use("/api/auth", authRoutes);
app.use("/api/compile", compilerRoutes);
app.use("/api/ai", aiQuestionRoutes);
app.use("/api/student-tests", studentTestRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/course", courseRoutes);
app.use("/api/syllabus", syllabusRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/tests", testRoutes);
app.use("/api/reports", reportRoutes);

// ---------------- START SERVER ----------------
const PORT = process.env.PORT || 5001;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("CRITICAL: MONGO_URI not found in .env");
  process.exit(1);
}

// Start server immediately to avoid ecosystem timeouts
app.listen(PORT, '0.0.0.0', () => {
  console.log(`SERVER RUNNING ON PORT ${PORT}`);
  
  // Initialize DB in background
  mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 10000 
  })
  .then(() => console.log("MONGODB CONNECTED SUCCESS"))
  .catch(err => console.error("MONGODB CONNECTION ERROR:", err.message));
});
