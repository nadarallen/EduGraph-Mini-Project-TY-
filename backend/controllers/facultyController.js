import User from "../models/User.js";
import Submission from "../models/Submission.js";
import { getNeoSession } from "../config/neo4jDriver.js";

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
    latestSubs.forEach(s => {
      subMap[s._id.toString()] = s;
    });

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
};

export const getFacultyStudents = async (req, res) => {
  const facultySubject = req.query.subject;
  const facultyId = req.query.facultyId;

  console.log(`GET /api/faculty/students called - Subject: "${facultySubject}", FacultyId: "${facultyId}"`);

  try {
    let subjectToFilter = facultySubject;
    if (facultyId && !subjectToFilter) {
      const faculty = await User.findById(facultyId);
      if (faculty) {
        subjectToFilter = faculty.subject;
      }
    }

    let query = { role: "student" };
    if (subjectToFilter) {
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
};

export const getClassStats = async (req, res) => {
  try {
    const facultyId = req.query.facultyId;
    let facultySubject = req.query.subject;

    if (facultyId && !facultySubject) {
      const faculty = await User.findById(facultyId);
      if (faculty) {
        facultySubject = faculty.subject;
      }
    }

    let query = { role: "student" };
    if (facultySubject) {
      query.subject = facultySubject; 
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
};
