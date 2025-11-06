import React, { useState, useMemo, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import type { ParsedReceipt, BillSplit, PersonSummary, ChatMessage, ReceiptItem } from './types';
import { parseReceiptFromImage, updateBillSplitFromChat } from './services/geminiService';
import { fileToBase64 } from './utils/helpers';
import ReceiptUpload from './components/ReceiptUpload';
import ReceiptDisplay from './components/ReceiptDisplay';
import ChatInterface from './components/ChatInterface';
import Spinner from './components/Spinner';

const App: React.FC = () => {
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [parsedReceipt, setParsedReceipt] = useState<ParsedReceipt | null>(null);
  const [billSplit, setBillSplit] = useState<BillSplit | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [ai, setAi] = useState<GoogleGenAI | null>(null);

  React.useEffect(() => {
    if (process.env.API_KEY) {
      setAi(new GoogleGenAI({ apiKey: process.env.API_KEY }));
    }
  }, []);

  const handleImageUpload = async (file: File) => {
    if (!ai) {
      setError("Gemini API key not configured.");
      return;
    }
    setIsLoading(true);
    setLoadingMessage('Analyzing your receipt...');
    setError(null);
    setParsedReceipt(null);
    setBillSplit(null);
    setChatHistory([]);
    
    try {
      const base64Image = await fileToBase64(file);
      setReceiptImage(base64Image);

      const parsedData = await parseReceiptFromImage(ai, file.type, base64Image);

      const receiptWithIds: ParsedReceipt = {
        ...parsedData,
        items: parsedData.items.map((item, index) => ({
          ...item,
          id: `item-${index}-${Date.now()}`
        })),
      };

      setParsedReceipt(receiptWithIds);
      const initialBillSplit: BillSplit = {
        people: {},
        unassignedItemIds: receiptWithIds.items.map(item => item.id),
      };
      setBillSplit(initialBillSplit);
      setChatHistory([{
        sender: 'ai',
        text: "I've analyzed your receipt. Now, tell me who had what. For example: 'Dhruv had the nachos' or 'Sarah and Sue shared the pizza.'"
      }]);

    } catch (e) {
      console.error(e);
      setError('Failed to parse receipt. Please try another image.');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleSendMessage = useCallback(async (message: string) => {
    if (!ai || !parsedReceipt || !billSplit) return;

    setIsLoading(true);
    setLoadingMessage('Updating bill...');
    setError(null);

    const updatedChatHistory: ChatMessage[] = [...chatHistory, { sender: 'user', text: message }];
    setChatHistory(updatedChatHistory);

    try {
      const newAssignments = await updateBillSplitFromChat(ai, message, parsedReceipt.items, billSplit);
      
      const assignedIds = new Set<string>();
      Object.values(newAssignments.people).forEach(person => {
        person.itemIds.forEach(id => assignedIds.add(id));
      });

      const updatedBillSplit: BillSplit = {
        people: newAssignments.people,
        unassignedItemIds: parsedReceipt.items
          .map(item => item.id)
          .filter(id => !assignedIds.has(id)),
      };
      
      setBillSplit(updatedBillSplit);
      setChatHistory([...updatedChatHistory, { sender: 'ai', text: 'Got it. The bill is updated.' }]);

    } catch (e) {
      console.error(e);
      setError('Sorry, I had trouble understanding that. Could you try rephrasing?');
      setChatHistory([...updatedChatHistory, { sender: 'ai', text: "Sorry, I had trouble understanding that. Could you try rephrasing?" }]);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, [ai, parsedReceipt, billSplit, chatHistory]);

  const personSummaries = useMemo<PersonSummary[]>(() => {
    if (!parsedReceipt || !billSplit) return [];

    const totalSubtotal = parsedReceipt.items.reduce((sum, item) => sum + item.price, 0);
    if (totalSubtotal === 0) return [];
    
    return Object.entries(billSplit.people).map(([name, data]) => {
      let subtotal = 0;
      const personItems: ReceiptItem[] = [];

      data.itemIds.forEach(itemId => {
        const item = parsedReceipt.items.find(i => i.id === itemId);
        if (item) {
          personItems.push(item);
          // find how many people are sharing this item
          const numSharers = Object.values(billSplit.people).filter(p => p.itemIds.includes(itemId)).length;
          subtotal += item.price / (numSharers > 0 ? numSharers : 1);
        }
      });

      const proportion = subtotal / totalSubtotal;
      const shareOfTax = parsedReceipt.tax * proportion;
      const shareOfTip = parsedReceipt.tip * proportion;
      const total = subtotal + shareOfTax + shareOfTip;

      return { name, items: personItems, subtotal, shareOfTax, shareOfTip, total };
    });
  }, [parsedReceipt, billSplit]);

  const handleReset = () => {
    setReceiptImage(null);
    setParsedReceipt(null);
    setBillSplit(null);
    setChatHistory([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans antialiased">
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">AI Bill Splitter</h1>
          {parsedReceipt && (
             <button
              onClick={handleReset}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
            >
              Start Over
            </button>
          )}
        </div>
      </header>
      
      <main className="container mx-auto p-4">
        {isLoading && <Spinner message={loadingMessage} />}
        {error && !isLoading && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4" role="alert">
            <p className="font-bold">Error</p>
            <p>{error}</p>
          </div>
        )}
        
        {!parsedReceipt && !isLoading && <ReceiptUpload onImageUpload={handleImageUpload} />}
        
        {parsedReceipt && billSplit && (
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="lg:w-1/2">
              <ReceiptDisplay receipt={parsedReceipt} billSplit={billSplit} receiptImage={receiptImage} />
            </div>
            <div className="lg:w-1/2">
              <ChatInterface 
                chatHistory={chatHistory} 
                personSummaries={personSummaries}
                isLoading={isLoading}
                onSendMessage={handleSendMessage}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
