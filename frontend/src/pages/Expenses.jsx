import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import {
  Plus,
  Receipt,
  Calendar,
  User,
  Edit2,
  Trash2,
  Filter,
  DollarSign
} from 'lucide-react';

const Expenses = () => {
  const { user: currentUser, addNotification } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [members, setMembers] = useState([]);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  
  // Selected state
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [formData, setFormData] = useState({
    category: 'Market',
    amount: '',
    description: '',
    date: '',
    spenderId: '',
  });

  const canWrite = currentUser?.role === 'admin' || currentUser?.role === 'manager';

  const fetchMembers = async () => {
    try {
      const res = await axios.get('/api/members?status=active');
      if (res.data.success) {
        setMembers(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchExpenses = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`/api/expenses?month=${month}&category=${categoryFilter}`);
      if (res.data.success) {
        setExpenses(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch expense records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [month, categoryFilter]);

  const handleOpenAdd = () => {
    setSelectedExpense(null);
    setFormData({
      category: 'Market',
      amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      spenderId: '',
    });
    setIsAddEditOpen(true);
  };

  const handleOpenEdit = (expense) => {
    setSelectedExpense(expense);
    setFormData({
      category: expense.category,
      amount: expense.amount,
      description: expense.description || '',
      date: expense.date ? new Date(expense.date).toISOString().split('T')[0] : '',
      spenderId: expense.spender?._id || '',
    });
    setIsAddEditOpen(true);
  };

  const handleOpenDelete = (expense) => {
    setSelectedExpense(expense);
    setIsDeleteOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        category: formData.category,
        amount: parseFloat(formData.amount) || 0,
        description: formData.description,
        date: formData.date,
        spenderId: formData.spenderId || undefined,
      };

      if (selectedExpense) {
        const res = await axios.put(`/api/expenses/${selectedExpense._id}`, payload);
        if (res.data.success) {
          addNotification('Expense', `Updated expense: ৳${payload.amount} for ${payload.category}`);
          fetchExpenses();
          setIsAddEditOpen(false);
        }
      } else {
        const res = await axios.post('/api/expenses', payload);
        if (res.data.success) {
          addNotification('Expense', `Added expense: ৳${payload.amount} for ${payload.category}`);
          fetchExpenses();
          setIsAddEditOpen(false);
        }
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to save expense log');
    }
  };

  const handleDelete = async () => {
    if (!selectedExpense) return;
    try {
      const res = await axios.delete(`/api/expenses/${selectedExpense._id}`);
      if (res.data.success) {
        addNotification('Expense', `Deleted expense: ৳${selectedExpense.amount}`);
        fetchExpenses();
        setIsDeleteOpen(false);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to delete expense log');
    }
  };

  const totalExpenseSum = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Expense Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Track all market shopping costs and monthly utilities</p>
        </div>

        {canWrite && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-600/10 hover:bg-indigo-500 active:scale-95 transition-all w-fit"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Add Expense</span>
          </button>
        )}
      </div>

      {/* KPI Info Box */}
      <div className="rounded-xl border border-indigo-500/10 bg-indigo-500/5 p-5 dark:border-indigo-500/20 dark:bg-indigo-950/15 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-500 p-2.5 text-white">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-450 uppercase dark:text-slate-400">Total Expenses for Period</span>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white mt-0.5">৳{totalExpenseSum.toLocaleString()}</h2>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
        {/* Month Selector */}
        <div className="flex flex-1 items-center gap-2">
          <Calendar className="h-4.5 w-4.5 text-slate-400" />
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
          >
            {Array.from({ length: 6 }).map((_, idx) => {
              const d = new Date();
              d.setMonth(d.getMonth() - idx);
              const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
              const lbl = d.toLocaleString('default', { month: 'long', year: 'numeric' });
              return (
                <option key={val} value={val} className="dark:bg-slate-900">
                  {lbl}
                </option>
              );
            })}
          </select>
        </div>

        {/* Category Filter */}
        <div className="w-full sm:w-56 flex items-center gap-2">
          <Filter className="h-4.5 w-4.5 text-slate-400 shrink-0" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
          >
            <option value="all" className="dark:bg-slate-900">All Categories</option>
            <option value="Market" className="dark:bg-slate-900">Market</option>
            <option value="Gas Bill" className="dark:bg-slate-900">Gas Bill</option>
            <option value="Electricity Bill" className="dark:bg-slate-900">Electricity Bill</option>
            <option value="Internet Bill" className="dark:bg-slate-900">Internet Bill</option>
            <option value="Others" className="dark:bg-slate-900">Others</option>
          </select>
        </div>
      </div>

      {/* Expenses List */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></div>
            </div>
          ) : expenses.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-450">No expense records found for this period</p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-455 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/30">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-6">Category</th>
                  <th className="py-3 px-6 font-bold">Amount</th>
                  <th className="py-3 px-6">Description</th>
                  <th className="py-3 px-6">Spender</th>
                  <th className="py-3 px-6">Recorded By</th>
                  {canWrite && <th className="py-3 px-6 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                {expenses.map((expense) => (
                  <tr key={expense._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-650 dark:text-slate-400">
                      {new Date(expense.date).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 font-bold ${
                          expense.category === 'Market'
                            ? 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400'
                            : expense.category === 'Gas Bill'
                            ? 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400'
                            : expense.category === 'Electricity Bill'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                            : expense.category === 'Internet Bill'
                            ? 'bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400'
                            : 'bg-slate-200 text-slate-650 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {expense.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-bold text-slate-900 dark:text-white text-sm">
                      ৳{expense.amount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6 max-w-xs truncate text-slate-700 dark:text-slate-300" title={expense.description}>
                      {expense.description || '-'}
                    </td>
                    <td className="py-3.5 px-6 font-semibold">
                      {expense.spender ? (
                        <div className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          <span>{expense.spender.fullName}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">Shared Mass</span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-slate-450">
                      {expense.recordedBy?.name || 'System'}
                    </td>
                    {canWrite && (
                      <td className="py-3.5 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(expense)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-750 dark:text-slate-400 dark:hover:bg-slate-800"
                            title="Edit"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleOpenDelete(expense)}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-750 dark:hover:bg-rose-950/20"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add / Edit Expense Modal */}
      <Modal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        title={selectedExpense ? 'Edit Expense Record' : 'Add New Expense'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-slate-700 dark:text-slate-350">
          {error && (
            <div className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-500 border border-rose-500/20">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold block mb-1">Expense Category *</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
              >
                <option value="Market" className="dark:bg-slate-900">Market</option>
                <option value="Gas Bill" className="dark:bg-slate-900">Gas Bill</option>
                <option value="Electricity Bill" className="dark:bg-slate-900">Electricity Bill</option>
                <option value="Internet Bill" className="dark:bg-slate-900">Internet Bill</option>
                <option value="Others" className="dark:bg-slate-900">Others</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">Amount (৳) *</label>
              <input
                type="number"
                name="amount"
                required
                min="1"
                value={formData.amount}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                placeholder="e.g. 500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold block mb-1">Spender (Buyer) *</label>
              <select
                name="spenderId"
                value={formData.spenderId}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
              >
                <option value="" className="dark:bg-slate-900">Shared / Mess Official</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id} className="dark:bg-slate-900 font-sans">
                    {m.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">Transaction Date *</label>
              <input
                type="date"
                name="date"
                required
                value={formData.date}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Description</label>
            <textarea
              name="description"
              rows="3"
              value={formData.description}
              onChange={handleFormChange}
              className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
              placeholder="Provide a short description of items purchased or bill specifics"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-850">
            <button
              type="button"
              onClick={() => setIsAddEditOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 active:scale-95"
            >
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Confirm Expense Deletion"
      >
        {selectedExpense && (
          <div className="space-y-4 text-slate-700 dark:text-slate-350 text-sm">
            <p>
              Are you sure you want to delete this expense of <strong className="text-rose-500">৳{selectedExpense.amount}</strong> under category <strong className="text-slate-800 dark:text-white">{selectedExpense.category}</strong>?
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-550 active:scale-95"
              >
                Delete Record
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Expenses;
