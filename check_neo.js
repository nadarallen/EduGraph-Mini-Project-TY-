import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';
dotenv.config({ path: './backend/.env' });

const driver = neo4j.driver(
    process.env.NEO4J_URI || 'bolt://localhost:7687',
    neo4j.auth.basic(process.env.NEO4J_USER || 'neo4j', process.env.NEO4J_PASSWORD || 'password')
);

async function checkNeo4j() {
    const session = driver.session();
    try {
        console.log('Checking Neo4j Topics...');
        const result = await session.run("MATCH (t:Topic) RETURN t LIMIT 10");
        console.log(`Found ${result.records.length} topics.`);
        result.records.forEach(r => {
            const topic = r.get('t').properties;
            console.log(`- ${topic.topicId}: ${topic.name} (Type: ${topic.type})`);
        });

        const modules = await session.run("MATCH (t:Topic) WHERE t.type = 'module' OR t.topicId STARTS WITH 'ds-' RETURN count(t) as count");
        console.log(`Matching modules: ${modules.records[0].get('count').toNumber()}`);

        const course = await session.run("MATCH (c:Course) RETURN c.courseId as id, c.name as name");
        console.log('Courses:', course.records.map(r => `${r.get('id')}: ${r.get('name')}`));

    } catch (err) {
        console.error('Neo4j Error:', err);
    } finally {
        await session.close();
        await driver.close();
    }
}

checkNeo4j();
