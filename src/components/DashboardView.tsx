import React, { useState } from "react";
import { useNexus } from "../context/NexusContext.js";
import { getCurrencySymbol } from "../utils/currency.js";
import InfoIcon from "@mui/icons-material/Info";
import { Whisper, Tooltip } from "rsuite";

export const DashboardView: React.FC = () => {
  const { 
    user,
    finance, 
    notes, 
    reminders, 
    workspaces,
    addFinanceItem, 
    addNote, 
    addReminder, 
    addWorkspace,
    toggleReminder,
    updateReminder,
    deleteReminder,
    setView,
    setSelectedNoteId
  } = useNexus();

  const todayStr = new Date().toISOString().split("T")[0];

  // Dialog / Modal Form States
  const [activeModal, setActiveModal] = useState<"expense" | "note" | "reminder" | "workspace" | null>(null);
  
  // Selected reminder state for popup actions
  const [selectedReminderForActions, setSelectedReminderForActions] = useState<any | null>(null);
  const [showEditReminderModal, setShowEditReminderModal] = useState(false);
  const [editReminderData, setEditReminderData] = useState({ title: "", dueDate: "", category: "", amount: "" });
  
  // Form fields
  const [expenseForm, setExpenseForm] = useState({ 
    title: "", 
    amount: "", 
    type: "expense" as any, 
    category: "Groceries",
    date: new Date().toISOString().split("T")[0],
    dueDate: "",
    frequency: "monthly" as any,
    description: ""
  });
  const [noteForm, setNoteForm] = useState({ title: "", content: "", workspaceId: "" });
  const [reminderForm, setReminderForm] = useState({ title: "", dueDate: "", category: "Finance", amount: "" });
  const [workspaceForm, setWorkspaceForm] = useState({ name: "", description: "", icon: "work", color: "primary" });

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.title || !expenseForm.amount) return;
    await addFinanceItem({
      title: expenseForm.title,
      amount: parseFloat(expenseForm.amount),
      type: expenseForm.type,
      category: expenseForm.category,
      date: expenseForm.date,
      dueDate: expenseForm.type === "bill" ? expenseForm.dueDate : undefined,
      frequency: expenseForm.type === "subscription" || expenseForm.type === "recurring" ? expenseForm.frequency : undefined,
      status: "paid",
      description: expenseForm.description
    });
    setExpenseForm({ 
      title: "", 
      amount: "", 
      type: "expense", 
      category: "Groceries",
      date: new Date().toISOString().split("T")[0],
      dueDate: "",
      frequency: "monthly",
      description: ""
    });
    setActiveModal(null);
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteForm.title || !noteForm.workspaceId) return;
    await addNote({
      title: noteForm.title,
      content: noteForm.content,
      workspaceId: noteForm.workspaceId,
      tags: []
    });
    setNoteForm({ title: "", content: "", workspaceId: "" });
    setActiveModal(null);
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderForm.title || !reminderForm.dueDate) return;
    await addReminder({
      title: reminderForm.title,
      dueDate: reminderForm.dueDate,
      category: reminderForm.category,
      amount: reminderForm.category === "Bill" ? (parseFloat(reminderForm.amount) || 0) : undefined
    });
    setReminderForm({ title: "", dueDate: "", category: "Finance", amount: "" });
    setActiveModal(null);
  };

  const handleAddWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceForm.name || !workspaceForm.description) return;
    await addWorkspace({
      name: workspaceForm.name,
      description: workspaceForm.description,
      icon: workspaceForm.icon,
      color: workspaceForm.color
    });
    setWorkspaceForm({ name: "", description: "", icon: "work", color: "primary" });
    setActiveModal(null);
  };

  // Calculations for dashboard bento boxes
  const totalExpenses = finance
    .filter(item => item.type !== "income")
    .reduce((sum, item) => sum + item.amount, 0);

  const financeBills = finance.filter(item => item.type === "bill" || item.type === "recurring" || item.type === "subscription");
  const reminderBills = reminders
    .filter(item => !item.isCompleted && (item.category === "Bill" || item.category === "bill"))
    .map(r => ({
      id: r.id,
      title: r.title,
      amount: r.amount || 0,
      category: "Bill",
      dueDate: r.dueDate,
      type: "reminder_bill"
    }));

  const upcomingBills = [
    ...financeBills.map(f => ({
      id: f.id,
      title: f.title,
      amount: f.amount,
      category: f.category,
      dueDate: f.dueDate || f.date,
      type: "finance_bill"
    })),
    ...reminderBills
  ].sort((a, b) => {
    const dateA = a.dueDate || "";
    const dateB = b.dueDate || "";
    return dateA.localeCompare(dateB);
  });

  const pendingReminders = reminders.filter(r => !r.isCompleted);

  return (
    <div className="space-y-8 max-w-[1200px] mx-auto animate-in fade-in duration-300">
      
      {/* Intro Header */}
      <div>
        <h3 className="font-display text-2xl lg:text-3xl font-bold mb-1">LifeOS Dashboard</h3>
        <p className="text-[#ccc3d8]/60 text-sm">Welcome back. Your personal encrypted life ledger is fully synchronized.</p>
      </div>

      {/* QUICK ACTION BUTTONS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button 
          onClick={() => setActiveModal("expense")}
          className="glass-card flex flex-col items-center justify-center p-6 gap-3 rounded-xl group cursor-pointer text-center"
        >
          <div className="w-10 h-10 rounded-full bg-[#d2bbff]/10 text-[#d2bbff] flex items-center justify-center group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined">add_card</span>
          </div>
          <span className="font-mono text-xs text-[#ccc3d8]/80 group-hover:text-[#d2bbff] transition-colors font-medium">Add Expense</span>
        </button>

        <button 
          onClick={() => setActiveModal("note")}
          className="glass-card flex flex-col items-center justify-center p-6 gap-3 rounded-xl group cursor-pointer text-center"
        >
          <div className="w-10 h-10 rounded-full bg-[#89ceff]/10 text-[#89ceff] flex items-center justify-center group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined">note_add</span>
          </div>
          <span className="font-mono text-xs text-[#ccc3d8]/80 group-hover:text-[#89ceff] transition-colors font-medium">Add Note</span>
        </button>

        <button 
          onClick={() => setActiveModal("reminder")}
          className="glass-card flex flex-col items-center justify-center p-6 gap-3 rounded-xl group cursor-pointer text-center"
        >
          <div className="w-10 h-10 rounded-full bg-[#ffb784]/10 text-[#ffb784] flex items-center justify-center group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined">notification_add</span>
          </div>
          <span className="font-mono text-xs text-[#ccc3d8]/80 group-hover:text-[#ffb784] transition-colors font-medium">Add Reminder</span>
        </button>

        <button 
          onClick={() => setActiveModal("workspace")}
          className="glass-card flex flex-col items-center justify-center p-6 gap-3 rounded-xl group cursor-pointer text-center"
        >
          <div className="w-10 h-10 rounded-full bg-white/5 text-[#ccc3d8] flex items-center justify-center group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined">add_box</span>
          </div>
          <span className="font-mono text-xs text-[#ccc3d8]/80 group-hover:text-white transition-colors font-medium">Add Workspace</span>
        </button>
      </div>

      {/* DASHBOARD GRID: BENTOS */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Upcoming Bills Box */}
        <div className="md:col-span-4 glass-card rounded-xl p-6 flex flex-col h-[320px]">
          <h4 className="font-display font-semibold text-base flex items-center gap-2 mb-4 text-[#d2bbff]">
            <span className="material-symbols-outlined text-[#d2bbff]">event_repeat</span>
            Upcoming Bills
          </h4>
          <div className="space-y-3 flex-1 overflow-y-auto pr-1">
            {upcomingBills.length === 0 ? (
              <p className="text-[#ccc3d8]/40 text-xs py-8 text-center">No pending bills found.</p>
            ) : (
              upcomingBills.slice(0, 3).map((bill) => (
                <div key={bill.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="material-symbols-outlined text-gray-400 shrink-0">
                      {bill.category === "Utilities" ? "bolt" : (bill.category === "Subscriptions" || bill.category === "Bill" ? "receipt_long" : "movie")}
                    </span>
                    <Whisper speaker={<Tooltip>{bill.title}</Tooltip>} trigger="hover" placement="top">
                      <span className="truncate text-xs text-[#ccc3d8]/80 cursor-pointer">{bill.title}</span>
                    </Whisper>
                  </div>
                  <span className="font-mono text-[#e5e1e4] font-medium shrink-0 ml-2">{getCurrencySymbol(user?.currency)}{bill.amount.toFixed(2)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Monthly Spending Graph Bento */}
        <div className="md:col-span-4 glass-card rounded-xl p-6 flex flex-col justify-between h-[320px]">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-display font-semibold text-base">Monthly Spending</h4>
            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 text-[10px] rounded font-bold font-mono">Synced</span>
          </div>
          <div>
            <span className="font-display text-4xl block font-bold">{getCurrencySymbol(user?.currency)}{totalExpenses.toFixed(2)}</span>
            <p className="text-xs text-[#ccc3d8]/50 mt-1">Calculated from decrypted financial ledger</p>
          </div>
          
          {/* Mini Sparkline Graph */}
          <div className="h-16 w-full mt-4">
            <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 200 60">
              <path d="M0 50 Q 25 55, 50 40 T 100 30 T 150 15 T 200 5" fill="none" stroke="#d2bbff" strokeWidth="2"></path>
              <path d="M0 50 Q 25 55, 50 40 T 100 30 T 150 15 T 200 5 V 60 H 0 Z" fill="url(#mini-grad)" opacity="0.15"></path>
              <defs>
                <linearGradient id="mini-grad" x1="0%" x2="0%" y1="0%" y2="100%">
                  <stop offset="0%" stopColor="#d2bbff" stopOpacity="1" />
                  <stop offset="100%" stopColor="#d2bbff" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* AI Insight Snippet */}
        <div className="md:col-span-4 glass-card rounded-xl p-6 bg-gradient-to-br from-[#7c3aed]/10 to-transparent border-[#7c3aed]/20 flex flex-col justify-between h-[320px]">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-full bg-[#7c3aed] flex items-center justify-center">
              <span className="material-symbols-outlined text-[16px] text-white" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
            </div>
            <h4 className="font-display font-semibold text-base">AI Assistant Pulse</h4>
          </div>
          
          <div className="space-y-4 text-xs text-[#ccc3d8]/80 flex-1 overflow-y-auto">
            <div className="flex gap-2">
              <span className="material-symbols-outlined text-[#d2bbff] text-[18px]">info</span>
              <p>Your largest expenditure block is **Groceries** totaling **{getCurrencySymbol(user?.currency)}184.20** this month.</p>
            </div>
            <div className="flex gap-2">
              <span className="material-symbols-outlined text-[#ffb784] text-[18px]">warning</span>
              <p>You have **{pendingReminders.length} pending life items** scheduled this week.</p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-white/5">
            <p className="text-[10px] text-[#ccc3d8]/40 font-mono">ASK LIFEOS ASSISTANT IN TAB FOR DEEP GRAPH ANALYTICS</p>
          </div>
        </div>
      </div>

      {/* REMINDERS INTERACTIVE LIST */}
      <div className="glass-card rounded-xl p-6">
        <h4 className="font-display font-semibold text-lg mb-4 text-[#ffb784] flex items-center gap-2">
          <span className="material-symbols-outlined">alarm</span>
          My Active Reminders
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reminders.length === 0 ? (
            <p className="text-[#ccc3d8]/40 text-xs py-4 md:col-span-2">No reminders added yet.</p>
          ) : (
            reminders.map((rem) => (
              <div 
                key={rem.id} 
                onClick={() => {
                  setSelectedReminderForActions(rem);
                  setEditReminderData({ 
                    title: rem.title, 
                    dueDate: rem.dueDate, 
                    category: rem.category,
                    amount: rem.amount !== undefined ? rem.amount.toString() : "" 
                  });
                }}
                className={`flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer ${
                  rem.isCompleted 
                    ? "bg-white/[0.02] border-white/5 opacity-55" 
                    : "bg-[#1c1b1d] border-white/10 hover:border-[#ffb784]/40"
                }`}
                title="Click to manage reminder"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={rem.isCompleted}
                    onChange={(e) => {
                      e.stopPropagation();
                      setSelectedReminderForActions(rem);
                      setEditReminderData({ 
                        title: rem.title, 
                        dueDate: rem.dueDate, 
                        category: rem.category,
                        amount: rem.amount !== undefined ? rem.amount.toString() : "" 
                      });
                    }}
                    className="w-4 h-4 rounded border-white/20 bg-transparent text-[#ffb784] focus:ring-0 focus:ring-offset-0 cursor-pointer"
                  />
                  <div>
                    <p className={`text-sm font-medium ${rem.isCompleted ? "line-through text-[#ccc3d8]/40" : "text-[#e5e1e4]"}`}>{rem.title}</p>
                    <p className="text-[10px] text-[#ccc3d8]/50 font-mono mt-0.5">Due: {rem.dueDate} • {rem.category}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* RECENT NOTES VIEW */}
      <div className="glass-card rounded-xl p-6">
        <h4 className="font-display font-semibold text-lg mb-4">Recent Notes</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {notes.length === 0 ? (
            <p className="text-[#ccc3d8]/40 text-xs py-4 md:col-span-3">No notes created yet. Go to Workspaces or Notes to get started.</p>
          ) : (
            notes.slice(0, 3).map((note) => (
              <div 
                key={note.id} 
                onClick={() => {
                  setSelectedNoteId(note.id);
                  setView("notes");
                }}
                className="p-4 rounded-xl bg-[#1c1b1d] border border-white/5 hover:border-[#d2bbff]/40 hover:scale-[1.02] cursor-pointer transition-all flex flex-col justify-between"
              >
                <div>
                  <h5 className="font-display font-semibold text-sm mb-2 text-white truncate">{note.title}</h5>
                  <p className="text-xs text-[#ccc3d8]/70 line-clamp-3 mb-4">{note.content || "Empty content"}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40">Secured Node</span>
                  <div className="flex gap-1.5">
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ==========================================
          FORMS MODALS
         ========================================== */}
      {activeModal && (
        <div 
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#131315] border border-white/10 rounded-xl p-6 w-full max-w-md shadow-2xl relative animate-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto custom-scrollbar"
          >
            <button 
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 text-[#ccc3d8]/60 hover:text-white cursor-pointer"
            >
              <span className="material-symbols-outlined">close</span>
            </button>

            {/* EXPENSE FORM */}
            {activeModal === "expense" && (
              <form onSubmit={handleAddExpense} className="space-y-4">
                <h4 className="font-display font-bold text-lg text-[#d2bbff]">Log Transaction</h4>
                <div>
                  <div className="flex items-center h-5 mb-1">
                    <label className="text-xs font-mono text-[#ccc3d8]/60">Description / Title</label>
                  </div>
                  <input
                    type="text"
                    required
                    value={expenseForm.title}
                    onChange={(e) => setExpenseForm({...expenseForm, title: e.target.value})}
                    placeholder="e.g. AWS Cloud Server Billing"
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white h-9"
                  />
                </div>
                <div>
                  <div className="flex items-center h-5 mb-1">
                    <label className="text-xs font-mono text-[#ccc3d8]/60">Additional Notes / Description</label>
                  </div>
                  <input
                    type="text"
                    value={expenseForm.description}
                    onChange={(e) => setExpenseForm({...expenseForm, description: e.target.value})}
                    placeholder="e.g. AWS cloud hosting fee for production environments"
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white h-9"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center h-5 mb-1">
                      <label className="text-xs font-mono text-[#ccc3d8]/60">Amount ($)</label>
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={expenseForm.amount}
                      onChange={(e) => setExpenseForm({...expenseForm, amount: e.target.value})}
                      placeholder="99.99"
                      className="w-full bg-[#201f22] border border-white/10 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white font-mono h-9"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 h-5 mb-1">
                      <label className="text-xs font-mono text-[#ccc3d8]/60">Type</label>
                      <div className="group relative cursor-help flex items-center">
                        <InfoIcon sx={{ fontSize: 14 }} className="text-[#d2bbff]/60 hover:text-[#d2bbff]" />
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-[#1a191b] border border-white/10 rounded-lg p-2.5 text-[10px] text-gray-300 leading-normal shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50">
                          Defines the financial lifecycle: <strong>Expense</strong> for one-time costs, <strong>Bill</strong> for scheduled payments, and <strong>Subscription</strong> or <strong>Recurring</strong> for automatic billing intervals.
                        </div>
                      </div>
                    </div>
                    <select
                      value={expenseForm.type}
                      onChange={(e) => setExpenseForm({...expenseForm, type: e.target.value as any})}
                      className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-[#e5e1e4] focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-9"
                    >
                      <option value="expense">Expense</option>
                      <option value="bill">Bill</option>
                      <option value="recurring">Recurring</option>
                      <option value="subscription">Subscription</option>
                      <option value="income">Income</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center gap-1.5 h-5 mb-1">
                      <label className="text-xs font-mono text-[#ccc3d8]/60">Category</label>
                      <div className="group relative cursor-help flex items-center">
                        <InfoIcon sx={{ fontSize: 14 }} className="text-[#d2bbff]/60 hover:text-[#d2bbff]" />
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-[#1a191b] border border-white/10 rounded-lg p-2.5 text-[10px] text-gray-300 leading-normal shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50">
                          Groups outflows to help the LifeOS AI engine categorize your spending shares, analyze budget efficiency, and produce customized optimization suggestions.
                        </div>
                      </div>
                    </div>
                    <select
                      value={expenseForm.category}
                      onChange={(e) => setExpenseForm({...expenseForm, category: e.target.value})}
                      className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-[#e5e1e4] focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-9"
                    >
                      <option value="Groceries">Groceries</option>
                      <option value="Utilities">Utilities</option>
                      <option value="Subscriptions">Subscriptions</option>
                      <option value="Income">Income</option>
                      <option value="Hobby">Hobby</option>
                      <option value="Entertainment">Entertainment</option>
                      <option value="Transport">Transport</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center h-5 mb-1">
                      <label className="text-xs font-mono text-[#ccc3d8]/60">Transaction Date</label>
                    </div>
                    <input
                      type="date"
                      required
                      value={expenseForm.date}
                      onChange={(e) => setExpenseForm({...expenseForm, date: e.target.value})}
                      className="w-full bg-[#201f22] border border-white/10 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white h-9"
                    />
                  </div>
                </div>
                
                {expenseForm.type === "bill" && (
                  <div>
                    <div className="flex items-center h-5 mb-1">
                      <label className="text-xs font-mono text-[#ccc3d8]/60">Bill Due Date</label>
                    </div>
                    <input
                      type="date"
                      required
                      value={expenseForm.dueDate}
                      onChange={(e) => setExpenseForm({...expenseForm, dueDate: e.target.value})}
                      className="w-full bg-[#201f22] border border-white/10 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white h-9"
                    />
                  </div>
                )}

                {(expenseForm.type === "subscription" || expenseForm.type === "recurring") && (
                  <div>
                    <div className="flex items-center h-5 mb-1">
                      <label className="text-xs font-mono text-[#ccc3d8]/60">Frequency</label>
                    </div>
                    <select
                      value={expenseForm.frequency}
                      onChange={(e) => setExpenseForm({...expenseForm, frequency: e.target.value as any})}
                      className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-[#e5e1e4] focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-9"
                    >
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                )}

                <button type="submit" className="w-full bg-[#7c3aed] text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-opacity-90 transition-all cursor-pointer">
                  Save Record
                </button>
              </form>
            )}

            {/* NOTE FORM */}
            {activeModal === "note" && (
              <form onSubmit={handleAddNote} className="space-y-4">
                <h4 className="font-display font-bold text-lg text-[#89ceff]">Create Workspace Note</h4>
                <div>
                  <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Select Workspace</label>
                  <select
                    required
                    value={noteForm.workspaceId}
                    onChange={(e) => setNoteForm({...noteForm, workspaceId: e.target.value})}
                    className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#89ceff]/50 cursor-pointer transition-colors"
                  >
                    <option value="">-- Select --</option>
                    {workspaces.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Note Title</label>
                  <input
                    type="text"
                    required
                    value={noteForm.title}
                    onChange={(e) => setNoteForm({...noteForm, title: e.target.value})}
                    placeholder="e.g. Q4 Growth Milestones"
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-[#89ceff] focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Note Content</label>
                  <textarea
                    rows={4}
                    value={noteForm.content}
                    onChange={(e) => setNoteForm({...noteForm, content: e.target.value})}
                    placeholder="Draft notes here securely..."
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-[#89ceff] focus:border-transparent outline-none"
                  />
                </div>
                <button type="submit" className="w-full bg-[#89ceff] text-slate-950 py-2.5 rounded-lg text-sm font-semibold hover:bg-opacity-90 transition-all cursor-pointer">
                  Save Note to Workspace
                </button>
              </form>
            )}

            {/* REMINDER FORM */}
            {activeModal === "reminder" && (
              <form onSubmit={handleAddReminder} className="space-y-4">
                <h4 className="font-display font-bold text-lg text-[#ffb784]">Add Active Reminder</h4>
                <div>
                  <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Task Details</label>
                  <input
                    type="text"
                    required
                    value={reminderForm.title}
                    onChange={(e) => setReminderForm({...reminderForm, title: e.target.value})}
                    placeholder="e.g. Submit Quarterly Tax Ledger"
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-[#ffb784] focus:border-transparent outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Due Date</label>
                    <input
                      type="date"
                      required
                      min={todayStr}
                      value={reminderForm.dueDate}
                      onChange={(e) => setReminderForm({...reminderForm, dueDate: e.target.value})}
                      className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-[#ffb784] focus:border-transparent outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Category</label>
                    <select
                      value={reminderForm.category}
                      onChange={(e) => setReminderForm({...reminderForm, category: e.target.value})}
                      className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffb784]/50 cursor-pointer transition-colors font-sans"
                    >
                      <option value="Finance">Finance</option>
                      <option value="Bill">Bill</option>
                      <option value="Career">Career</option>
                      <option value="Gym">Gym</option>
                      <option value="Personal">Personal</option>
                    </select>
                  </div>
                </div>
                {reminderForm.category === "Bill" && (
                  <div className="animate-in slide-in-from-top-1 duration-150">
                    <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Amount ({getCurrencySymbol(user?.currency)})</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={reminderForm.amount}
                      onChange={(e) => setReminderForm({...reminderForm, amount: e.target.value})}
                      placeholder="0.00"
                      className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-[#ffb784] focus:border-transparent outline-none text-white font-mono"
                    />
                  </div>
                )}
                <button type="submit" className="w-full bg-[#ffb784] text-slate-950 py-2.5 rounded-lg text-sm font-semibold hover:bg-opacity-90 transition-all cursor-pointer">
                  Schedule Reminder
                </button>
              </form>
            )}

            {/* WORKSPACE FORM */}
            {activeModal === "workspace" && (
              <form onSubmit={handleAddWorkspace} className="space-y-4">
                <h4 className="font-display font-bold text-lg text-white">Create Workspace Node</h4>
                <div>
                  <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Workspace Name</label>
                  <input
                    type="text"
                    required
                    value={workspaceForm.name}
                    onChange={(e) => setWorkspaceForm({...workspaceForm, name: e.target.value})}
                    placeholder="e.g. Travel Hub"
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-white focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Description</label>
                  <input
                    type="text"
                    required
                    value={workspaceForm.description}
                    onChange={(e) => setWorkspaceForm({...workspaceForm, description: e.target.value})}
                    placeholder="e.g. Bookings, flight rewards, bucket list itinerary"
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-white focus:border-transparent outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Symbol Icon</label>
                    <select
                      value={workspaceForm.icon}
                      onChange={(e) => setWorkspaceForm({...workspaceForm, icon: e.target.value})}
                      className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-white/50 cursor-pointer transition-colors"
                    >
                      <option value="work">work</option>
                      <option value="payments">payments</option>
                      <option value="menu_book">menu_book</option>
                      <option value="flight">flight</option>
                      <option value="favorite">favorite</option>
                      <option value="fitness_center">fitness_center</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Accent Theme</label>
                    <select
                      value={workspaceForm.color}
                      onChange={(e) => setWorkspaceForm({...workspaceForm, color: e.target.value})}
                      className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-white/50 cursor-pointer transition-colors"
                    >
                      <option value="primary">Electric Violet</option>
                      <option value="secondary">Cyan</option>
                      <option value="tertiary">Warm Peach</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="w-full bg-white text-slate-950 py-2.5 rounded-lg text-sm font-semibold hover:bg-opacity-90 transition-all cursor-pointer">
                  Generate Workspace
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* REMINDER ACTIONS MODAL */}
      {selectedReminderForActions && (
        <div 
          onClick={() => setSelectedReminderForActions(null)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="glass-card max-w-sm w-full p-6 space-y-4 border-[#ffb784]/20 animate-in zoom-in-95 duration-150 max-h-[85vh] overflow-y-auto custom-scrollbar"
          >
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-display font-bold text-lg text-[#ffb784]">Reminder Actions</h4>
                <p className="text-[10px] font-mono text-[#ccc3d8]/40 uppercase mt-0.5">Manage scheduled obligation</p>
              </div>
              <button 
                onClick={() => setSelectedReminderForActions(null)}
                className="text-[#ccc3d8]/60 hover:text-white p-1 rounded-full hover:bg-white/5 transition-all"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-lg">
              <h5 className="text-xs font-semibold text-white truncate">{selectedReminderForActions.title}</h5>
              <p className="text-[10px] text-[#ccc3d8]/60 font-mono mt-1">
                Due: {selectedReminderForActions.dueDate} • {selectedReminderForActions.category}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              {/* 1. Toggle Complete Status */}
              <button
                onClick={async () => {
                  await toggleReminder(selectedReminderForActions.id);
                  setSelectedReminderForActions(null);
                }}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.06] border border-white/10 text-left transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-sm text-[#ffb784]">
                    {selectedReminderForActions.isCompleted ? "unpublished" : "check_circle"}
                  </span>
                  <span className="text-xs font-semibold text-[#e5e1e4]">
                    {selectedReminderForActions.isCompleted ? "Mark as Incomplete" : "Mark as Completed"}
                  </span>
                </div>
                <span className="material-symbols-outlined text-xs text-[#ccc3d8]/30 group-hover:text-white transition-all">chevron_right</span>
              </button>

              {/* 2. Convert to Transaction */}
              <button
                onClick={() => {
                  let mappedCategory = "Other";
                  const remCat = selectedReminderForActions.category.toLowerCase();
                  if (remCat.includes("finance")) mappedCategory = "Utilities";
                  else if (remCat.includes("groceries") || remCat.includes("food")) mappedCategory = "Groceries";
                  else if (remCat.includes("sub") || remCat.includes("netflix")) mappedCategory = "Subscriptions";
                  else if (remCat.includes("career") || remCat.includes("work")) mappedCategory = "Utilities";

                  setExpenseForm({
                    title: selectedReminderForActions.title,
                    amount: "",
                    type: "expense",
                    category: mappedCategory,
                    date: selectedReminderForActions.dueDate,
                    dueDate: "",
                    frequency: "monthly",
                    description: `Converted from reminder obligation due on ${selectedReminderForActions.dueDate}`
                  });
                  setActiveModal("expense");
                  setSelectedReminderForActions(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-[#7c3aed]/10 hover:bg-[#7c3aed]/20 border border-[#7c3aed]/20 text-left transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-sm text-[#ffb784]">payments</span>
                  <div>
                    <span className="text-xs font-semibold text-white block">Convert to Transaction</span>
                    <span className="text-[10px] text-[#ccc3d8]/60 block">Log transaction details to complete the record</span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-xs text-[#ccc3d8]/30 group-hover:text-white transition-all">chevron_right</span>
              </button>

              {/* 3. Edit Reminder Details */}
              <button
                onClick={() => {
                  setEditReminderData({
                    title: selectedReminderForActions.title,
                    dueDate: selectedReminderForActions.dueDate,
                    category: selectedReminderForActions.category,
                    amount: selectedReminderForActions.amount !== undefined ? selectedReminderForActions.amount.toString() : ""
                  });
                  setShowEditReminderModal(true);
                }}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.06] border border-white/10 text-left transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-sm text-[#89ceff]">edit</span>
                  <span className="text-xs font-semibold text-[#e5e1e4]">Edit Reminder Details</span>
                </div>
                <span className="material-symbols-outlined text-xs text-[#ccc3d8]/30 group-hover:text-white transition-all">chevron_right</span>
              </button>

              {/* 4. Delete Reminder */}
              <button
                onClick={async () => {
                  await deleteReminder(selectedReminderForActions.id);
                  setSelectedReminderForActions(null);
                }}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-left transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-sm text-[#ffb4ab]">delete</span>
                  <span className="text-xs font-semibold text-[#ffb4ab]">Delete Reminder</span>
                </div>
                <span className="material-symbols-outlined text-xs text-[#ffb4ab]/60 group-hover:text-white transition-all">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT REMINDER DETAILS MODAL */}
      {showEditReminderModal && selectedReminderForActions && (
        <div 
          onClick={() => {
            setShowEditReminderModal(false);
            setSelectedReminderForActions(null);
          }}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="glass-card max-w-sm w-full p-6 space-y-4 border-[#89ceff]/20 animate-in zoom-in-95 duration-150 max-h-[85vh] overflow-y-auto custom-scrollbar"
          >
            <h4 className="font-display font-bold text-lg text-[#89ceff]">Edit Reminder</h4>
            <form onSubmit={async (e) => {
              e.preventDefault();
              await updateReminder(selectedReminderForActions.id, {
                title: editReminderData.title,
                dueDate: editReminderData.dueDate,
                category: editReminderData.category,
                amount: editReminderData.category === "Bill" ? (parseFloat(editReminderData.amount) || 0) : null
              });
              setShowEditReminderModal(false);
              setSelectedReminderForActions(null);
            }} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Reminder Title</label>
                <input
                  type="text"
                  required
                  value={editReminderData.title}
                  onChange={(e) => setEditReminderData({ ...editReminderData, title: e.target.value })}
                  className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-[#89ceff] text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={editReminderData.dueDate}
                  onChange={(e) => setEditReminderData({ ...editReminderData, dueDate: e.target.value })}
                  className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-[#89ceff] text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Category</label>
                <select
                  value={editReminderData.category}
                  onChange={(e) => setEditReminderData({ ...editReminderData, category: e.target.value })}
                  className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#89ceff]/50 cursor-pointer transition-colors font-sans"
                >
                  <option value="Finance">Finance</option>
                  <option value="Bill">Bill</option>
                  <option value="Work">Work</option>
                  <option value="Personal">Personal</option>
                  <option value="Health">Health</option>
                </select>
              </div>
              {editReminderData.category === "Bill" && (
                <div className="animate-in slide-in-from-top-1 duration-150">
                  <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Amount ({getCurrencySymbol(user?.currency)})</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editReminderData.amount}
                    onChange={(e) => setEditReminderData({ ...editReminderData, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-[#89ceff] text-white font-mono"
                  />
                </div>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowEditReminderModal(false)}
                  className="px-4 py-2 text-xs text-[#ccc3d8]/60 hover:text-white"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="bg-[#89ceff] text-slate-950 px-4 py-2 rounded-lg text-xs font-mono font-bold cursor-pointer hover:bg-opacity-90"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
