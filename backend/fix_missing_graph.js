// Fix missing MongoDB record for existing Neo4j graph
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fetchGraphFromNeo4j } from './services/dynamicSeeder.js';
import SubjectGraph from './models/SubjectGraph.js';

dotenv.config({ path: './.env' });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/edugraph';
const DS_SUBJECT_ID = '69d7698785c1007f59098733'; // Data Structures subject ID

async function fixMissingGraph() {
    try {
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB');

        console.log('\n📊 Fetching graph data from Neo4j...');
        const graphData = await fetchGraphFromNeo4j(DS_SUBJECT_ID);
        
        if (!graphData || graphData.length === 0) {
            console.log('❌ No graph data found in Neo4j for this subject');
            process.exit(1);
        }

        console.log(`✅ Found ${graphData.length} modules in Neo4j`);
        console.log('\nModules:');
        graphData.forEach((mod, i) => {
            console.log(`  ${i + 1}. ${mod.title} (${mod.prerequisites?.length || 0} prerequisites)`);
        });

        console.log('\n💾 Saving to MongoDB...');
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

        console.log('\n🎉 Fix complete! The graph should now appear in the UI.');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

fixMissingGraph();
