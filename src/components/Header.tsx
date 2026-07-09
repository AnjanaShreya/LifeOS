import React, { useState } from "react";
import { useNexus } from "../context/NexusContext.js";
import { Whisper, Tooltip } from "rsuite";

import { getCurrencySymbol } from "../utils/currency.js";

interface HeaderProps {
  title: string;
  onSearchChange?: (val: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ title, onSearchChange }) => {
  const { 
    user, 
    logout, 
    setView, 
    reminders, 
    toggleReminder,
    finance,
    updateFinanceItem,
    deleteFinanceItem,
    setActiveRefundToConfirm,
    setActiveSnoozeRefund
  } = useNexus();
  const [searchValue, setSearchValue] = useState("");
  const [showNotification, setShowNotification] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  React.useEffect(() => {
    if (!showNotification && !showProfileMenu) return;
    const handleClose = () => {
      setShowNotification(false);
      setShowProfileMenu(false);
    };
    const timer = setTimeout(() => {
      window.addEventListener("click", handleClose);
    }, 0);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("click", handleClose);
    };
  }, [showNotification, showProfileMenu]);

  const getDiffDays = (dueDateStr: string) => {
    if (!dueDateStr) return 999;
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const due = new Date(dueDateStr);
      due.setHours(0, 0, 0, 0);
      const diffTime = due.getTime() - today.getTime();
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch {
      return 999;
    }
  };

  // Compile all unified active notifications (Reminders, Auto-Debits pending confirmation, Refund expectations)
  const todayStr = new Date().toISOString().split("T")[0];

  const dbNotifications = reminders ? reminders.filter(r => !r.isCompleted).map(r => {
    const diffDays = getDiffDays(r.dueDate);
    return {
      id: `rem-${r.id}`,
      type: "reminder" as const,
      title: r.title,
      dueDate: r.dueDate,
      category: r.category || "General",
      original: r,
      diffDays
    };
  }).filter(item => item.diffDays <= 2) : []; // only show overdue or due in <= 2 days

  const pendingConfirmationNotifications = finance ? finance.filter(f => f.status === "pending_confirmation").map(f => ({
    id: `conf-${f.id}`,
    type: "pending_confirmation" as const,
    title: f.title,
    dueDate: f.date,
    category: "Confirmation Needed",
    original: f
  })) : [];

  const refundNotifications = finance ? finance.filter(f => f.status === "refund_pending" && f.refundExpectedDate && f.refundExpectedDate <= todayStr).map(f => ({
    id: `ref-${f.id}`,
    type: "refund_reminder" as const,
    title: f.title,
    dueDate: f.refundExpectedDate!,
    category: "Refund Expected",
    original: f
  })) : [];

  const activeReminders = [...dbNotifications, ...pendingConfirmationNotifications, ...refundNotifications].sort((a, b) => {
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  const handleClearAll = async () => {
    try {
      // Clear standard database reminders
      const dbs = activeReminders.filter(n => n.type === "reminder");
      await Promise.all(dbs.map(item => toggleReminder(item.original.id)));
    } catch (e) {
      console.error("Failed to clear reminders:", e);
    }
  };

  const getDueStatusText = (dueDateStr: string) => {
    if (!dueDateStr) return "";
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const due = new Date(dueDateStr);
      due.setHours(0, 0, 0, 0);
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays < 0) {
        return `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) > 1 ? "s" : ""}`;
      } else if (diffDays === 0) {
        return "Due today";
      } else if (diffDays === 1) {
        return "Due tomorrow";
      } else {
        return `Due in ${diffDays} days`;
      }
    } catch {
      return `Due: ${dueDateStr}`;
    }
  };

  const getReminderColorClass = (dueDateStr: string) => {
    if (!dueDateStr) return "text-[#ffb784]";
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const due = new Date(dueDateStr);
      due.setHours(0, 0, 0, 0);
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays < 0) return "text-rose-400 font-bold";
      if (diffDays <= 1) return "text-[#ffd260] font-semibold";
      return "text-[#89ceff]";
    } catch {
      return "text-[#ffb784]";
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchValue(val);
    if (onSearchChange) {
      onSearchChange(val);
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
    <header className="relative sticky top-0 z-40 h-16 w-full flex items-center justify-between px-4 sm:px-6 lg:px-8 bg-[#030303]/80 backdrop-blur-xl border-b border-white/10">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Whisper speaker={<Tooltip>{title}</Tooltip>} trigger="hover" placement="bottom">
          <h2 className="font-display text-base sm:text-lg lg:text-xl font-bold text-[#d2bbff] truncate mr-2 cursor-pointer">{title}</h2>
        </Whisper>
      </div>

      <div className="flex items-center gap-3 sm:gap-6 shrink-0">
        {/* Notifications Icon with active dot */}
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setShowNotification(!showNotification);
            setShowProfileMenu(false);
          }}
          className="relative text-[#ccc3d8]/60 hover:text-white transition-opacity cursor-pointer p-1 rounded hover:bg-white/5"
        >
          <span className="material-symbols-outlined font-light">notifications</span>
          {activeReminders.length > 0 && (
            <span className="absolute -top-1 -right-1 w-4.5 h-4.5 bg-[#d2bbff] text-[#25005a] rounded-full text-[9px] font-bold flex items-center justify-center font-mono">
              {activeReminders.length}
            </span>
          )}
        </button>

        {showNotification && (
          <div 
            onClick={(e) => e.stopPropagation()}
            className="fixed sm:absolute left-1/2 sm:left-auto -translate-x-1/2 sm:translate-x-0 right-auto sm:right-6 md:right-16 top-16 sm:top-14 w-[90vw] sm:w-80 bg-[#131315] border border-white/10 rounded-xl p-4 shadow-2xl z-50 animate-in fade-in duration-200">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-white/5">
              <h4 className="font-bold text-sm text-[#d2bbff] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm">notifications</span>
                <span>Reminders ({activeReminders.length})</span>
              </h4>
              {activeReminders.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-[10px] font-mono text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-2 py-1 rounded border border-rose-500/20 font-bold transition-all flex items-center gap-0.5 cursor-pointer"
                  title="Clear all active notifications"
                >
                  <span className="material-symbols-outlined text-xs">clear_all</span>
                  <span>Clear All</span>
                </button>
              )}
            </div>
            <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
              {activeReminders.length === 0 ? (
                <div className="p-4 text-center text-[#ccc3d8]/40 text-xs py-8">
                  <span className="material-symbols-outlined text-2xl opacity-40 mb-1.5">notifications_off</span>
                  <p className="font-semibold text-[#ccc3d8]/60">All notifications cleared!</p>
                  <p className="text-[10px] mt-1 text-[#ccc3d8]/30">You are fully up to date.</p>
                </div>
              ) : (
                activeReminders.map((rem) => {
                  if (rem.type === "pending_confirmation") {
                    const item = rem.original;
                    return (
                      <div 
                        key={rem.id} 
                        className="p-2.5 rounded-lg bg-yellow-500/5 border border-yellow-500/20 text-xs flex flex-col gap-1.5 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[9px] uppercase tracking-widest font-mono text-yellow-400 font-bold">Auto-Debit Pending</span>
                            <span className="font-bold text-[#e5e1e4] leading-snug">{item.title}</span>
                            <span className="text-[10px] font-mono text-gray-400">
                              {getCurrencySymbol(user?.currency)}{item.amount} • Due {item.date}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2 mt-1">
                          <button
                            onClick={async () => {
                              if (confirm(`Confirm automated debit of ${getCurrencySymbol(user?.currency)}${item.amount.toFixed(2)} for ${item.title}?`)) {
                                try {
                                  await updateFinanceItem(item.id, { status: "paid" });
                                } catch (e) {
                                  console.error(e);
                                }
                              }
                            }}
                            className="flex-1 bg-emerald-500/10 hover:bg-emerald-500 hover:text-black border border-emerald-500/30 text-emerald-400 py-1 rounded text-[10px] font-mono font-bold transition-all cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm(`Do you want to cancel this payment: ${item.title}?`)) {
                                try {
                                  await deleteFinanceItem(item.id);
                                } catch (e) {
                                  console.error(e);
                                }
                              }
                            }}
                            className="flex-1 bg-rose-500/10 hover:bg-rose-500 hover:text-black border border-rose-500/30 text-rose-400 py-1 rounded text-[10px] font-mono font-bold transition-all cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (rem.type === "refund_reminder") {
                    const item = rem.original;
                    const expectedAmt = item.refundExpectedAmount || item.amount;
                    return (
                      <div 
                        key={rem.id} 
                        className="p-2.5 rounded-lg bg-[#ffb784]/5 border border-[#ffb784]/20 text-xs flex flex-col gap-1.5 transition-colors"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[9px] uppercase tracking-widest font-mono text-[#ffb784] font-bold">Expected Refund Overdue</span>
                          <span className="font-bold text-[#e5e1e4] leading-snug">{item.title}</span>
                          <span className="text-[10px] text-gray-400">
                            Did you receive the refund of <span className="text-[#ffb784] font-semibold">{getCurrencySymbol(user?.currency)}{expectedAmt}</span>?
                          </span>
                        </div>
                        <div className="flex gap-2 mt-1">
                          <button
                            onClick={() => {
                              setActiveRefundToConfirm(item);
                              setShowNotification(false);
                            }}
                            className="flex-1 bg-[#ffb784]/15 hover:bg-[#ffb784] hover:text-black border border-[#ffb784]/30 text-[#ffb784] py-1 rounded text-[10px] font-mono font-bold transition-all cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => {
                              setActiveSnoozeRefund(item);
                              setShowNotification(false);
                            }}
                            className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white py-1 rounded text-[10px] font-mono font-bold transition-all cursor-pointer"
                          >
                            No / Snooze
                          </button>
                        </div>
                      </div>
                    );
                  }

                  // Standard database reminder
                  const statusText = getDueStatusText(rem.dueDate);
                  return (
                    <div 
                      key={rem.id} 
                      className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5 hover:border-white/10 text-xs flex flex-col gap-1 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-[#e5e1e4] line-clamp-2 leading-snug">{rem.title}</span>
                        <span className="text-[9px] uppercase tracking-widest font-mono text-[#ccc3d8]/40 bg-white/5 px-1 rounded shrink-0">{rem.category || "General"}</span>
                      </div>
                      
                      <div className="flex items-center justify-between gap-1 mt-0.5">
                        <div className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[10px] text-gray-500">calendar_today</span>
                          <span className={`text-[10px] font-mono ${getReminderColorClass(rem.dueDate)} font-semibold`}>
                            {statusText || rem.dueDate}
                          </span>
                        </div>
                        <button
                          onClick={() => toggleReminder(rem.original.id)}
                          className="p-1 rounded hover:bg-emerald-500/10 text-emerald-400 hover:text-emerald-300 transition-colors flex items-center justify-center cursor-pointer"
                          title="Mark complete"
                        >
                          <span className="material-symbols-outlined text-xs">check</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* User Profile Info with Dropdown Toggle */}
        {user && (
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <div 
              onClick={() => {
                setShowProfileMenu(!showProfileMenu);
                setShowNotification(false);
              }}
              className="flex items-center gap-3 cursor-pointer hover:bg-white/5 p-1 px-2.5 rounded-lg transition-all"
              title="Click for settings & guide"
            >
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-[#e5e1e4]">{user.name}</p>
                <p className="text-[10px] font-mono text-[#ccc3d8]/60 uppercase tracking-widest">{user.tier} Account</p>
              </div>
              <img
                className="w-10 h-10 rounded-full border border-white/20 object-cover"
                src={user.profilePic || "https://lh3.googleusercontent.com/aida-public/AB6AXuDoVz4R7VMBCkfL-K0t1zqAWP2O9QnD1XkQOiflEKPUQBlsAZyRw1ByQsMPjjzcJjdVqk3Vxrq4vq55Pz6_u54PtYptbMBpc-g_Au52Claa6uzzC_1QVyQD3yHuoWz0pplPuEzXnQ4s6znBQsFMjCeYCBT0KSpSjcLRz8t7MUgvg8b3JiGxk3A7zdu48o25wzQMSzY3zZVeRvWcU3DevV5JhOHBZhUDFUoh6_NRgHBXuLfjPWdnLidZ2UqI2IakRfRH2BENsM4P"}
                alt="User profile"
                referrerPolicy="no-referrer"
              />
              <span className="material-symbols-outlined text-[#ccc3d8]/60 text-sm">arrow_drop_down</span>
            </div>

            {/* Dropdown Menu */}
            {showProfileMenu && (
              <div className="fixed sm:absolute left-1/2 sm:left-auto -translate-x-1/2 sm:translate-x-0 right-auto sm:right-6 top-16 sm:top-14 w-[90vw] sm:w-72 bg-[#131315] border border-white/10 rounded-xl p-4 shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="pb-3 border-b border-white/5">
                  <p className="text-sm font-bold text-white truncate">{user.name}</p>
                  <p className="text-xs text-[#ccc3d8]/60 truncate">{user.email}</p>
                </div>

                <div className="py-3 border-b border-white/5 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#ccc3d8]/60 font-mono">Account Tier:</span>
                    <span className="text-xs font-bold text-[#d2bbff] bg-[#d2bbff]/10 px-1.5 py-0.5 rounded font-mono uppercase tracking-wider">{user.tier}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#ccc3d8]/60 font-mono">Ledger Currency:</span>
                    <span className="text-xs text-white bg-white/5 px-2 py-0.5 rounded flex items-center gap-1 font-semibold">
                      {getCurrencyName(user.currency)}
                      <span className="material-symbols-outlined text-[10px] text-gray-500">lock</span>
                    </span>
                  </div>
                  <p className="text-[9px] text-[#ffb4ab]/60 font-mono italic">Currency locked on account setup.</p>
                </div>

                <div className="pt-2 space-y-1">
                  <button
                    onClick={() => {
                      setView("settings");
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#89ceff] hover:bg-white/5 transition-all text-left cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">settings</span>
                    <span>Settings & Usage Guide</span>
                  </button>
                  <button
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#ffb4ab] hover:bg-white/5 transition-all text-left cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">logout</span>
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
