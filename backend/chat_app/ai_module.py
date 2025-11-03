import os
from google import genai
from google.genai import types
from google.genai.errors import APIError

# Initialize the Gemini Client
# The API key is expected to be set as an environment variable: GEMINI_API_KEY
try:
    client = genai.Client()
except Exception as e:
    print(f"Error initializing Gemini Client: {e}")
    client = None

GEMINI_MODEL = 'gemini-2.5-flash'
EMBEDDING_MODEL = 'text-embedding-004'

def generate_embedding(text: str) -> list[float] | None:
    """Generates a vector embedding for the given text."""
    if not client:
        return None
    try:
        response = client.models.embed_content(
            model=EMBEDDING_MODEL,
            content=text,
            task_type="RETRIEVAL_DOCUMENT" # Use RETRIEVAL_DOCUMENT for indexing summaries
        )
        return response['embedding']
    except APIError as e:
        print(f"Gemini API Error during embedding: {e}")
        return None
    except Exception as e:
        print(f"An unexpected error occurred during embedding: {e}")
        return None

def get_ai_response(conversation_history: list[dict]) -> str:
    """
    Gets a real-time response from the LLM based on conversation history.
    The history is expected to be a list of dicts: [{'role': 'user'/'model', 'parts': [{'text': '...'}]}]
    """
    if not client:
        return "AI service is currently unavailable."

    # Convert the Django message format to the Gemini Chat format
    gemini_history = []
    for message in conversation_history:
        role = 'user' if message['sender'] == 'user' else 'model'
        gemini_history.append(types.Content(role=role, parts=[types.Part.from_text(message['content'])]))

    try:
        chat = client.chats.create(model=GEMINI_MODEL)
        # Send the entire history to maintain context
        response = chat.send_message(gemini_history)
        return response.text
    except APIError as e:
        print(f"Gemini API Error during chat: {e}")
        return f"An error occurred with the AI: {e}"
    except Exception as e:
        print(f"An unexpected error occurred during chat: {e}")
        return "An unexpected error occurred."

def summarize_conversation(conversation_text: str) -> str:
    """Generates a summary for a completed conversation."""
    if not client:
        return "AI service is currently unavailable for summarization."

    prompt = (
        "Please provide a concise, professional summary of the following conversation. "
        "The summary should capture the main topic, key decisions, and any action items. "
        "Conversation:\n\n"
        f"{conversation_text}"
    )

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt
        )
        return response.text
    except APIError as e:
        print(f"Gemini API Error during summarization: {e}")
        return f"An error occurred with the AI: {e}"
    except Exception as e:
        print(f"An unexpected error occurred during summarization: {e}")
        return "An unexpected error occurred."

def query_past_conversations(query: str, relevant_summaries: list[dict]) -> str:
    """
    Answers a user query based on a list of relevant conversation summaries.
    relevant_summaries is a list of dicts: [{'title': '...', 'summary': '...', 'messages': '...'}]
    """
    if not client:
        return "AI service is currently unavailable for querying past conversations."

    context = "\n\n--- RELEVANT CONVERSATIONS ---\n\n"
    for i, conv in enumerate(relevant_summaries):
        context += f"Conversation {i+1} (Title: {conv['title']}):\n"
        context += f"Summary: {conv['summary']}\n"
        context += f"Full Transcript: {conv['messages']}\n\n"

    prompt = (
        "You are an intelligent conversation intelligence system. "
        "Based ONLY on the provided RELEVANT CONVERSATIONS below, answer the user's query. "
        "If the information is not available in the context, state that clearly. "
        f"User Query: {query}\n\n"
        f"{context}"
    )

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt
        )
        return response.text
    except APIError as e:
        print(f"Gemini API Error during query: {e}")
        return f"An error occurred with the AI: {e}"
    except Exception as e:
        print(f"An unexpected error occurred during query: {e}")
        return "An unexpected error occurred."

# Example usage (for testing purposes, not run in production)
if __name__ == '__main__':
    # This part requires GEMINI_API_KEY to be set in the environment
    # and is for local testing only.
    print("AI Module loaded. Client initialized.")
    # Test embedding
    # embedding = generate_embedding("Test sentence for embedding.")
    # print(f"Embedding length: {len(embedding) if embedding else 'N/A'}")
    
    # Test chat
    # history = [{'sender': 'user', 'content': 'Hello, who are you?'}]
    # response = get_ai_response(history)
    # print(f"AI Response: {response}")
    
    # Test summarization
    # conv_text = "User: I need to plan a trip to Japan. AI: That sounds fun! When are you thinking of going? User: Next spring. AI: Great, I'll look up some cherry blossom viewing spots."
    # summary = summarize_conversation(conv_text)
    # print(f"Summary: {summary}")
    
    # Test query
    # summaries = [{'title': 'Japan Trip Planning', 'summary': 'Planned a trip to Japan for next spring, focusing on cherry blossom viewing.', 'messages': conv_text}]
    # query_response = query_past_conversations("What did I decide about my Japan trip?", summaries)
    # print(f"Query Response: {query_response}")
