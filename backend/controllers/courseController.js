import { getNeoSession } from "../config/neo4jDriver.js";

export const getCourseScore = async (req, res) => {
  const { courseId, studentId } = req.params;
  const neoSession = getNeoSession();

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
      const topicsCheck = await neoSession.run("MATCH (t:Topic) RETURN count(t) as count");
      const total = topicsCheck.records[0].get('count').toNumber();
      return res.json({ totalTopics: total, completedTopics: 0, graphScore: 0 });
    }

    const record = result.records[0].toObject();
    res.json({
      totalTopics: record.totalTopics.toNumber ? record.totalTopics.toNumber() : record.totalTopics,
      completedTopics: record.completedTopics.toNumber ? record.completedTopics.toNumber() : record.completedTopics,
      graphScore: record.graphScore
    });
  } catch (error) {
    console.error("Neo4j query error:", error);
    res.status(500).json({ error: "Neo4j query failed" });
  }
};
