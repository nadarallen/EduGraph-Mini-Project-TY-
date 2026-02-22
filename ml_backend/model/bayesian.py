import torch

def mc_dropout_predict(model, x, edge_index, num_samples=20):
    """
    Monte Carlo Dropout inference for estimating Aleatoric/Epistemic uncertainty.
    Instead of relying on a single deterministic forward pass, we run the model
    multiple times with dropout enabled to simulate an ensemble of models.
    """
    model.train()  # Force dropout to remain active even during evaluation
    
    predictions = []
    
    with torch.no_grad():
        for _ in range(num_samples):
            # Forward pass
            out = model(x, edge_index)
            # Store prediction
            predictions.append(out.unsqueeze(0))
            
    # Stack all sample predictions into a single tensor
    # Shape: [num_samples, num_nodes, num_classes]
    stacked_preds = torch.cat(predictions, dim=0)
    
    # Calculate Mean (The actual prediction)
    mean_preds = stacked_preds.mean(dim=0)
    
    # Calculate Variance (The uncertainty / confidence metric)
    var_preds = stacked_preds.var(dim=0)
    
    return mean_preds, var_preds
