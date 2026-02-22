import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';

dotenv.config({ path: './backend/.env' });

const uri = process.env.NEO4J_URI || 'neo4j://localhost:7687';
const user = process.env.NEO4J_USER || 'neo4j';
const password = process.env.NEO4J_PASSWORD || 'hrutu2005';

async function check() {
    const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
    const session = driver.session();

    try {
        console.log('Checking Neo4j Data...');

        const modules = await session.run('MATCH (t:Topic {type: "module"}) RETURN t.topicId, t.name');
        console.log('Modules found:', modules.records.length);
        modules.records.forEach(r => console.log(` - ${r.get('t.topicId')}: ${r.get('t.name')}`));

        const relations = await session.run('MATCH (p)-[r:PRECEDES]->(t) RETURN p.topicId, t.topicId');
        console.log('Precedes relations found:', relations.records.length);

        const students = await session.run('MATCH (s:Student) RETURN s.studentId');
        console.log('Students found:', students.records.length);

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await session.close();
        await driver.close();
    }
}

check();
