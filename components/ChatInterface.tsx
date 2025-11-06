import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage, PersonSummary } from '../types';
import { formatCurrency } from '../utils/helpers';
import { SendIcon, UserCircleIcon } from './icons';

interface ChatInterfaceProps {
  chatHistory: ChatMessage[];
  personSummaries: PersonSummary[];
  isLoading: boolean;
  onSendMessage: (message: string) => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ chatHistory, personSummaries, isLoading, onSendMessage }) => {
  const [message, setMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !isLoading) {
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg h-full flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-xl font-bold text-gray-800">Split Breakdown</h2>
        <div className="mt-3 space-y-2">
          {personSummaries.length > 0 ? (
            personSummaries.map((summary) => (
              <div key={summary.name} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                <span className="font-medium text-gray-700">{summary.name}</span>
                <span className="font-bold text-indigo-600">{formatCurrency(summary.total)}</span>
              </div>
            ))
          ) : (
            <p className="text-gray-500 text-sm text-center py-2">No assignments yet. Start chatting to split the bill!</p>
          )}
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
        <div className="space-y-4">
          {chatHistory.map((chat, index) => (
            <div key={index} className={`flex items-start gap-3 ${chat.sender === 'user' ? 'justify-end' : ''}`}>
              {chat.sender === 'ai' && (
                <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  AI
                </div>
              )}
              <div className={`p-3 rounded-lg max-w-xs md:max-w-md ${chat.sender === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-800'}`}>
                {chat.text}
              </div>
              {chat.sender === 'user' && (
                 <UserCircleIcon className="w-8 h-8 text-gray-400 flex-shrink-0" />
              )}
            </div>
          ))}
          {isLoading && chatHistory.length > 0 && (
             <div className="flex items-start gap-3">
               <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  AI
                </div>
                <div className="p-3 rounded-lg bg-gray-200 text-gray-800">
                  <span className="animate-pulse">...</span>
                </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      <div className="p-4 border-t border-gray-200 bg-white">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g., 'Sue and I split the appetizer'"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            disabled={isLoading}
          />
          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:bg-indigo-300 disabled:cursor-not-allowed"
            disabled={isLoading || !message.trim()}
          >
            <SendIcon className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
