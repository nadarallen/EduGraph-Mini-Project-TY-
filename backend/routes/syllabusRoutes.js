// backend/routes/syllabusRoutes.js
import express from 'express';
import { generateGraphFromModules } from '../services/graphGeneratorService.js';
import { seedGraphWithAI, fetchGraphFromNeo4j } from '../services/dynamicSeeder.js';
import SubjectGraph from '../models/SubjectGraph.js';

const router = express.Router();

/**
 * @route POST /api/syllabus/generate-graph
 * @description Take 6 modules, query LLM for prerequisites, and seed Neo4j graph statically
 * @access Public (or Faculty)
 */
router.post('/generate-graph', async (req, res) => {
    try {
        const { subjectId, subject, modules } = req.body;

        if (!subject || !modules || !Array.isArray(modules) || modules.length !== 6) {
            return res.status(400).json({ error: "Please provide a subject, subjectId, and an array of exactly 6 modules." });
        }

        if (subjectId) {
            const existingGraph = await SubjectGraph.findOne({ subjectId });
            if (existingGraph) {
                return res.status(403).json({ error: "A graph already exists for this subject and cannot be regenerated. Please view or manually tweak the existing graph." });
            }
        }

        console.log(`🧠 Calling Ollama AI to generate prerequisites for ${subject}... This may take 15-30 seconds.`);
        
        // Step 1: Query Ollama LLM
        const generatedGraphJSON = await generateGraphFromModules(subject, modules);
        console.log(`✅ AI Generation complete! Extracted ${generatedGraphJSON.length} module structures.`);

        // Step 2: Seed Neo4j Database
        console.log(`🌱 Seeding Neo4j Database for ${subjectId}...`);
        await seedGraphWithAI(subjectId, generatedGraphJSON);

        // Step 3: Save to MongoDB
        if (subjectId) {
            await SubjectGraph.findOneAndUpdate(
                { subjectId },
                { generatedGraphJSON, isLocked: false },
                { new: true, upsert: true }
            );
        }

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
        const { subjectId } = req.query;
        const modules = await fetchGraphFromNeo4j(subjectId);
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

/**
 * @route GET /api/syllabus/graph-status/:subjectId
 * @description Check lock state and fetch existing graph JSON for a subject
 */
router.get('/graph-status/:subjectId', async (req, res) => {
    try {
        const { subjectId } = req.params;
        const graph = await SubjectGraph.findOne({ subjectId });
        if (!graph) {
            return res.status(200).json({ exists: false, isLocked: false, generatedGraphJSON: [] });
        }
        return res.status(200).json({
            exists: true,
            isLocked: graph.isLocked,
            generatedGraphJSON: graph.generatedGraphJSON,
        });
    } catch (error) {
        console.error("Error fetching graph status:", error);
        return res.status(500).json({ error: "Failed to fetch graph status" });
    }
});

/**
 * @route PUT /api/syllabus/update-graph/:subjectId
 * @description Manually update/tweak the graph JSON for a subject (Faculty only)
 */
router.put('/update-graph/:subjectId', async (req, res) => {
    try {
        const { subjectId } = req.params;
        const { generatedGraphJSON } = req.body;

        if (!generatedGraphJSON || !Array.isArray(generatedGraphJSON)) {
            return res.status(400).json({ error: "Please provide the updated graph JSON array." });
        }

        const existingGraph = await SubjectGraph.findOne({ subjectId });
        if (existingGraph && existingGraph.isLocked) {
            return res.status(403).json({ error: "Cannot update a locked graph." });
        }

        // Update MongoDB
        const updated = await SubjectGraph.findOneAndUpdate(
            { subjectId },
            { generatedGraphJSON },
            { new: true, upsert: true }
        );

        // Re-seed Neo4j with the tweaked data
        await seedGraphWithAI(subjectId, generatedGraphJSON);

        return res.status(200).json({ 
            success: true, 
            message: "Graph updated and re-seeded successfully!",
            data: updated.generatedGraphJSON
        });
    } catch (error) {
        console.error("Error updating graph:", error);
        return res.status(500).json({ error: "Failed to update graph" });
    }
});

/**
 * @route PUT /api/syllabus/lock-graph/:subjectId
 * @description Lock the graph from future edits/regeneration
 */
router.put('/lock-graph/:subjectId', async (req, res) => {
    try {
        const { subjectId } = req.params;
        const result = await SubjectGraph.findOneAndUpdate(
            { subjectId },
            { isLocked: true },
            { new: true }
        );
        if (!result) return res.status(404).json({ error: "Graph not found for this subject." });
        
        return res.status(200).json({ success: true, message: "Graph locked successfully!" });
    } catch (error) {
        console.error("Lock graph error:", error);
        return res.status(500).json({ error: "Failed to lock graph" });
    }
});

export default router;
