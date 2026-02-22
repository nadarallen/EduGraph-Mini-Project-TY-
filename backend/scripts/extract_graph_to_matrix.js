import fs from "fs";
import { getDriver } from "../config/neo4jDriver.js";

async function extractGraph() {
  const driver = getDriver();
  if (!driver) {
    console.error("No Neo4j driver available.");
    return;
  }
  
  const session = driver.session({ database: "neo4j" });

  try {
    console.log("Fetching nodes from Neo4j...");
    // 1. Fetch all unique topics
    const nodeResult = await session.run(`
      MATCH (t:Topic)
      RETURN t.topicId AS id, t.name AS name, t.type AS type
      ORDER BY t.topicId
    `);

    const nodes = [];
    const nodeToIndex = {};
    
    nodeResult.records.forEach((record, index) => {
      const id = record.get("id");
      nodeToIndex[id] = index;
      nodes.push({
        index,
        id,
        name: record.get("name"),
        type: record.get("type")
      });
    });

    console.log(`Found ${nodes.length} nodes.`);

    console.log("Fetching relationships from Neo4j...");
    // 2. Fetch all PRECEDES relationships
    const relResult = await session.run(`
      MATCH (a:Topic)-[:PRECEDES]->(b:Topic)
      RETURN a.topicId AS source, b.topicId AS target
    `);

    const edgeIndex = [[], []]; // PyTorch Geometric format: [source_nodes, target_nodes]
    const edgesList = [];

    relResult.records.forEach(record => {
      const sourceId = record.get("source");
      const targetId = record.get("target");

      if (nodeToIndex[sourceId] !== undefined && nodeToIndex[targetId] !== undefined) {
        const u = nodeToIndex[sourceId];
        const v = nodeToIndex[targetId];
        
        edgeIndex[0].push(u);
        edgeIndex[1].push(v);
        edgesList.push({ source: u, target: v, sourceId, targetId });
      }
    });

    console.log(`Found ${edgesList.length} edges.`);

    // 3. Generate Dummy Node Features (One-hot encode the type)
    // Types might be 'module', 'topic', 'concept'
    const uniqueTypes = [...new Set(nodes.map(n => n.type))];
    const nodeFeatures = nodes.map(node => {
      const featureVector = Array(uniqueTypes.length).fill(0);
      const typeIndex = uniqueTypes.indexOf(node.type);
      if (typeIndex !== -1) featureVector[typeIndex] = 1.0;
      
      // Add a dummy complexity feature (randomized for now, normally based on historical failure rate)
      featureVector.push(Math.random());
      
      return featureVector;
    });

    // 4. Save to disk
    const outputDir = "./ml_data";
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir);
    }

    fs.writeFileSync(`${outputDir}/nodes.json`, JSON.stringify(nodes, null, 2));
    fs.writeFileSync(`${outputDir}/edge_index.json`, JSON.stringify(edgeIndex));
    fs.writeFileSync(`${outputDir}/node_features.json`, JSON.stringify(nodeFeatures));
    fs.writeFileSync(`${outputDir}/edges_readable.json`, JSON.stringify(edgesList, null, 2));

    console.log("Graph extracted successfully to ./ml_data/");

  } catch (error) {
    console.error("Extraction failed:", error);
  } finally {
    await session.close();
    process.exit(0);
  }
}

extractGraph();
