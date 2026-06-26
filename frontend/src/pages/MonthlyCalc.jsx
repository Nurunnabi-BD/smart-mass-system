import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, Calculator, CheckCircle2, AlertTriangle, ArrowRightLeft } from 'lucide-react';

const MonthlyCalc = () => {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [summary, setSummary] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSummary = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`/api/calculations/summary?month=${month}`);
      if (res.data.success) {
        setSummary(res.data.summary);
        setMembers(res.data.members || []);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to calculate summaries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [month]);

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Monthly Calculations</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Compute meal rates, individual member costs, and dues</p>
        </div>

        {/* Month Selector */}
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 w-fit">
          <Calendar className="h-4.5 w-4.5 text-slate-405" />
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="border-none bg-transparent text-sm font-semibold text-slate-750 outline-none dark:text-slate-200"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-500 border border-rose-500/20">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
        </div>
      ) : !summary ? (
        <p className="text-center text-slate-400 py-12 text-sm">No calculations available for the selected month.</p>
      ) : (
        <>
          {/* Summary Banner Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Total Mass Meals</span>
              <p className="text-2xl font-black text-slate-800 dark:text-white mt-1">{summary.totalMeals.toFixed(1)}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Total Expenses</span>
              <p className="text-2xl font-black text-slate-800 dark:text-white mt-1">৳{summary.totalExpenses.toLocaleString()}</p>
            </div>

            <div className="rounded-xl border border-indigo-500/10 bg-indigo-500/5 p-5 dark:border-indigo-500/20 dark:bg-indigo-950/20">
              <span className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider block">Computed Meal Rate</span>
              <p className="text-2xl font-black text-indigo-650 dark:text-indigo-450 mt-1">৳{summary.mealRate.toFixed(4)}</p>
              <span className="text-[10px] text-slate-400 block mt-1">Expenses / Total Meals</span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Total Deposits Logged</span>
              <p className="text-2xl font-black text-slate-800 dark:text-white mt-1">৳{summary.totalDeposits.toLocaleString()}</p>
            </div>
          </div>

          {/* Detailed Members Sheet */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-100 p-4 dark:border-slate-855 bg-slate-50/30 dark:bg-slate-900/10 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Individual Border Ledger</h3>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <ArrowRightLeft className="h-4 w-4" />
                <span>Formula: Due/Balance = Deposit - (Meals × Rate)</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-455 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-6">Name</th>
                    <th className="py-3 px-6 text-center">Meals Eaten</th>
                    <th className="py-3 px-6 font-bold text-center">Meal Rate</th>
                    <th className="py-3 px-6 font-bold text-center">Cost Shared</th>
                    <th className="py-3 px-6 font-bold text-center">Total Deposited</th>
                    <th className="py-3 px-6 font-bold text-right">Net Balance / Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850/40">
                  {members.map((m) => {
                    const isSurplus = m.balance >= 0;
                    return (
                      <tr key={m.memberId} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                        <td className="py-3.5 px-6 font-bold text-slate-850 dark:text-slate-200">
                          {m.fullName}
                          <span
                            className={`inline-block ml-2 rounded-full px-1.5 py-0.2 text-[8px] font-semibold uppercase ${
                              m.status === 'active'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20'
                                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-center font-medium text-slate-700 dark:text-slate-300">
                          {m.meals.total.toFixed(1)}
                        </td>
                        <td className="py-3.5 px-6 text-center text-slate-500">
                          ৳{summary.mealRate.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-6 text-center font-bold text-slate-700 dark:text-slate-300">
                          ৳{m.cost.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-6 text-center font-bold text-slate-850 dark:text-slate-200">
                          ৳{m.deposit.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-6 text-right font-black text-sm">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
                              isSurplus
                                ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-450'
                                : 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-455'
                            }`}
                          >
                            {isSurplus ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                <span>+৳{m.balance.toFixed(2)}</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                <span>-৳{Math.abs(m.balance).toFixed(2)}</span>
                              </>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MonthlyCalc;
