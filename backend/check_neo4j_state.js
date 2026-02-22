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

async function countModules() {
    try {
        const result = await session.run('MATCH (t:Topic {type: "module"}) RETURN count(t) as count');
        console.log(`Module count: ${result.records[0].get('count').low}`);

        const res2 = await session.run('MATCH (t:Topic) RETURN t.topicId, t.type, t.name LIMIT 10');
        res2.records.forEach(r => {
            console.log(`${r.get('t.topicId')} | ${r.get('t.type')} | ${r.get('t.name')}`);
        });
    } catch (err) {
        console.error(err);
    } finally {
        await session.close();
        await driver.close();
    }
}

countModules();
