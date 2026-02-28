// backend/services/aiQuestionService.js

/**
 * Adaptive BTL Logic
 * 1 -> Remember (Basic definition)
 * 2 -> Understand (Concept explanation)
 * 3 -> Apply (Problem solving)
 * 4 -> Analyze (Scenario-based)
 */
export const calculateNextBTL = (currentBTL, isCorrect, consecutiveCorrectCount) => {
  let nextBTL = currentBTL;

  if (isCorrect) {
    // If student answers 2 questions correctly consecutively → increase BTL by 1
    if (consecutiveCorrectCount >= 1) { // Current correct makes it 2
      nextBTL = Math.min(4, currentBTL + 1);
    }
  } else {
    // If student answers wrong → decrease BTL by 1
    nextBTL = Math.max(1, currentBTL - 1);
  }

  return nextBTL;
};

const CHAPTER_TOPICS = {
  "Intro to DS": [
    "Definition of Data Structure",
    "Types (Linear vs Non-Linear)",
    "Big O notation",
    "Time and Space Complexity",
    "Memory allocation basics",
    "Arrays basics"
  ],
  "Stacks & Queues": [
    "Stack operations (push, pop, peek)",
    "Queue operations (enqueue, dequeue)",
    "LIFO, FIFO",
    "Circular Queue",
    "Applications (recursion, undo, scheduling)"
  ],
  "Linked Lists": [
    "Singly Linked List",
    "Doubly Linked List",
    "Circular Linked List",
    "Insertion / Deletion",
    "Traversal",
    "Memory representation"
  ],
  "Trees": [
    "Binary Tree",
    "BST",
    "AVL",
    "Tree traversals",
    "Height / Depth",
    "Tree properties"
  ],
  "Graphs": [
    "Vertices and Edges",
    "BFS",
    "DFS",
    "Dijkstra",
    "Adjacency Matrix",
    "Adjacency List"
  ],
  "Searching": [
    "Linear Search",
    "Binary Search",
    "Hashing basics",
    "Time complexity comparison"
  ]
};

/**
 * Service to generate adaptive questions from Ollama
 */
export const generateAdaptiveQuestion = async (subject, chapter, testType, currentBTLLevel, count = 1) => {
  const OLLAMA_URL = "http://localhost:11434/api/generate";
  const model = "llama3";

  const topics = CHAPTER_TOPICS[chapter] || ["General " + chapter + " concepts"];

  const prompt = `SYSTEM INSTRUCTION:
You are an AI question generator for a university-level adaptive testing system.

IMPORTANT RULES:
- Generate questions strictly from the given chapter only.
- Do NOT mix topics from other chapters.
- Do NOT generate explanations.
- Return ONLY valid JSON.
- Do NOT add markdown.
- Do NOT add extra text.
- Output must be parsable JSON.

-----------------------------------------------------

Generate questions for:
Subject: ${subject}
Chapter: ${chapter}
Test Type: ${testType}
BTL Level: ${currentBTLLevel}

Valid Topics for this Chapter (STRICTLY use these only):
${topics.map(t => `- ${t}`).join('\n')}

-----------------------------------------------------

QUESTION FORMAT RULES:

If Test Type = MCQ:
Return:
[
 {
   "subject": "${subject}",
   "chapter": "${chapter}",
   "type": "MCQ",
   "btlLevel": ${currentBTLLevel},
   "questionText": "...",
   "options": ["A", "B", "C", "D"],
   "correctAnswer": "A",
   "marks": 5
 }
]
Generate ${testType === 'MCQ' ? count : 0} questions.

If Test Type = Descriptive:
Return:
[
 {
   "subject": "${subject}",
   "chapter": "${chapter}",
   "type": "Descriptive",
   "btlLevel": ${currentBTLLevel},
   "questionText": "...",
   "expectedKeyPoints": ["point1","point2","point3"],
   "marks": 10
 }
]
Generate ${testType === 'Descriptive' ? count : 0} questions.

If Test Type = Coding:
Return:
[
 {
   "subject": "${subject}",
   "chapter": "${chapter}",
   "type": "Coding",
   "btlLevel": ${currentBTLLevel},
   "questionText": "...",
   "constraints": "...",
   "testCases": [
     { "input": "...", "output": "..." }
   ],
   "marks": 20
 }
]
Generate ${testType === 'Coding' ? count : 0} questions.

-----------------------------------------------------

VERY IMPORTANT:
Strict chapter isolation required.
If chapter = "Trees", do NOT generate Graph or Stack questions.
Return ONLY the JSON array.`;

  try {
    const response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: model,
        prompt: prompt,
        stream: false,
        format: "json"
      })
    });

    if (!response.ok) throw new Error(`Ollama error: ${response.statusText}`);

    const data = await response.json();

    try {
      const parsed = JSON.parse(data.response);
      const questions = Array.isArray(parsed) ? parsed : [parsed];

      // If we only needed one (adaptive), return the first one as an object to match old API
      if (count === 1) return questions[0];
      return questions;
    } catch (parseError) {
      console.error("Failed to parse JSON from AI response:", data.response);
      throw new Error("AI returned invalid JSON format");
    }
  } catch (error) {
    console.error("Adaptive AI Service Error:", error);
    throw error;
  }
};

/**
 * Service to generate a personalized study plan from Ollama
 */
export const generateStudyPlan = async (subject, chapter, averageScore, currentBTL) => {
  const FASTAPI_RAG_URL = "http://localhost:8000/generate-remedial-content";

  try {
    const response = await fetch(FASTAPI_RAG_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic_name: chapter
      })
    });

    if (!response.ok) {
       console.warn(`FastAPI RAG error: ${response.statusText}. Falling back to default plan.`);
       return {
          weakAreas: [chapter],
          recommendedPractice: `Focus heavily on understanding the core principles of ${chapter}.`,
          nextGoalBTL: Math.min(4, Math.ceil(currentBTL + 0.5)),
          improvementSteps: ["Review class notes", "Watch relevant tutorials", "Solve 5 basic problems"]
       };
    }

    const data = await response.json();
    
    // The Python RAG returns a markdown block. We must format it to match the expected JSON for the frontend
    return {
      weakAreas: [chapter],
      recommendedPractice: data.remedial_plan,
      nextGoalBTL: Math.min(4, Math.ceil(currentBTL + 0.5)),
      improvementSteps: [
         "Read through the personalized RAG tutorial above", 
         "Review the highlighted prerequisite nodes in the Graph View", 
         `Take a descriptive test on ${chapter} to verify understanding`
      ]
    };
  } catch (error) {
    console.error("AI RAG Study Plan Service Error:", error);
    throw error;
  }
};

/**
 * Legacy service for batch generation (kept for compatibility)
 */
export const generateQuestionsFromAI = async (topic, type, difficulty, numberOfQuestions) => {
  const btlMap = { "easy": 1, "medium": 2, "hard": 3 };
  const btl = btlMap[difficulty] || 2;
  return await generateAdaptiveQuestion("Data Structures", topic, type, btl, numberOfQuestions);
};
