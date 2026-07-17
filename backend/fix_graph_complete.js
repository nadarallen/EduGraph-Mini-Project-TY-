// Complete fix: Add subjectId to Neo4j nodes and create MongoDB record
import mongoose from 'mongoose';
import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';
import SubjectGraph from './models/SubjectGraph.js';

dotenv.config({ path: './.env' });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/edugraph';
const NEO4J_URI = process.env.NEO4J_URI || 'neo4j://127.0.0.1:7687';
const NEO4J_USER = process.env.NEO4J_USER || 'neo4j';
const NEO4J_PASSWORD = process.env.NEO4J_PASSWORD || 'edugraph1234';
const DS_SUBJECT_ID = '69d7698785c1007f59098733';

async function fixGraph() {
    let mongoConn, neo4jDriver, neo4jSession;
    
    try {
        // Connect to MongoDB
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB');

        // Connect to Neo4j
        console.log('🔌 Connecting to Neo4j...');
        neo4jDriver = neo4j.driver(NEO4J_URI, neo4j.auth.basic(NEO4J_USER, NEO4J_PASSWORD));
        neo4jSession = neo4jDriver.session({ database: 'neo4j' });
        console.log('✅ Connected to Neo4j');

        // Step 1: Add subjectId to all existing nodes
        console.log('\n📝 Adding subjectId to existing Neo4j nodes...');
        const updateResult = await neo4jSession.run(
            'MATCH (n:Topic) WHERE n.subjectId IS NULL SET n.subjectId = $subjectId RETURN count(n) as updated',
            { subjectId: DS_SUBJECT_ID }
        );
        const updatedCount = updateResult.records[0].get('updated').toNumber();
        console.log(`✅ Updated ${updatedCount} nodes with subjectId`);

        // Step 2: Fetch the complete graph structure
        console.log('\n📊 Fetching graph structure from Neo4j...');
        const graphResult = await neo4jSession.run(`
            MATCH (m:Topic {type: 'module', subjectId: $subjectId})
            OPTIONAL MATCH (p:Topic {type: 'prerequisite', subjectId: $subjectId})-[:PRECEDES]->(m)
            RETURN m, collect(p) as prerequisites
            ORDER BY m.name ASC
        `, { subjectId: DS_SUBJECT_ID });

        const graphData = graphResult.records.map(record => {
            const mNode = record.get('m').properties;
            const pNodes = record.get('prerequisites').map(p => p.properties);

            return {
                id: mNode.topicId,
                title: mNode.name,
                longDescription: mNode.longDescription || '',
                detail: mNode.detail || '',
                why: mNode.why || '',
                color: mNode.color || '#3366ff',
                prerequisites: pNodes.filter(p => p.topicId).map(p => ({
                    id: p.topicId,
                    title: p.name,
                    description: p.description || '',
                    detail: p.detail || '',
                    why: p.why || '',
                    reason: p.reason || p.why || ''
                }))
            };
        });

        console.log(`✅ Found ${graphData.length} modules`);
        graphData.forEach((mod, i) => {
            console.log(`  ${i + 1}. ${mod.title} (${mod.prerequisites.length} prerequisites)`);
        });

        // Step 3: Save to MongoDB
        console.log('\n💾 Saving graph to MongoDB...');
        const result = await SubjectGraph.findOneAndUpdate(
            { subjectId: DS_SUBJECT_ID },
            { 
                subjectId: DS_SUBJECT_ID,
                generatedGraphJSON: graphData,
                isLocked: false 
            },
            { new: true, upsert: true }
        );

        console.log('✅ Graph saved to MongoDB successfully!');
        console.log(`   Document ID: ${result._id}`);
        console.log(`   Subject ID: ${result.subjectId}`);
        console.log(`   Modules: ${result.generatedGraphJSON.length}`);
        console.log(`   Locked: ${result.isLocked}`);

        console.log('\n🎉 Complete! The graph should now appear correctly in the UI.');
        console.log('   Refresh your browser to see the workspace view.');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
    } finally {
        if (neo4jSession) await neo4jSession.close();
        if (neo4jDriver) await neo4jDriver.close();
        if (mongoose.connection.readyState === 1) await mongoose.disconnect();
        process.exit(0);
    }
}

fixGraph();
