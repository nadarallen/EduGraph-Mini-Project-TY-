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

console.log(`Connecting to Neo4j at ${uri} with user ${user}...`);

const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
const session = driver.session({ database: 'neo4j' });

session.run('RETURN 1')
    .then(result => {
        console.log('✅ SUCCESS: Neo4j is running and accessible!');
        return session.close();
    })
    .then(() => driver.close())
    .catch(error => {
        console.error('❌ FAILURE: Could not connect to Neo4j.');
        console.error('Error Details:', error.message);
        process.exit(1);
    });
