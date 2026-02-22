import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { generateAdaptiveQuestion } from '../services/aiQuestionService.js';
import AIGeneratedQuestion from '../models/AIGeneratedQuestion.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const targetChapter = process.argv[2];
const chapters = targetChapter
    ? [targetChapter]
    : [
        "Intro to DS",
        "Stacks & Queues",
        "Linked Lists",
        "Trees",
        "Graphs",
        "Searching"
    ];

const seed = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/edugraph';
        await mongoose.connect(mongoUri);
        console.log("Connected to MongoDB ✅");

        for (const chapter of chapters) {
            console.log(`\n---------------------------------------------------`);
            console.log(`Processing Chapter: ${chapter}`);
            console.log(`---------------------------------------------------`);

            // 1. Check existing counts
            const mcqCount = await AIGeneratedQuestion.countDocuments({ chapter, type: 'MCQ' });
            const descCount = await AIGeneratedQuestion.countDocuments({ chapter, type: 'Descriptive' });
            const codeCount = await AIGeneratedQuestion.countDocuments({ chapter, type: 'Coding' });

            console.log(`Current counts - MCQ: ${mcqCount}, Descriptive: ${descCount}, Coding: ${codeCount}`);

            // 2. Generate MCQs (Target: 20)
            const mcqsToGen = Math.max(0, 20 - mcqCount);
            if (mcqsToGen > 0) {
                console.log(`Generating ${mcqsToGen} MCQs...`);
                // Generate in batches of 5 to avoid timeouts
                for (let i = 0; i < Math.ceil(mcqsToGen / 5); i++) {
                    const batchSize = Math.min(5, mcqsToGen - (i * 5));
                    const level = (i % 4) + 1; // Vary BTL levels
                    console.log(`  Batch ${i + 1}: ${batchSize} MCQs (BTL ${level})...`);

                    try {
                        const result = await generateAdaptiveQuestion("Data Structures", chapter, "MCQ", level, batchSize);
                        if (result) {
                            const questions = Array.isArray(result) ? result : [result];
                            const saved = await AIGeneratedQuestion.insertMany(
                                questions.map(q => ({ ...q, generatedBy: "AI", chapter: chapter }))
                            );
                            console.log(`  ✅ Saved ${saved.length} questions.`);
                        }
                    } catch (e) {
                        console.error(`  ❌ Batch failed: ${e.message}`);
                    }
                }
            }

            // 3. Generate Descriptive (Target: 5)
            const descToGen = Math.max(0, 5 - descCount);
            if (descToGen > 0) {
                console.log(`Generating ${descToGen} Descriptive questions...`);
                try {
                    const result = await generateAdaptiveQuestion("Data Structures", chapter, "Descriptive", 2, descToGen);
                    if (result) {
                        const questions = Array.isArray(result) ? result : [result];
                        const saved = await AIGeneratedQuestion.insertMany(
                            questions.map(q => ({ ...q, generatedBy: "AI", chapter: chapter }))
                        );
                        console.log(`  ✅ Saved ${saved.length} descriptive questions.`);
                    }
                } catch (e) {
                    console.error(`  ❌ Descriptive generation failed: ${e.message}`);
                }
            }

            // 4. Generate Coding (Target: 5)
            const codeToGen = Math.max(0, 5 - codeCount);
            if (codeToGen > 0) {
                console.log(`Generating ${codeToGen} Coding questions...`);
                try {
                    const result = await generateAdaptiveQuestion("Data Structures", chapter, "Coding", 3, codeToGen);
                    if (result) {
                        const questions = Array.isArray(result) ? result : [result];
                        const saved = await AIGeneratedQuestion.insertMany(
                            questions.map(q => ({ ...q, generatedBy: "AI", chapter: chapter }))
                        );
                        console.log(`  ✅ Saved ${saved.length} coding questions.`);
                    }
                } catch (e) {
                    console.error(`  ❌ Coding generation failed: ${e.message}`);
                }
            }
        }

        console.log("\nAll chapters processed! 🎉");
        mongoose.disconnect();
        process.exit(0);
    } catch (err) {
        console.error("Critical Seeding Error:", err);
        process.exit(1);
    }
};

seed();
