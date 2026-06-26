import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import {
  Plus,
  PiggyBank,
  Calendar,
  User,
  Edit2,
  Trash2,
  Filter
} from 'lucide-react';

const Deposits = () => {
  const { user: currentUser, addNotification } = useAuth();
  const [deposits, setDeposits] = useState([]);
  const [members, setMembers] = useState([]);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [memberFilter, setMemberFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  
  // Selected state
  const [selectedDeposit, setSelectedDeposit] = useState(null);
  const [formData, setFormData] = useState({
    memberId: '',
    amount: '',
    description: '',
    date: '',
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

  const fetchDeposits = async () => {
    setLoading(true);
    setError('');
    try {
      let url = `/api/deposits?month=${month}`;
      if (memberFilter !== 'all') {
        url += `&memberId=${memberFilter}`;
      }
      const res = await axios.get(url);
      if (res.data.success) {
        setDeposits(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch deposit records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  useEffect(() => {
    fetchDeposits();
  }, [month, memberFilter]);

  const handleOpenAdd = () => {
    setSelectedDeposit(null);
    setFormData({
      memberId: members[0]?._id || '',
      amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
    });
    setIsAddEditOpen(true);
  };

  const handleOpenEdit = (deposit) => {
    setSelectedDeposit(deposit);
    setFormData({
      memberId: deposit.member?._id || '',
      amount: deposit.amount,
      description: deposit.description || '',
      date: deposit.date ? new Date(deposit.date).toISOString().split('T')[0] : '',
    });
    setIsAddEditOpen(true);
  };

  const handleOpenDelete = (deposit) => {
    setSelectedDeposit(deposit);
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
        memberId: formData.memberId,
        amount: parseFloat(formData.amount) || 0,
        description: formData.description,
        date: formData.date,
      };

      if (!payload.memberId) {
        setError('Please associate a member');
        return;
      }

      if (selectedDeposit) {
        const res = await axios.put(`/api/deposits/${selectedDeposit._id}`, payload);
        if (res.data.success) {
          const selectedMem = members.find((m) => m._id === payload.memberId);
          addNotification('Deposit', `Updated deposit: ৳${payload.amount} for ${selectedMem?.fullName}`);
          fetchDeposits();
          setIsAddEditOpen(false);
        }
      } else {
        const res = await axios.post('/api/deposits', payload);
        if (res.data.success) {
          const selectedMem = members.find((m) => m._id === payload.memberId);
          addNotification('Deposit', `Recorded deposit: ৳${payload.amount} for ${selectedMem?.fullName}`);
          fetchDeposits();
          setIsAddEditOpen(false);
        }
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to save deposit record');
    }
  };

  const handleDelete = async () => {
    if (!selectedDeposit) return;
    try {
      const res = await axios.delete(`/api/deposits/${selectedDeposit._id}`);
      if (res.data.success) {
        addNotification('Deposit', `Deleted deposit of ৳${selectedDeposit.amount} for ${selectedDeposit.member?.fullName}`);
        fetchDeposits();
        setIsDeleteOpen(false);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to delete deposit record');
    }
  };

  const totalDepositSum = deposits.reduce((sum, d) => sum + (d.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Deposit Tracker</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Log money received from borders and track account funding</p>
        </div>

        {canWrite && (
          <button
            onClick={handleOpenAdd}
            disabled={members.length === 0}
            className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-600/10 hover:bg-indigo-500 active:scale-95 transition-all w-fit"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Add Deposit</span>
          </button>
        )}
      </div>

      {/* KPI Info Box */}
      <div className="rounded-xl border border-indigo-500/10 bg-indigo-500/5 p-5 dark:border-indigo-500/20 dark:bg-indigo-950/15 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-500 p-2.5 text-white">
            <PiggyBank className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-450 uppercase dark:text-slate-400">Total Deposits for Period</span>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white mt-0.5">৳{totalDepositSum.toLocaleString()}</h2>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
        {/* Month Filter */}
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

        {/* Member Filter Dropdown */}
        <div className="w-full sm:w-64 flex items-center gap-2">
          <Filter className="h-4.5 w-4.5 text-slate-400 shrink-0" />
          <select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
          >
            <option value="all" className="dark:bg-slate-900">All Members</option>
            {members.map((m) => (
              <option key={m._id} value={m._id} className="dark:bg-slate-900 font-sans">
                {m.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Deposits Table List */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></div>
            </div>
          ) : deposits.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-450">No deposit records found for this period</p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-455 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/30">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-6">Member Name</th>
                  <th className="py-3 px-6 font-bold">Amount</th>
                  <th className="py-3 px-6">Description</th>
                  <th className="py-3 px-6">Recorded By</th>
                  {canWrite && <th className="py-3 px-6 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                {deposits.map((deposit) => (
                  <tr key={deposit._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-655 dark:text-slate-400">
                      {new Date(deposit.date).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-6 font-bold text-slate-850 dark:text-slate-200">
                      {deposit.member?.fullName || 'Deleted Member'}
                    </td>
                    <td className="py-3.5 px-6 font-bold text-slate-900 dark:text-white text-sm">
                      ৳{deposit.amount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6 max-w-xs truncate text-slate-700 dark:text-slate-300" title={deposit.description}>
                      {deposit.description || '-'}
                    </td>
                    <td className="py-3.5 px-6 text-slate-450">
                      {deposit.recordedBy?.name || 'System'}
                    </td>
                    {canWrite && (
                      <td className="py-3.5 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(deposit)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-750 dark:text-slate-400 dark:hover:bg-slate-800"
                            title="Edit"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleOpenDelete(deposit)}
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

      {/* Add / Edit Deposit Modal */}
      <Modal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        title={selectedDeposit ? 'Edit Deposit Record' : 'Record New Deposit'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-slate-750 dark:text-slate-300">
          {error && (
            <div className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-500 border border-rose-500/20">
              {error}
            </div>
          )}

          <div>
            <label className="text-xs font-semibold block mb-1">Select Member *</label>
            <select
              name="memberId"
              value={formData.memberId}
              onChange={handleFormChange}
              className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
            >
              <option value="" className="dark:bg-slate-900">Select a Member</option>
              {members.map((m) => (
                <option key={m._id} value={m._id} className="dark:bg-slate-900 font-sans">
                  {m.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold block mb-1">Deposit Amount (৳) *</label>
              <input
                type="number"
                name="amount"
                required
                min="1"
                value={formData.amount}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                placeholder="e.g. 2000"
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">Payment Date *</label>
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
            <label className="text-xs font-semibold block mb-1">Description (Reference)</label>
            <input
              type="text"
              name="description"
              value={formData.description}
              onChange={handleFormChange}
              className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
              placeholder="e.g. Bkash transfer, cash payment"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-855">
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
        title="Confirm Deposit Deletion"
      >
        {selectedDeposit && (
          <div className="space-y-4 text-slate-700 dark:text-slate-350 text-sm">
            <p>
              Are you sure you want to delete deposit of <strong className="text-rose-500">৳{selectedDeposit.amount}</strong> for <strong className="text-slate-800 dark:text-white">{selectedDeposit.member?.fullName}</strong>?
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

export default Deposits;
