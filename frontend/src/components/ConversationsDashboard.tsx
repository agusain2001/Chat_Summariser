import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ChatBubbleLeftRightIcon, DocumentArrowDownIcon } from '@heroicons/react/24/solid';
import { PDFDocument, rgb } from 'pdf-lib';
import { saveAs } from 'file-saver';

const API_BASE_URL = 'http://localhost:8000/api/v1';

interface Conversation {
  id: number;
  title: string;
  start_time: string;
  end_time: string | null;
  status: 'active' | 'ended';
  summary: string | null;
}

const ConversationsDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/conversations/`);
      setConversations(response.data);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredConversations = conversations.filter(conv =>
    conv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (conv.summary && conv.summary.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleViewConversation = (id: number) => {
    navigate(`/chat/${id}`);
  };

  // Bonus Point: Conversation export in multiple formats (PDF, JSON, Markdown)
  const handleExport = async (conv: Conversation, format: 'pdf' | 'json' | 'md') => {
    try {
      const response = await axios.get(`${API_BASE_URL}/conversations/${conv.id}/`);
      const fullConversation = response.data;
      const messages = fullConversation.messages;

      let content: string | Blob;
      let filename: string;
      const baseFilename = conv.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();

      if (format === 'json') {
        content = JSON.stringify(fullConversation, null, 2);
        filename = `${baseFilename}.json`;
        saveAs(new Blob([content], { type: 'application/json' }), filename);
      } else if (format === 'md') {
        let mdContent = `# Conversation: ${conv.title}\n\n`;
        mdContent += `**Status:** ${conv.status}\n`;
        if (conv.summary) {
          mdContent += `**Summary:** ${conv.summary}\n\n`;
        }
        mdContent += `## Transcript\n\n`;
        messages.forEach((msg: any) => {
          mdContent += `**${msg.sender.toUpperCase()}** (${new Date(msg.timestamp).toLocaleString()}):\n`;
          mdContent += `${msg.content}\n\n`;
        });
        content = mdContent;
        filename = `${baseFilename}.md`;
        saveAs(new Blob([content], { type: 'text/markdown;charset=utf-8' }), filename);
      } else if (format === 'pdf') {
        const pdfDoc = await PDFDocument.create();
        let page = pdfDoc.addPage();
        const { height } = page.getSize();
        const fontSize = 12;
        let y = height - 50;
        const margin = 50;

        const drawText = (text: string, x: number, size: number, color: any = rgb(0, 0, 0)) => {
          page.drawText(text, { x, y, size, color });
          y -= size + 5;
        };

        drawText(`Conversation: ${conv.title}`, margin, 18, rgb(0.2, 0.2, 0.8));
        y -= 10;
        drawText(`Status: ${conv.status}`, margin, fontSize);
        if (conv.summary) {
          drawText(`Summary: ${conv.summary.substring(0, 100)}...`, margin, fontSize);
        }
        y -= 20;
        drawText('Transcript:', margin, 14);
        y -= 10;

        messages.forEach((msg: any) => {
          const sender = msg.sender.toUpperCase();
          const timestamp = new Date(msg.timestamp).toLocaleString();
          const text = `${sender} (${timestamp}): ${msg.content}`;
          
          // Simple text wrapping (for a real app, a library would be better)
          const lines = text.match(/.{1,90}/g) || [text];
          lines.forEach((line: string) => {
            if (y < margin) {
              page = pdfDoc.addPage();
              y = height - 50;
            }
            drawText(line, margin, fontSize, sender === 'USER' ? rgb(0.1, 0.1, 0.1) : rgb(0.4, 0.4, 0.4));
          });
        });

        const pdfBytes = await pdfDoc.save();
        filename = `${baseFilename}.pdf`;
        saveAs(new Blob([pdfBytes], { type: 'application/pdf' }), filename);
      }
    } catch (error) {
      console.error(`Error exporting conversation to ${format}:`, error);
      alert(`Failed to export conversation to ${format}.`);
    }
  };

  if (isLoading) {
    return <div className="text-center p-8">Loading conversations...</div>;
  }

  return (
    <div className="p-6 bg-white dark:bg-slate-800 rounded-lg shadow-xl">
      <h1 className="text-3xl font-bold mb-6">Conversations Dashboard</h1>
      
      <input
        type="text"
        placeholder="Search by title or summary..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full p-3 mb-6 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-700 dark:text-white"
      />

      <div className="space-y-4">
        {filteredConversations.length === 0 ? (
          <p className="text-center text-slate-500 dark:text-slate-400">No conversations found matching your search.</p>
        ) : (
          filteredConversations.map((conv) => (
            <div
              key={conv.id}
              className="flex flex-col md:flex-row justify-between items-start md:items-center p-4 bg-slate-50 dark:bg-slate-700 rounded-lg shadow-md hover:shadow-lg transition duration-150"
            >
              <div className="flex-1 min-w-0 mb-3 md:mb-0">
                <h2 className="text-xl font-semibold truncate">{conv.title}</h2>
                <p className={`text-sm font-medium ${conv.status === 'active' ? 'text-green-500' : 'text-red-500'}`}>
                  Status: {conv.status.toUpperCase()}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {conv.summary || 'No summary available (Conversation is active or failed to summarize).'}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Started: {new Date(conv.start_time).toLocaleString()}
                </p>
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={() => handleViewConversation(conv.id)}
                  className="flex items-center px-3 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition duration-150"
                >
                  <ChatBubbleLeftRightIcon className="h-4 w-4 mr-1" /> View
                </button>
                {conv.status === 'ended' && (
                  <div className="relative group">
                    <button
                      className="flex items-center px-3 py-2 bg-slate-500 text-white text-sm font-medium rounded-lg hover:bg-slate-600 transition duration-150"
                    >
                      <DocumentArrowDownIcon className="h-4 w-4 mr-1" /> Export
                    </button>
                    <div className="absolute right-0 mt-2 w-32 bg-white dark:bg-slate-600 rounded-md shadow-xl z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                      <button onClick={() => handleExport(conv, 'pdf')} className="block w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-500">
                        PDF
                      </button>
                      <button onClick={() => handleExport(conv, 'json')} className="block w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-500">
                        JSON
                      </button>
                      <button onClick={() => handleExport(conv, 'md')} className="block w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-500">
                        Markdown
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ConversationsDashboard;
