import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: './backend/.env' });

const uri = process.env.NEO4J_URI || 'neo4j://localhost:7687';
const user = process.env.NEO4J_USER || 'neo4j';
const password = process.env.NEO4J_PASSWORD || 'hrutu2005';

const dsModules = [
    {
        id: "ds-intro",
        title: "Intro to DS",
        prerequisites: [
            { id: "p1", title: "Basic Programming", description: "Control flow (if/else), loops, and syntax." },
            { id: "p2", title: "Data Types", description: "Primitives: int, float, char, boolean." },
            { id: "p3", title: "Arrays", description: "Contiguous memory allocation and indexing." },
            { id: "p4", title: "Loops", description: "Iterative logic construction." }
        ]
    },
    {
        id: "ds-stacks",
        title: "Stacks & Queues",
        prerequisites: [
            { id: "p1", title: "Basic Programming", description: "Control flow (if/else), loops, and syntax." },
            { id: "p3", title: "Arrays", description: "Used for static implementation of stacks." },
            { id: "p5", title: "Functions", description: "Modularizing Push, Pop, and Peek operations." },
            { id: "p6", title: "Expressions", description: "Infix, Prefix, Postfix conversion logic." },
            { id: "p7", title: "ADT", description: "Abstract Data Types concept." }
        ]
    },
    {
        id: "ds-linked",
        title: "Linked Lists",
        prerequisites: [
            { id: "p1", title: "Basic Programming", description: "Control flow (if/else), loops, and syntax." },
            { id: "p8", title: "Pointers", description: "Memory addressing and dereferencing." },
            { id: "p9", title: "Dynamic Memory", description: "Heap allocation (malloc/new)." },
            { id: "p10", title: "Structs", description: "Creating custom data types for Nodes." },
            { id: "p11", title: "Memory Layout", description: "Understanding non-contiguous memory." }
        ]
    },
    {
        id: "ds-trees",
        title: "Trees",
        prerequisites: [
            { id: "p12", title: "Linked Lists", description: "Tree nodes are essentially linked list nodes with multiple pointers." },
            { id: "p13", title: "Recursion", description: "The primary method for traversing trees." },
            { id: "p14", title: "Stack", description: "Used for iterative traversals (DFS)." },
            { id: "p15", title: "Binary Search", description: "The logic behind BST efficiency." }
        ]
    },
    {
        id: "ds-graphs",
        title: "Graphs",
        prerequisites: [
            { id: "p16", title: "Tree Traversal", description: "Graph traversal is a generalization of tree traversal." },
            { id: "p17", title: "Queue & Stack", description: "BFS uses Queue, DFS uses Stack." },
            { id: "p18", title: "Matrices", description: "Adjacency Matrix representation." },
            { id: "p13", title: "Recursion", description: "Deep traversal logic." }
        ]
    },
    {
        id: "ds-search",
        title: "Searching",
        prerequisites: [
            { id: "p3", title: "Arrays", description: "The dataset structure." },
            { id: "p21", title: "Algorithms", description: "Step-by-step logic execution." },
            { id: "p19", title: "Math (Modulo)", description: "Key for Hash Function design." },
            { id: "p20", title: "Logic", description: "Optimizing for edge cases." }
        ]
    }
];

async function seed() {
    const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
    const session = driver.session({ database: "neo4j" });

    try {
        console.log('Cleaning existing data...');
        await session.run('MATCH (n) DETACH DELETE n');

        console.log('Seeding topics and relationships...');
        for (const module of dsModules) {
            // Create Main Module Node
            await session.run(
                'MERGE (t:Topic {topicId: $id}) SET t.name = $title, t.type = "module"',
                { id: module.id, title: module.title }
            );

            for (const pre of module.prerequisites) {
                // Create Prerequisite Node
                await session.run(
                    'MERGE (p:Topic {topicId: $id}) SET p.name = $title, p.type = "prerequisite", p.description = $desc',
                    { id: pre.id, title: pre.title, desc: pre.description }
                );

                // Create Relationship
                await session.run(
                    `
          MATCH (p:Topic {topicId: $preId})
          MATCH (t:Topic {topicId: $moduleId})
          MERGE (p)-[:PRECEDES]->(t)
          `,
                    { preId: pre.id, moduleId: module.id }
                );
            }
        }

        console.log('✅ Seeding successful!');
    } catch (error) {
        console.error('❌ Seeding failed:', error);
    } finally {
        await session.close();
        await driver.close();
    }
}

seed();
