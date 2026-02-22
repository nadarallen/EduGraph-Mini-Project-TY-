import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const uri = process.env.NEO4J_URI || 'neo4j://localhost:7687';
const user = process.env.NEO4J_USER || 'neo4j';
const password = process.env.NEO4J_PASSWORD || 'hrutu2005';

const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
const session = driver.session({ database: "neo4j" });

async function exactQuery() {
    const studentId = '69876c966abacef51969b15b';
    try {
        const query = `
      MATCH (t:Topic {type: 'module'})
      OPTIONAL MATCH (s:Student {studentId: $studentId})-[:COMPLETED]->(t)
      WITH t, s IS NOT NULL AS isCompleted, $studentId AS sid
      MATCH (p:Topic)-[:PRECEDES]->(t)
      OPTIONAL MATCH (s2:Student {studentId: sid})-[:COMPLETED]->(p)
      RETURN t.topicId AS moduleId, 
             t.name AS moduleName, 
             isCompleted,
             collect({
                 id: p.topicId,
                 title: p.name,
                 description: p.description,
                 isCompleted: s2 IS NOT NULL
             }) AS prerequisites
        `;
        const result = await session.run(query, { studentId });
        console.log(`Found ${result.records.length} records`);
        result.records.forEach(r => {
            console.log(`- ${r.get('moduleId')}`);
        });
    } catch (err) {
        console.error(err);
    } finally {
        await session.close();
        await driver.close();
    }
}

exactQuery();
