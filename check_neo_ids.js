import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';
dotenv.config({ path: './backend/.env' });

async function check() {
    const driver = neo4j.driver(process.env.NEO4J_URI, neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD));
    const session = driver.session();
    try {
        const result = await session.run('MATCH (s:Student) RETURN s.studentId LIMIT 5');
        console.log('Neo4j Student IDs:');
        result.records.forEach(r => console.log(`- ${r.get(0)} (type: ${typeof r.get(0)})`));
    } finally {
        await session.close();
        await driver.close();
    }
}
check();
