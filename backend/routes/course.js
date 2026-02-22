// backend/routes/course.js
import express from 'express';
import neo4j from 'neo4j-driver';

const router = express.Router();

const driver = neo4j.driver(
  'neo4j://127.0.0.1:7687',
  neo4j.auth.basic('neo4j', 'hrutu2005')
);

router.get('/', async (req, res) => {
  const session = driver.session();
  try {
    const result = await session.run(`
      MATCH (c:Course)-[:HAS_TOPIC]->(t:Topic)
      OPTIONAL MATCH (t)-[:PREREQUISITE]->(p:Topic)
      RETURN c.courseId AS courseId, c.name AS courseName,
             collect({
               topicId: t.topicId,
               topicName: t.name,
               prerequisites: collect(p.name)
             }) AS topics
    `);

    const courses = result.records.map(r => ({
      courseId: r.get('courseId'),
      courseName: r.get('courseName'),
      topics: r.get('topics')
    }));

    res.json(courses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Neo4j query failed' });
  } finally {
    await session.close();
  }
});

export default router;
