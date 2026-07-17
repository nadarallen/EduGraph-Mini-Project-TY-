import express from "express";
import Test from "../models/Test.js";
import AIGeneratedQuestion from "../models/AIGeneratedQuestion.js";

const router = express.Router();

// ── Create a new test (one per type per module) ────────────────────────────
router.post("/create", async (req, res) => {
  try {
    const { subjectId, chapter, type, timing, facultyId } = req.body;

    const existingTest = await Test.findOne({ subjectId, chapter, type });
    if (existingTest) {
      return res.status(400).json({ error: "A test of this type already exists for this chapter.", test: existingTest });
    }

    const test = await Test.create({ subjectId, chapter, type, timing, facultyId, status: "Draft" });
    res.status(201).json({ msg: "Test created successfully", test });
  } catch (err) {
    console.error("Error creating test:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ── Get tests (filter by subjectId, chapter, type, facultyId) ─────────────
router.get("/", async (req, res) => {
  try {
    const query = {};
    if (req.query.chapter)   query.chapter   = req.query.chapter;
    if (req.query.subjectId) query.subjectId = req.query.subjectId;
    if (req.query.type)      query.type      = req.query.type;
    if (req.query.facultyId) query.facultyId = req.query.facultyId;
    if (req.query.status)    query.status    = req.query.status;

    const tests = await Test.find(query).sort({ createdAt: -1 });
    res.status(200).json(tests);
  } catch (err) {
    console.error("Error fetching tests:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ── Get a single test by ID ────────────────────────────────────────────────
router.get("/:id", async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ error: "Test not found" });
    res.status(200).json(test);
  } catch (err) {
    console.error("Error fetching test:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ── Schedule a test ────────────────────────────────────────────────────────
router.put("/:id/schedule", async (req, res) => {
  try {
    const { start, end, durationMinutes, bufferMinutes } = req.body;

    if (!start || !end) {
      return res.status(400).json({ error: "start and end times are required." });
    }
    if (new Date(start) >= new Date(end)) {
      return res.status(400).json({ error: "Start time must be before end time." });
    }

    const test = await Test.findByIdAndUpdate(
      req.params.id,
      { status: "Scheduled", timing: { start, end, durationMinutes: durationMinutes || 20, bufferMinutes: bufferMinutes || 15 } },
      { new: true }
    );
    if (!test) return res.status(404).json({ error: "Test not found" });
    res.status(200).json({ msg: "Test scheduled successfully", test });
  } catch (err) {
    console.error("Error scheduling test:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ── Mark test as Completed ─────────────────────────────────────────────────
router.put("/:id/complete", async (req, res) => {
  try {
    const test = await Test.findByIdAndUpdate(
      req.params.id,
      { status: "Completed" },
      { new: true }
    );
    if (!test) return res.status(404).json({ error: "Test not found" });
    res.status(200).json({ msg: "Test marked as completed", test });
  } catch (err) {
    console.error("Error completing test:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
