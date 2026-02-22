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

async function debugRelationships() {
    try {
        console.log('--- RELATIONSHIPS ---');
        const result = await session.run('MATCH (p)-[r:PRECEDES]->(t) RETURN p.topicId, labels(p), type(r), t.topicId, labels(t)');
        result.records.forEach(r => {
            console.log(`${r.get('p.topicId')}(${r.get('labels(p)')}) --${r.get('type(r)')}--> ${r.get('t.topicId')}(${r.get('labels(t)')})`);
        });

        console.log('\n--- MODULES WITHOUT PREREQS ---');
        const mResult = await session.run('MATCH (t:Topic {type:"module"}) WHERE NOT ()-[:PRECEDES]->(t) RETURN t.topicId');
        mResult.records.forEach(r => console.log(r.get('t.topicId')));

    } catch (err) {
        console.error(err);
    } finally {
        await session.close();
        await driver.close();
    }
}

debugRelationships();
