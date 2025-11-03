import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { PaperAirplaneIcon, StopCircleIcon, ArrowPathIcon } from '@heroicons/react/24/solid';

const API_BASE_URL = 'http://localhost:8000/api/v1';

interface Message {
  id: number;
  conversation: number;
  sender: 'user' | 'ai';
  content: string;
  timestamp: string;
}

interface Conversation {
  id: number;
  title: string;
  start_time: string;
  status: 'active' | 'ended';
  messages: Message[];
}

const ChatInterface: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const conversationId = id ? parseInt(id) : null;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Memoize fetchConversation to avoid infinite loop
  const fetchConversation = React.useCallback(async (convId: number) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/conversations/${convId}/`);
      setConversation(response.data);
    } catch (error) {
      console.error('Error fetching conversation:', error);
      // Handle case where conversation might not exist
      navigate('/');
    }
  }, [navigate]);

  useEffect(() => {
    if (conversationId) {
      fetchConversation(conversationId);
    }
  }, [conversationId, fetchConversation]);

  useEffect(scrollToBottom, [conversation?.messages.length]);



  const startNewConversation = async () => {
    try {
      const response = await axios.post(`${API_BASE_URL}/conversations/`);
      navigate(`/chat/${response.data.id}`);
      setConversation(response.data);
    } catch (error) {
      console.error('Error starting new conversation:', error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || isLoading || conversation?.status === 'ended') return;

    const userMessage: Message = {
      id: Date.now(), // Temporary ID
      conversation: conversation!.id,
      sender: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString(),
    };

    // Optimistically update UI with user message
    setConversation(prev => prev ? { ...prev, messages: [...prev.messages, userMessage] } : null);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/conversations/${conversation!.id}/send_message/`, {
        content: userMessage.content,
      });

      // Update UI with the actual AI message
      setConversation(prev => {
        if (!prev) return null;
        // Remove the temporary user message and add the actual AI message
        const updatedMessages = [...prev.messages.filter(msg => msg.id !== userMessage.id), response.data];
        return { ...prev, messages: updatedMessages };
      });
    } catch (error) {
      console.error('Error sending message:', error);
      // Revert optimistic update and show error
      setConversation(prev => prev ? { ...prev, messages: prev.messages.filter(msg => msg.id !== userMessage.id) } : null);
      alert('Failed to get AI response. Check console for details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEndConversation = async () => {
    if (!conversation || conversation.status === 'ended') return;
    setIsLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/conversations/${conversation.id}/end_conversation/`);
      setConversation(response.data);
      alert(`Conversation ended. Summary generated: ${response.data.summary.substring(0, 50)}...`);
    } catch (error) {
      console.error('Error ending conversation:', error);
      alert('Failed to end conversation and generate summary.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!conversation) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-100px)]">
        <h1 className="text-3xl font-bold mb-4">Welcome to AI Chat Portal</h1>
        <p className="mb-6 text-slate-600 dark:text-slate-400">Start a new conversation to begin chatting with the AI.</p>
        <button
          onClick={startNewConversation}
          className="flex items-center px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 transition duration-150"
        >
          <PaperAirplaneIcon className="h-5 w-5 mr-2" /> Start New Chat
        </button>
      </div>
    );
  }

  const isEnded = conversation.status === 'ended';

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] bg-white dark:bg-slate-800 rounded-lg shadow-xl">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
        <h2 className="text-xl font-semibold truncate max-w-xs">{conversation.title}</h2>
        <div className="flex space-x-2">
          {!isEnded && (
            <button
              onClick={handleEndConversation}
              disabled={isLoading}
              className="flex items-center px-4 py-2 bg-red-500 text-white text-sm font-medium rounded-lg hover:bg-red-600 transition duration-150 disabled:opacity-50"
            >
              <StopCircleIcon className="h-5 w-5 mr-1" /> End Chat
            </button>
          )}
          <button
            onClick={startNewConversation}
            className="flex items-center px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition duration-150"
          >
            <ArrowPathIcon className="h-5 w-5 mr-1" /> New Chat
          </button>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-grow overflow-y-auto p-4 space-y-4 chat-scroll-area">
        {conversation.messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xl px-4 py-2 rounded-xl shadow-md ${
                message.sender === 'user'
                  ? 'bg-indigo-500 text-white rounded-br-none'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-none'
              }`}
            >
              <p className="text-sm">{message.content}</p>
              <span className={`block text-xs mt-1 ${message.sender === 'user' ? 'text-indigo-200' : 'text-slate-400'}`}>
                {new Date(message.timestamp).toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="max-w-xl px-4 py-2 rounded-xl shadow-md bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-none">
              <p className="text-sm">AI is typing...</p>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-700">
        {isEnded ? (
          <div className="text-center p-2 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 rounded-lg">
            This conversation is ended. View the summary on the Dashboard.
          </div>
        ) : (
          <form onSubmit={handleSendMessage} className="flex space-x-3">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Type your message..."
              disabled={isLoading}
              className="flex-grow p-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-700 dark:text-white"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || isLoading}
              className="px-4 py-3 bg-indigo-600 text-white rounded-lg shadow-md hover:bg-indigo-700 transition duration-150 disabled:opacity-50"
            >
              <PaperAirplaneIcon className="h-5 w-5" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ChatInterface;
