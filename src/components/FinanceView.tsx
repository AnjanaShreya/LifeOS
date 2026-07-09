import React, { useState, useEffect, useRef } from "react";
import { useNexus } from "../context/NexusContext.js";
import { getCurrencySymbol } from "../utils/currency.js";

export const FinanceView: React.FC = () => {
  const { 
    user,
    finance, 
    addFinanceItem, 
    updateFinanceItem,
    deleteFinanceItem,
    reminders,
    addReminder,
    toggleReminder,
    updateReminder,
    deleteReminder,
    setActiveRefundToConfirm,
    setActiveSnoozeRefund
  } = useNexus();

  const todayStr = new Date().toISOString().split("T")[0];

  const [activeTab, setActiveTab] = useState<"all" | "expense" | "subscription" | "income">("all");
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [recurrenceFilter, setRecurrenceFilter] = useState<"all" | "one-time" | "recurring" | "pending_refund">("all");

  // New Reminder inline state
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDate, setReminderDate] = useState("");
  const [reminderCategory, setReminderCategory] = useState("Finance");
  const [reminderAmount, setReminderAmount] = useState("");
  const [showReminderForm, setShowReminderForm] = useState(false);
  
  // New states for reminders actions and edit
  const [selectedReminderForActions, setSelectedReminderForActions] = useState<any | null>(null);
  const [showEditReminderModal, setShowEditReminderModal] = useState(false);
  const [editReminderData, setEditReminderData] = useState({ title: "", dueDate: "", category: "", amount: "" });

  // New states for clicked transaction details and edit
  const [selectedTransaction, setSelectedTransaction] = useState<any | null>(null);
  const [isEditingTransaction, setIsEditingTransaction] = useState(false);

  // Cancellation and refund wizard states
  const [showCancelRefundFlow, setShowCancelRefundFlow] = useState(false);
  const [cancelStep, setCancelStep] = useState<"ask_cancelled" | "ask_refund" | "refund_details">("ask_cancelled");
  const [cancelRefundAmount, setCancelRefundAmount] = useState("");
  const [cancelRefundDate, setCancelRefundDate] = useState("");
  const [cancelRefundReason, setCancelRefundReason] = useState("");
  
  const [customDays, setCustomDays] = useState<number>(3);
  const [editCustomDays, setEditCustomDays] = useState<number>(3);
  const triggeredTemplatesRef = useRef<string[]>([]);

  useEffect(() => {
    setShowCancelRefundFlow(false);
    setCancelStep("ask_cancelled");
    if (selectedTransaction) {
      setCancelRefundAmount(selectedTransaction.amount.toString());
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 5);
      setCancelRefundDate(defaultDate.toISOString().split("T")[0]);
      setCancelRefundReason(`${selectedTransaction.title} Cancellation`);
    } else {
      setCancelRefundAmount("");
      setCancelRefundDate("");
      setCancelRefundReason("");
    }
  }, [selectedTransaction]);

  const [editTxFormData, setEditTxFormData] = useState<any>({
    title: "",
    amount: "",
    type: "expense",
    category: "Groceries",
    date: "",
    dueDate: "",
    frequency: "monthly",
    status: "paid",
    description: ""
  });

  // New transaction form
  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    type: "expense" as any,
    category: "Groceries",
    date: new Date().toISOString().split("T")[0],
    dueDate: "",
    frequency: "monthly" as any,
    description: ""
  });

  // Trigger automated debits on mount or when finance list updates
  useEffect(() => {
    if (!finance || finance.length === 0) return;

    const triggerAutoDebits = async () => {
      // Find all templates (items of type "subscription" or "recurring")
      const templates = finance.filter(item => item.type === "subscription" || item.type === "recurring");
      const loggedTransactions = finance.filter(item => item.type === "expense" && item.title.includes("(Auto-Debit)"));

      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];

      for (const template of templates) {
        // Prevent duplicate trigger in the current session
        if (triggeredTemplatesRef.current.includes(template.id)) {
          continue;
        }

        let shouldDebit = false;
        const freq = template.frequency || "monthly";

        // Find logged transactions for this template
        const matchingLogs = loggedTransactions.filter(tx => 
          tx.title.startsWith(template.title) || tx.description?.includes(`Template ID: ${template.id}`)
        );

        // Reference date is either the most recent log, or the template's start date
        let refDateStr = template.date;
        if (matchingLogs.length > 0) {
          const sortedLogs = [...matchingLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          refDateStr = sortedLogs[0].date;
        } else {
          // If no logs, we only trigger if today is after the template start date.
          // If today is the template start date or in the same period, we do not trigger yet.
          if (new Date(template.date) >= today) {
            continue;
          }
        }

        const refDate = new Date(refDateStr);

        if (freq === "monthly") {
          const currentMonth = todayStr.substring(0, 7); // YYYY-MM
          const refMonth = refDateStr.substring(0, 7);
          if (currentMonth > refMonth) {
            shouldDebit = true;
          }
        } else if (freq === "weekly") {
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          if (refDate < sevenDaysAgo) {
            shouldDebit = true;
          }
        } else if (freq === "yearly") {
          const currentYear = todayStr.substring(0, 4);
          const refYear = refDateStr.substring(0, 4);
          if (currentYear > refYear) {
            shouldDebit = true;
          }
        } else if (freq.startsWith("every_") && freq.endsWith("_days")) {
          const matched = freq.match(/\d+/);
          const days = matched ? parseInt(matched[0]) : 3;
          const cutoffDate = new Date();
          cutoffDate.setDate(cutoffDate.getDate() - days);
          if (refDate < cutoffDate) {
            shouldDebit = true;
          }
        }

        if (shouldDebit) {
          // Track that we are logging this template to prevent duplicate async triggers
          triggeredTemplatesRef.current.push(template.id);
          
          try {
            await addFinanceItem({
              title: `${template.title} (Auto-Debit)`,
              amount: template.amount,
              type: "expense",
              category: template.category,
              date: todayStr,
              status: "pending_confirmation" as any,
              description: `Automated debit triggered for recurring item: ${template.title}. Template ID: ${template.id}`
            });
          } catch (e) {
            console.error("Failed to auto-debit:", e);
          }
        }
      }
    };

    triggerAutoDebits();
  }, [finance, addFinanceItem]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.amount) return;
    
    await addFinanceItem({
      title: formData.title,
      amount: parseFloat(formData.amount),
      type: formData.type,
      category: formData.category,
      date: formData.date,
      dueDate: formData.type === "bill" ? formData.dueDate : undefined,
      frequency: formData.type === "subscription" || formData.type === "recurring" 
        ? (formData.frequency === "custom_days" ? `every_${customDays}_days` : formData.frequency) 
        : undefined,
      status: "paid",
      description: formData.description
    });

    setFormData({
      title: "",
      amount: "",
      type: "expense",
      category: "Groceries",
      date: new Date().toISOString().split("T")[0],
      dueDate: "",
      frequency: "monthly",
      description: ""
    });
    setShowAddForm(false);
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderTitle || !reminderDate) return;
    await addReminder({
      title: reminderTitle,
      dueDate: reminderDate,
      category: reminderCategory,
      amount: reminderCategory === "Bill" ? (parseFloat(reminderAmount) || 0) : undefined
    });
    setReminderTitle("");
    setReminderDate("");
    setReminderCategory("Finance");
    setReminderAmount("");
    setShowReminderForm(false);
  };

  // Finance metrics calculations
  const totalExpenses = finance
    .filter(item => item.type !== "income")
    .reduce((sum, item) => sum + item.amount, 0);

  const recurringTotal = finance
    .filter(item => item.type === "recurring" || item.type === "subscription")
    .reduce((sum, item) => sum + item.amount, 0);

  const recurringBillsAmount = finance
    .filter(item => item.type === "bill" || item.type === "recurring" || item.type === "subscription")
    .reduce((sum, item) => sum + item.amount, 0);

  const reminderBillsAmount = reminders
    .filter(item => !item.isCompleted && (item.category === "Bill" || item.category === "bill"))
    .reduce((sum, item) => sum + (item.amount || 0), 0);

  const upcomingBills = recurringBillsAmount + reminderBillsAmount;

  const activeSubsCount = finance.filter(item => item.type === "subscription").length;

  // Filter items based on active tab and search/filter inputs
  const filteredFinance = finance.filter(item => {
    // 1. Tab filter
    if (activeTab === "expense") {
      if (item.type !== "expense" && item.type !== "bill") return false;
    } else if (activeTab === "subscription") {
      if (item.type !== "subscription" && item.type !== "recurring") return false;
    } else if (activeTab === "income") {
      if (item.type !== "income") return false;
    }

    // 2. Search query filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (!item.title.toLowerCase().includes(query) && !item.category.toLowerCase().includes(query)) {
        return false;
      }
    }

    // 3. Category filter
    if (selectedCategory !== "all") {
      if (item.category !== selectedCategory) return false;
    }

    // 4. Recurrence filter (One-time vs Recurring)
    if (recurrenceFilter === "one-time") {
      if (item.type === "subscription" || item.type === "recurring") return false;
    } else if (recurrenceFilter === "recurring") {
      if (item.type !== "subscription" && item.type !== "recurring") return false;
    } else if (recurrenceFilter === "pending_refund") {
      if (item.status !== "refund_pending") return false;
    }

    return true;
  });

  // Calculate category percentages for the Pie Chart
  const categoryTotals: Record<string, number> = {};
  filteredFinance.forEach(item => {
    categoryTotals[item.category] = (categoryTotals[item.category] || 0) + item.amount;
  });

  const totalFilteredAmount = Object.values(categoryTotals).reduce((sum, val) => sum + val, 0) || 1;
  const categoriesList = Object.entries(categoryTotals).map(([cat, amount]) => ({
    name: cat,
    amount,
    percentage: Math.round((amount / totalFilteredAmount) * 100)
  })).sort((a, b) => b.amount - a.amount);

  return (
    <div className="space-y-8 max-w-[1200px] mx-auto animate-in fade-in duration-300">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h3 className="font-display text-2xl lg:text-3xl font-bold mb-1">Financial Vault</h3>
          <p className="text-[#ccc3d8]/60 text-sm">Review accounts, analyze recurring subscriptions, and monitor monthly limits.</p>
        </div>
        <button 
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-[#7c3aed] text-white px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-opacity-90 transition-all cursor-pointer shadow-lg self-start sm:self-auto shrink-0"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          <span>New Entry</span>
        </button>
      </div>

      {/* QUICK LOG FORM IN-PAGE */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="glass-card rounded-xl p-5 space-y-4 w-full border-[#d2bbff]/30">
          <h4 className="font-display font-semibold text-sm text-[#d2bbff] uppercase tracking-wider font-mono">Log Transaction</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <label className="block text-[10px] font-mono text-[#ccc3d8]/60 mb-1 uppercase tracking-wider">Description / Title</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="e.g. AWS Cloud Server Hosting"
                className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white h-9"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-[10px] font-mono text-[#ccc3d8]/60 mb-1 uppercase tracking-wider">Additional Notes</label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="e.g. Monthly cloud hosting"
                className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white h-9"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-mono text-[#ccc3d8]/60 mb-1 uppercase tracking-wider">Amount ({getCurrencySymbol(user?.currency)})</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.amount}
                onChange={(e) => setFormData({...formData, amount: e.target.value})}
                placeholder="19.99"
                className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white font-mono h-9"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-mono text-[#ccc3d8]/60 mb-1 uppercase tracking-wider">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-[#e5e1e4] focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-9"
              >
                <option value="expense">Expense</option>
                <option value="bill">Bill</option>
                <option value="recurring">Recurring</option>
                <option value="subscription">Subscription</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-mono text-[#ccc3d8]/60 mb-1 uppercase tracking-wider">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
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
          </div>

          <div className="flex flex-col md:flex-row gap-3 md:items-end justify-between pt-1">
            <div className="flex flex-wrap items-end gap-3 flex-1">
              <div>
                <label className="block text-[10px] font-mono text-[#ccc3d8]/60 mb-1 uppercase tracking-wider">Transaction Date</label>
                <input
                  type="date"
                  max={todayStr}
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                  className="w-40 bg-[#201f22] border border-white/10 rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white h-9"
                />
              </div>

              {formData.type === "bill" && (
                <div className="animate-in slide-in-from-top-1 duration-150">
                  <label className="block text-[10px] font-mono text-[#ccc3d8]/60 mb-1 uppercase tracking-wider">Due Date</label>
                  <input
                    type="date"
                    required
                    value={formData.dueDate}
                    onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                    className="w-40 bg-[#201f22] border border-white/10 rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#d2bbff] focus:border-transparent outline-none text-white h-9"
                  />
                </div>
              )}

              {(formData.type === "subscription" || formData.type === "recurring") && (
                <div className="flex items-end gap-3 animate-in slide-in-from-top-1 duration-150">
                  <div>
                    <label className="block text-[10px] font-mono text-[#ccc3d8]/60 mb-1 uppercase tracking-wider">Frequency</label>
                    <select
                      value={formData.frequency}
                      onChange={(e) => setFormData({...formData, frequency: e.target.value as any})}
                      className="w-40 bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-[#e5e1e4] focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-9"
                    >
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                      <option value="every_2_days">Every 2 Days</option>
                      <option value="every_3_days">Every 3 Days</option>
                      <option value="every_4_days">Every 4 Days</option>
                      <option value="custom_days">Custom Interval...</option>
                    </select>
                  </div>

                  {formData.frequency === "custom_days" && (
                    <div className="flex items-center gap-1.5 h-9 animate-in slide-in-from-left-1 duration-150">
                      <input
                        type="number"
                        min="1"
                        max="365"
                        required
                        value={customDays}
                        onChange={(e) => setCustomDays(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-16 bg-[#201f22] border border-white/10 rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#d2bbff] text-white font-mono text-center h-9"
                      />
                      <span className="text-[10px] text-[#ccc3d8]/60 font-mono">days interval</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end items-center gap-2 h-9 self-end">
              <button 
                type="button" 
                onClick={() => setShowAddForm(false)} 
                className="px-3 py-2 text-xs text-[#ccc3d8]/60 hover:text-white font-mono"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="bg-[#d2bbff] hover:bg-opacity-90 text-[#25005a] px-4 py-2 rounded-lg text-xs font-mono font-bold transition-all h-9"
              >
                Save Record
              </button>
            </div>
          </div>
        </form>
      )}

      {/* OVERVIEW CARDS: BENTO STYLE */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Card 1: Total outflows */}
        <div className="glass-card rounded-xl p-6 relative overflow-hidden group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-mono text-[#ccc3d8]/60 uppercase tracking-widest">Total Outflows</p>
            <span className="material-symbols-outlined text-[#d2bbff]">trending_down</span>
          </div>
          <h2 className="font-display text-3xl font-bold text-white">{getCurrencySymbol(user?.currency)}{totalExpenses.toFixed(2)}</h2>
          <p className="text-[10px] text-emerald-400 font-mono flex items-center gap-1 mt-2">
            <span className="material-symbols-outlined text-xs">arrow_drop_up</span>
            8.4% monthly trend velocity
          </p>
        </div>

        {/* Card 2: Recurring */}
        <div className="glass-card rounded-xl p-6 inner-glow transition-all">
          <div className="mb-4 text-[#ffb784]">
            <span className="material-symbols-outlined">event_repeat</span>
          </div>
          <p className="text-xs font-mono text-[#ccc3d8]/60 uppercase tracking-widest">Recurring outflows</p>
          <h3 className="font-display text-2xl font-bold text-white mt-1">{getCurrencySymbol(user?.currency)}{recurringTotal.toFixed(2)}</h3>
          <p className="text-[10px] text-slate-500 mt-2 font-mono">Monthly projections secure</p>
        </div>

        {/* Card 3: Upcoming Bills */}
        <div className="glass-card rounded-xl p-6 inner-glow transition-all">
          <div className="mb-4 text-[#89ceff]">
            <span className="material-symbols-outlined">schedule</span>
          </div>
          <p className="text-xs font-mono text-[#ccc3d8]/60 uppercase tracking-widest">Upcoming Bills</p>
          <h3 className="font-display text-2xl font-bold text-white mt-1">{getCurrencySymbol(user?.currency)}{upcomingBills.toFixed(2)}</h3>
          <div className="mt-2.5 flex gap-1.5">
            <span className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center border border-black text-[10px] font-mono text-gray-400">⚡</span>
            <span className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center border border-black text-[10px] font-mono text-gray-400">🌐</span>
          </div>
        </div>

        {/* Card 4: Subscriptions Summary */}
        <div className="bg-[#7c3aed]/10 border border-[#7c3aed]/20 rounded-xl p-6 relative overflow-hidden flex flex-col justify-between">
          <div>
            <p className="text-xs font-mono text-[#d2bbff] uppercase tracking-widest">Subscriptions</p>
            <h3 className="font-display text-2xl font-bold text-white mt-1">{activeSubsCount} Active</h3>
          </div>
          <p className="text-[10px] text-[#ccc3d8]/60 font-mono mt-3">AES Vault Protection Enabled</p>
          <div className="absolute bottom-[-10px] right-[-10px] opacity-10">
            <span className="material-symbols-outlined text-[100px]" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
          </div>
        </div>
      </div>

      {/* DETAILED CONTENT SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Transaction Ledger Card */}
        <div className="lg:col-span-8 glass-card rounded-xl flex flex-col overflow-hidden">
          
          {/* Tab selectors */}
          <div className="flex border-b border-white/5 bg-[#0e0e10]/40 px-4 overflow-x-auto">
            <button 
              onClick={() => setActiveTab("all")}
              className={`px-5 py-4 border-b-2 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "all" 
                  ? "border-[#d2bbff] text-[#d2bbff]" 
                  : "border-transparent text-[#ccc3d8]/40 hover:text-[#ccc3d8]"
              }`}
            >
              All Transactions
            </button>
            <button 
              onClick={() => setActiveTab("expense")}
              className={`px-5 py-4 border-b-2 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "expense" 
                  ? "border-[#d2bbff] text-[#d2bbff]" 
                  : "border-transparent text-[#ccc3d8]/40 hover:text-[#ccc3d8]"
              }`}
            >
              One-Time Expenses
            </button>
            <button 
              onClick={() => setActiveTab("subscription")}
              className={`px-5 py-4 border-b-2 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "subscription" 
                  ? "border-[#d2bbff] text-[#d2bbff]" 
                  : "border-transparent text-[#ccc3d8]/40 hover:text-[#ccc3d8]"
              }`}
            >
              Recurring & Subs ({activeSubsCount})
            </button>
            <button 
              onClick={() => setActiveTab("income")}
              className={`px-5 py-4 border-b-2 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "income" 
                  ? "border-[#d2bbff] text-[#d2bbff]" 
                  : "border-transparent text-[#ccc3d8]/40 hover:text-[#ccc3d8]"
              }`}
            >
              Secure Inflows
            </button>
          </div>

          {/* Filter controls row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 border-b border-white/5 bg-[#131315]/20">
            {/* Search */}
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#ccc3d8]/40 text-xs font-bold">search</span>
              <input
                type="text"
                placeholder="Search description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#131315] border border-white/5 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50 font-mono"
              />
            </div>
            {/* Category Filter */}
            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-[#131315] hover:bg-[#201f22] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-[#ccc3d8] focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-[34px]"
              >
                <option value="all">All Categories</option>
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
            {/* Recurrence Filter */}
            <div>
              <select
                value={recurrenceFilter}
                onChange={(e) => setRecurrenceFilter(e.target.value as any)}
                className="w-full bg-[#131315] hover:bg-[#201f22] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-[#ccc3d8] focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-[34px]"
              >
                <option value="all">All Lifecycles (One-Time & Recurring)</option>
                <option value="one-time">One-Time Outflows Only</option>
                <option value="recurring">Recurring & Subscriptions Only</option>
                <option value="pending_refund">Pending Refunds Only</option>
              </select>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="flex-1 p-2">
            {filteredFinance.length === 0 ? (
              <p className="text-center text-[#ccc3d8]/30 text-xs py-16">No records registered matching active filters.</p>
            ) : (
              <div className="flex flex-col">
                {/* Table Heading */}
                <div className="flex items-center justify-between px-4 py-3 bg-white/[0.02] rounded-t-lg text-[10px] font-mono uppercase tracking-wider text-[#ccc3d8]/50 border-b border-white/5">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">list_alt</span>
                    Transaction details & category
                  </span>
                  <span className="text-right pr-4">Vault Amount & Status</span>
                </div>

                <div className="divide-y divide-white/5">
                  {filteredFinance.map((item) => {
                    const isRecurring = item.type === "subscription" || item.type === "recurring";
                    const isIncome = item.type === "income";
                    return (
                      <div 
                        key={item.id} 
                        onClick={() => setSelectedTransaction(item)}
                        className="flex items-center justify-between p-3.5 hover:bg-white/5 rounded-lg transition-colors group cursor-pointer gap-3 min-w-0"
                        title="Click to view full encrypted details"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center text-[#ccc3d8] shrink-0">
                            <span className="material-symbols-outlined text-base">
                              {isIncome ? "account_balance_wallet" : 
                               item.type === "subscription" ? "play_circle" : 
                               item.type === "bill" ? "bolt" : "shopping_cart"}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs sm:text-sm font-semibold text-[#e5e1e4] flex flex-wrap items-center gap-1.5 mb-0.5">
                              <span className="truncate max-w-[120px] sm:max-w-none">{item.title}</span>
                              {isIncome ? (
                                <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[8px] font-mono px-1.5 py-0.2 rounded uppercase tracking-wider font-semibold shrink-0">
                                  Inflow
                                </span>
                              ) : isRecurring ? (
                                <span className="bg-[#7c3aed]/10 text-[#d2bbff] border border-[#d2bbff]/30 text-[8px] font-mono px-1.5 py-0.2 rounded uppercase tracking-wider font-semibold shrink-0">
                                  Recurring
                                </span>
                              ) : (
                                <span className="bg-white/5 text-[#e5e1e4] border border-white/10 text-[8px] font-mono px-1.5 py-0.2 rounded uppercase tracking-wider font-semibold shrink-0">
                                  One-Time
                                </span>
                              )}
                            </h4>
                            <p className="text-[9px] sm:text-[10px] text-[#ccc3d8]/40 font-mono">
                              {item.date || "Today"} • {item.category}
                            </p>
                          </div>
                        </div>

                        <div className="text-right flex items-center gap-2 sm:gap-4 shrink-0 ml-3">
                          <div>
                            <p className={`text-xs sm:text-sm font-mono font-bold ${isIncome ? "text-emerald-400" : "text-white"}`}>
                              {isIncome ? "+" : "-"}{getCurrencySymbol(user?.currency)}{item.amount.toFixed(2)}
                            </p>
                            {item.status === "pending_confirmation" ? (
                              <span className="text-[7px] bg-amber-500/20 text-amber-300 font-mono tracking-wider font-extrabold uppercase px-1 py-0.2 rounded animate-pulse block mt-0.5">
                                CONFIRM
                              </span>
                            ) : (
                              <p className="text-[8px] sm:text-[9px] text-[#ccc3d8]/30 uppercase font-mono tracking-wider mt-0.5">{item.status || "paid"}</p>
                            )}
                          </div>
                          
                          {item.status === "pending_confirmation" ? (
                            <div className="flex gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={async () => {
                                  await updateFinanceItem(item.id, { status: "paid" });
                                }}
                                className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 p-1 px-1.5 rounded font-mono text-[9px] font-bold transition-all flex items-center justify-center cursor-pointer"
                                title="Confirm transaction"
                              >
                                <span className="material-symbols-outlined text-[13px] font-bold">done</span>
                              </button>
                              <button
                                onClick={async () => {
                                  if (confirm("Cancel and delete this auto-debit transaction?")) {
                                    await deleteFinanceItem(item.id);
                                  }
                                }}
                                className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 p-1 px-1.5 rounded font-mono text-[9px] font-bold transition-all flex items-center justify-center cursor-pointer"
                                title="Cancel transaction"
                              >
                                <span className="material-symbols-outlined text-[13px] font-bold">close</span>
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm("Are you sure you want to permanently delete this transaction?")) {
                                  deleteFinanceItem(item.id);
                                }
                              }}
                              className="opacity-100 sm:opacity-0 group-hover:opacity-100 text-[#ffb4ab] hover:bg-[#ffb4ab]/10 p-1 rounded transition-all cursor-pointer flex items-center justify-center"
                              title="Delete record"
                            >
                              <span className="material-symbols-outlined text-sm">delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Analytics & Breakdowns Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Category Pie Chart */}
          <div className="glass-card rounded-xl p-6 flex flex-col justify-between">
            <h4 className="font-display font-semibold text-base mb-6 text-white">Category Breakdown</h4>
            
            {categoriesList.length === 0 ? (
              <p className="text-xs text-[#ccc3d8]/30 py-8 text-center">No categories to visualize.</p>
            ) : (
              <>
                <div className="flex justify-center mb-6 relative">
                  {/* Custom CSS/SVG radial circle representing the breakdown */}
                  <svg className="w-36 h-36 transform -rotate-90">
                    <circle className="text-white/5" cx="72" cy="72" r="60" fill="transparent" stroke="currentColor" strokeWidth="10"></circle>
                    <circle className="text-[#d2bbff]" cx="72" cy="72" r="60" fill="transparent" stroke="currentColor" strokeWidth="10" strokeDasharray="377" strokeDashoffset={377 - (377 * (categoriesList[0]?.percentage || 0)) / 100}></circle>
                    {categoriesList[1] && (
                      <circle className="text-[#89ceff]" cx="72" cy="72" r="60" fill="transparent" stroke="currentColor" strokeWidth="10" strokeDasharray="377" strokeDashoffset={377 - (377 * (categoriesList[1]?.percentage || 0)) / 100} transform={`rotate(${(categoriesList[0]?.percentage || 0) * 3.6} 72 72)`}></circle>
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] font-mono text-[#ccc3d8]/40 uppercase">TOP CATEGORY</span>
                    <span className="font-bold text-sm text-[#e5e1e4] mt-0.5">{categoriesList[0]?.name || "N/A"}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  {categoriesList.map((cat, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${idx === 0 ? "bg-[#d2bbff]" : idx === 1 ? "bg-[#89ceff]" : "bg-[#ffb784]"}`}></div>
                        <span className="text-[#ccc3d8]/80">{cat.name}</span>
                      </div>
                      <span className="font-bold text-white">{cat.percentage}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Monthly Trend Bars */}
          <div className="glass-card rounded-xl p-6">
            <h4 className="font-display font-semibold text-base mb-2 text-white">Monthly Trend</h4>
            <p className="text-xs text-[#ccc3d8]/40 mb-6">Aggregate outbound velocity</p>
            
            <div className="h-32 w-full flex items-end gap-3 px-2">
              <div className="flex-1 bg-white/5 hover:bg-white/10 transition-all rounded-t-sm" style={{ height: "40%" }} title={`Jan - ${getCurrencySymbol(user?.currency)}1,420`}></div>
              <div className="flex-1 bg-white/5 hover:bg-white/10 transition-all rounded-t-sm" style={{ height: "55%" }} title={`Feb - ${getCurrencySymbol(user?.currency)}1,980`}></div>
              <div className="flex-1 bg-white/5 hover:bg-white/10 transition-all rounded-t-sm" style={{ height: "30%" }} title={`Mar - ${getCurrencySymbol(user?.currency)}1,110`}></div>
              <div className="flex-1 bg-white/5 hover:bg-white/10 transition-all rounded-t-sm" style={{ height: "70%" }} title={`Apr - ${getCurrencySymbol(user?.currency)}2,500`}></div>
              <div className="flex-1 bg-white/10 hover:bg-white/20 transition-all rounded-t-sm" style={{ height: "65%" }} title={`May - ${getCurrencySymbol(user?.currency)}2,230`}></div>
              <div className="flex-1 bg-[#d2bbff] border-t-2 border-white/20 rounded-t-sm" style={{ height: "80%" }} title="Jun - Current Portfolio"></div>
            </div>

            <div className="flex justify-between mt-4 text-[10px] font-mono text-[#ccc3d8]/30 uppercase tracking-tighter">
              <span>Jan</span>
              <span>Feb</span>
              <span>Mar</span>
              <span>Apr</span>
              <span>May</span>
              <span className="text-[#d2bbff] font-bold">Jun</span>
            </div>
          </div>

          {/* Financial & General Reminders */}
          <div className="glass-card rounded-xl p-6 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h4 className="font-display font-semibold text-base text-white font-sans">Reminders Vault</h4>
                <p className="text-[10px] text-[#ccc3d8]/40 font-mono uppercase tracking-wider">Scheduled Obligations</p>
              </div>
              <button 
                onClick={() => setShowReminderForm(!showReminderForm)}
                className="text-xs bg-white/5 border border-white/10 hover:bg-white/10 text-white px-2 py-1 rounded font-bold cursor-pointer transition-colors"
              >
                {showReminderForm ? "Close" : "+ Add"}
              </button>
            </div>

            {showReminderForm && (
              <form onSubmit={handleCreateReminder} className="space-y-3 p-3 bg-white/[0.02] border border-white/5 rounded-lg animate-in slide-in-from-top-2 duration-200">
                <div>
                  <label className="block text-[9px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Reminder Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Server renewal payment"
                    value={reminderTitle}
                    onChange={(e) => setReminderTitle(e.target.value)}
                    className="w-full bg-[#131315] border border-white/10 rounded p-1.5 text-xs text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[9px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Due Date</label>
                    <input
                      type="date"
                      required
                      min={todayStr}
                      value={reminderDate}
                      onChange={(e) => setReminderDate(e.target.value)}
                      className="w-full bg-[#131315] border border-white/10 rounded p-1.5 text-[10px] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Category</label>
                    <select
                      value={reminderCategory}
                      onChange={(e) => setReminderCategory(e.target.value)}
                      className="w-full bg-[#131315] hover:bg-[#201f22] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-[#ccc3d8] focus:outline-none focus:border-[#ffb784]/50 cursor-pointer transition-colors font-sans"
                    >
                      <option value="Finance">Finance</option>
                      <option value="Bill">Bill</option>
                      <option value="Work">Work</option>
                      <option value="Personal">Personal</option>
                      <option value="Health">Health</option>
                    </select>
                  </div>
                </div>
                {reminderCategory === "Bill" && (
                  <div className="animate-in slide-in-from-top-1 duration-150">
                    <label className="block text-[9px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Amount ({getCurrencySymbol(user?.currency)})</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={reminderAmount}
                      onChange={(e) => setReminderAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-[#131315] border border-white/10 rounded p-1.5 text-xs text-white font-mono"
                    />
                  </div>
                )}
                <button type="submit" className="w-full bg-[#d2bbff] text-[#25005a] py-1.5 rounded text-xs font-mono font-bold hover:bg-opacity-90">
                  SAVE REMINDER
                </button>
              </form>
            )}

            <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
              {reminders.length === 0 ? (
                <p className="text-[10px] font-mono text-gray-500 py-4 text-center">No active reminders logged.</p>
              ) : (
                reminders.map((rem) => {
                  const isCompleted = rem.isCompleted;
                  return (
                    <div 
                      key={rem.id} 
                      className={`flex items-center justify-between p-2.5 rounded-lg border transition-colors ${
                        isCompleted 
                          ? "bg-white/[0.01] border-white/5 opacity-50" 
                          : "bg-white/[0.02] border-white/10 hover:bg-[#201f22]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={isCompleted}
                          onChange={() => {
                            setSelectedReminderForActions(rem);
                            setEditReminderData({ 
                              title: rem.title, 
                              dueDate: rem.dueDate, 
                              category: rem.category || "General",
                              amount: rem.amount ? rem.amount.toString() : ""
                            });
                          }}
                          className="w-3.5 h-3.5 rounded border-white/10 bg-[#131315] text-[#d2bbff] focus:ring-0 focus:ring-offset-0 cursor-pointer"
                        />
                        <div 
                          className="min-w-0 flex-1 cursor-pointer"
                          onClick={() => {
                            setSelectedReminderForActions(rem);
                            setEditReminderData({ 
                              title: rem.title, 
                              dueDate: rem.dueDate, 
                              category: rem.category || "General",
                              amount: rem.amount ? rem.amount.toString() : ""
                            });
                          }}
                          title="Click to manage reminder"
                        >
                          <p className={`text-xs font-semibold truncate text-[#e5e1e4] ${isCompleted ? "line-through text-gray-500" : ""}`}>
                            {rem.title}
                          </p>
                          <div className="flex gap-1.5 mt-0.5 items-center">
                            <span className="text-[8px] font-mono text-[#ccc3d8]/40">{rem.dueDate}</span>
                            <span className="text-[8px] font-mono text-[#d2bbff]/60 px-1 bg-[#d2bbff]/10 rounded uppercase">{rem.category}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => deleteReminder(rem.id)}
                        className="text-[#ffb4ab] hover:bg-[#ffb4ab]/10 p-1 rounded transition-all cursor-pointer flex-shrink-0 ml-2"
                        title="Delete reminder"
                      >
                        <span className="material-symbols-outlined text-xs">delete</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

      </div>

      {/* REMINDER ACTIONS MODAL */}
      {selectedReminderForActions && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="glass-card max-w-sm w-full p-6 space-y-4 border-[#d2bbff]/20">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-display font-bold text-lg text-[#d2bbff]">Reminder Actions</h4>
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
                  <span className="material-symbols-outlined text-sm text-[#d2bbff]">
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

                  setFormData({
                    title: selectedReminderForActions.title,
                    amount: "",
                    type: "expense",
                    category: mappedCategory,
                    date: selectedReminderForActions.dueDate,
                    dueDate: "",
                    frequency: "monthly",
                    description: `Converted from reminder obligation due on ${selectedReminderForActions.dueDate}`
                  });
                  setShowAddForm(true);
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
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="glass-card max-w-sm w-full p-6 space-y-4 border-[#89ceff]/20">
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

      {/* TRANSACTION PROFILE & POPUP ACTIONS MODAL */}
      {selectedTransaction && (
        <div 
          onClick={() => {
            setSelectedTransaction(null);
            setIsEditingTransaction(false);
          }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="glass-card max-w-md w-full max-h-[80vh] sm:max-h-[90vh] overflow-y-auto p-6 space-y-4 border-[#d2bbff]/20 custom-scrollbar"
          >
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-display font-bold text-lg text-[#d2bbff]">Transaction Profile</h4>
                <p className="text-[10px] font-mono text-[#ccc3d8]/40 uppercase mt-0.5">Secure ledger record</p>
              </div>
              <button 
                onClick={() => {
                  setSelectedTransaction(null);
                  setIsEditingTransaction(false);
                }}
                className="text-[#ccc3d8]/60 hover:text-white p-1 rounded-full hover:bg-white/5 transition-all"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            {!isEditingTransaction ? (
              // View Mode
              <div className="space-y-4">
                <div className="p-4 bg-white/[0.02] border border-white/5 rounded-lg space-y-3">
                  <div>
                    <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40">Title / description</span>
                    <h5 className="text-base font-bold text-white mt-0.5">{selectedTransaction.title}</h5>
                  </div>
                  
                  {selectedTransaction.description && (
                    <div>
                      <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40">notes</span>
                      <p className="text-xs text-[#ccc3d8]/80 mt-1 bg-[#131315]/50 p-2.5 rounded border border-white/5 whitespace-pre-wrap">{selectedTransaction.description}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div>
                      <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40 block">Amount</span>
                      <span className={`text-base font-bold ${selectedTransaction.type === 'income' ? 'text-emerald-400' : 'text-white'}`}>
                        {selectedTransaction.type === 'income' ? '+' : '-'}{getCurrencySymbol(user?.currency)}{selectedTransaction.amount.toFixed(2)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40 block">Status</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono uppercase mt-1 font-semibold ${
                        selectedTransaction.status === 'refunded' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' :
                        selectedTransaction.status === 'refund_pending' ? 'bg-[#ffb784]/15 text-[#ffb784] border border-[#ffb784]/20 animate-pulse' :
                        selectedTransaction.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400' :
                        selectedTransaction.status === 'pending' ? 'bg-yellow-500/10 text-yellow-400' :
                        'bg-blue-500/10 text-blue-400'
                      }`}>
                        {selectedTransaction.status === 'refund_pending' ? 'refund pending' : (selectedTransaction.status || 'paid')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div>
                      <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40 block">Category</span>
                      <span className="text-xs font-medium text-white block mt-0.5">{selectedTransaction.category}</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40 block">Lifecycle Type</span>
                      <span className="text-xs font-medium text-white block mt-0.5 capitalize">{selectedTransaction.type}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div>
                      <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40 block">Transaction Date</span>
                      <span className="text-xs font-medium text-white block mt-0.5">{selectedTransaction.date}</span>
                    </div>
                    {selectedTransaction.dueDate && (
                      <div>
                        <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40 block">Due Date</span>
                        <span className="text-xs font-medium text-white block mt-0.5">{selectedTransaction.dueDate}</span>
                      </div>
                    )}
                    {selectedTransaction.frequency && (
                      <div>
                        <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40 block">Interval Frequency</span>
                        <span className="text-xs font-medium text-white block mt-0.5 capitalize">
                          {selectedTransaction.frequency.startsWith("every_") 
                            ? selectedTransaction.frequency.replace("every_", "Every ").replace("_days", " Days") 
                            : selectedTransaction.frequency}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Active Refund Information Banner */}
                  {selectedTransaction.status === 'refund_pending' && (
                    <div className="p-3 bg-[#ffb784]/10 border border-[#ffb784]/20 rounded-lg text-xs space-y-1 mt-2">
                      <div className="flex items-center gap-1.5 text-[#ffb784] font-bold font-mono text-[9px] uppercase tracking-wider">
                        <span className="material-symbols-outlined text-xs">pending_actions</span>
                        <span>Active Refund Lifecycle</span>
                      </div>
                      <p className="text-white font-semibold mt-1">Expected: {getCurrencySymbol(user?.currency)}{(selectedTransaction.refundExpectedAmount || selectedTransaction.amount).toFixed(2)}</p>
                      <p className="text-[#ccc3d8]/80 text-[11px]">Due Date: {selectedTransaction.refundExpectedDate || "N/A"}</p>
                      {selectedTransaction.refundReason && <p className="text-[#ccc3d8]/80 text-[11px] italic">Reason: {selectedTransaction.refundReason}</p>}
                    </div>
                  )}

                  {/* Closed Refund Information Banner */}
                  {selectedTransaction.status === 'refunded' && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-xs space-y-1 mt-2">
                      <div className="flex items-center gap-1.5 text-emerald-400 font-bold font-mono text-[9px] uppercase tracking-wider">
                        <span className="material-symbols-outlined text-xs">check_circle</span>
                        <span>Refund Received & Closed</span>
                      </div>
                      <p className="text-white font-semibold mt-1">Received: {getCurrencySymbol(user?.currency)}{(selectedTransaction.refundReceivedAmount || selectedTransaction.amount).toFixed(2)}</p>
                      <p className="text-[#ccc3d8]/80 text-[11px]">Date: {selectedTransaction.refundReceivedDate || selectedTransaction.date}</p>
                      {selectedTransaction.refundRefNumber && <p className="text-[#ccc3d8]/80 text-[11px]">Ref: {selectedTransaction.refundRefNumber}</p>}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2.5 pt-2">
                  {selectedTransaction.status === "pending_confirmation" && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs space-y-2.5 animate-in fade-in zoom-in-95 duration-200">
                      <p className="text-amber-300 font-bold flex items-center gap-1.5 font-mono uppercase text-[10px]">
                        <span className="material-symbols-outlined text-xs">warning</span>
                        <span>Auto-Debit Action Required</span>
                      </p>
                      <p className="text-[#ccc3d8]/80 text-[11px] leading-relaxed">
                        This transaction was automatically logged by LifeOS based on your recurring subscription template. Please verify whether it actually occurred.
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={async () => {
                            if (confirm(`Confirm automated debit of ${getCurrencySymbol(user?.currency)}${selectedTransaction.amount.toFixed(2)} for ${selectedTransaction.title}?`)) {
                              await updateFinanceItem(selectedTransaction.id, { status: "paid" });
                              setSelectedTransaction(null);
                            }
                          }}
                          className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-slate-950 py-2 rounded font-bold font-mono text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-xs font-bold">done</span>
                          <span>CONFIRM PAYMENT</span>
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm("Are you sure you want to cancel and delete this logged transaction?")) {
                              await deleteFinanceItem(selectedTransaction.id);
                              setSelectedTransaction(null);
                            }
                          }}
                          className="flex-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 py-2 rounded font-bold font-mono text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-xs font-bold">close</span>
                          <span>CANCEL & DELETE</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {showCancelRefundFlow ? (
                    /* INTERACTIVE CANCELLATION & REFUND LIFECYCLE WIZARD */
                    <div className="p-4 bg-white/[0.02] border border-white/10 rounded-xl space-y-4 animate-in slide-in-from-bottom-2 duration-150">
                      {cancelStep === "ask_cancelled" && (
                        <div className="space-y-3 text-center py-2">
                          <p className="text-xs text-white font-medium">Was this transaction cancelled?</p>
                          <div className="flex gap-2.5 justify-center">
                            <button
                              type="button"
                              onClick={() => setCancelStep("ask_refund")}
                              className="w-24 bg-rose-500/20 hover:bg-rose-500 hover:text-black text-rose-300 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer"
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowCancelRefundFlow(false)}
                              className="w-24 bg-white/5 hover:bg-white/10 text-white py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        </div>
                      )}

                      {cancelStep === "ask_refund" && (
                        <div className="space-y-3 text-center py-2">
                          <p className="text-xs text-white font-medium">Will you receive a refund for this cancellation?</p>
                          <div className="flex gap-2.5 justify-center">
                            <button
                              type="button"
                              onClick={() => setCancelStep("refund_details")}
                              className="w-24 bg-emerald-500/20 hover:bg-emerald-500 hover:text-black text-emerald-300 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer"
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await updateFinanceItem(selectedTransaction.id, {
                                    status: "pending",
                                    description: (selectedTransaction.description || "") + "\n[Transaction Cancelled - No Refund Expected]"
                                  });
                                  setSelectedTransaction(null);
                                } catch (e) {
                                  console.error(e);
                                }
                              }}
                              className="w-24 bg-white/5 hover:bg-white/10 text-white py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        </div>
                      )}

                      {cancelStep === "refund_details" && (
                        <div className="space-y-3 text-left">
                          <span className="text-[10px] font-mono uppercase text-[#ffb784] font-bold tracking-wider block">Configure Expected Refund</span>
                          
                          <div className="space-y-2.5">
                            <div>
                              <label className="block text-[9px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Expected Refund Amount</label>
                              <div className="relative">
                                <span className="absolute left-3 top-2 text-xs text-[#ccc3d8]/40 font-mono font-bold">{getCurrencySymbol(user?.currency)}</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  required
                                  value={cancelRefundAmount}
                                  onChange={(e) => setCancelRefundAmount(e.target.value)}
                                  className="w-full bg-[#131315] border border-white/10 rounded p-2 pl-6 text-xs text-white focus:outline-none focus:border-[#ffb784]/40"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[9px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Expected Refund Date</label>
                              <input
                                type="date"
                                required
                                value={cancelRefundDate}
                                onChange={(e) => setCancelRefundDate(e.target.value)}
                                className="w-full bg-[#131315] border border-white/10 rounded p-2 text-xs text-white focus:outline-none focus:border-[#ffb784]/40"
                              />
                            </div>

                            <div>
                              <label className="block text-[9px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Reason / Note</label>
                              <input
                                type="text"
                                required
                                value={cancelRefundReason}
                                onChange={(e) => setCancelRefundReason(e.target.value)}
                                className="w-full bg-[#131315] border border-white/10 rounded p-2 text-xs text-white focus:outline-none focus:border-[#ffb784]/40"
                              />
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2">
                            <button
                              type="button"
                              onClick={() => setCancelStep("ask_refund")}
                              className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs transition-all cursor-pointer font-mono"
                            >
                              Back
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const refAmt = parseFloat(cancelRefundAmount) || selectedTransaction.amount;
                                  await updateFinanceItem(selectedTransaction.id, {
                                    status: "refund_pending",
                                    refundExpectedAmount: refAmt,
                                    refundExpectedDate: cancelRefundDate,
                                    refundReason: cancelRefundReason,
                                    refundReceived: false
                                  });

                                  // Create automatic reminder
                                  await addReminder({
                                    title: `Refund expected for ${selectedTransaction.title}: ${getCurrencySymbol(user?.currency)}${refAmt}`,
                                    dueDate: cancelRefundDate,
                                    category: "Refund Tracking"
                                  });

                                  setSelectedTransaction(null);
                                } catch (err) {
                                  console.error("Failed to update refund pending state:", err);
                                }
                              }}
                              className="flex-1 bg-[#ffb784] hover:bg-[#ffa666] text-black py-2 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                            >
                              <span className="material-symbols-outlined text-xs font-bold">check</span>
                              Commit Refund
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* REGULAR WORKFLOW BUTTONS */
                    <>
                      <div className="flex gap-2.5">
                        <button
                          onClick={() => {
                            const freqVal = selectedTransaction.frequency || "monthly";
                            const isCustom = freqVal.startsWith("every_") && freqVal.endsWith("_days");
                            const matchedDays = freqVal.match(/\d+/);
                            const initialDays = matchedDays ? parseInt(matchedDays[0]) : 3;

                            setEditCustomDays(initialDays);
                            setEditTxFormData({
                              title: selectedTransaction.title,
                              amount: selectedTransaction.amount.toString(),
                              type: selectedTransaction.type,
                              category: selectedTransaction.category,
                              date: selectedTransaction.date,
                              dueDate: selectedTransaction.dueDate || "",
                              frequency: isCustom ? "custom_days" : freqVal,
                              status: selectedTransaction.status || "paid",
                              description: selectedTransaction.description || ""
                            });
                            setIsEditingTransaction(true);
                          }}
                          className="flex-1 bg-white/5 hover:bg-white/10 text-white py-2 rounded-lg text-xs font-semibold border border-white/10 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-sm">edit</span>
                          <span>Edit Details</span>
                        </button>

                        <button
                          onClick={async () => {
                            if (confirm("Are you sure you want to permanently delete this transaction?")) {
                              await deleteFinanceItem(selectedTransaction.id);
                              setSelectedTransaction(null);
                            }
                          }}
                          className="bg-red-500/10 hover:bg-red-500/20 text-[#ffb4ab] border border-red-500/20 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-sm">delete</span>
                          <span>Delete</span>
                        </button>
                      </div>

                      {/* Active Refund action buttons */}
                      {selectedTransaction.status === "refund_pending" && (
                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={() => {
                              setActiveRefundToConfirm(selectedTransaction);
                              setSelectedTransaction(null);
                            }}
                            className="flex-1 bg-[#ffb784] hover:bg-[#ffa666] text-black py-2.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/10"
                          >
                            <span className="material-symbols-outlined text-sm font-bold">check_circle</span>
                            Confirm Refund Received
                          </button>
                          <button
                            onClick={() => {
                              setActiveSnoozeRefund(selectedTransaction);
                              setSelectedTransaction(null);
                            }}
                            className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-3 py-2.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center"
                            title="Snooze Reminder"
                          >
                            <span className="material-symbols-outlined text-sm">snooze</span>
                          </button>
                        </div>
                      )}

                      {/* Cancellation action button */}
                      {selectedTransaction.type !== 'income' && selectedTransaction.status !== 'refund_pending' && selectedTransaction.status !== 'refunded' && (
                        <button
                          onClick={() => {
                            setShowCancelRefundFlow(true);
                            setCancelStep("ask_cancelled");
                          }}
                          className="w-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-2"
                        >
                          <span className="material-symbols-outlined text-sm">cancel</span>
                          <span>Cancel Transaction & Track Refund</span>
                        </button>
                      )}

                      {/* Convert to recurring option */}
                      {(selectedTransaction.type === 'expense' || selectedTransaction.type === 'bill') && selectedTransaction.status !== 'refund_pending' && selectedTransaction.status !== 'refunded' && (
                        <button
                          onClick={async () => {
                            await updateFinanceItem(selectedTransaction.id, { 
                              type: "recurring",
                              frequency: "monthly"
                            });
                            setSelectedTransaction(null);
                          }}
                          className="w-full bg-[#7c3aed]/10 hover:bg-[#7c3aed]/20 text-[#d2bbff] border border-[#7c3aed]/20 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-2"
                        >
                          <span className="material-symbols-outlined text-sm">sync</span>
                          <span>Convert to Monthly Recurring Obligation</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : (
              // Edit Mode Form
              <form onSubmit={async (e) => {
                e.preventDefault();
                await updateFinanceItem(selectedTransaction.id, {
                  title: editTxFormData.title,
                  amount: parseFloat(editTxFormData.amount),
                  type: editTxFormData.type,
                  category: editTxFormData.category,
                  date: editTxFormData.date,
                  dueDate: editTxFormData.type === "bill" ? editTxFormData.dueDate : undefined,
                  frequency: (editTxFormData.type === "subscription" || editTxFormData.type === "recurring") 
                    ? (editTxFormData.frequency === "custom_days" ? `every_${editCustomDays}_days` : editTxFormData.frequency) 
                    : undefined,
                  status: editTxFormData.status,
                  description: editTxFormData.description
                });
                setIsEditingTransaction(false);
                setSelectedTransaction(null);
              }} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={editTxFormData.title}
                    onChange={(e) => setEditTxFormData({ ...editTxFormData, title: e.target.value })}
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2 text-sm focus:ring-1 focus:ring-[#d2bbff] text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Description / Notes</label>
                  <input
                    type="text"
                    value={editTxFormData.description}
                    onChange={(e) => setEditTxFormData({ ...editTxFormData, description: e.target.value })}
                    className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2 text-sm focus:ring-1 focus:ring-[#d2bbff] text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Amount ({getCurrencySymbol(user?.currency)})</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={editTxFormData.amount}
                      onChange={(e) => setEditTxFormData({ ...editTxFormData, amount: e.target.value })}
                      className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2 text-sm focus:ring-1 focus:ring-[#d2bbff] text-white outline-none"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <label className="block text-xs font-mono text-[#ccc3d8]/60">Type</label>
                      <div className="group relative cursor-help">
                        <span className="material-symbols-outlined text-[12px] text-[#d2bbff]/60 hover:text-[#d2bbff] select-none">info</span>
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-[#1a191b] border border-white/10 rounded-lg p-2 text-[9px] text-gray-300 leading-normal shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50">
                          Defines lifecycle behavior.
                        </div>
                      </div>
                    </div>
                    <select
                      value={editTxFormData.type}
                      onChange={(e) => setEditTxFormData({ ...editTxFormData, type: e.target.value as any })}
                      className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-9"
                    >
                      <option value="expense">Expense</option>
                      <option value="bill">Bill</option>
                      <option value="recurring">Recurring</option>
                      <option value="subscription">Subscription</option>
                      <option value="income">Income</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <label className="block text-xs font-mono text-[#ccc3d8]/60">Category</label>
                      <div className="group relative cursor-help">
                        <span className="material-symbols-outlined text-[12px] text-[#d2bbff]/60 hover:text-[#d2bbff] select-none">info</span>
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-[#1a191b] border border-white/10 rounded-lg p-2 text-[9px] text-gray-300 leading-normal shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50">
                          For AI optimization.
                        </div>
                      </div>
                    </div>
                    <select
                      value={editTxFormData.category}
                      onChange={(e) => setEditTxFormData({ ...editTxFormData, category: e.target.value })}
                      className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-9"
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
                    <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Status</label>
                    <select
                      value={editTxFormData.status}
                      onChange={(e) => setEditTxFormData({ ...editTxFormData, status: e.target.value })}
                      className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-9"
                    >
                      <option value="paid">Paid</option>
                      <option value="refunded">Refunded</option>
                      <option value="refund_pending">Refund Pending</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Date</label>
                    <input
                      type="date"
                      max={todayStr}
                      value={editTxFormData.date}
                      onChange={(e) => setEditTxFormData({ ...editTxFormData, date: e.target.value })}
                      className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2 text-sm focus:ring-1 focus:ring-[#d2bbff] text-white outline-none"
                    />
                  </div>
                  {editTxFormData.type === "bill" ? (
                    <div>
                      <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Due Date</label>
                      <input
                        type="date"
                        value={editTxFormData.dueDate}
                        onChange={(e) => setEditTxFormData({ ...editTxFormData, dueDate: e.target.value })}
                        className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2 text-sm focus:ring-1 focus:ring-[#d2bbff] text-white outline-none"
                      />
                    </div>
                  ) : (editTxFormData.type === "subscription" || editTxFormData.type === "recurring") ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Frequency</label>
                        <select
                          value={editTxFormData.frequency}
                          onChange={(e) => setEditTxFormData({ ...editTxFormData, frequency: e.target.value })}
                          className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors font-sans h-9"
                        >
                          <option value="weekly">Weekly</option>
                          <option value="monthly">Monthly</option>
                          <option value="yearly">Yearly</option>
                          <option value="every_2_days">Every 2 Days</option>
                          <option value="every_3_days">Every 3 Days</option>
                          <option value="every_4_days">Every 4 Days</option>
                          <option value="custom_days">Custom Interval...</option>
                        </select>
                      </div>

                      {editTxFormData.frequency === "custom_days" && (
                        <div className="animate-in slide-in-from-top-1 duration-150">
                          <label className="block text-[10px] font-mono text-[#ccc3d8]/40 mb-1">Custom Interval (Days)</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="1"
                              max="365"
                              required
                              value={editCustomDays}
                              onChange={(e) => setEditCustomDays(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-20 bg-[#201f22] border border-white/10 rounded-lg p-2 text-sm focus:ring-1 focus:ring-[#d2bbff] text-white outline-none font-mono text-center"
                            />
                            <span className="text-xs text-[#ccc3d8]/60 font-mono">days recurrence</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setIsEditingTransaction(false)}
                    className="px-4 py-2 text-xs text-[#ccc3d8]/60 hover:text-white"
                  >
                    Back
                  </button>
                  <button 
                    type="submit" 
                    className="bg-[#d2bbff] text-[#25005a] px-4 py-2 rounded-lg text-xs font-mono font-bold cursor-pointer hover:bg-opacity-90"
                  >
                    Apply Changes
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
