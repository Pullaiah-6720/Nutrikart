import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User, Activity, Flame, ShoppingBag, Utensils } from 'lucide-react';
import { VITE_API_BASE_URL, getAuthToken } from '../services/api';
import ReactMarkdown from 'react-markdown';

export default function NutriBot() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'model', text: "Hi! I'm NutriBot 🤖\nI can help you with restaurants, nutrition info, and keep track of your daily intake based on your orders. How can I help?" }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    const handleSend = async (textOverride = null) => {
        const textToSend = textOverride || input;
        if (!textToSend.trim()) return;

        const newMsg = { role: 'user', text: textToSend };
        setMessages(prev => [...prev, newMsg]);
        setInput('');
        setIsLoading(true);

        // Convert messages to Gemini history format (skipping the first fake greeting, as Gemini demands history starts with 'user')
        const history = messages.slice(1).map(m => ({
            role: m.role === 'model' ? 'model' : 'user',
            parts: [{ text: m.text }]
        }));

        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/nutribot/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ message: textToSend, history })
            });

            if (res.ok) {
                const data = await res.json();
                setMessages(prev => [...prev, { role: 'model', text: data.reply }]);
            } else {
                const data = await res.json().catch(() => ({}));
                const errText = data.details ? `Server Error: ${data.details}` : "Hmm, I'm having trouble connecting to my servers right now. Please try again later.";
                setMessages(prev => [...prev, { role: 'model', text: errText }]);
            }
        } catch (error) {
            console.error("Chat Error:", error);
            setMessages(prev => [...prev, { role: 'model', text: "Sorry! Something went wrong on my end." }]);
        } finally {
            setIsLoading(false);
        }
    };

    const quickActions = [
        { label: "Today's Macros", icon: <Activity className="w-3 h-3" />, query: "What is my nutrition intake today based on my orders?" },
        { label: "Recommend Meal", icon: <Utensils className="w-3 h-3" />, query: "Suggest a healthy meal to order based on my daily targets." },
        { label: "Recent Orders", icon: <ShoppingBag className="w-3 h-3" />, query: "What did I order recently?" }
    ];

    return (
        <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end">
            {/* Chat Window */}
            {isOpen && (
                <div className="bg-white w-[350px] md:w-[400px] h-[550px] mb-4 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col border border-gray-100 transition-all duration-300 transform origin-bottom-right">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-green-600 to-green-500 p-4 text-white flex justify-between items-center shadow-md z-10 relative">
                        <div className="flex items-center gap-3">
                            <div className="bg-white/20 p-2 rounded-full relative">
                                <Bot className="w-6 h-6 text-white" />
                                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-300 border-2 border-green-600 rounded-full animate-pulse"></span>
                            </div>
                            <div>
                                <h3 className="font-bold text-lg leading-tight">NutriBot</h3>
                                <p className="text-xs text-green-100 font-medium">Your Personal Assistant</p>
                            </div>
                        </div>
                        <button 
                            onClick={() => setIsOpen(false)}
                            className="text-white/80 hover:text-white hover:bg-white/10 p-2 rounded-full transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                        {messages.map((msg, idx) => (
                            <div 
                                key={idx} 
                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
                            >
                                <div className={`flex gap-2 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm ${msg.role === 'user' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}`}>
                                        {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                                    </div>
                                    <div className={`p-3.5 rounded-2xl shadow-sm text-sm ${
                                        msg.role === 'user' 
                                            ? 'bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-tr-sm' 
                                            : 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'
                                    }`}>
                                        {msg.role === 'user' ? (
                                            msg.text
                                        ) : (
                                            <div className="prose prose-sm prose-green max-w-none">
                                                <ReactMarkdown>
                                                    {msg.text}
                                                </ReactMarkdown>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                        
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="flex gap-2 max-w-[85%] flex-row">
                                    <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center shrink-0 mt-1 shadow-sm">
                                        <Bot className="w-5 h-5" />
                                    </div>
                                    <div className="p-4 rounded-2xl shadow-sm bg-white border border-gray-100 rounded-tl-sm flex gap-1 items-center">
                                        <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                        <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                        <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce"></div>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick Actions */}
                    <div className="px-4 pb-2 pt-2 bg-white flex gap-2 overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap border-t border-gray-50">
                        {quickActions.map((action, i) => (
                            <button
                                key={i}
                                onClick={() => handleSend(action.query)}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-green-50 border border-gray-200 hover:border-green-200 text-gray-600 hover:text-green-700 rounded-full text-xs font-semibold transition-all shrink-0 shadow-sm"
                            >
                                {action.icon}
                                {action.label}
                            </button>
                        ))}
                    </div>

                    {/* Input Area */}
                    <div className="p-3 bg-white border-t border-gray-100">
                        <form 
                            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                            className="flex gap-2 items-end relative"
                        >
                            <textarea
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Type your message..."
                                className="flex-1 max-h-32 min-h-[44px] bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all resize-none shadow-inner"
                                rows={1}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSend();
                                    }
                                }}
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || isLoading}
                                className="bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 text-white rounded-xl p-3 shadow-md shadow-green-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                            >
                                <Send className="w-5 h-5 -ml-0.5" />
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Bubble Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`bg-gradient-to-r from-green-600 to-green-500 text-white rounded-full p-4 shadow-[0_8px_25px_rgba(34,197,94,0.4)] hover:shadow-[0_12px_30px_rgba(34,197,94,0.5)] transform hover:-translate-y-1 transition-all duration-300 relative ${isOpen ? 'scale-0 opacity-0 pointer-events-none' : 'scale-100 opacity-100'}`}
            >
                <MessageSquare className="w-7 h-7" />
                <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-red-500 border-2 border-white rounded-full"></span>
            </button>
        </div>
    );
}
