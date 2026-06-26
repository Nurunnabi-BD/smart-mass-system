import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import {
  Users,
  Utensils,
  Receipt,
  PiggyBank,
  Percent,
  Calendar,
  Activity,
  UserCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const Dashboard = () => {
  const { user } = useAuth();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`/api/calculations/dashboard?month=${month}`);
      if (res.data.success) {
        setData(res.data);
      } else {
        setError('Failed to fetch dashboard data');
      }
    } catch (err) {
      console.error(err);
      setError('Connection to backend failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [month]);

  if (loading && !data) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  const stats = data?.stats || {
    totalMembers: 0,
    totalMeals: 0,
    totalExpenses: 0,
    totalDeposits: 0,
    mealRate: 0,
  };

  const chartData = data?.charts || {
    expenseByCategory: [],
    dailyActivity: [],
  };

  // Convert zero-values filter
  const hasExpenses = chartData.expenseByCategory.some(item => item.value > 0);

  return (
    <div className="space-y-6">
      {/* Upper header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Welcome back, <span className="font-semibold text-slate-700 dark:text-slate-200">{user?.name}</span>! Here is this month's status.
          </p>
        </div>

        {/* Month Selector */}
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 w-fit">
          <Calendar className="h-4 w-4 text-slate-400" />
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="border-none bg-transparent text-sm font-semibold text-slate-750 outline-none dark:text-slate-200 focus:ring-0"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-500 border border-rose-500/20">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card
          title="Active Members"
          value={stats.totalMembers}
          icon={Users}
          color="indigo"
          description="Registered active borders"
        />
        <Card
          title="Total Meals"
          value={stats.totalMeals.toFixed(1)}
          icon={Utensils}
          color="emerald"
          description="Sum of all served meals"
        />
        <Card
          title="Total Expenses"
          value={`৳${stats.totalExpenses.toLocaleString()}`}
          icon={Receipt}
          color="amber"
          description="Utility bills & market costs"
        />
        <Card
          title="Total Deposits"
          value={`৳${stats.totalDeposits.toLocaleString()}`}
          icon={PiggyBank}
          color="violet"
          description="Contributions collected"
        />
        <Card
          title="Meal Rate"
          value={`৳${stats.mealRate.toFixed(2)}`}
          icon={Percent}
          color="rose"
          description="Expense / Served Meals"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Daily meals & expenses area chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-400 mb-4">
            Daily Meals vs Expenses Trend
          </h3>
          <div className="h-80 w-full">
            {chartData.dailyActivity.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No activity recorded this month
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData.dailyActivity} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMeals" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.1} />
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Area
                    name="Daily Meals"
                    type="monotone"
                    dataKey="meals"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorMeals)"
                  />
                  <Area
                    name="Daily Expenses (৳)"
                    type="monotone"
                    dataKey="expenses"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorExpenses)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Expenses by Category Pie Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-1">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-400 mb-4">
            Expense Categories
          </h3>
          <div className="flex h-80 flex-col items-center justify-center">
            {!hasExpenses ? (
              <div className="text-sm text-slate-400">
                No expense data this month
              </div>
            ) : (
              <>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData.expenseByCategory.filter((c) => c.value > 0)}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {chartData.expenseByCategory
                          .filter((c) => c.value > 0)
                          .map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => [`৳${value}`, 'Amount']}
                        contentStyle={{
                          backgroundColor: 'rgba(15, 23, 42, 0.9)',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          color: '#fff',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Labels legend */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-2 text-xs w-full px-2">
                  {chartData.expenseByCategory
                    .filter((c) => c.value > 0)
                    .map((item, idx) => (
                      <div key={item.name} className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                        <span className="truncate text-slate-600 dark:text-slate-450">{item.name}</span>
                      </div>
                    ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Activity Logs */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-indigo-500" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Recent System Activity Logs
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto">
          {(!data?.activityLogs || data.activityLogs.length === 0) ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No recent logs found
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-450 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4">Performed By</th>
                  <th className="py-3 px-4">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                {data.activityLogs.map((log) => (
                  <tr key={log._id} className="text-slate-700 dark:text-slate-300 hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors">
                    <td className="py-3 px-4">
                      <span className="inline-block rounded-md bg-indigo-500/10 px-2 py-0.5 font-semibold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium max-w-xs sm:max-w-sm truncate" title={log.details}>
                      {log.details}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                        <div>
                          <p className="font-semibold">{log.performedBy?.name || 'System'}</p>
                          <p className="text-[9px] text-slate-450 capitalize">
                            {log.performedBy?.role || 'Service'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-450 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
