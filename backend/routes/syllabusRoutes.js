// backend/routes/syllabusRoutes.js
import express from 'express';
import { generateGraphFromModules } from '../services/graphGeneratorService.js';
import { seedGraphWithAI, fetchGraphFromNeo4j } from '../services/dynamicSeeder.js';

const router = express.Router();

/**
 * @route POST /api/syllabus/generate-graph
 * @description Take 6 modules, query LLM for prerequisites, and seed Neo4j graph statically
 * @access Public (or Faculty)
 */
router.post('/generate-graph', async (req, res) => {
    try {
        const { subject, modules } = req.body;

        if (!subject || !modules || !Array.isArray(modules) || modules.length !== 6) {
            return res.status(400).json({ error: "Please provide a subject and an array of exactly 6 modules." });
        }

        console.log(`🧠 Calling Ollama AI to generate prerequisites for ${subject}... This may take 15-30 seconds.`);
        
        // Step 1: Query Ollama LLM
        const generatedGraphJSON = await generateGraphFromModules(subject, modules);
        console.log(`✅ AI Generation complete! Extracted ${generatedGraphJSON.length} module structures.`);

        // Step 2: Seed Neo4j Database
        console.log(`🌱 Seeding Neo4j Database...`);
        await seedGraphWithAI(generatedGraphJSON);

        return res.status(200).json({ 
            success: true, 
            message: "Knowledge Graph dynamically generated and seeded successfully!",
            data: generatedGraphJSON
        });

    } catch (error) {
        console.error("Error in syllabus/generate-graph:", error);
        return res.status(500).json({ error: "Failed to generate dynamic graph: " + (error.message || "Unknown Error") });
    }
});

/**
 * @route GET /api/syllabus/graph-data
 * @description Fetch the dynamically generated Neo4j graph in the dsModules JSON shape
 * @access Public
 */
router.get('/graph-data', async (req, res) => {
    try {
        const modules = await fetchGraphFromNeo4j();
        if (!modules || modules.length === 0) {
            // Return standard DS modules if no dynamic graph exists yet
            return res.status(200).json([]);
        }
        return res.status(200).json(modules);
    } catch (error) {
        console.error("Error fetching graph data:", error);
        return res.status(500).json({ error: "Failed to fetch dynamic graph data" });
    }
});

export default router;
