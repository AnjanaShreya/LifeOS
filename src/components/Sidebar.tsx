import React from "react";
import { useNexus } from "../context/NexusContext.js";

interface SidebarProps {
  currentView: string;
  setView: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, setView }) => {
  const { user, logout } = useNexus();

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: "dashboard" },
    { id: "finance", label: "Finance", icon: "payments" },
    { id: "analytics", label: "Analytics", icon: "analytics" },
    { id: "workspaces", label: "Workspaces", icon: "grid_view" },
    { id: "notes", label: "Notes", icon: "description" },
    { id: "assistant", label: "AI Assistant", icon: "smart_toy", highlight: true },
    { id: "settings", label: "Settings", icon: "tune" }
  ];

  return (
    <aside id="nexus-sidebar" className="fixed left-0 top-0 h-full w-[260px] bg-[#0e0e10] border-r border-white/10 hidden lg:flex flex-col p-4 gap-3 z-50">
      <div className="flex flex-col gap-1 mb-8 px-2">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-[#7c3aed] flex items-center justify-center">
            <span className="material-symbols-outlined text-white" style={{ fontVariationSettings: "'FILL' 1" }}>dataset</span>
          </div>
          <h1 className="font-display text-2xl text-[#d2bbff] font-bold">LifeOS</h1>
        </div>
        <p className="font-mono text-[10px] text-[#ccc3d8]/60 uppercase tracking-widest pl-1">Life Management</p>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 cursor-pointer ${
                isActive
                  ? "text-[#d2bbff] border-l-2 border-[#d2bbff] bg-white/5 font-bold"
                  : "text-[#ccc3d8]/60 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span 
                className="material-symbols-outlined" 
                style={item.highlight || isActive ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto pt-4 border-t border-white/5 space-y-1">
        <div className="px-3 py-2 text-xs text-[#ccc3d8]/40 font-mono">
          SYSTEM STATUS: ONLINE
        </div>
        {user && (
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[#ffb4ab] hover:bg-white/5 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Sign Out</span>
          </button>
        )}
      </div>
    </aside>
  );
};
