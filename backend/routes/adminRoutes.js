import express from "express";
import FacultySubjectAccess from "../models/FacultySubjectAccess.js";
import Subject from "../models/Subject.js";

const router = express.Router();

// ── Subject Catalog Management ─────────────────

/** POST /api/admin/subjects — create a new subject */
router.post("/subjects", async (req, res) => {
  try {
    const { name, code } = req.body;
    if (!name || !code) return res.status(400).json({ error: "name and code are required" });
    const subject = await Subject.create({ name, code });
    res.status(201).json(subject);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: "Subject code already exists" });
    console.error("Error creating subject:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/** GET /api/admin/subjects — list all subjects */
router.get("/subjects", async (req, res) => {
  try {
    const subjects = await Subject.find().sort({ name: 1 });
    res.status(200).json(subjects);
  } catch (err) {
    console.error("Error fetching subjects:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/** DELETE /api/admin/subjects/:id — remove a subject */
router.delete("/subjects/:id", async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    res.status(200).json({ msg: "Subject deleted" });
  } catch (err) {
    console.error("Error deleting subject:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ── Subject Access Requests ────────────────────

/** GET /api/admin/subject-requests — all requests (filter by ?status=pending|approved|rejected) */
router.get("/subject-requests", async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const requests = await FacultySubjectAccess.find(filter)
      .populate("facultyId", "name email")
      .populate("subjectId", "name code")
      .sort({ createdAt: -1 });
    res.status(200).json(requests);
  } catch (err) {
    console.error("Error fetching subject requests:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/** PUT /api/admin/subject-requests/:id — approve or reject */
router.put("/subject-requests/:id", async (req, res) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    const request = await FacultySubjectAccess.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("facultyId", "name email").populate("subjectId", "name code");
    if (!request) return res.status(404).json({ error: "Request not found" });
    res.status(200).json({ msg: `Request ${status} successfully`, request });
  } catch (err) {
    console.error("Error updating subject request:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
