import os
import json
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Dict, List, Any
import uvicorn
import torch
from fastapi.middleware.cors import CORSMiddleware
from model.gcn import GraphEDU_GCN
from model.bayesian import mc_dropout_predict
from rag.generator import generate_remedial_plan

app = FastAPI(title="GraphEDU ML Backend (GCN + BNN + RAG)", version="1.0.0")

# Add CORS Middleware to allow requests from the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Load graph data statically for now (extracted from Neo4j)
try:
    with open("../backend/ml_data/nodes.json", "r") as f:
        nodes = json.load(f)
    with open("../backend/ml_data/edge_index.json", "r") as f:
        edge_index_data = json.load(f)
    with open("../backend/ml_data/node_features.json", "r") as f:
        node_features_data = json.load(f)

    # Convert to PyTorch tensors
    edge_index = torch.tensor(edge_index_data, dtype=torch.long)
    base_x = torch.tensor(node_features_data, dtype=torch.float)
    
except Exception as e:
    print(f"Warning: Could not load graph data. Make sure to run the extraction script. Error: {e}")
    edge_index = None
    base_x = None
    nodes = []

class InferenceRequest(BaseModel):
    student_id: str
    topic_scores: Dict[str, float]  # e.g. {"ds-intro": 0.8, "ds-arrays": 0.4}

class RemedialRequest(BaseModel):
    topic_name: str

@app.get("/health")
def health_check():
    return {"status": "ok", "graph_loaded": edge_index is not None}

@app.post("/generate-remedial-content")
def generate_remedial_content(req: RemedialRequest):
    try:
        plan = generate_remedial_plan(req.topic_name)
        return {"topic": req.topic_name, "remedial_plan": plan}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict")
def predict_performance(req: InferenceRequest):
    if base_x is None or edge_index is None:
        raise HTTPException(status_code=500, detail="Graph data not loaded.")

    # 1. Update node features with the student's current scores
    # Copy the base features so we don't permanently modify the global graph
    student_x = base_x.clone()
    
    # Map topic IDs to their indices
    topic_to_idx = {node["id"]: node["index"] for node in nodes}
    
    # Append the student score as a new feature column
    score_feature = torch.zeros((student_x.shape[0], 1), dtype=torch.float)
    for topic_id, score in req.topic_scores.items():
        if topic_id in topic_to_idx:
            idx = topic_to_idx[topic_id]
            score_feature[idx, 0] = score
            
    student_x = torch.cat([student_x, score_feature], dim=1)
    
    # Initialize a new model for this inference pass (or use a global one if input dimensions match)
    num_node_features = student_x.shape[1]
    model = GraphEDU_GCN(num_node_features=num_node_features, hidden_channels=16, num_classes=1)
    
    # In a real scenario, you would load pre-trained weights here
    # model.load_state_dict(torch.load("model_weights.pth"))
    
    # 2. Run BNN Inference (MC Dropout)
    mean_preds, var_preds = mc_dropout_predict(model, student_x, edge_index, num_samples=20)
    
    # 3. Format results
    predictions = []
    for node in nodes:
        idx = node["index"]
        prob_mastery = mean_preds[idx].item()
        prob_failure = 1.0 - prob_mastery
        uncertainty = var_preds[idx].item()
        
        predictions.append({
            "topicId": node["id"],
            "name": node["name"],
            "probability_of_failure": round(prob_failure, 4),
            "uncertainty": round(uncertainty, 4),
            "flagged_for_intervention": prob_failure > 0.6 and uncertainty < 0.2
        })
        
    # Sort by highest risk of failure
    predictions.sort(key=lambda item: item["probability_of_failure"], reverse=True)
        
    return {
        "student_id": req.student_id,
        "predictions": predictions
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
