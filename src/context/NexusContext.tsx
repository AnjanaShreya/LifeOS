import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User, FinanceItem, Workspace, Note, SavedLink, DocumentMeta, Reminder, ChatMessage } from "../types.js";

interface NexusContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  workspaces: Workspace[];
  finance: FinanceItem[];
  notes: Note[];
  links: SavedLink[];
  documents: DocumentMeta[];
  reminders: Reminder[];
  chatHistory: ChatMessage[];
  aiLoading: boolean;
  currentView: string;
  setView: (view: string) => void;
  selectedNoteId: string | null;
  setSelectedNoteId: (id: string | null) => void;
  noteDraftWorkspaceId: string | null;
  setNoteDraftWorkspaceId: (id: string | null) => void;
  activeWorkspaceId: string | null;
  setActiveWorkspaceId: (id: string | null) => void;
  activeRefundToConfirm: FinanceItem | null;
  setActiveRefundToConfirm: (item: FinanceItem | null) => void;
  activeSnoozeRefund: FinanceItem | null;
  setActiveSnoozeRefund: (item: FinanceItem | null) => void;
  
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, currency: string) => Promise<boolean>;
  logout: () => void;
  updateProfile: (name: string, tier: "Free" | "Pro") => Promise<void>;
  
  refreshAll: () => Promise<void>;
  
  // Finance
  addFinanceItem: (item: Omit<FinanceItem, "id" | "userId" | "date"> & { date?: string }) => Promise<void>;
  updateFinanceItem: (id: string, updates: Partial<Omit<FinanceItem, "id" | "userId">>) => Promise<void>;
  deleteFinanceItem: (id: string) => Promise<void>;
  
  // Workspaces
  addWorkspace: (ws: Omit<Workspace, "id" | "userId" | "createdAt">) => Promise<void>;
  deleteWorkspace: (id: string) => Promise<void>;
  
  // Notes
  addNote: (note: Omit<Note, "id" | "userId" | "updatedAt">) => Promise<void>;
  updateNote: (id: string, updates: Partial<Omit<Note, "id" | "userId">>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  
  // Links
  addLink: (link: Omit<SavedLink, "id" | "userId" | "savedAt">) => Promise<void>;
  deleteLink: (id: string) => Promise<void>;
  
  // Documents
  addDocument: (doc: Omit<DocumentMeta, "id" | "userId" | "uploadedAt">) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  
  // Reminders
  addReminder: (rem: Omit<Reminder, "id" | "userId" | "isCompleted" | "createdAt">) => Promise<void>;
  toggleReminder: (id: string) => Promise<void>;
  updateReminder: (id: string, updates: Partial<Omit<Reminder, "id" | "userId" | "createdAt">>) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  
  // AI Chat
  askAI: (message: string) => Promise<void>;
  clearChat: () => void;
}

const NexusContext = createContext<NexusContextType | undefined>(undefined);

