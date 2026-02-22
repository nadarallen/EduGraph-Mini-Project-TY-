// backend/controllers/aiQuestionController.js
import { generateAdaptiveQuestion, generateQuestionsFromAI } from "../services/aiQuestionService.js";
import AIGeneratedQuestion from "../models/AIGeneratedQuestion.js";

/**
 * Controller to handle adaptive AI question generation (Single question)
 */
export const handleGenerateAdaptiveQuestion = async (req, res) => {
    const { subject, chapter, testType, currentBTLLevel } = req.body;

    if (!subject || !chapter || !testType || currentBTLLevel === undefined) {
        return res.status(400).json({
            error: "Missing required fields: subject, chapter, testType, and currentBTLLevel are required."
        });
    }

    try {
        console.log(`Generating adaptive ${testType} question for ${subject} -> ${chapter} (BTL: ${currentBTLLevel})`);

        // 1. Call Adaptive AI Service
        const generatedQuestion = await generateAdaptiveQuestion(subject, chapter, testType, currentBTLLevel);

        // 2. Store in MongoDB
        const newQuestion = new AIGeneratedQuestion({
            ...generatedQuestion,
            generatedBy: "AI"
        });
        const savedQuestion = await newQuestion.save();

        console.log(`Successfully generated and stored adaptive ${testType} question (ID: ${savedQuestion._id}).`);

        res.status(201).json(savedQuestion);

    } catch (error) {
        console.error("Controller Error (handleGenerateAdaptiveQuestion):", error);
        res.status(500).json({
            error: "Failed to generate adaptive AI question",
            details: error.message
        });
    }
};

/**
 * Controller to fetch questions based on filters (Faculty/Student)
 */
export const getQuestions = async (req, res) => {
    const { subject, chapter, type } = req.query;

    try {
        const query = {};
        if (subject) query.subject = subject;
        if (chapter) query.chapter = chapter;
        if (type) query.type = type;

        console.log(`Fetching questions: ${JSON.stringify(query)}`);

        // Fetch BOTH manually created (if any) and AI-generated questions
        // Note: Currently all questions are in AIGeneratedQuestion collection
        const questions = await AIGeneratedQuestion.find(query).sort({ createdAt: -1 });

        res.json(questions);
    } catch (error) {
        console.error("Error fetching questions:", error);
        res.status(500).json({ error: "Failed to fetch questions" });
    }
};

/**
 * Controller to handle AI question generation requests (Batch)
 */
export const generateAndStoreQuestions = async (req, res) => {
    const { topic, type, difficulty, numberOfQuestions } = req.body;

    // Basic validation
    if (!topic || !type || !difficulty || !numberOfQuestions) {
        return res.status(400).json({
            error: "Missing required fields: topic, type, difficulty, and numberOfQuestions are required."
        });
    }

    try {
        console.log(`Generating ${numberOfQuestions} ${type} questions for topic: ${topic} (${difficulty})`);

        // 1. Call AI Service
        const generatedQuestions = await generateQuestionsFromAI(topic, type, difficulty, numberOfQuestions);

        // 2. Wrap in array and add generatedBy
        const questionsArray = (Array.isArray(generatedQuestions) ? generatedQuestions : [generatedQuestions]).map(q => ({
            ...q,
            generatedBy: "AI"
        }));

        // 3. Store in MongoDB
        const savedQuestions = await AIGeneratedQuestion.insertMany(questionsArray);

        console.log(`Successfully generated and stored ${savedQuestions.length} questions.`);

        res.status(201).json({
            message: "Questions generated and stored successfully",
            count: savedQuestions.length,
            questions: savedQuestions
        });

    } catch (error) {
        console.error("Controller Error (generateAndStoreQuestions):", error);
        res.status(500).json({
            error: "Failed to generate AI questions",
            details: error.message
        });
    }
};
