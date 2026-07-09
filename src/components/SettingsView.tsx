import React, { useState } from "react";
import { useNexus } from "../context/NexusContext.js";
import { getCurrencySymbol } from "../utils/currency.js";

export const SettingsView: React.FC = () => {
  const { user, updateProfile, error } = useNexus();

  // Local state for editable profile fields
  const [name, setName] = useState(user?.name || "");
  const [tier, setTier] = useState<"Free" | "Pro">(user?.tier || "Pro");
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccessMsg(null);
    try {
      await updateProfile(name, tier);
      setSuccessMsg("Profile preferences saved successfully!");
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const getCurrencyName = (code?: string) => {
    switch (code) {
      case "INR": return "Indian Rupee (₹)";
      case "EUR": return "Euro (€)";
      case "GBP": return "British Pound (£)";
      case "JPY": return "Japanese Yen (¥)";
      case "USD":
      default: return "US Dollar ($)";
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300">
      
      {/* Title Header */}
      <div className="flex flex-col gap-1.5 border-b border-white/5 pb-5">
        <h3 className="font-display font-bold text-2xl text-[#d2bbff] flex items-center gap-2">
          <span className="material-symbols-outlined text-2xl">tune</span>
          <span>LifeOS Settings & Manual</span>
        </h3>
        <p className="text-xs text-[#ccc3d8]/60">
          Manage your account cryptographic identities, active tiers, and consult the system operation manual.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column - Form & Credentials */}
        <div className="lg:col-span-5 space-y-6">
          
          <form onSubmit={handleSaveProfile} className="bg-[#131315] border border-white/10 rounded-xl p-6 shadow-xl space-y-5">
            <h4 className="font-bold text-sm text-[#d2bbff] flex items-center gap-2 border-b border-white/5 pb-3">
              <span className="material-symbols-outlined text-base">manage_accounts</span>
              <span>Account Identity Preferences</span>
            </h4>

            {successMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs p-3 rounded-lg flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                <span>{successMsg}</span>
              </div>
            )}

            {error && (
              <div className="bg-[#93000a]/15 border border-[#93000a]/30 text-[#ffb4ab] text-xs p-3 rounded-lg">
                {error}
              </div>
            )}

            {/* Legal Name */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/60 mb-1.5 tracking-wider">Full Legal Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Carter"
                className="w-full bg-[#201f22] border border-white/10 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50 transition-all"
              />
            </div>

            {/* Account Tier */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/60 mb-1.5 tracking-wider">Account Tier</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as "Free" | "Pro")}
                className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors"
              >
                <option value="Free">Free Basic Vault</option>
                <option value="Pro">Pro Enterprise Identity</option>
              </select>
            </div>

            {/* Email - Immutable */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1.5 tracking-wider flex items-center gap-1">
                <span>E2E Sync Verification ID</span>
                <span className="material-symbols-outlined text-[10px]">lock</span>
              </label>
              <input
                type="text"
                disabled
                value={user?.email || ""}
                className="w-full bg-white/[0.02] border border-white/5 rounded-lg p-3 text-xs text-gray-500 focus:outline-none cursor-not-allowed font-mono"
              />
              <p className="text-[9px] text-[#ccc3d8]/30 font-mono mt-1">Verified primary secure synchronization key.</p>
            </div>

            {/* Currency - Immutable */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1.5 tracking-wider flex items-center gap-1">
                <span>Account Currency Vault</span>
                <span className="material-symbols-outlined text-[10px]">lock</span>
              </label>
              <div className="w-full bg-white/[0.02] border border-white/5 rounded-lg p-3 text-xs text-gray-500 flex items-center justify-between font-mono">
                <span>{getCurrencyName(user?.currency)}</span>
                <span className="bg-white/5 text-[10px] px-2 py-0.5 rounded font-mono text-gray-400 font-bold">{getCurrencySymbol(user?.currency)}</span>
              </div>
              <p className="text-[9px] text-[#ffb4ab]/50 font-mono mt-1 italic">
                Set on account creation. Lock-in protects transactional calculation parity.
              </p>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-[#7c3aed] text-white py-3 rounded-lg text-xs font-semibold hover:bg-opacity-90 disabled:opacity-50 transition-all font-mono tracking-wider cursor-pointer"
            >
              {isSaving ? "SAVING SECURE KEYS..." : "SAVE PROFILE PREFERENCES"}
            </button>
          </form>

          {/* Cryptographic Ledger Health Card */}
          <div className="bg-[#131315]/40 border border-white/5 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-xs text-[#89ceff] flex items-center gap-1.5 font-mono uppercase">
              <span className="material-symbols-outlined text-sm">shield</span>
              <span>AES-256 Secure Ledger</span>
            </h4>
            <p className="text-[11px] text-[#ccc3d8]/70 leading-relaxed">
              Your financial ledger inflows and outflows are compartmentalized into a client-isolated key database. Any updates made are cryptographically tracked against your session tokens.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[10px] font-mono text-[#81c784] font-semibold">Security Engine: Active & Synchronized</span>
            </div>
          </div>

        </div>

        {/* Right Column - User Manual / Instructions */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#131315] border border-white/10 rounded-xl p-6 shadow-xl space-y-6">
            <div className="border-b border-white/5 pb-3">
              <h4 className="font-bold text-sm text-[#d2bbff] flex items-center gap-2">
                <span className="material-symbols-outlined text-base">import_contacts</span>
                <span>LifeOS Core Workspace Manual</span>
              </h4>
              <p className="text-[11px] text-[#ccc3d8]/50 mt-1">
                Learn how to fully operate and maximize your digital life ecosystem.
              </p>
            </div>

            {/* Quick Tutorial Sections */}
            <div className="space-y-4">
              
              {/* Dashboard module */}
              <div className="p-4 bg-white/[0.01] border border-white/5 rounded-lg hover:border-white/10 transition-colors">
                <h5 className="font-bold text-white text-xs flex items-center gap-1.5 text-[#ffd260] mb-2 font-mono uppercase tracking-wider">
                  <span className="material-symbols-outlined text-sm">dashboard</span>
                  <span>Ecosystem Dashboard</span>
                </h5>
                <p className="text-xs text-[#ccc3d8]/80 leading-relaxed">
                  The dashboard is your central processing hub. It showcases high-level aggregate information, including upcoming bill warnings, decrypted outflows, and quick-save widgets. Use this interface to quickly note down fleeting ideas or register active reminders.
                </p>
              </div>

              {/* Finance ledger module */}
              <div className="p-4 bg-white/[0.01] border border-white/5 rounded-lg hover:border-white/10 transition-colors">
                <h5 className="font-bold text-white text-xs flex items-center gap-1.5 text-[#89ceff] mb-2 font-mono uppercase tracking-wider">
                  <span className="material-symbols-outlined text-sm">payments</span>
                  <span>Financial AES Ledger</span>
                </h5>
                <p className="text-xs text-[#ccc3d8]/80 leading-relaxed">
                  Track bills, expenses, subscriptions, and recurring income in real-time. The ledger dynamically aggregates values and projects future financial obligations. Tap on any item to view full ledger nodes, process scheduled reminders directly into outflows, or edit active configurations.
                </p>
              </div>

              {/* Workspaces silo module */}
              <div className="p-4 bg-white/[0.01] border border-white/5 rounded-lg hover:border-white/10 transition-colors">
                <h5 className="font-bold text-white text-xs flex items-center gap-1.5 text-[#ffb784] mb-2 font-mono uppercase tracking-wider">
                  <span className="material-symbols-outlined text-sm">grid_view</span>
                  <span>Workspace Silos</span>
                </h5>
                <p className="text-xs text-[#ccc3d8]/80 leading-relaxed">
                  Separate your personal digital life into clean, isolated project containers. Inside each workspace, you can manage secure asset sheets, compile project notes, and save resource URLs with our quick-copy clipboard action to speed up your daily workflows.
                </p>
              </div>

              {/* Knowledge notes module */}
              <div className="p-4 bg-white/[0.01] border border-white/5 rounded-lg hover:border-white/10 transition-colors">
                <h5 className="font-bold text-white text-xs flex items-center gap-1.5 text-[#d2bbff] mb-2 font-mono uppercase tracking-wider">
                  <span className="material-symbols-outlined text-sm">description</span>
                  <span>Knowledge Notebooks</span>
                </h5>
                <p className="text-xs text-[#ccc3d8]/80 leading-relaxed">
                  Your secure, clean notebook workspace. Perfect for brainstorming sessions, logging thoughts, or drafting articles. All note blocks auto-save securely to preserve your workflow and keep you organized.
                </p>
              </div>

            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
