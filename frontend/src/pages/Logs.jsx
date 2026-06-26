import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { History, Search, RefreshCw, User } from 'lucide-react';

const Logs = () => {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('/api/logs');
      if (res.data.success) {
        setLogs(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch activity logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const searchLower = search.toLowerCase();
    return (
      log.action.toLowerCase().includes(searchLower) ||
      log.details.toLowerCase().includes(searchLower) ||
      (log.performedBy?.name && log.performedBy.name.toLowerCase().includes(searchLower))
    );
  });

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">System Activity Logs</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Review operations performed by managers and admins</p>
        </div>

        <button
          onClick={fetchLogs}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 px-4 text-sm font-semibold hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 transition-colors w-fit"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Refresh Logs</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-500 border border-rose-500/20">
          {error}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="relative rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <span className="absolute inset-y-0 left-7 flex items-center pl-1 text-slate-405">
          <Search className="h-4.5 w-4.5" />
        </span>
        <input
          type="text"
          placeholder="Filter logs by action, keywords, details, or user name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-transparent py-2 pl-9 pr-4 text-sm text-slate-850 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:text-slate-100"
        />
      </div>

      {/* Logs Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></div>
            </div>
          ) : filteredLogs.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-450">No activity logs recorded matching criteria</p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-105 dark:border-slate-800 text-slate-455 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/30">
                  <th className="py-3 px-6">Event Action</th>
                  <th className="py-3 px-6">Event Details</th>
                  <th className="py-3 px-6">Performed By</th>
                  <th className="py-3 px-6">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850/40">
                {filteredLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                    <td className="py-3.5 px-6">
                      <span className="inline-block rounded-md bg-indigo-500/10 px-2 py-0.5 font-bold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 max-w-sm font-medium text-slate-700 dark:text-slate-350 whitespace-pre-wrap break-words leading-relaxed">
                      {log.details}
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-1.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-200">{log.performedBy?.name || 'System'}</p>
                          <p className="text-[9px] text-slate-450 uppercase tracking-wide font-semibold">
                            {log.performedBy?.role || 'Service'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-slate-450 whitespace-nowrap">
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

export default Logs;
