import express from "express";
import {
  getStudentsSummary,
  getFacultyStudents,
  getClassStats,
  requestSubject,
  requestMultipleSubjects,
  getMySubjects,
  getAllSubjectRequests,
  updateSubjectRequestStatus,
  getAvailableSubjects,
} from "../controllers/facultyController.js";

const router = express.Router();

// ── Student Info ──────────────────────────────
router.get("/students-summary", getStudentsSummary);
router.get("/students", getFacultyStudents);
router.get("/class-stats", getClassStats);

// ── Subject Catalog ───────────────────────────
router.get("/available-subjects", getAvailableSubjects);

// ── Faculty Subject Requests ──────────────────
router.post("/request-subject", requestSubject);
router.post("/request-subjects", requestMultipleSubjects);
router.get("/my-subjects", getMySubjects);

// ── Admin: view & act on all requests ────────
router.get("/all-requests", getAllSubjectRequests);
router.put("/request-status/:requestId", updateSubjectRequestStatus);

export default router;
