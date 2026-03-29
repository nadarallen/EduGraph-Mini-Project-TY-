// backend/services/dynamicSeeder.js
import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const uri = process.env.NEO4J_URI || 'neo4j://localhost:7687';
const user = process.env.NEO4J_USER || 'neo4j';
const password = process.env.NEO4J_PASSWORD || 'hrutu2005';

export const seedGraphWithAI = async (generatedModules) => {
    const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
    const session = driver.session({ database: "neo4j" });

    try {
        console.log('Cleaning existing Dynamic Graph data...');
        // Clear old graph to ensure fresh AI syllabus graph
        await session.run('MATCH (n) DETACH DELETE n');

        console.log('Seeding dynamically generated topics and relationships...');
        for (const module of generatedModules) {
            // Create Main Module Node
            await session.run(
                `MERGE (t:Topic {topicId: $id}) 
                 SET t.name = $title, 
                     t.type = "module", 
                     t.longDescription = $longDescription, 
                     t.detail = $detail, 
                     t.why = $why, 
                     t.color = $color`,
                { 
                  id: module.id || `mod-${Date.now()}`, 
                  title: module.title || module.name || "Untitled Module",
                  longDescription: module.longDescription || "",
                  detail: module.detail || "",
                  why: module.why || "",
                  color: module.color || "#3366ff"
                }
            );

            if (module.prerequisites && Array.isArray(module.prerequisites)) {
                for (const pre of module.prerequisites) {
                    // Create Prerequisite Node
                    await session.run(
                        `MERGE (p:Topic {topicId: $id}) 
                         SET p.name = $title, 
                             p.type = "prerequisite", 
                             p.description = $desc,
                             p.detail = $detail,
                             p.why = $why`,
                        { 
                          id: pre.id || `pre-${Date.now()}-${Math.random()}`, 
                          title: pre.title || pre.name || "Untitled Prerequisite", 
                          desc: pre.description || "",
                          detail: pre.detail || "",
                          why: pre.why || ""
                        }
                    );

                    // Create Relationship: Prerequisite -> Module
                    await session.run(
                        `
                        MATCH (p:Topic {topicId: $preId})
                        MATCH (t:Topic {topicId: $moduleId})
                        MERGE (p)-[:PRECEDES]->(t)
                        `,
                        { preId: pre.id, moduleId: module.id }
                    );
                }
            }
        }

        console.log('✅ Dynamic Seeding successful!');
        return { success: true, message: "Graph dynamically regenerated successfully." };
    } catch (error) {
        console.error('❌ Dynamic Seeding failed:', error);
        throw error;
    } finally {
        await session.close();
        await driver.close();
    }
};

export const fetchGraphFromNeo4j = async () => {
    const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
    const session = driver.session({ database: "neo4j" });

    try {
        const result = await session.run(`
            MATCH (m:Topic {type: 'module'})
            OPTIONAL MATCH (p:Topic {type: 'prerequisite'})-[:PRECEDES]->(m)
            RETURN m, collect(p) as prerequisites
            ORDER BY m.name ASC
        `);

        const modules = result.records.map(record => {
            const mNode = record.get('m').properties;
            const pNodes = record.get('prerequisites').map(p => p.properties);

            return {
                id: mNode.topicId,
                title: mNode.name,
                longDescription: mNode.longDescription,
                detail: mNode.detail,
                why: mNode.why,
                color: mNode.color,
                prerequisites: pNodes.map(p => ({
                    id: p.topicId,
                    title: p.name,
                    description: p.description,
                    detail: p.detail,
                    why: p.why
                }))
            };
        });

        return modules;
    } catch (error) {
        console.error('❌ Fetching Graph failed:', error);
        throw error;
    } finally {
        await session.close();
        await driver.close();
    }
};
