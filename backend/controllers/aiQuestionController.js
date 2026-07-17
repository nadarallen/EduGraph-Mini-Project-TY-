import { generateAdaptiveQuestion, generateQuestionsFromAI } from "../services/aiQuestionService.js";
import AIGeneratedQuestion from "../models/AIGeneratedQuestion.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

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

/**
 * Controller to generate the EXACT 40 question bank for testing (20 BTL3, 20 BTL4)
 * For demo purposes, we will mock this batch slightly so it resolves quickly but fits the schema
 */
export const facultyGenerateBank = async (req, res) => {
    const { subject, chapter } = req.body;
    if (!subject || !chapter) return res.status(400).json({ error: "Missing subject or chapter" });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY missing from environment" });

    try {
        console.log(`Generating 40 real AI questions (20 BTL3, 20 BTL4) for ${chapter}...`);
        
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `You are an expert professor writing multiple choice questions for a university exam.
Generate a JSON array of exactly 40 multiple-choice questions for the subject "${subject}", specifically regarding the chapter/module "${chapter}".

RULES:
1. The first 20 questions MUST test Bloom's Taxonomy Level 3 (BTL3 - Application).
2. The next 20 questions MUST test Bloom's Taxonomy Level 4 (BTL4 - Analysis).
3. Do NOT include markdown blocks (\`\`\`json). Return STRICTLY valid JSON.
4. Schema for each object:
{
  "subject": "${subject}",
  "chapter": "${chapter}",
  "type": "MCQ",
  "btlLevel": <3 or 4>,
  "questionText": "The question...?",
  "options": ["A", "B", "C", "D"],
  "correctAnswer": "The exact string of the correct option",
  "marks": 2,
  "status": "pending",
  "generatedBy": "AI"
}`;

        const result = await model.generateContent(prompt);
        let cleanedText = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();
        
        const generatedJSON = JSON.parse(cleanedText);
        
        const saved = await AIGeneratedQuestion.insertMany(generatedJSON);
        res.status(201).json({ msg: "Bank generated", count: saved.length, questions: saved });
    } catch (err) {
        console.error("Error generating real bank:", err);
        res.status(500).json({ error: "Failed to generate AI question bank" });
    }
};

/**
 * Controller to update a question status (Approve/Reject)
 */
export const updateQuestionStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const updated = await AIGeneratedQuestion.findByIdAndUpdate(id, { status }, { new: true });
        res.json({ msg: "Status updated", question: updated });
    } catch (err) {
        console.error("Error updating status:", err);
        res.status(500).json({ error: "Failed to update status" });
    }
};
/**
 * Controller to get approval summary count for a question bank
 * GET /api/ai/approval-summary?subject=X&chapter=Y&type=MCQ
 */
export const getApprovalSummary = async (req, res) => {
    const { subject, chapter, type } = req.query;
    try {
        const baseQuery = {};
        if (subject) baseQuery.subject = subject;
        if (chapter) baseQuery.chapter = chapter;
        if (type)    baseQuery.type    = type;

        const [total, approved, pending, rejected] = await Promise.all([
            AIGeneratedQuestion.countDocuments(baseQuery),
            AIGeneratedQuestion.countDocuments({ ...baseQuery, status: 'approved' }),
            AIGeneratedQuestion.countDocuments({ ...baseQuery, status: 'pending' }),
            AIGeneratedQuestion.countDocuments({ ...baseQuery, status: 'rejected' }),
        ]);

        res.json({ total, approved, pending, rejected, allApproved: total > 0 && approved === total });
    } catch (err) {
        console.error('Error fetching approval summary:', err);
        res.status(500).json({ error: 'Failed to fetch approval summary' });
    }
};
