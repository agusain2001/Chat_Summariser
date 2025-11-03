import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from .models import Conversation

def perform_semantic_search(query_embedding: list[float], top_n: int = 5) -> list[Conversation]:
    """
    Performs an in-memory semantic search across all ended conversations.
    
    NOTE: This is an in-memory implementation for demonstration purposes. 
    For production, a dedicated vector database (like pgvector, Pinecone, etc.) 
    should be used for performance and scalability.
    """
    if not query_embedding:
        return []

    # 1. Retrieve all ended conversations with embeddings
    conversations = Conversation.objects.filter(status='ended', summary_embedding__isnull=False)
    
    if not conversations:
        return []

    # 2. Prepare data for similarity calculation
    query_vector = np.array(query_embedding).reshape(1, -1)
    
    # Extract embeddings and map them back to conversation objects
    embedding_map = {
        conv.id: np.array(conv.summary_embedding) 
        for conv in conversations
    }
    
    conv_ids = list(embedding_map.keys())
    embeddings = np.array(list(embedding_map.values()))

    # 3. Calculate cosine similarity
    # Handle case where embeddings array might be empty or incorrectly shaped
    if embeddings.ndim != 2 or embeddings.shape[0] == 0:
        return []
        
    similarities = cosine_similarity(query_vector, embeddings)[0]

    # 4. Rank and select top N results
    ranked_indices = np.argsort(similarities)[::-1]
    top_indices = ranked_indices[:top_n]
    
    # Retrieve the actual Conversation objects based on the ranked IDs
    top_conv_ids = [conv_ids[i] for i in top_indices]
    
    # Maintain the order of relevance
    ranked_conversations = []
    conv_dict = {conv.id: conv for conv in conversations}
    for conv_id in top_conv_ids:
        if conv_id in conv_dict:
            ranked_conversations.append(conv_dict[conv_id])
            
    return ranked_conversations
