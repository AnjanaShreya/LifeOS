import React, { useState } from "react";
import { NexusProvider, useNexus } from "./context/NexusContext.js";
import { Sidebar } from "./components/Sidebar.js";
import { Header } from "./components/Header.js";
import { DashboardView } from "./components/DashboardView.js";
import { FinanceView } from "./components/FinanceView.js";
import { WorkspacesView } from "./components/WorkspacesView.js";
import { NotesView } from "./components/NotesView.js";
import { AIAssistantView } from "./components/AIAssistantView.js";
import { AuthView } from "./components/AuthView.js";
import { SettingsView } from "./components/SettingsView.js";
import { AnalyticsView } from "./components/AnalyticsView.js";
import { RefundModals } from "./components/RefundModals.js";

function AppContent() {
  const { token, loading, currentView, setView } = useNexus();

  // Show a premium glassmorphic loader while loading auth
  if (loading) {
    return (
      <div className="min-h-screen bg-[#030303] text-[#e5e1e4] flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 rounded-full border-t-2 border-[#d2bbff] animate-spin"></div>
        <p className="font-mono text-xs text-[#ccc3d8]/40 tracking-wider">DECRYPTING SECURITY VAULTS...</p>
      </div>
    );
  }

  // If not signed in, show Auth Screen
  if (!token) {
    return <AuthView />;
  }

  // Get active view's name to display in the Header
  const getHeaderTitle = () => {
    switch (currentView) {
      case "dashboard": return "Ecosystem Dashboard";
      case "finance": return "AES Ledger Vault";
      case "analytics": return "Stochastic Analytics";
      case "workspaces": return "Isolated Workspaces";
      case "notes": return "Digital Notes Catalog";
      case "assistant": return "LifeOS AI Intelligence";
      case "settings": return "Settings & Manual";
      default: return "LifeOS Life";
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-[#e5e1e4] flex">
      
      {/* Dynamic atmospheric ambient lighting points */}
      <div className="fixed top-[-15%] left-[-10%] w-[50%] h-[50%] bg-[#d2bbff]/5 blur-[150px] rounded-full pointer-events-none z-0"></div>
      <div className="fixed bottom-[-15%] right-[-10%] w-[40%] h-[40%] bg-[#89ceff]/5 blur-[130px] rounded-full pointer-events-none z-0"></div>

      {/* Persistent Left Sidebar */}
      <Sidebar currentView={currentView} setView={setView} />

      {/* Primary Layout area */}
      <div className={`flex-1 lg:ml-[260px] ${currentView === "assistant" ? "h-screen overflow-hidden" : "min-h-screen"} flex flex-col relative z-10 pb-20 lg:pb-0`}>
        
        {/* Sticky Header block */}
        <Header title={getHeaderTitle()} />

        {/* Primary views selection panel */}
        <main className={`flex-1 ${currentView === "assistant" ? "p-0 overflow-hidden flex flex-col h-full" : "p-6 lg:p-8"}`}>
          {currentView === "dashboard" && <DashboardView />}
          {currentView === "finance" && <FinanceView />}
          {currentView === "analytics" && <AnalyticsView />}
          {currentView === "workspaces" && <WorkspacesView />}
          {currentView === "notes" && <NotesView />}
          {currentView === "assistant" && <AIAssistantView />}
          {currentView === "settings" && <SettingsView />}
        </main>
      </div>

      {/* Mobile Bottom Navigation (Visible on small screen viewport only) */}
      <nav id="mobile-nav" className="lg:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 py-2 pb-safe bg-[#0e0e10]/95 backdrop-blur-xl border-t border-white/10 shadow-2xl">
        <button 
          onClick={() => setView("dashboard")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-colors ${currentView === "dashboard" ? "text-[#d2bbff]" : "text-[#ccc3d8]/40"}`}
        >
          <span className="material-symbols-outlined text-[20px]" style={currentView === "dashboard" ? { fontVariationSettings: "'FILL' 1" } : {}}>home</span>
          <span className="text-[9px] font-mono mt-0.5">Home</span>
        </button>
        <button 
          onClick={() => setView("finance")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-colors ${currentView === "finance" ? "text-[#d2bbff]" : "text-[#ccc3d8]/40"}`}
        >
          <span className="material-symbols-outlined text-[20px]" style={currentView === "finance" ? { fontVariationSettings: "'FILL' 1" } : {}}>payments</span>
          <span className="text-[9px] font-mono mt-0.5">Finance</span>
        </button>
        <button 
          onClick={() => setView("analytics")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-colors ${currentView === "analytics" ? "text-[#d2bbff]" : "text-[#ccc3d8]/40"}`}
        >
          <span className="material-symbols-outlined text-[20px]" style={currentView === "analytics" ? { fontVariationSettings: "'FILL' 1" } : {}}>analytics</span>
          <span className="text-[9px] font-mono mt-0.5">Charts</span>
        </button>
        <button 
          onClick={() => setView("workspaces")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-colors ${currentView === "workspaces" ? "text-[#d2bbff]" : "text-[#ccc3d8]/40"}`}
        >
          <span className="material-symbols-outlined text-[20px]" style={currentView === "workspaces" ? { fontVariationSettings: "'FILL' 1" } : {}}>grid_view</span>
          <span className="text-[9px] font-mono mt-0.5">Silos</span>
        </button>
        <button 
          onClick={() => setView("notes")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-colors ${currentView === "notes" ? "text-[#d2bbff]" : "text-[#ccc3d8]/40"}`}
        >
          <span className="material-symbols-outlined text-[20px]" style={currentView === "notes" ? { fontVariationSettings: "'FILL' 1" } : {}}>description</span>
          <span className="text-[9px] font-mono mt-0.5">Notes</span>
        </button>
        <button 
          onClick={() => setView("assistant")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-colors ${currentView === "assistant" ? "text-[#d2bbff]" : "text-[#ccc3d8]/40"}`}
        >
          <span className="material-symbols-outlined text-[20px]" style={currentView === "assistant" ? { fontVariationSettings: "'FILL' 1" } : {}}>smart_toy</span>
          <span className="text-[9px] font-mono mt-0.5">AI</span>
        </button>
      </nav>

      {/* Global Refund Confirmation and Snoozing Dialog System */}
      <RefundModals />

    </div>
  );
}

import { CustomProvider } from "rsuite";

export default function App() {
  return (
    <CustomProvider theme="dark">
      <NexusProvider>
        <AppContent />
      </NexusProvider>
    </CustomProvider>
  );
}
