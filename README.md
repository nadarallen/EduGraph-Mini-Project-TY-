<div align="center">

# 🎓 GraphEdu

### AI-Powered Adaptive Learning Platform with Knowledge Graph Intelligence

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://expressjs.com)
[![Python](https://img.shields.io/badge/Python-FastAPI-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://fastapi.tiangolo.com)
[![PyTorch](https://img.shields.io/badge/PyTorch-Geometric-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)](https://pytorch-geometric.readthedocs.io)
[![Neo4j](https://img.shields.io/badge/Neo4j-Graph_DB-008CC1?style=for-the-badge&logo=neo4j&logoColor=white)](https://neo4j.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://mongodb.com)

*GraphEdu is a full-stack, AI-native education platform that predicts student performance using **Graph Neural Networks**, quantifies uncertainty via **Bayesian Deep Learning**, and auto-generates personalized remedial content using a local **RAG pipeline** — all powered by a real-time **Neo4j knowledge graph**.*

</div>

---

## 🎓 Project Context and My Role

GraphEdu (first named EduGraph) is a team third-year college project. This repository is a fork of [RoughBolt/EduGraph-Mini-Project-TY-](https://github.com/RoughBolt/EduGraph-Mini-Project-TY-). The team includes Karthik S, Shloka Karbhajan, Shubham Khilari, RoughBolt and me, and credit for the project belongs to all of us.

**My contribution (Allen Nadar):**

- **Avishkar 2025:** I presented GraphEdu with the team at Avishkar 2025, a university-level research competition. The team's paper on GraphEdu is in the publication process.
- **Bloom's Taxonomy Levels:** I improved how the generated questions are classified and pitched at Bloom's Taxonomy Levels BTL3 and BTL4.
- **Bayesian mastery model:** I improved the Bayesian neural network algorithm that scores each student's topic mastery with an uncertainty estimate (Monte Carlo Dropout over the GCN, in `ml_backend/model/bayesian.py`).

---

## 📋 Table of Contents

- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Overview](#-overview)
- [System Architecture](#-system-architecture)
- [ML Intelligence Pipeline](#-ml-intelligence-pipeline)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [API Reference](#-api-reference)
- [Role-Based Access](#-role-based-access)
- [Technical Highlights](#-technical-highlights)

---

## Screenshots

| Start page | Sign in |
|---|---|
| ![Start page with the line "Learning isn't Linear" over a network of hexagons](docs/screenshots/landing.png) | ![Sign-in page for students, faculty and admins](docs/screenshots/login.png) |

| Subjects | One subject |
|---|---|
| ![Subject selection with four subject cards](docs/screenshots/subjects.png) | ![Data Structures page with mastery, topics done and modules](docs/screenshots/dashboard.png) |

| Knowledge graph | Class report for teachers |
|---|---|
| ![Knowledge graph with topics joined to the ideas they need](docs/screenshots/graph.png) | ![Class report with attempts, average score, score distribution and top performers](docs/screenshots/report.png) |

*The app's own pages with made-up students and scores.*

## How it works

Topics build on each other: trees are hard without recursion, and recursion is hard without functions. GraphEdu stores these links as a graph. When a student does badly in a test, it can show which earlier idea to go back to.

```mermaid
flowchart LR
    T["Teacher"] -->|"six module titles"| API["API<br/>(Express)"]
    API -->|"what comes before what?"| G["Gemini"]
    API --> N[("Neo4j<br/>topic graph")]
    API --> M[("MongoDB<br/>users, tests, results")]
    S["Student"] -->|"takes a test"| API
    API -->|"scores"| ML["ML service<br/>(FastAPI)"]
    ML --> P["Risk per topic,<br/>with uncertainty"]
    S -->|"asks for help"| R["Textbook search<br/>+ LLaMA3"]
    R --> Plan["Study plan"]
```

1. **Build the graph.** A teacher enters the six modules of a subject. Gemini suggests which ideas each one needs. The result is stored in Neo4j.
2. **Prepare questions.** A teacher can let an AI model write questions at Bloom levels 3 (apply) and 4 (analyse), and approves or rejects each one. The student tests in this version still use a built-in question set.
3. **Take a test.** The student answers in the browser. The score is stored in MongoDB, and a topic passed with 60 % or more is marked as done in the graph.
4. **Estimate the risk.** After a test, the API sends the score to the ML service. It puts the score on the graph and runs a graph neural network 20 times, with random parts switched off. The average is the estimate, and the spread shows how sure it is. The result is saved with the test, but the app does not show it yet.
5. **Help.** For a weak topic, the matching textbook passages are found and a local LLaMA3 model turns them into a short study plan.
6. **Look back.** Students see their graph and progress. Teachers see a report for the class and for each student.

| Part | What it does | Code |
|---|---|---|
| Web app | Pages for students, teachers and admins | `frontend/` |
| API | Accounts, graph, questions, tests, reports | `backend/` |
| ML service | Graph network, uncertainty, textbook search | `ml_backend/` |

> **Known limits of this version:** the graph network has no trained weights in the repository, so `/predict` shows how the method works but its numbers are not real predictions yet. The API also sends scores to port 8000, while the ML service starts on 8001, so score prediction fails until one of them is changed.

---

## 🧠 Overview

GraphEdu goes far beyond a traditional quiz platform. It models the *relationships between concepts* using a **knowledge graph**, then runs a **Graph Convolutional Network (GCN)** over that graph to reason about how a student's performance on one topic propagates to related topics.

The platform combines:

- 🕸️ **Graph-Native Data Model** — Prerequisites and topic relationships live in **Neo4j**, not flat tables.
- 🤖 **GCN + Bayesian Inference** — Student mastery predictions with calibrated uncertainty using Monte Carlo Dropout.
- 🔍 **RAG-Powered Remediation** — When a student is flagged at-risk, a local LLaMA3 model retrieves relevant textbook content from a **FAISS vector store** and generates a personalized study plan.
- ✨ **AI-Generated Question Banks** — Faculty upload a syllabus; **Google Gemini 2.5 Flash** generates a prerequisite knowledge graph and questions classified by **Bloom's Taxonomy Level (BTL 3 & 4)**.
- 🖥️ **Interactive Knowledge Graph Visualizer** — Students explore their learning roadmap through a live, physics-simulated force-directed graph (`react-force-graph-2d` + D3).

---

## 🏗️ System Architecture

The platform runs as three cooperating services:

```
┌─────────────────────┐    ┌─────────────────────┐    ┌───────────────────┐
│   React + Vite      │    │  Node.js Express     │    │   MongoDB Atlas   │
│   Frontend (5173)   │◄──►│  REST API (5001)     │◄──►│   (Primary DB)    │
│                     │    │                      │    └───────────────────┘
│  • Student Portal   │    │  • Auth & JWT        │
│  • Faculty Portal   │    │  • AI Question Gen   │    ┌───────────────────┐
│  • Admin Panel      │    │  • Syllabus → Graph  │◄──►│   Neo4j Graph DB  │
│  • Graph Visualizer │    │  • Test Scheduling   │    │  (Knowledge Graph) │
│  • Analytics        │    │  • Reports & BTL     │    └───────────────────┘
└─────────────────────┘    └──────────┬──────────┘
                                      │
                                      ▼
                           ┌─────────────────────┐
                           │  Python FastAPI      │
                           │  ML Service (8001)   │
                           │                      │
                           │  • GCN Inference     │
                           │  • BNN Uncertainty   │
                           │  • RAG Pipeline      │
                           │  • FAISS Retrieval   │
                           └─────────────────────┘
```

![System Architecture Diagram](docs/architecture.png)

> **Two AI Backends**: Google Gemini 2.5 Flash handles fast syllabus-to-graph generation (cloud). Ollama LLaMA3 handles privacy-sensitive remedial content generation (local, on-device).

---

## 🤖 ML Intelligence Pipeline

The core ML system is a novel combination of three techniques rarely seen together in an education product:

![ML Pipeline](docs/ml_pipeline.png)

### 1. 🕸️ Knowledge Graph Construction (Neo4j + Gemini AI)

When a faculty member uploads a syllabus, the system:
1. Sends the 6 module titles to **Google Gemini 2.5 Flash** via a structured prompt.
2. Gemini returns a full prerequisite dependency graph in JSON — including topic descriptions, learning rationale, and hex color codes.
3. The Express backend seeds this graph into **Neo4j** as nodes and directed edges, creating a live `(:Topic)-[:PREREQ_OF]->(:Topic)` graph.

```javascript
// graphGeneratorService.js — Gemini prompt engineering
const prompt = `For each module, identify exactly 3–5 granular prerequisite concepts...
Return ONLY a valid JSON array... Every module must match the schema exactly...`;
const result = await model.generateContent(prompt); // gemini-2.5-flash
```

### 2. 🧠 Graph Convolutional Network (PyTorch Geometric)

The `GraphEDU_GCN` model operates directly on the Neo4j graph topology:

```python
# model/gcn.py
class GraphEDU_GCN(torch.nn.Module):
    def __init__(self, num_node_features, hidden_channels, num_classes):
        self.conv1 = GCNConv(num_node_features, hidden_channels)
        self.conv2 = GCNConv(hidden_channels, hidden_channels)
        self.out   = torch.nn.Linear(hidden_channels, num_classes)

    def forward(self, x, edge_index):
        x = F.relu(self.conv1(x, edge_index))
        x = F.dropout(x, p=0.5, training=True)   # ← kept ON for Bayesian inference
        x = F.relu(self.conv2(x, edge_index))
        return torch.sigmoid(self.out(x))          # → [0, 1] mastery score per topic
```

The student's topic scores are injected as a new **feature column** on the graph nodes, so the GCN can propagate information across the prerequisite graph — a topic you know well boosts mastery scores of dependent topics.

### 3. 📊 Bayesian Uncertainty via Monte Carlo Dropout

Rather than a single deterministic prediction, the system runs **N=20 stochastic forward passes** with dropout active, then computes:

- **Mean prediction** → actual mastery probability  
- **Variance** → epistemic uncertainty (how confident the model is)

```python
# model/bayesian.py — mc_dropout_predict()
model.train()   # Force dropout ON during inference (Bayesian approximation)
for _ in range(num_samples):
    predictions.append(model(x, edge_index).unsqueeze(0))

stacked = torch.cat(predictions, dim=0)  # [20, num_nodes, 1]
mean    = stacked.mean(dim=0)            # predicted mastery
var     = stacked.var(dim=0)             # calibrated uncertainty
```

A student is **flagged for intervention** only when `P(failure) > 0.6 AND uncertainty < 0.2` — ensuring high-confidence at-risk signals only.

### 4. 📚 RAG Pipeline (FAISS + LangChain + Ollama LLaMA3)

When a student is flagged, the RAG engine generates a personalized remedial plan:

```
Topic weakness → FAISS Vector DB (textbook) → Top-2 relevant chunks
                                            → Ollama LLaMA3 prompt
                                            → 3-sentence targeted study plan
```

The knowledge base is embedded using **HuggingFace `all-MiniLM-L6-v2`**, chunked with a Markdown-aware splitter (preserving section headers as metadata), and stored in a **persistent FAISS index** so re-embeddings are skipped on server restart.

---

## ✨ Key Features

### For Students
| Feature | Description |
|---|---|
| 🗺️ **Knowledge Graph Explorer** | Interactive force-directed graph showing topic prerequisites, completion status, and learning paths |
| 🎯 **Adaptive Quizzes** | MCQ, Descriptive, and Coding tests mapped to Bloom's Taxonomy levels (BTL3 & BTL4) |
| 📈 **Performance Analytics** | Score trends, chapter-wise heatmaps, and GCN-predicted mastery probabilities |
| 🧑‍🏫 **AI Remedial Plans** | LLaMA3-generated personalized study plans grounded in actual textbook content |
| 🛣️ **Prerequisite Roadmap** | Visual roadmap of what to learn before attempting a chapter |
| 💻 **In-Browser Coding Tests** | Code submission with test case validation |

### For Faculty
| Feature | Description |
|---|---|
| 🤖 **AI Question Bank Generator** | One click generates 40 BTL3/BTL4 questions for a chapter using Gemini |
| ✅ **Question Review Workflow** | Approve/reject/edit AI-generated questions before publishing |
| 📅 **Test Scheduler** | Schedule tests with start/end times, buffer windows, and duration limits |
| 📊 **Class Reports** | Score distribution, top/bottom performers, per-BTL-level breakdowns |
| 🏗️ **Dynamic Syllabus Graph** | Upload module names → AI generates and seeds the prerequisite knowledge graph |
| 🔒 **Graph Locking** | Lock finalized graphs to prevent unintended edits |

### For Admins
| Feature | Description |
|---|---|
| 👥 **User Management** | Create/manage student and faculty accounts with role-based access |
| 🗂️ **Subject Management** | Create subjects, assign faculty, manage access permissions |
| 📋 **Platform-wide Reporting** | Cross-faculty and cross-subject analytics |

---

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Role |
|---|---|---|
| React | 19 | UI Framework |
| Vite | 7 | Build Tool & Dev Server |
| TailwindCSS | 4 | Utility-first Styling |
| react-force-graph-2d | 1.29 | Physics-simulated Knowledge Graph |
| D3.js | 7 | Data Visualization |
| Framer Motion | 12 | Animations & Transitions |
| GSAP | 3 | Advanced Animations |
| Three.js | 0.182 | 3D Visual Elements |
| React Router | 7 | Client-side Routing |
| Firebase | 12 | Authentication (Google SSO) |

### Backend (Node.js)
| Technology | Version | Role |
|---|---|---|
| Express | 5 | REST API Framework |
| Mongoose | 9 | MongoDB ODM |
| Neo4j Driver | — | Graph Database Client |
| @google/generative-ai | — | Gemini 2.5 Flash Integration |
| bcryptjs | 3 | Password Hashing |
| JWT | — | Stateless Auth Tokens |

### ML Backend (Python)
| Technology | Role |
|---|---|
| FastAPI | High-performance ML API server |
| PyTorch + PyTorch Geometric | GCN architecture and inference |
| LangChain | RAG chain orchestration |
| FAISS | Fast vector similarity search |
| HuggingFace Transformers | `all-MiniLM-L6-v2` sentence embeddings |
| Ollama (LLaMA3) | Local privacy-preserving LLM |

### Databases
| Database | Role |
|---|---|
| MongoDB Atlas | Users, tests, submissions, AI questions, subject metadata |
| Neo4j | Topic nodes, prerequisite edges, knowledge graph topology |

---

## 📁 Project Structure

```
GraphEdu/
├── frontend/                    # React + Vite SPA
│   └── src/
│       ├── pages/
│       │   ├── Dashboard.jsx        # Student home
│       │   ├── Expand.jsx           # Knowledge Graph Visualizer (react-force-graph-2d)
│       │   ├── Analytics.jsx        # Performance analytics
│       │   ├── FacultyDashboard.jsx # Faculty control center
│       │   ├── ReportsDashboard.jsx # BTL-level reports
│       │   ├── Quiz.jsx             # MCQ test interface
│       │   ├── CodingTest.jsx       # In-browser coding test
│       │   ├── Result.jsx           # Post-test analysis
│       │   └── PrerequisiteRoadmap.jsx
│       ├── components/
│       │   ├── auth/ProtectedRoute.jsx
│       │   └── visuals/ModuleSelector.jsx
│       ├── context/ThemeContext.jsx
│       └── data/modules.js          # Static DS module fallback
│
├── backend/                     # Node.js + Express REST API
│   ├── server.js                # Entry point, MongoDB + Neo4j init
│   ├── routes/
│   │   ├── auth.js              # Login, register, JWT
│   │   ├── aiQuestionRoutes.js  # Gemini question generation & approval
│   │   ├── syllabusRoutes.js    # Graph generation + Neo4j seeding
│   │   ├── testRoutes.js        # Test CRUD & scheduling
│   │   ├── reportRoutes.js      # Class & per-student analytics
│   │   ├── compiler.js          # Code execution endpoint
│   │   └── adminRoutes.js
│   ├── models/
│   │   ├── User.js
│   │   ├── AIGeneratedQuestion.js  # BTL-tagged questions
│   │   ├── Test.js
│   │   ├── Submission.js
│   │   └── SubjectGraph.js      # Graph JSON + lock state
│   └── services/
│       ├── graphGeneratorService.js  # Gemini → JSON graph
│       ├── dynamicSeeder.js          # JSON → Neo4j nodes/edges
│       └── aiQuestionService.js      # Question generation logic
│
└── ml_backend/                  # Python FastAPI ML Service
    ├── main.py                  # FastAPI app, /predict & /generate-remedial-content
    ├── model/
    │   ├── gcn.py               # GraphEDU_GCN (2-layer GCN with sigmoid output)
    │   └── bayesian.py          # MC Dropout inference (N=20 samples)
    ├── rag/
    │   ├── vector_store.py      # FAISS init, HuggingFace embeddings, persistence
    │   └── generator.py         # LangChain RAG chain → Ollama LLaMA3
    ├── data/
    │   └── data_structures_textbook.md  # Knowledge base for RAG
    └── faiss_db/                # Persisted FAISS index (auto-generated on first run)
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18
- Python ≥ 3.10
- MongoDB (local or Atlas URI)
- Neo4j (local or AuraDB)
- [Ollama](https://ollama.ai) with `llama3` model (`ollama pull llama3`)
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/nadarallen/EduGraph-Mini-Project-TY-.git
cd EduGraph-Mini-Project-TY-
```

### 2. Backend Setup (Node.js API)

```bash
cd backend
cp .env.example .env
# Fill in: MONGO_URI, NEO4J_URI, NEO4J_USER, NEO4J_PASS, GEMINI_API_KEY, JWT_SECRET

npm install
node server.js        # Starts on port 5001
```

### 3. Frontend Setup (React)

```bash
cd frontend
npm install
npm run dev           # Starts on port 5173
```

### 4. ML Backend Setup (Python)

```bash
cd ml_backend
python -m venv venv && source venv/bin/activate

pip install fastapi uvicorn torch torch-geometric \
            langchain langchain-ollama langchain-community \
            langchain-huggingface faiss-cpu sentence-transformers

python main.py        # Starts on port 8001
```

> **Note:** On first run, the FAISS vector store is automatically built by embedding `data/data_structures_textbook.md`. Subsequent starts load the index from disk instantly.

### 5. Run Frontend + Backend Together (from root)

```bash
npm install           # Installs concurrently
npm run dev           # Starts both backend (5001) and frontend (5173) concurrently
```

---

## 📡 API Reference

### ML Service (FastAPI — port 8001)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health check; confirms graph data is loaded |
| `POST` | `/predict` | GCN + BNN inference — returns mastery % + uncertainty per topic |
| `POST` | `/generate-remedial-content` | RAG pipeline — returns personalized study plan for a weak topic |

**`POST /predict` Request:**
```json
{
  "student_id": "student_abc123",
  "topic_scores": {
    "ds-arrays": 0.85,
    "ds-linked-list": 0.40,
    "ds-trees": 0.20
  }
}
```

**`POST /predict` Response:**
```json
{
  "student_id": "student_abc123",
  "predictions": [
    {
      "topicId": "ds-trees",
      "name": "Binary Trees",
      "probability_of_failure": 0.7832,
      "uncertainty": 0.0941,
      "flagged_for_intervention": true
    }
  ]
}
```

### Express API (Node.js — port 5001)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate and receive JWT |
| `POST` | `/api/syllabus/generate-graph` | Faculty: 6 modules → AI generates + seeds Neo4j graph |
| `GET` | `/api/syllabus/graph-data` | Fetch current knowledge graph from Neo4j |
| `PUT` | `/api/syllabus/lock-graph/:subjectId` | Lock a finalized graph from edits |
| `POST` | `/api/ai/faculty-generate-bank` | Generate 40 BTL3/BTL4 questions for a chapter |
| `PUT` | `/api/ai/questions/:id/status` | Approve or reject an AI-generated question |
| `POST` | `/api/tests/create` | Create a new test for a chapter |
| `PUT` | `/api/tests/:id/schedule` | Schedule a test with start/end times |
| `GET` | `/api/reports/class/:testId` | Class-wide analytics + score distribution |
| `GET` | `/api/reports/student/:testId/:studentId` | Per-student BTL-level breakdown |

---

## 🔐 Role-Based Access

The platform enforces three distinct roles with `ProtectedRoute` guards on the frontend and JWT middleware on the backend:

| Role | Access |
|---|---|
| **Student** | Dashboard, Quizzes (MCQ/Descriptive/Coding), Analytics, Knowledge Graph Explorer, Prerequisite Roadmap, My Tests, Results |
| **Faculty** | Faculty Dashboard, AI Question Bank Generator, Question Review Workflow, Test Scheduler, Class Reports, Syllabus Graph Manager |
| **Admin** | Admin Dashboard, User Management, Subject & Faculty Management, Platform-wide Reporting |

---

## 🔬 Technical Highlights

| Highlight | Detail |
|---|---|
| 🔒 **Privacy-first AI** | Remedial plan generation runs entirely on-device via Ollama — no student data leaves the local network |
| 🕸️ **Graph-propagated signals** | Unlike systems that treat topics independently, the GCN propagates performance signals across the prerequisite graph — weak foundational topics are detected even if not directly tested |
| 📊 **Calibrated uncertainty** | MC Dropout ensures the system only flags students with *high-confidence* risk signals — preventing false alarm fatigue for faculty |
| 🔒 **Idempotent graph seeding** | Syllabus graphs are locked after generation, preserving student progress data integrity and preventing accidental re-seeding |
| ⚡ **Dual vector DB strategy** | FAISS for fast local embedding retrieval; Neo4j for relational graph traversal — each used for what it does best |
| 🤖 **Dual AI providers** | Gemini 2.5 Flash for cloud-speed syllabus parsing; LLaMA3 (local) for sensitive, on-device remedial content |

---

<div align="center">

Built with ❤️ as a Mini Project in AI-powered Education Technology

</div>
