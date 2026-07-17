import User from "../models/User.js";
import Submission from "../models/Submission.js";
import FacultySubjectAccess from "../models/FacultySubjectAccess.js";
import Subject from "../models/Subject.js";
import { getNeoSession } from "../config/neo4jDriver.js";

// ─────────────────────────────────────────────
// STUDENT SUMMARY (for faculty dashboard)
// ─────────────────────────────────────────────

export const getStudentsSummary = async (req, res) => {
  try {
    const neoSession = getNeoSession();
    const students = await User.find({ role: "student" }).select("name email fullName").lean();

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
    latestSubs.forEach(s => { subMap[s._id.toString()] = s; });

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
        progress,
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
};

export const getFacultyStudents = async (req, res) => {
  const facultySubject = req.query.subject;
  const facultyId = req.query.facultyId;
  try {
    let subjectToFilter = facultySubject;
    if (facultyId && !subjectToFilter) {
      const faculty = await User.findById(facultyId);
      if (faculty) subjectToFilter = faculty.subject;
    }
    let query = { role: "student" };
    if (subjectToFilter) {
      query.subject = { $regex: new RegExp(subjectToFilter, "i") };
    }
    const students = await User.find(query).select("-password");
    res.json(students);
  } catch (err) {
    console.error("Error fetching faculty students:", err);
    res.status(500).json({ msg: "Error fetching students" });
  }
};

export const getClassStats = async (req, res) => {
  try {
    const facultyId = req.query.facultyId;
    let facultySubject = req.query.subject;
    if (facultyId && !facultySubject) {
      const faculty = await User.findById(facultyId);
      if (faculty) facultySubject = faculty.subject;
    }
    let query = { role: "student" };
    if (facultySubject) query.subject = facultySubject;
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
};

// ─────────────────────────────────────────────
// SUBJECT REQUEST FLOW (uses FacultySubjectAccess)
// ─────────────────────────────────────────────

/** Faculty requests access to a subject */
export const requestSubject = async (req, res) => {
  try {
    const { facultyId, subjectId } = req.body;
    if (!facultyId || !subjectId) {
      return res.status(400).json({ msg: "facultyId and subjectId are required." });
    }
    const existing = await FacultySubjectAccess.findOne({ facultyId, subjectId });
    if (existing) {
      // Allow re-requesting if previously rejected
      if (existing.status === 'rejected') {
        existing.status = 'pending';
        await existing.save();
        const populated = await existing.populate(["facultyId", "subjectId"]);
        return res.status(200).json({ msg: "Request re-submitted successfully.", request: populated });
      }
      return res.status(400).json({ msg: "Request already exists for this subject.", existing });
    }
    const newRequest = await FacultySubjectAccess.create({ facultyId, subjectId });
    const populated = await newRequest.populate(["facultyId", "subjectId"]);
    res.status(201).json({ msg: "Subject access requested successfully.", request: populated });
  } catch (err) {
    console.error("Error requesting subject:", err);
    res.status(500).json({ msg: "Server error" });
  }
};

/** Faculty fetches their own subject access records */
export const getMySubjects = async (req, res) => {
  try {
    const { facultyId } = req.query;
    if (!facultyId) return res.status(400).json({ msg: "facultyId is required." });
    
    const records = await FacultySubjectAccess.find({ facultyId }).populate("subjectId");
    res.json(records);
  } catch (err) {
    console.error("Error fetching my subjects:", err);
    res.status(500).json({ msg: "Server error" });
  }
};

/** Admin: get all requests (all statuses) */
export const getAllSubjectRequests = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const requests = await FacultySubjectAccess.find(filter)
      .populate("facultyId", "name email")
      .populate("subjectId", "name code")
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error("Error fetching all requests:", err);
    res.status(500).json({ msg: "Server error" });
  }
};

/** Admin: approve or reject a request */
export const updateSubjectRequestStatus = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status } = req.body;
    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({ msg: "Invalid status." });
    }
    const updated = await FacultySubjectAccess.findByIdAndUpdate(
      requestId,
      { status },
      { new: true }
    ).populate("facultyId", "name email").populate("subjectId", "name code");
    if (!updated) return res.status(404).json({ msg: "Request not found." });
    res.json({ msg: "Status updated successfully.", request: updated });
  } catch (err) {
    console.error("Error updating status:", err);
    res.status(500).json({ msg: "Server error" });
  }
};

/** Get all available subjects */
export const getAvailableSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find().sort({ name: 1 });
    res.json(subjects);
  } catch (err) {
    console.error("Error fetching available subjects:", err);
    res.status(500).json({ msg: "Server error" });
  }
};

/** Faculty requests access to multiple subjects at once */
export const requestMultipleSubjects = async (req, res) => {
  try {
    const { facultyId, subjectIds } = req.body;
    if (!facultyId || !Array.isArray(subjectIds) || subjectIds.length === 0) {
      return res.status(400).json({ msg: "facultyId and subjectIds[] are required." });
    }

    const results = { created: [], skipped: [], errors: [] };

    for (const subjectId of subjectIds) {
      try {
        const existing = await FacultySubjectAccess.findOne({ facultyId, subjectId });
        if (existing) {
          // Allow re-requesting if previously rejected
          if (existing.status === 'rejected') {
            existing.status = 'pending';
            await existing.save();
            results.created.push(existing);
          } else {
            results.skipped.push({ subjectId, reason: "Already requested" });
          }
          continue;
        }
        const newReq = await FacultySubjectAccess.create({ facultyId, subjectId });
        results.created.push(newReq);
      } catch (innerErr) {
        results.errors.push({ subjectId, error: innerErr.message });
      }
    }

    res.status(201).json({
      msg: `${results.created.length} request(s) submitted, ${results.skipped.length} skipped.`,
      ...results,
    });
  } catch (err) {
    console.error("Error requesting multiple subjects:", err);
    res.status(500).json({ msg: "Server error" });
  }
};
