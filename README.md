# AI Chat Summariser and Intelligence Portal

This project implements a full-stack chat application with real-time AI interaction, conversation summarization, and an intelligence dashboard featuring semantic search, as required by the assignment.

## Features Implemented

### Core Requirements
1.  **Full-Stack Application:** Built with **Django (Python)** for the backend API and **ReactJS (TypeScript)** for the frontend.
2.  **Database:** Uses **PostgreSQL** for persistent storage of conversations and messages.
3.  **AI Integration:** Uses the **Google Gemini API** (`gemini-2.5-flash` model) for real-time chat and summarization.
4.  **Real-time Chat:** Users can start new conversations and receive AI responses instantly.
5.  **Conversation Summarization:** Conversations can be explicitly ended, triggering an AI-powered summary generation.
6.  **Intelligence Dashboard:** A dedicated page for querying past conversations.

### Bonus Points
1.  **Semantic Search:** Implemented using **Gemini Embeddings** (`text-embedding-004`) and an in-memory **Cosine Similarity** search on the conversation summaries. This allows for querying based on meaning, not just keywords.
2.  **Export Functionality:** Conversations on the Dashboard can be exported to **PDF**, **JSON**, and **Markdown** formats.
3.  **Dark Mode:** The frontend includes a toggle for a persistent Dark Mode theme using Tailwind CSS.

## Project Structure

The project follows a standard monorepo structure for a full-stack application:

```
chat_summariser/
├── backend/
│   ├── backend/          # Django project settings
│   ├── chat_app/         # Django app for chat logic
│   │   ├── ai_module.py  # Gemini API integration (Chat, Summarize, Embed)
│   │   ├── models.py     # Conversation and Message models (with embedding field)
│   │   ├── serializers.py# DRF serializers
│   │   ├── views.py      # DRF ViewSets (CRUD, send_message, end_conversation, query_chats)
│   │   ├── semantic_search.py # In-memory semantic search logic
│   │   └── ...
│   ├── manage.py
│   └── venv/
├── frontend/
│   ├── src/
│   │   ├── components/   # React components (ChatInterface, Dashboard, Intelligence)
│   │   ├── App.tsx       # Main application with routing and dark mode
│   │   └── index.css     # Tailwind CSS setup
│   ├── package.json
│   └── ...
└── README.md
```

## Setup and Installation

### Prerequisites
*   Python 3.11+
*   Node.js 20+
*   PostgreSQL
*   A **Gemini API Key**

### 1. Backend Setup (Django)

1.  **Navigate to the project root:**
    ```bash
    cd chat_summariser
    ```

2.  **Activate Virtual Environment and Install Dependencies:**
    ```bash
    source venv/bin/activate
    pip install -r requirements.txt # (Assuming a requirements.txt is generated/present)
    # The required packages are: django djangorestframework google-genai psycopg2-binary django-cors-headers numpy scikit-learn
    ```

3.  **PostgreSQL Setup:**
    Ensure PostgreSQL is running and the `postgres` user has the password `mysecretpassword`.
    ```bash
    # Example command to set password (requires sudo access)
    sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'mysecretpassword';"
    ```

4.  **Database Migrations:**
    ```bash
    cd backend
    python manage.py makemigrations chat_app
    python manage.py migrate
    cd ..
    ```

5.  **Run Backend Server:**
    Set your API key and start the server.
    ```bash
    export GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
    cd backend
    python manage.py runserver
    ```
    The API will be available at `http://localhost:8000/api/v1/`.

### 2. Frontend Setup (React)

1.  **Navigate to the frontend directory:**
    ```bash
    cd frontend
    ```

2.  **Install Dependencies:**
    ```bash
    npm install
    ```

3.  **Run Frontend Server:**
    ```bash
    npm start
    ```
    The application will open in your browser, typically at `http://localhost:3000`.

## Usage Guide

1.  **Chat:** Start a new conversation on the main page (`/`).
2.  **Summarize:** Click the "End Chat" button to generate a summary and save the conversation.
3.  **Dashboard:** View all conversations (`/dashboard`). Ended conversations can be exported.
4.  **Intelligence:** Query past conversations (`/intelligence`). The AI will use semantic search to provide a synthesized answer.

## Architecture Diagram

```mermaid
graph TD
    A[React Frontend] -->|HTTP/REST| B(Django Backend);
    B -->|CRUD| C(PostgreSQL DB);
    B -->|Gemini API Calls| D(Google Gemini API);
    D -->|Embeddings| B;
    D -->|Chat/Summary| B;
    C -->|Store Data| B;
    B -->|JSON/PDF/MD| A;
    A -->|User Interaction| A;
```
