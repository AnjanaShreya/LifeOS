import React, { useState, useEffect } from "react";
import { useNexus } from "../context/NexusContext.js";
import { getCurrencySymbol } from "../utils/currency.js";

export const RefundModals: React.FC = () => {
  const {
    activeRefundToConfirm,
    setActiveRefundToConfirm,
    activeSnoozeRefund,
    setActiveSnoozeRefund,
    updateFinanceItem,
    reminders,
    toggleReminder,
    user
  } = useNexus();

  const currencySymbol = getCurrencySymbol(user?.currency);

  // Confirm Modal States
  const [refundAmount, setRefundAmount] = useState("");
  const [receivedDate, setReceivedDate] = useState("");
  const [refNumber, setRefNumber] = useState("");
  const [notes, setNotes] = useState("");

  // Snooze Modal States
  const [customDate, setCustomDate] = useState("");

  useEffect(() => {
    if (activeRefundToConfirm) {
      setRefundAmount((activeRefundToConfirm.refundExpectedAmount || activeRefundToConfirm.amount).toString());
      setReceivedDate(new Date().toISOString().split("T")[0]);
      setRefNumber("");
      setNotes("");
    }
  }, [activeRefundToConfirm]);

  useEffect(() => {
    if (activeSnoozeRefund) {
      setCustomDate("");
    }
  }, [activeSnoozeRefund]);

  if (!activeRefundToConfirm && !activeSnoozeRefund) return null;

  const handleSaveConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRefundToConfirm) return;

    try {
      // Mark as received and change status to refunded
      await updateFinanceItem(activeRefundToConfirm.id, {
        status: "refunded",
        refundReceived: true,
        refundReceivedAmount: parseFloat(refundAmount) || activeRefundToConfirm.amount,
        refundReceivedDate: receivedDate,
        refundRefNumber: refNumber,
        refundNotes: notes
      });

      // Find and auto-complete any database reminders associated with this refund
      const relatedReminders = reminders.filter(r => 
        !r.isCompleted && 
        (r.title.toLowerCase().includes(activeRefundToConfirm.title.toLowerCase()) ||
         r.title.toLowerCase().includes("refund"))
      );

      for (const r of relatedReminders) {
        await toggleReminder(r.id);
      }

      setActiveRefundToConfirm(null);
    } catch (e) {
      console.error("Failed to confirm refund:", e);
    }
  };

  const handleSnooze = async (days: number, exactDate?: string) => {
    const item = activeSnoozeRefund;
    if (!item) return;

    let targetDate = exactDate || "";
    if (days > 0) {
      const d = new Date();
      d.setDate(d.getDate() + days);
      targetDate = d.toISOString().split("T")[0];
    }

    if (!targetDate) return;

    try {
      await updateFinanceItem(item.id, {
        refundExpectedDate: targetDate
      });

      // Update any associated reminders to the new due date
      const relatedReminders = reminders.filter(r => 
        !r.isCompleted && 
        r.title.toLowerCase().includes(item.title.toLowerCase())
      );

      // (Reminders themselves are simple, we can keep them in sync if wanted, but snoozing expected date is sufficient)

      setActiveSnoozeRefund(null);
    } catch (e) {
      console.error("Failed to snooze refund:", e);
    }
  };

  return (
    <div 
      onClick={() => {
        setActiveRefundToConfirm(null);
        setActiveSnoozeRefund(null);
      }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
    >
      {/* 1. CONFIRM REFUND RECEIVED MODAL */}
      {activeRefundToConfirm && (
        <div 
          onClick={(e) => e.stopPropagation()}
          className="bg-[#131315] border border-white/10 w-full max-w-md rounded-2xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 space-y-4 max-h-[85vh] overflow-y-auto custom-scrollbar"
        >
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#ffb784]">Refund Recovery</span>
              <h3 className="text-lg font-bold font-display text-white mt-0.5">Confirm Refund Received</h3>
              <p className="text-xs text-[#ccc3d8]/60 mt-1">
                For transaction: <span className="text-white font-semibold">{activeRefundToConfirm.title}</span>
              </p>
            </div>
            <button 
              onClick={() => setActiveRefundToConfirm(null)}
              className="text-[#ccc3d8]/40 hover:text-white p-1 rounded-lg hover:bg-white/5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          <form onSubmit={handleSaveConfirm} className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Refund Amount ({currencySymbol})</label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs text-[#ccc3d8]/40 font-mono font-bold">{currencySymbol}</span>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full bg-[#201f22] border border-white/10 rounded-lg pl-8 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffb784]/40"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Received Date</label>
                <input
                  type="date"
                  required
                  value={receivedDate}
                  onChange={(e) => setReceivedDate(e.target.value)}
                  className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-[#ffb784]/40"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Reference Number (Optional)</label>
                <input
                  type="text"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-[#ffb784]/40"
                  placeholder="e.g. UPI Ref, TXNID"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Notes / Remarks</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-[#ffb784]/40 resize-none"
                placeholder="Details of receipt, account credited..."
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveRefundToConfirm(null)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white py-2 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-[#ffb784] hover:bg-[#ffa666] text-black py-2 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
              >
                <span className="material-symbols-outlined text-xs font-bold">check_circle</span>
                Confirm Receipt
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2. SNOOZE REFUND MODAL */}
      {activeSnoozeRefund && (
        <div 
          onClick={(e) => e.stopPropagation()}
          className="bg-[#131315] border border-white/10 w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 space-y-4 max-h-[85vh] overflow-y-auto custom-scrollbar"
        >
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#89ceff]">Snooze Tracker</span>
              <h3 className="text-base font-bold font-display text-white mt-0.5">Snooze Refund Reminder</h3>
              <p className="text-xs text-[#ccc3d8]/60 mt-1">
                For: <span className="text-white font-semibold">{activeSnoozeRefund.title}</span>
              </p>
            </div>
            <button 
              onClick={() => setActiveSnoozeRefund(null)}
              className="text-[#ccc3d8]/40 hover:text-white p-1 rounded-lg hover:bg-white/5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          <p className="text-xs text-[#ccc3d8]/80 leading-relaxed">
            The refund from <span className="text-white font-semibold">{activeSnoozeRefund.title}</span> was expected today. When would you like us to remind you next?
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => handleSnooze(1)}
              className="bg-white/5 hover:bg-white/10 border border-white/10 p-3 rounded-xl flex flex-col items-center justify-center gap-1 text-xs text-white transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg text-[#ffb784]">today</span>
              <span className="font-semibold">Remind Tomorrow</span>
            </button>
            <button
              onClick={() => handleSnooze(3)}
              className="bg-white/5 hover:bg-white/10 border border-white/10 p-3 rounded-xl flex flex-col items-center justify-center gap-1 text-xs text-white transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg text-[#89ceff]">next_week</span>
              <span className="font-semibold">In 3 Days</span>
            </button>
          </div>

          <div className="border-t border-white/5 pt-3.5 space-y-2">
            <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40">Choose Custom Date</label>
            <div className="flex gap-2">
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="flex-1 bg-[#201f22] border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-[#89ceff]/40"
              />
              <button
                disabled={!customDate}
                onClick={() => handleSnooze(0, customDate)}
                className="bg-[#89ceff] hover:bg-[#73beff] disabled:opacity-40 text-black px-4 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
