// backend/routes/neo4j.js
import express from 'express';
import neo4j from 'neo4j-driver';

const router = express.Router();
const driver = neo4j.driver('neo4j://127.0.0.1:7687', neo4j.auth.basic('neo4j', 'hrutu2005'));
const session = driver.session();

// GET modules
router.get('/modules', async (req, res) => {
    try {
        const result = await session.run(`
            MATCH (c:Course {courseId: "C301"})-[:HAS_TOPIC]->(t:Topic)
            RETURN t.topicId AS id, t.title AS title, t.longDescription AS longDescription,
                   t.prerequisites AS prerequisites
        `);

        const modules = result.records.map(r => ({
            id: r.get('id'),
            title: r.get('title'),
            longDescription: r.get('longDescription'),
            prerequisites: r.get('prerequisites') || []
        }));

        res.json(modules);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch modules from Neo4j' });
    }
});

export default router;
