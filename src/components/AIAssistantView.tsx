import React, { useState, useRef, useEffect } from "react";
import { useNexus } from "../context/NexusContext.js";
import { ChatMessage } from "../types.js";
import { getCurrencySymbol } from "../utils/currency.js";

interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
}

export const AIAssistantView: React.FC = () => {
  const { user, aiLoading: globalAiLoading, finance, workspaces, token } = useNexus();
  const [aiLoading, setAiLoading] = useState(false);
  const [input, setInput] = useState("");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [showMobileHistory, setShowMobileHistory] = useState(false);

  // Predefined prompt helper
  const suggestions = [
    { title: "What bills are due this week?", icon: "payments" },
    { title: "What did I spend most on?", icon: "trending_down" },
    { title: "Optimize my monthly budget", icon: "lightbulb" }
  ];

  // Load or initialize chat sessions
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("session_default");

  // Load from local storage once user object is available
  useEffect(() => {
    if (!user?.id) return;
    const saved = localStorage.getItem(`nexus_chat_sessions_${user.id}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) {
          setActiveSessionId(parsed[0].id);
        }
        return;
      } catch (e) {
        console.error("Error parsing chat sessions", e);
      }
    }
    // Start with a default empty session for the user
    const defaultSession: ChatSession = {
      id: "session_default",
      title: "New Chat",
      createdAt: "Just now",
      messages: [
        {
          id: "msg_welcome",
          role: "assistant",
          content: `Hello ${user.name}! I am your LifeOS AI Assistant. How can I help you manage your workspaces, documents, notes, reminders, or finances today?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]
    };
    setSessions([defaultSession]);
    setActiveSessionId("session_default");
  }, [user?.id, user?.name]);

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0] || { id: "", title: "", messages: [], createdAt: "" };
  const chatHistory = activeSession.messages;

  // Persist sessions to localstorage on change for this specific user
  useEffect(() => {
    if (!user?.id || sessions.length === 0) return;
    localStorage.setItem(`nexus_chat_sessions_${user.id}`, JSON.stringify(sessions));
  }, [sessions, user?.id]);

  // Keep chat scrolled to bottom
  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
    }
  }, [chatHistory, aiLoading]);

  const askAISession = async (message: string) => {
    if (!activeSessionId) return;

    const userMsg: ChatMessage = {
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      role: "user",
      content: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Update session state with user message immediately
    setSessions(prev => prev.map(s => {
      if (s.id === activeSessionId) {
        const title = s.title === "New Chat" || s.title === "Active Analytics Run" || s.title === "Upcoming bill tracker" || s.title === "Outflow categorization"
          ? (message.length > 25 ? message.substring(0, 22) + "..." : message)
          : s.title;
        return {
          ...s,
          title,
          messages: [...s.messages, userMsg]
        };
      }
      return s;
    }));

    setAiLoading(true);

    try {
      const currentHistoryMapped = chatHistory.map(h => ({
        role: h.role,
        content: h.content
      }));

      const baseUrl = import.meta.env.VITE_API_URL || "";
      const cleanBaseUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;

      const response = await fetch(`${cleanBaseUrl}/api/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ message, chatHistory: currentHistoryMapped })
      });

      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const data = await response.json();

      const assistantMsg: ChatMessage = {
        id: "msg_" + Math.random().toString(36).substr(2, 9),
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: [...s.messages, assistantMsg]
          };
        }
        return s;
      }));
    } catch (e: any) {
      const errorMsg: ChatMessage = {
        id: "msg_" + Math.random().toString(36).substr(2, 9),
        role: "assistant",
        content: `Error: ${e.message || "Failed to communicate with Nexus AI."}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: [...s.messages, errorMsg]
          };
        }
        return s;
      }));
    } finally {
      setAiLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || aiLoading) return;
    const msg = input;
    setInput("");
    await askAISession(msg);
  };

  const handleSuggest = async (promptTitle: string) => {
    if (aiLoading) return;
    await askAISession(promptTitle);
  };

  const handleCreateNewSession = () => {
    const newId = "session_" + Date.now();
    const newSess: ChatSession = {
      id: newId,
      title: "New Chat",
      createdAt: "Just now",
      messages: []
    };
    setSessions(prev => [newSess, ...prev]);
    setActiveSessionId(newId);
  };

  const handleResetSessions = () => {
    if (!user?.id) return;
    localStorage.removeItem(`nexus_chat_sessions_${user.id}`);
    setSessions([
      {
        id: "session_default",
        title: "New Chat",
        createdAt: "Just now",
        messages: [
          {
            id: "msg_welcome",
            role: "assistant",
            content: `Hello ${user.name}! I am your LifeOS AI Assistant. How can I help you manage your workspaces, documents, notes, reminders, or finances today?`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]
      }
    ]);
    setActiveSessionId("session_default");
  };

  const totalBalance = finance
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0) - 
    finance
    .filter(item => item.type !== "income")
    .reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="flex flex-1 overflow-hidden h-full w-full animate-in fade-in duration-300">
      
      {/* 1. Left History side panel */}
      <aside className="w-64 border-r border-white/10 bg-[#0e0e10]/40 flex flex-col hidden xl:flex">
        <div className="p-5 border-b border-white/5 flex justify-between items-center">
          <h4 className="font-display font-semibold text-sm text-[#e5e1e4]">Recent Sessions</h4>
          <button 
            onClick={handleCreateNewSession}
            className="text-[10px] bg-white text-[#25005a] px-2.5 py-1 rounded font-bold font-mono hover:bg-[#d2bbff] transition-all cursor-pointer"
            title="Create New Session"
          >
            + NEW
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
          {sessions.map((sess) => {
            const isActive = sess.id === activeSessionId;
            return (
              <div 
                key={sess.id}
                onClick={() => setActiveSessionId(sess.id)}
                className={`p-3 rounded-lg cursor-pointer transition-all border text-left ${
                  isActive 
                    ? "bg-[#d2bbff]/10 border-[#d2bbff]/30 text-[#d2bbff]" 
                    : "bg-transparent border-transparent hover:bg-white/5 text-gray-400 hover:text-white"
                }`}
              >
                <div className="flex justify-between items-start">
                  <p className="font-semibold text-xs truncate max-w-[140px]">{sess.title}</p>
                  {sessions.length > 1 && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        const nextSessions = sessions.filter(s => s.id !== sess.id);
                        setSessions(nextSessions);
                        if (isActive && nextSessions.length > 0) {
                          setActiveSessionId(nextSessions[0].id);
                        }
                      }}
                      className="text-[10px] text-[#ffb4ab]/40 hover:text-[#ffb4ab] px-1 font-bold"
                      title="Delete session"
                    >
                      ×
                    </button>
                  )}
                </div>
                <p className="text-[9px] text-gray-500 mt-1">{sess.createdAt}</p>
              </div>
            );
          })}
        </div>
        <div className="p-4 bg-white/[0.01] border-t border-white/5">
          <button 
            onClick={handleResetSessions}
            className="w-full py-2 flex items-center justify-center gap-2 rounded-lg border border-white/10 hover:bg-white/5 transition-all text-xs text-[#ccc3d8]/80 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">history</span>
            <span>Reset Sessions</span>
          </button>
        </div>
      </aside>

      {/* 2. Center conversational hub */}
      <div className="flex-1 flex flex-col bg-[#030303]/40 backdrop-blur-sm relative h-full">
        
        {/* Mobile Top Bar */}        
        <div className="flex xl:hidden items-center justify-between px-4 py-2 bg-[#0e0e10]/80 border-b border-white/10 shrink-0">
          <button 
            type="button" 
            onClick={() => setShowMobileHistory(true)}
            className="flex items-center gap-1.5 text-xs text-[#ccc3d8]/80 hover:text-white px-2 py-1 rounded-lg hover:bg-white/5 border border-white/10 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">forum</span>
            <span>Sessions</span>
          </button>
          
          <button 
            type="button" 
            onClick={handleCreateNewSession}
            className="flex items-center gap-1 text-[10px] bg-white text-[#25005a] px-2.5 py-1 rounded font-bold font-mono hover:bg-[#d2bbff] transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[10px] font-bold">add</span>
            <span>NEW CHAT</span>
          </button>
        </div>

        {/* Scrollable messages area */}
        <div 
          ref={scrollerRef}
          className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-6 custom-scrollbar scroll-smooth"
        >
          {chatHistory.length === 0 ? (
            /* INTRODUCE SCREEN */
            <div className="flex flex-col items-center text-center max-w-lg mx-auto py-12 gap-4 my-auto">
              <div className="w-14 h-14 bg-[#d2bbff]/20 rounded-2xl flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-[#d2bbff] text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
              </div>
              <h2 className="font-display text-xl font-bold text-white">LifeOS Digital Intelligence</h2>
              <p className="text-xs text-[#ccc3d8]/80 leading-relaxed">
                I can securely audit spending habits, analyze recurring subscriptions, list upcoming workspace reminders, or summarize knowledge nodes instantly. How can I guide you?
              </p>
            </div>
          ) : (
            /* CONVERSATION BUBBLES LIST */
            <div className="space-y-6">
              {chatHistory.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div 
                    key={msg.id} 
                    className={`flex ${isUser ? "justify-end" : "justify-start"} animate-in fade-in duration-300`}
                  >
                    <div 
                      className={`max-w-[85%] md:max-w-[70%] px-4 py-3 rounded-2xl ${
                        isUser 
                          ? "bg-[#7c3aed] text-white rounded-tr-none shadow-xl text-xs" 
                          : "bg-gradient-to-br from-[#18181b] to-[#121214] border border-white/5 text-xs text-[#ccc3d8] rounded-tl-none shadow-lg flex flex-col gap-2"
                      }`}
                    >
                      {!isUser && (
                        <div className="flex items-center gap-1 text-[#d2bbff] font-mono text-[9px] tracking-wider uppercase mb-1">
                          <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                          <span>LifeOS AI Assistant</span>
                        </div>
                      )}
                      
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      
                      <span className={`text-[8px] font-mono self-end opacity-40 mt-1 ${isUser ? "text-white" : "text-[#ccc3d8]"}`}>
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })}
              
              {/* AI loading simulation dot bubble */}
              {aiLoading && (
                <div className="flex justify-start">
                  <div className="bg-[#18181b] border border-white/5 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#d2bbff] animate-bounce"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#d2bbff] animate-bounce delay-75"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#d2bbff] animate-bounce delay-150"></span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Floating suggestions & send block at the bottom */}
        <div className="p-4 sm:p-6 pb-4 sm:pb-6 border-t border-white/5 bg-[#030303]/90">
          
          {/* Floating suggestions triggers */}
          {chatHistory.length === 0 && (
            <div className="flex flex-wrap gap-2.5 mb-4">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSuggest(s.title)}
                  className="px-3.5 py-1.5 rounded-full bg-white/[0.02] hover:bg-white/5 border border-white/5 hover:border-[#d2bbff]/40 text-[10px] font-mono font-medium text-[#ccc3d8] flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <span className="material-symbols-outlined text-xs text-slate-400">{s.icon}</span>
                  <span>{s.title}</span>
                </button>
              ))}
            </div>
          )}

          {/* Chat Form panel */}
          <form onSubmit={handleSend} className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-[#d2bbff]/30 to-[#89ceff]/30 rounded-xl blur opacity-20 group-focus-within:opacity-40 transition-opacity"></div>
            <div className="relative flex items-center bg-[#201f22] rounded-xl p-1.5 border border-white/10 shadow-2xl">
              <div className="w-10 h-10 flex items-center justify-center text-[#d2bbff]/60">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
              </div>
              
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask LifeOS about financial habits, bills or notebook nodes..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-white py-2 px-2 placeholder:text-[#ccc3d8]/40 text-xs outline-none"
              />

              <div className="flex items-center gap-1.5">
                <button 
                  type="button" 
                  onClick={() => handleSuggest("Analyze subscriptions")}
                  className="p-1.5 text-gray-500 hover:text-white cursor-pointer"
                  title="Audit Ledger"
                >
                  <span className="material-symbols-outlined text-sm">attach_file</span>
                </button>
                <button 
                  type="submit"
                  disabled={aiLoading}
                  className="bg-[#d2bbff] hover:bg-opacity-90 disabled:opacity-50 text-[#25005a] w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-all active:scale-95"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                </button>
              </div>
            </div>
          </form>
          <p className="text-center font-mono text-[8px] text-[#ccc3d8]/20 mt-3 uppercase tracking-widest">
            LifeOS AES Encrypted Context-Aware Digital Partner
          </p>
        </div>
      </div>

      {/* 3. Right Active Context Side Panel */}
      <aside className="w-64 border-l border-white/10 bg-[#0e0e10]/40 hidden 2xl:flex flex-col p-6 gap-6">
        <div>
          <h4 className="font-mono text-[9px] text-[#d2bbff] tracking-widest uppercase mb-3">Live Active Context</h4>
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-white/[0.01] border border-white/5">
              <span className="text-[10px] text-[#ccc3d8]/50 font-mono block mb-1">NET PORTFOLIO AMOUNT</span>
              <div className="flex items-end justify-between">
                <p className="text-sm font-bold font-mono text-white">{getCurrencySymbol(user?.currency)}{totalBalance.toFixed(2)}</p>
                <span className="text-[9px] text-[#89ceff] font-bold font-mono">Secure</span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h4 className="font-mono text-[9px] text-[#d2bbff] tracking-widest uppercase mb-3">Audits & Reports</h4>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-white/5 cursor-pointer text-[#ccc3d8] hover:text-white" onClick={() => handleSuggest("Identify recurring expenses")}>
              <span className="material-symbols-outlined text-gray-500 text-sm">auto_graph</span>
              <span>Audit Expense Trends</span>
            </div>
            <div className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-white/5 cursor-pointer text-[#ccc3d8] hover:text-white" onClick={() => handleSuggest("Analyze subscriptions")}>
              <span className="material-symbols-outlined text-gray-500 text-sm">event_repeat</span>
              <span>SaaS Subscriptions</span>
            </div>
            <div className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-white/5 cursor-pointer text-[#ccc3d8] hover:text-white" onClick={() => handleSuggest("What did I spend most on?")}>
              <span className="material-symbols-outlined text-gray-500 text-sm">account_balance_wallet</span>
              <span>Affordability analysis</span>
            </div>
          </div>
        </div>

        {/* Pro Upgrad ad card panel */}
        <div className="mt-auto relative rounded-xl overflow-hidden aspect-[4/3] group border border-white/10 shadow-2xl">
          <img 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDWqmsQ0Cvnu2U6U4AkcfH7HwkksdocS2YNI4uQYQOvYAeAR09NkDLDrg3Y93aGZyBkReYCIbdpKgq0fWuh8iAmpFqzYzpzAAkvgQOVGBi0e7raLrdytgTPTKkw2An5GWT2f8ZFSXkXMl7Hi0_TPTYLscwViHjSfM2oLRA569dXjr5Z_kK7I8ct5GEBxrPNLVQHGDc57W9sai5s54jboDOFEf9qITcu5efVpBj1_G_Uy9V-WXinV3iTW1jxL7D-5gmvIIWJ7tDp" 
            alt="Data canyon illustration" 
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-4">
            <p className="font-mono text-[9px] font-bold text-[#d2bbff]">LIFEOS QUANTUM PRO</p>
            <p className="text-[10px] text-gray-400 mt-0.5">Activate deeper multi-silo workspace summarization intelligence.</p>
          </div>
        </div>
      </aside>

      {/* Mobile History Drawer overlay */}
      {showMobileHistory && (
        <div className="xl:hidden fixed inset-0 z-50 flex">
          {/* Backdrop click to dismiss */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setShowMobileHistory(false)}
          ></div>

          {/* Drawer content */}
          <div className="relative w-72 bg-[#0e0e10] h-full flex flex-col p-4 gap-3 animate-in slide-in-from-left duration-300 border-r border-white/10">
            <div className="flex justify-between items-center pb-4 border-b border-white/5">
              <h4 className="font-display font-semibold text-sm text-[#e5e1e4]">Recent Sessions</h4>
              <button 
                type="button"
                onClick={() => setShowMobileHistory(false)}
                className="p-1 rounded text-gray-400 hover:text-white cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto flex flex-col gap-2 py-2">
              {sessions.map((sess) => {
                const isActive = sess.id === activeSessionId;
                return (
                  <div 
                    key={sess.id}
                    onClick={() => {
                      setActiveSessionId(sess.id);
                      setShowMobileHistory(false);
                    }}
                    className={`p-3 rounded-lg cursor-pointer transition-all border text-left ${
                      isActive 
                        ? "bg-[#d2bbff]/10 border-[#d2bbff]/30 text-[#d2bbff]" 
                        : "bg-transparent border-transparent hover:bg-white/5 text-gray-400 hover:text-white"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <p className="font-semibold text-xs truncate max-w-[170px]">{sess.title}</p>
                      {sessions.length > 1 && (
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextSessions = sessions.filter(s => s.id !== sess.id);
                            setSessions(nextSessions);
                            if (isActive && nextSessions.length > 0) {
                              setActiveSessionId(nextSessions[0].id);
                            }
                          }}
                          className="text-[10px] text-[#ffb4ab]/40 hover:text-[#ffb4ab] px-1 font-bold"
                          title="Delete session"
                        >
                          ×
                        </button>
                      )}
                    </div>
                    <p className="text-[9px] text-gray-500 mt-1">{sess.createdAt}</p>
                  </div>
                );
              })}
            </div>

            <div className="p-2 pb-20 border-t border-white/5 space-y-2">
              <button 
                type="button"
                onClick={handleCreateNewSession}
                className="w-full py-2 bg-white text-[#25005a] font-bold rounded text-xs cursor-pointer hover:bg-[#d2bbff] transition-all"
              >
                + Create New Session
              </button>
              <button 
                type="button"
                onClick={() => {
                  handleResetSessions();
                  setShowMobileHistory(false);
                }}
                className="w-full py-2 flex items-center justify-center gap-2 rounded-lg border border-white/10 hover:bg-white/5 transition-all text-xs text-[#ccc3d8]/80 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">history</span>
                <span>Reset Sessions</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
