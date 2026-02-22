import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';
dotenv.config();

let driver = null;
let neoSession = null;

try {
  driver = neo4j.driver(
    process.env.NEO4J_URI || 'neo4j://127.0.0.1:7687',
    neo4j.auth.basic(process.env.NEO4J_USER || 'neo4j', process.env.NEO4J_PASSWORD || 'hrutu2005')
  );
  neoSession = driver.session({ database: "neo4j" });
  console.log("Centralized Neo4j driver initialized");
} catch (err) {
  console.warn("⚠️ Neo4j init failed in config:", err.message);
}

export const getNeoSession = () => neoSession;
export const getDriver = () => driver;
