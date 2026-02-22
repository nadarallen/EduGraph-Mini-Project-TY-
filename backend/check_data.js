import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const uri = process.env.NEO4J_URI || 'neo4j://localhost:7687';
const user = process.env.NEO4J_USER || 'neo4j';
const password = process.env.NEO4J_PASSWORD || 'password';

const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
const session = driver.session({ database: 'neo4j' });

async function checkData() {
    try {
        const result = await session.run('MATCH (n) RETURN count(n) as count');
        const count = result.records[0].get('count').toNumber();
        console.log(`📊 Database contains ${count} nodes.`);

        if (count > 0) {
            const labelsResult = await session.run('MATCH (n) RETURN DISTINCT labels(n) as labels');
            console.log('Labels found:');
            labelsResult.records.forEach(record => {
                console.log(` - ${record.get('labels')}`);
            });
        }
    } catch (error) {
        console.error('❌ Error checking data:', error.message);
    } finally {
        await session.close();
        await driver.close();
    }
}

checkData();