export const NexusProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // App data lists
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [finance, setFinance] = useState<FinanceItem[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [links, setLinks] = useState<SavedLink[]>([]);
  const [documents, setDocuments] = useState<DocumentMeta[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [currentView, setViewRaw] = useState<string>("dashboard");
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [noteDraftWorkspaceId, setNoteDraftWorkspaceId] = useState<string | null>(null);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [activeRefundToConfirm, setActiveRefundToConfirm] = useState<FinanceItem | null>(null);
  const [activeSnoozeRefund, setActiveSnoozeRefund] = useState<FinanceItem | null>(null);

  const setView = (newView: string) => {
    setViewRaw(newView);
    window.history.pushState(null, "", `/${newView}`);
  };

  // Sync view state with URL pathname (Page Routes)
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace(/^\/?/, "");
      const validViews = ["dashboard", "finance", "workspaces", "notes", "assistant", "settings", "analytics"];
      if (validViews.includes(path)) {
        setViewRaw(path);
      }
    };

    window.addEventListener("popstate", handlePopState);

    // Initial load sync
    const initialPath = window.location.pathname.replace(/^\/?/, "");
    const validViews = ["dashboard", "finance", "workspaces", "notes", "assistant", "settings", "analytics"];
    if (validViews.includes(initialPath)) {
      setViewRaw(initialPath);
    } else if (localStorage.getItem("nexus_token")) {
      window.history.replaceState(null, "", `/dashboard`);
      setViewRaw("dashboard");
    }

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // Load auth state from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem("nexus_token");
    const savedUser = localStorage.getItem("nexus_user");
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  // Fetch all user information once authenticated
  useEffect(() => {
    if (token) {
      refreshAll();
    } else {
      // Clear data on logout
      setWorkspaces([]);
      setFinance([]);
      setNotes([]);
      setLinks([]);
      setDocuments([]);
      setReminders([]);
      setChatHistory([]);
    }
  }, [token]);

  const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { "Authorization": `Bearer ${token}` } : {}),
      ...options.headers,
    };
    const baseUrl = import.meta.env.VITE_API_URL || "";
    // Clean up trailing slash from baseUrl and leading slash from endpoint to avoid double slashes
    const cleanBaseUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
    const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    const targetUrl = endpoint.startsWith("http") ? endpoint : `${cleanBaseUrl}${cleanEndpoint}`;

    const response = await fetch(targetUrl, { ...options, headers });
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP error! status: ${response.status}`);
    }
    return response.json();
  };

  const refreshAll = async () => {
    if (!token) return;
    try {
      setError(null);
      const [wsData, finData, notesData, linksData, docsData, remsData] = await Promise.all([
        apiFetch("/api/workspaces"),
        apiFetch("/api/finance"),
        apiFetch("/api/notes"),
        apiFetch("/api/links"),
        apiFetch("/api/documents"),
        apiFetch("/api/reminders")
      ]);
      setWorkspaces(wsData);
      setFinance(finData);
      setNotes(notesData);
      setLinks(linksData);
      setDocuments(docsData);
      setReminders(remsData);
    } catch (e: any) {
      console.error("Failed to load user records:", e);
      setError(e.message || "Session error. Please log in again.");
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      setError(null);
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      localStorage.setItem("nexus_token", data.token);
      localStorage.setItem("nexus_user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setViewRaw("dashboard");
      window.history.pushState(null, "", "/dashboard");
      return true;
    } catch (e: any) {
      setError(e.message || "Login failed");
      return false;
    }
  };

  const register = async (name: string, email: string, password: string, currency: string): Promise<boolean> => {
    try {
      setError(null);
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password, currency })
      });
      // We don't save token or set user session immediately anymore, forcing a separate manual login step.
      return true;
    } catch (e: any) {
      setError(e.message || "Registration failed");
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem("nexus_token");
    localStorage.removeItem("nexus_user");
    setToken(null);
    setUser(null);
    setError(null);
    setViewRaw("dashboard");
    window.history.pushState(null, "", "/");
  };

  const updateProfile = async (name: string, tier: "Free" | "Pro") => {
    try {
      setError(null);
      const data = await apiFetch("/api/auth/profile", {
        method: "PUT",
        body: JSON.stringify({ name, tier })
      });
      localStorage.setItem("nexus_user", JSON.stringify(data.user));
      setUser(data.user);
    } catch (e: any) {
      setError(e.message || "Profile update failed");
    }
  };

  // ==========================================
  // Finance Actions
  // ==========================================
  const addFinanceItem = async (item: Omit<FinanceItem, "id" | "userId" | "date"> & { date?: string }) => {
    try {
      const added = await apiFetch("/api/finance", {
        method: "POST",
        body: JSON.stringify(item)
      });
      setFinance(prev => [added, ...prev]);
    } catch (e: any) {
      setError(e.message || "Failed to add financial item");
    }
  };

  const updateFinanceItem = async (id: string, updates: Partial<Omit<FinanceItem, "id" | "userId">>) => {
    try {
      const updated = await apiFetch(`/api/finance/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates)
      });
      if (updates.status === "refunded") {
        const freshFinance = await apiFetch("/api/finance");
        setFinance(freshFinance);
      } else {
        setFinance(prev => prev.map(f => f.id === id ? updated : f));
      }
    } catch (e: any) {
      setError(e.message || "Failed to update financial item");
    }
  };

  const deleteFinanceItem = async (id: string) => {
    try {
      await apiFetch(`/api/finance/${id}`, { method: "DELETE" });
      setFinance(prev => prev.filter(f => f.id !== id));
    } catch (e: any) {
      setError(e.message || "Failed to delete item");
    }
  };

  // ==========================================
  // Workspace Actions
  // ==========================================
  const addWorkspace = async (ws: Omit<Workspace, "id" | "userId" | "createdAt">) => {
    try {
      const added = await apiFetch("/api/workspaces", {
        method: "POST",
        body: JSON.stringify(ws)
      });
      setWorkspaces(prev => [...prev, added]);
    } catch (e: any) {
      setError(e.message || "Failed to add workspace");
    }
  };

  const deleteWorkspace = async (id: string) => {
    try {
      await apiFetch(`/api/workspaces/${id}`, { method: "DELETE" });
      setWorkspaces(prev => prev.filter(w => w.id !== id));
      // Cascade-filter state to match database deletion
      setNotes(prev => prev.filter(n => n.workspaceId !== id));
      setLinks(prev => prev.filter(l => l.workspaceId !== id));
      setDocuments(prev => prev.filter(d => d.workspaceId !== id));
    } catch (e: any) {
      setError(e.message || "Failed to delete workspace");
    }
  };

  // ==========================================
  // Notes Actions
  // ==========================================
  const addNote = async (note: Omit<Note, "id" | "userId" | "updatedAt">) => {
    try {
      const added = await apiFetch("/api/notes", {
        method: "POST",
        body: JSON.stringify(note)
      });
      setNotes(prev => [added, ...prev]);
    } catch (e: any) {
      setError(e.message || "Failed to add note");
    }
  };

  const updateNote = async (id: string, updates: Partial<Omit<Note, "id" | "userId">>) => {
    try {
      const updated = await apiFetch(`/api/notes/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates)
      });
      setNotes(prev => prev.map(n => n.id === id ? updated : n));
    } catch (e: any) {
      setError(e.message || "Failed to update note");
    }
  };

  const deleteNote = async (id: string) => {
    try {
      await apiFetch(`/api/notes/${id}`, { method: "DELETE" });
      setNotes(prev => prev.filter(n => n.id !== id));
    } catch (e: any) {
      setError(e.message || "Failed to delete note");
    }
  };

  // ==========================================
  // Links Actions
  // ==========================================
  const addLink = async (link: Omit<SavedLink, "id" | "userId" | "savedAt">) => {
    try {
      const added = await apiFetch("/api/links", {
        method: "POST",
        body: JSON.stringify(link)
      });
      setLinks(prev => [added, ...prev]);
    } catch (e: any) {
      setError(e.message || "Failed to add link");
    }
  };

  const deleteLink = async (id: string) => {
    try {
      await apiFetch(`/api/links/${id}`, { method: "DELETE" });
      setLinks(prev => prev.filter(l => l.id !== id));
    } catch (e: any) {
      setError(e.message || "Failed to delete link");
    }
  };

  // ==========================================
  // Documents Actions
  // ==========================================
  const addDocument = async (doc: Omit<DocumentMeta, "id" | "userId" | "uploadedAt">) => {
    try {
      const added = await apiFetch("/api/documents", {
        method: "POST",
        body: JSON.stringify(doc)
      });
      setDocuments(prev => [added, ...prev]);
    } catch (e: any) {
      setError(e.message || "Failed to add document metadata");
    }
  };

  const deleteDocument = async (id: string) => {
    try {
      await apiFetch(`/api/documents/${id}`, { method: "DELETE" });
      setDocuments(prev => prev.filter(d => d.id !== id));
    } catch (e: any) {
      setError(e.message || "Failed to delete document metadata");
    }
  };

  // ==========================================
  // Reminders Actions
  // ==========================================
  const addReminder = async (rem: Omit<Reminder, "id" | "userId" | "isCompleted" | "createdAt">) => {
    try {
      const added = await apiFetch("/api/reminders", {
        method: "POST",
        body: JSON.stringify(rem)
      });
      setReminders(prev => [added, ...prev]);
    } catch (e: any) {
      setError(e.message || "Failed to add reminder");
    }
  };

  const toggleReminder = async (id: string) => {
    try {
      const updated = await apiFetch(`/api/reminders/${id}/toggle`, { method: "PATCH" });
      setReminders(prev => prev.map(r => r.id === id ? updated : r));
    } catch (e: any) {
      setError(e.message || "Failed to toggle reminder");
    }
  };

  const updateReminder = async (id: string, updates: Partial<Omit<Reminder, "id" | "userId" | "createdAt">>) => {
    try {
      const updated = await apiFetch(`/api/reminders/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates)
      });
      setReminders(prev => prev.map(r => r.id === id ? updated : r));
    } catch (e: any) {
      setError(e.message || "Failed to update reminder");
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      await apiFetch(`/api/reminders/${id}`, { method: "DELETE" });
      setReminders(prev => prev.filter(r => r.id !== id));
    } catch (e: any) {
      setError(e.message || "Failed to delete reminder");
    }
  };

  // ==========================================
  // AI Chat Actions
  // ==========================================
  const askAI = async (message: string) => {
    const userMsg: ChatMessage = {
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      role: "user",
      content: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    setChatHistory(prev => [...prev, userMsg]);
    setAiLoading(true);

    try {
      // Map history to standard payload format
      const mappedHistory = chatHistory.map(h => ({
        role: h.role,
        content: h.content
      }));

      const data = await apiFetch("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message, chatHistory: mappedHistory })
      });

      const assistantMsg: ChatMessage = {
        id: "msg_" + Math.random().toString(36).substr(2, 9),
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      
      setChatHistory(prev => [...prev, assistantMsg]);
    } catch (e: any) {
      const errorMsg: ChatMessage = {
        id: "msg_" + Math.random().toString(36).substr(2, 9),
        role: "assistant",
        content: `Error: ${e.message || "Failed to communicate with LifeOS AI. Please verify your Groq API Key is loaded."}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, errorMsg]);
    } finally {
      setAiLoading(false);
    }
  };

  const clearChat = () => {
    setChatHistory([]);
  };

  return (
    <NexusContext.Provider value={{
      user,
      token,
      loading,
      error,
      workspaces,
      finance,
      notes,
      links,
      documents,
      reminders,
      chatHistory,
      aiLoading,
      currentView,
      setView,
      selectedNoteId,
      setSelectedNoteId,
      noteDraftWorkspaceId,
      setNoteDraftWorkspaceId,
      activeWorkspaceId,
      setActiveWorkspaceId,
      activeRefundToConfirm,
      setActiveRefundToConfirm,
      activeSnoozeRefund,
      setActiveSnoozeRefund,
      login,
      register,
      logout,
      updateProfile,
      refreshAll,
      addFinanceItem,
      updateFinanceItem,
      deleteFinanceItem,
      addWorkspace,
      deleteWorkspace,
      addNote,
      updateNote,
      deleteNote,
      addLink,
      deleteLink,
      addDocument,
      deleteDocument,
      addReminder,
      toggleReminder,
      updateReminder,
      deleteReminder,
      askAI,
      clearChat
    }}>
      {children}
    </NexusContext.Provider>
  );
};

export const useNexus = () => {
  const context = useContext(NexusContext);
  if (context === undefined) {
    throw new Error("useNexus must be used within a NexusProvider");
  }
  return context;
};
