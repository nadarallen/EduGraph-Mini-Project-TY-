import torch
import torch.nn.functional as F
from torch_geometric.nn import GCNConv

class GraphEDU_GCN(torch.nn.Module):
    def __init__(self, num_node_features: int, hidden_channels: int, num_classes: int):
        super(GraphEDU_GCN, self).__init__()
        self.conv1 = GCNConv(num_node_features, hidden_channels)
        self.conv2 = GCNConv(hidden_channels, hidden_channels)
        self.out = torch.nn.Linear(hidden_channels, num_classes)

    def forward(self, x, edge_index):
        # First Graph Convolutional Layer
        x = self.conv1(x, edge_index)
        x = F.relu(x)
        # Dropout (enabled during train AND inference for BNN Monte Carlo sampling)
        x = F.dropout(x, p=0.5, training=True) 
        
        # Second Graph Convolutional Layer
        x = self.conv2(x, edge_index)
        x = F.relu(x)
        x = F.dropout(x, p=0.5, training=True)
        
        # Final linear prediction
        x = self.out(x)
        
        # Sigmoid to normalize outputs to [0, 1] probability (representing Mastery)
        x = torch.sigmoid(x)
        
        return x
