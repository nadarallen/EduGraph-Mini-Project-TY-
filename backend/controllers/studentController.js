import User from "../models/User.js";
import { getNeoSession } from "../config/neo4jDriver.js";
import { getStudentSubmissions } from "./submissionController.js";

const FALLBACK_PROGRESS = [
  {
    moduleId: "ds-intro",
    moduleName: "01. Intro to DS",
    isCompleted: false,
    prerequisites: [
      { id: "p1", title: "Basic Programming", description: "Control flow (if/else), loops, and syntax.", isCompleted: false },
      { id: "p2", title: "Data Types", description: "Primitives: int, float, char, boolean.", isCompleted: false },
      { id: "p3", title: "Arrays", description: "Contiguous memory allocation and indexing.", isCompleted: false },
      { id: "p4", title: "Loops", description: "Iterative logic construction.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-stacks",
    moduleName: "02. Stacks & Queues",
    isCompleted: false,
    prerequisites: [
      { id: "p1", title: "Basic Programming", description: "Control flow (if/else), loops, and syntax.", isCompleted: false },
      { id: "p3", title: "Arrays", description: "Used for static implementation.", isCompleted: false },
      { id: "p5", title: "Functions", description: "Push, Pop and Peek operations.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-linked",
    moduleName: "03. Linked Lists",
    isCompleted: false,
    prerequisites: [
      { id: "p8", title: "Pointers", description: "Memory addressing and dereferencing.", isCompleted: false },
      { id: "p9", title: "Dynamic Memory", description: "Heap allocation (malloc/new).", isCompleted: false },
      { id: "p10", title: "Structs", description: "Creating custom data types.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-trees",
    moduleName: "04. Trees",
    isCompleted: false,
    prerequisites: [
      { id: "p12", title: "Linked Lists", description: "Tree nodes are linked list nodes with multiple pointers.", isCompleted: false },
      { id: "p13", title: "Recursion", description: "Primary method for tree traversal.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-graphs",
    moduleName: "05. Graphs",
    isCompleted: false,
    prerequisites: [
      { id: "p16", title: "Tree Traversal", description: "Generalization of tree algorithms.", isCompleted: false },
      { id: "p17", title: "Queue & Stack", description: "BFS/DFS data structures.", isCompleted: false }
    ]
  },
  {
    moduleId: "ds-search",
    moduleName: "06. Searching",
    isCompleted: false,
    prerequisites: [
      { id: "p3", title: "Arrays", description: "The dataset structure.", isCompleted: false },
      { id: "p21", title: "Algorithms", description: "Step-by-step logic execution.", isCompleted: false }
    ]
  }
];

export const getAllStudents = async (req, res) => {
  try {
    const students = await User.find({ role: "student" }).select("-password").lean();
    res.json(students);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching students" });
  }
};

export const getCompletedTopics = async (req, res) => {
  const { studentId } = req.params;
  const neoSession = getNeoSession();

  if (!neoSession) {
    return res.json([]);
  }

  try {
    const result = await neoSession.run(
      `
            MATCH (s:Student {studentId: $studentId})-[:COMPLETED]->(t:Topic)
            RETURN t.topicId as topicId
            `,
      { studentId }
    );

    const completedIds = result.records.map(record => record.get('topicId'));
    res.json(completedIds);
  } catch (error) {
    console.error("Neo4j completed topics error:", error);
    res.status(500).json({ error: "Failed to fetch completed topics" });
  }
};

export const getDetailedProgress = async (req, res) => {
  const { studentId } = req.params;
  const neoSession = getNeoSession();

  if (!neoSession) {
    console.warn("Neo4j not connected - using fallback progress data");
    return res.json(FALLBACK_PROGRESS);
  }

  try {
    const result = await neoSession.run(
      `
      MATCH (t:Topic)
      WHERE t.type = 'module' OR t.topicId STARTS WITH 'ds-'
      OPTIONAL MATCH (s:Student {studentId: $studentId})-[:COMPLETED]->(t)
      WITH t, s IS NOT NULL AS isCompleted, $studentId AS sid
      
      OPTIONAL MATCH (p:Topic)-[:PRECEDES]->(t)
      OPTIONAL MATCH (s2:Student {studentId: sid})-[:COMPLETED]->(p)
      
      WITH t, isCompleted, p, s2 IS NOT NULL AS prereqCompleted
      ORDER BY t.topicId, p.topicId
      
      RETURN t.topicId AS moduleId, 
             t.name AS moduleName, 
             isCompleted,
             collect(DISTINCT CASE WHEN p IS NOT NULL THEN {
                 id: p.topicId,
                 title: p.name,
                 description: p.description,
                 isCompleted: prereqCompleted
             } END) AS prerequisites
      `,
      { studentId: studentId.toString() }
    );

    if (result.records.length === 0) {
      console.log("No records found in Neo4j - using fallback progress data");
      return res.json(FALLBACK_PROGRESS);
    }

    const data = result.records.map(r => ({
      moduleId: r.get('moduleId'),
      moduleName: r.get('moduleName'),
      isCompleted: r.get('isCompleted'),
      prerequisites: r.get('prerequisites').filter(p => p !== null)
    }));

    res.json(data);
  } catch (error) {
    console.error("Detailed progress error:", error);
    res.json(FALLBACK_PROGRESS);
  }
};

export { getStudentSubmissions };
