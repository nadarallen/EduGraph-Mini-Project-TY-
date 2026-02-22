// server.js
const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();
const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // Important: parses JSON body

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected ✅"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Routes
app.use("/api/auth", require("./routes/auth"));
// Add more routes if you have, e.g., modules route
// app.use("/api/modules", require("./routes/modules"));

// Test Route
app.get("/test", (req, res) => res.json({ message: "Server is working!" }));

// Start Server
const PORT = process.env.PORT || 8000;
// ===== Neo4j Setup =====
const neo4j = require("neo4j-driver");

// Create Neo4j driver & session
const driver = neo4j.driver(
  process.env.NEO4J_URI || 'neo4j://127.0.0.1:7687',      // Neo4j URI
  neo4j.auth.basic(
    process.env.NEO4J_USER || 'neo4j',                   // Neo4j username
    process.env.NEO4J_PASSWORD || 'hrutu2005'            // Neo4j password
  )
);
const neoSession = driver.session();

// ===== Neo4j Endpoint for Dashboard =====
app.get("/api/course/:courseId/score/:studentId", async (req, res) => {
  const { courseId, studentId } = req.params;

  try {
    const result = await neoSession.run(
      `
      MATCH (c:Course {courseId: $courseId})-[:HAS_TOPIC]->(t:Topic)
      WITH count(t) AS totalTopics
      MATCH (s:Student {studentId: $studentId})-[:COMPLETED]->(ct:Topic)
      RETURN totalTopics, count(ct) AS completedTopics,
             (count(ct) * 100.0 / totalTopics) AS graphScore
      `,
      { courseId, studentId }
    );

    if (result.records.length === 0) {
      return res.json({ totalTopics: 0, completedTopics: 0, graphScore: 0 });
    }

    const record = result.records[0].toObject();
    res.json(record);

  } catch (error) {
    console.error("Neo4j query error:", error);
    res.status(500).json({ error: "Neo4j query failed" });
  }
});

app.listen(PORT, () => console.log(`🔥 Server running on port ${PORT}`));
