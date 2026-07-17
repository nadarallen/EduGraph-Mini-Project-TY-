// backend/services/graphGeneratorService.js
import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * Service to generate the structured educational graph from a syllabus using Google Gemini
 * This takes 0 RAM/CPU compared to local Ollama and finishes in ~2 seconds.
 */
export const generateGraphFromModules = async (subject, modules) => {
  // Try to use the API key from env
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing from backend/.env. Please add it to generate graphs dynamically.");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  // Using gemini-2.5-flash for maximum speed and intelligence
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const moduleList = modules.map((m, i) => `${i + 1}. ${typeof m === 'string' ? m : m.title || JSON.stringify(m)}`);

  const prompt = `SYSTEM INSTRUCTION:
You are an expert curriculum designer and data structure architect. 
I am providing you with 6 educational modules from a syllabus for the subject: ${subject}.
Here are the modules:
${moduleList.join('\n')}

For each module, identify exactly 3 to 5 granular prerequisite concepts essential to understand it. 
These prerequisites must form a logical learning progression.

CRITICAL RULES:
- Return ONLY a valid JSON array of modules.
- Do NOT add markdown formatting around the JSON (e.g., no \`\`\`json).
- Do NOT add any introductory or explanatory text.
- Output MUST be strictly parsable JSON.
- Every module object must match exactly this schema:
[
  {
    "id": "m1", // a unique short ID for the module
    "title": "Exact Module Name from syllabus",
    "longDescription": "A 1-2 sentence detailed explanation of the module",
    "detail": "A slightly longer explanation of core concepts",
    "why": "Why this module is critical to learn",
    "color": "#ff0055", // Pick a distinct hex color for each module
    "prerequisites": [
      {
         "id": "p1", // a unique short ID for the prerequisite, ensure they don't explicitly overlap unless intended
         "title": "Specific Prerequisite Concept",
         "description": "Short 1-sentence description",
         "detail": "Detailed explanation of this specific prerequisite concept",
         "why": "Why this is a prerequisite for the current module",
         "reason": "A concise 1-sentence explanation of WHY this concept must be learned before the parent module (e.g. 'Pointer arithmetic is fundamental to understanding how linked list nodes are stored and traversed in memory.')"
      }
    ]
  }
]

Generate this exact JSON array structure for all 6 modules provided.`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    // Clean up any potential markdown formatting the LLM might have ignored rules to add
    const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

    try {
      const parsed = JSON.parse(cleanedText);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch (parseError) {
      console.error("Failed to parse JSON from AI response:", cleanedText);
      throw new Error("AI returned invalid JSON format");
    }
  } catch (error) {
    console.error("Graph Generator Service Error (Gemini):", error);
    throw error;
  }
};
