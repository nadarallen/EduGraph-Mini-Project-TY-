// backend/server.js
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
import "./config/neo4jDriver.js";

dotenv.config();


const app = express();

// 1. CORS FIRST (Ensure it covers everything)
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "https://grphedu.netlify.app"],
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


// ---------------- START SERVER ----------------
const PORT = 5001;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI not found in .env");
  process.exit(1);
}

console.log("Attempting to connect to MongoDB...");
mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 5001 // Timeout after 5s instead of hanging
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
