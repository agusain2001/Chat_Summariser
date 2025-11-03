import React, { useState } from 'react';
import axios from 'axios';
import { MagnifyingGlassIcon, ChatBubbleLeftRightIcon } from '@heroicons/react/24/solid';
import { Link } from 'react-router-dom';

const API_BASE_URL = 'http://localhost:8000/api/v1';

interface QueryResult {
  ai_response: string;
  relevant_conversation_ids: number[];
}

const ConversationIntelligencePage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setResult(null);

    try {
      const response = await axios.post(`${API_BASE_URL}/intelligence/query_chats/`, {
        query: query,
      });
      setResult(response.data);
    } catch (error) {
      console.error('Error querying intelligence:', error);
      setResult({
        ai_response: 'An error occurred while querying the past conversations. Please check the console.',
        relevant_conversation_ids: [],
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white dark:bg-slate-800 rounded-lg shadow-xl">
      <h1 className="text-3xl font-bold mb-6">Conversation Intelligence</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-6">Ask questions about your past, summarized conversations. The AI will use semantic search to find relevant chats and synthesize an answer.</p>

      <form onSubmit={handleQuery} className="flex space-x-3 mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="E.g., What did I discuss about the Japan trip last week?"
          disabled={isLoading}
          className="flex-grow p-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-700 dark:text-white"
        />
        <button
          type="submit"
          disabled={!query.trim() || isLoading}
          className="px-4 py-3 bg-indigo-600 text-white rounded-lg shadow-md hover:bg-indigo-700 transition duration-150 disabled:opacity-50 flex items-center"
        >
          {isLoading ? (
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <MagnifyingGlassIcon className="h-5 w-5" />
          )}
          <span className="ml-2 hidden sm:inline">Query AI</span>
        </button>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="p-4 bg-slate-50 dark:bg-slate-700 rounded-lg shadow-inner">
            <h2 className="text-xl font-semibold mb-3 text-indigo-600 dark:text-indigo-400">AI Synthesis</h2>
            <p className="whitespace-pre-wrap">{result.ai_response}</p>
          </div>

          {result.relevant_conversation_ids.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-3">Relevant Conversations Found</h2>
              <div className="space-y-2">
                {result.relevant_conversation_ids.map(id => (
                  <Link 
                    key={id} 
                    to={`/chat/${id}`}
                    className="flex items-center justify-between p-3 bg-white dark:bg-slate-600 rounded-lg shadow-sm hover:bg-slate-100 dark:hover:bg-slate-500 transition duration-150"
                  >
                    <span className="font-medium">Conversation ID: {id}</span>
                    <ChatBubbleLeftRightIcon className="h-5 w-5 text-indigo-500" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ConversationIntelligencePage;
