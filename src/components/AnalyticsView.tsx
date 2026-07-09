import React, { useMemo } from "react";
import { useNexus } from "../context/NexusContext.js";
import { getCurrencySymbol } from "../utils/currency.js";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

export const AnalyticsView: React.FC = () => {
  const { finance, workspaces, notes, links, documents, user } = useNexus();
  const currencySymbol = getCurrencySymbol(user?.currency);

  // 1. Calculations: General Stats
  const stats = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;
    let subscriptionCost = 0;

    finance.forEach((item) => {
      if (item.type === "income") {
        totalIncome += item.amount;
      } else {
        totalExpenses += item.amount;
        if (item.type === "subscription" || item.type === "recurring") {
          subscriptionCost += item.amount;
        }
      }
    });

    const netSavings = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

    return {
      totalIncome,
      totalExpenses,
      netSavings,
      savingsRate: savingsRate > 0 ? Math.round(savingsRate) : 0,
      subscriptionCost
    };
  }, [finance]);

  // 2. Data: Monthly Income vs Expenses Chart
  const monthlyData = useMemo(() => {
    const monthlyMap: Record<string, { income: number; expense: number }> = {};

    finance.forEach((item) => {
      if (!item.date) return;
      // Extract YYYY-MM
      const month = item.date.substring(0, 7);
      if (!monthlyMap[month]) {
        monthlyMap[month] = { income: 0, expense: 0 };
      }

      if (item.type === "income") {
        monthlyMap[month].income += item.amount;
      } else {
        monthlyMap[month].expense += item.amount;
      }
    });

    // Format for chart and sort chronologically
    return Object.entries(monthlyMap)
      .map(([month, data]) => {
        // Format Month String e.g., "2026-07" to "Jul 26"
        const [year, mNum] = month.split("-");
        const dateObj = new Date(parseInt(year), parseInt(mNum) - 1, 1);
        const monthStr = dateObj.toLocaleString("default", { month: "short" }) + " " + year.substring(2);

        return {
          month: monthStr,
          Income: data.income,
          Expenses: data.expense,
          Savings: Math.max(0, data.income - data.expense)
        };
      })
      .sort((a, b) => {
        const dateA = new Date(a.month);
        const dateB = new Date(b.month);
        return dateA.getTime() - dateB.getTime();
      })
      .slice(-6); // Last 6 months
  }, [finance]);

  // 3. Data: Category Spend Breakdown (Pie Chart)
  const categoryData = useMemo(() => {
    const categoryMap: Record<string, number> = {};

    finance.forEach((item) => {
      if (item.type !== "income") {
        const cat = item.category || "Uncategorized";
        categoryMap[cat] = (categoryMap[cat] || 0) + item.amount;
      }
    });

    return Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [finance]);

  // 4. Data: Silo Content Densities
  const siloData = useMemo(() => {
    return workspaces.map((ws) => {
      const n = notes.filter((note) => note.workspaceId === ws.id).length;
      const l = links.filter((link) => link.workspaceId === ws.id).length;
      const d = documents.filter((doc) => doc.workspaceId === ws.id).length;

      return {
        name: ws.name,
        Notes: n,
        Links: l,
        Docs: d
      };
    });
  }, [workspaces, notes, links, documents]);

  // Colors for stunning graphs
  const THEME_COLORS = ["#d2bbff", "#89ceff", "#ffb784", "#ffb4ab", "#81c784", "#ffd54f"];

  return (
    <div className="space-y-8 max-w-[1200px] mx-auto animate-in fade-in duration-300">
      
      {/* Title Header */}
      <div>
        <h3 className="font-display text-2xl lg:text-3xl font-bold mb-1">Stochastic Intelligence Analytics</h3>
        <p className="text-[#ccc3d8]/60 text-sm font-mono uppercase tracking-wider text-xs">
          Real-time transactional monitoring & semantic knowledge index density
        </p>
      </div>

      {/* Overview Highlight Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Card 1: Income */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 text-emerald-500/10 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-4xl">trending_up</span>
          </div>
          <p className="text-xs font-mono text-[#ccc3d8]/40 uppercase tracking-wider">Total Revenue Inflow</p>
          <h4 className="text-2xl font-bold font-display text-emerald-400 mt-2">
            {currencySymbol}{stats.totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h4>
          <p className="text-[10px] text-emerald-500/60 font-mono mt-1">▲ SECURED LEDGER STREAM</p>
        </div>

        {/* Card 2: Outflow */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 text-rose-500/10 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-4xl">trending_down</span>
          </div>
          <p className="text-xs font-mono text-[#ccc3d8]/40 uppercase tracking-wider">Total Ledger Expense</p>
          <h4 className="text-2xl font-bold font-display text-rose-400 mt-2">
            {currencySymbol}{stats.totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h4>
          <p className="text-[10px] text-rose-500/60 font-mono mt-1">▼ TRANSACTIONAL DRAINS</p>
        </div>

        {/* Card 3: Net Cash Savings */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 text-[#89ceff]/10 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-4xl">savings</span>
          </div>
          <p className="text-xs font-mono text-[#ccc3d8]/40 uppercase tracking-wider">Net Reserve Accumulation</p>
          <h4 className={`text-2xl font-bold font-display mt-2 ${stats.netSavings >= 0 ? "text-[#89ceff]" : "text-[#ffb4ab]"}`}>
            {stats.netSavings < 0 ? "-" : ""}{currencySymbol}{Math.abs(stats.netSavings).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h4>
          <p className="text-[10px] text-[#89ceff]/60 font-mono mt-1">SAVINGS RATE: {stats.savingsRate}%</p>
        </div>

        {/* Card 4: Subscriptions */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 text-[#d2bbff]/10 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-4xl">autorenew</span>
          </div>
          <p className="text-xs font-mono text-[#ccc3d8]/40 uppercase tracking-wider">Recurring Drain Burn</p>
          <h4 className="text-2xl font-bold font-display text-[#d2bbff] mt-2">
            {currencySymbol}{stats.subscriptionCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h4>
          <p className="text-[10px] text-[#d2bbff]/60 font-mono mt-1">ESTIMATED MONTHLY DRAINS</p>
        </div>

      </div>

      {/* Main Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Cash Flow Monthly Area Trend */}
        <div className="glass-card p-6 rounded-xl lg:col-span-2 space-y-4">
          <div>
            <h4 className="font-display font-semibold text-base text-white">Monthly Cash Flow Trend</h4>
            <p className="text-xs text-[#ccc3d8]/40 font-mono">Comparing aggregate inflow revenue versus outflow drains</p>
          </div>
          
          <div className="h-[300px] w-full">
            {monthlyData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#ccc3d8]/30 font-mono">
                NO CASH FLOW LOGGED IN THIS PERIOD
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="rgba(255,255,255,0.3)" fontSize={10} fontFamily="monospace" />
                  <YAxis stroke="rgba(255,255,255,0.3)" fontSize={10} fontFamily="monospace" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#131315", borderColor: "rgba(255,255,255,0.1)", borderRadius: "8px" }}
                    labelStyle={{ color: "#d2bbff", fontWeight: "bold", fontSize: "11px", fontFamily: "monospace" }}
                    itemStyle={{ fontSize: "12px" }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", fontFamily: "monospace", paddingTop: "10px" }} />
                  <Area type="monotone" dataKey="Income" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorIncome)" />
                  <Area type="monotone" dataKey="Expenses" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorExpense)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Expense Category Pie */}
        <div className="glass-card p-6 rounded-xl space-y-4">
          <div>
            <h4 className="font-display font-semibold text-base text-white">Expense Distribution</h4>
            <p className="text-xs text-[#ccc3d8]/40 font-mono">Drains grouped by categorized classification</p>
          </div>

          <div className="h-[300px] w-full flex flex-col items-center justify-center">
            {categoryData.length === 0 ? (
              <p className="text-xs text-[#ccc3d8]/30 font-mono text-center">NO OUTFLOW TRANSACTIONS FOUND</p>
            ) : (
              <>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={THEME_COLORS[index % THEME_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#131315", borderColor: "rgba(255,255,255,0.1)", borderRadius: "8px" }}
                        itemStyle={{ fontSize: "11px", color: "#fff" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Custom Legend */}
                <div className="w-full overflow-y-auto max-h-24 space-y-1.5 custom-scrollbar px-2 mt-2">
                  {categoryData.slice(0, 4).map((item, index) => (
                    <div key={item.name} className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2 text-[#ccc3d8]/80 truncate">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: THEME_COLORS[index % THEME_COLORS.length] }}></span>
                        <span className="truncate">{item.name}</span>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-white shrink-0">
                        {currencySymbol}{item.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </span>
                    </div>
                  ))}
                  {categoryData.length > 4 && (
                    <p className="text-[10px] text-[#ccc3d8]/30 font-mono text-center">and {categoryData.length - 4} other categories</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

      </div>

      {/* Silo Densities (Bento Multi-Series Bar Chart) */}
      <div className="glass-card p-6 rounded-xl space-y-4">
        <div>
          <h4 className="font-display font-semibold text-base text-white">Silo Knowledge Indexing Density</h4>
          <p className="text-xs text-[#ccc3d8]/40 font-mono">Breakdown of custom saved links, files, and core note canvas blocks</p>
        </div>

        <div className="h-[320px] w-full">
          {siloData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#ccc3d8]/30 font-mono">
              NO ACTIVE LIFE SILOS OR WORKSPACES DETECTED
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={siloData} margin={{ top: 20, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" fontSize={11} fontFamily="monospace" />
                <YAxis stroke="rgba(255,255,255,0.3)" fontSize={10} fontFamily="monospace" />
                <Tooltip
                  contentStyle={{ backgroundColor: "#131315", borderColor: "rgba(255,255,255,0.1)", borderRadius: "8px" }}
                  labelStyle={{ color: "#d2bbff", fontWeight: "bold", fontSize: "12px", fontFamily: "monospace" }}
                  itemStyle={{ fontSize: "11px" }}
                />
                <Legend wrapperStyle={{ fontSize: "11px", fontFamily: "monospace", paddingTop: "10px" }} />
                <Bar dataKey="Notes" fill="#d2bbff" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Links" fill="#89ceff" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Docs" fill="#ffb784" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

    </div>
  );
};
