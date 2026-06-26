import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import {
  Calendar,
  Save,
  Clock,
  User,
  Coffee,
  Sun,
  Moon,
  Plus,
  ArrowRight,
  Edit2,
  CheckCircle,
  AlertTriangle,
  FileText
} from 'lucide-react';

const Meals = () => {
  const { user: currentUser, addNotification } = useAuth();
  
  // Tab states: Default to individual selection for standard members, bulk entry for managers/admins
  const [activeTab, setActiveTab] = useState(() => 
    currentUser?.role === 'member' ? 'selection' : 'daily'
  );
  
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Individual Selection Tab States
  const [selectDate, setSelectDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selection, setSelection] = useState({ breakfast: 0, lunch: 0, dinner: 0 });
  const [memberProfile, setMemberProfile] = useState(null);
  const [selectionLoading, setSelectionLoading] = useState(false);

  // Daily Entry Tab States
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dailyEntries, setDailyEntries] = useState([]);

  // History Tab States
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [historyMeals, setHistoryMeals] = useState([]);
  const [memberFilter, setMemberFilter] = useState('all');

  // Edit Single Log States
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [editForm, setEditForm] = useState({ breakfast: 0, lunch: 0, dinner: 0 });

  const canWrite = currentUser?.role === 'admin' || currentUser?.role === 'manager';

  // Fetch all active members to populate dropdown filters and daily sheet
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

  useEffect(() => {
    fetchMembers();
  }, []);

  // 1. INDIVIDUAL SELECTION METHOD
  const fetchMySelection = async () => {
    setSelectionLoading(true);
    setError('');
    try {
      // Load user profile details to get linked Member ID
      const profileRes = await axios.get('/api/auth/me');
      if (profileRes.data.success && profileRes.data.member) {
        setMemberProfile(profileRes.data.member);
        const memberId = profileRes.data.member._id;

        // Fetch meal log for this member and date
        const mealRes = await axios.get(`/api/meals?memberId=${memberId}&date=${selectDate}`);
        if (mealRes.data.success && mealRes.data.data.length > 0) {
          const mealLog = mealRes.data.data[0];
          setSelection({
            breakfast: mealLog.breakfast,
            lunch: mealLog.lunch,
            dinner: mealLog.dinner,
          });
        } else {
          // No booking yet
          setSelection({ breakfast: 0, lunch: 0, dinner: 0 });
        }
      } else {
        setMemberProfile(null);
      }
    } catch (err) {
      console.error(err);
      setError('Connection to server failed. Unable to fetch selection.');
    } finally {
      setSelectionLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'selection') {
      fetchMySelection();
    }
  }, [selectDate, activeTab]);

  const handleSaveSelection = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await axios.post('/api/meals/my-selection', {
        date: selectDate,
        breakfast: selection.breakfast,
        lunch: selection.lunch,
        dinner: selection.dinner,
      });

      if (res.data.success) {
        addNotification(
          'Meal Selection',
          `Successfully saved your meals for ${selectDate}! (Breakfast: ${selection.breakfast}, Lunch: ${selection.lunch}, Dinner: ${selection.dinner})`
        );
        fetchMySelection();
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to submit selection details');
    } finally {
      setLoading(false);
    }
  };

  // 2. DAILY BULK ENTRY METHODS
  const fetchDailyMeals = async () => {
    if (members.length === 0) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`/api/meals?date=${date}`);
      const recorded = res.data.data || [];
      const recordedMap = {};
      recorded.forEach((m) => {
        recordedMap[m.member._id] = m;
      });

      const initialEntries = members.map((m) => {
        const rec = recordedMap[m._id];
        return {
          member: m._id,
          fullName: m.fullName,
          breakfast: rec ? rec.breakfast : 0,
          lunch: rec ? rec.lunch : 0,
          dinner: rec ? rec.dinner : 0,
        };
      });
      setDailyEntries(initialEntries);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch existing meal logs for the date');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'daily') {
      fetchDailyMeals();
    }
  }, [date, members, activeTab]);

  const handleEntryChange = (memberId, field, val) => {
    setDailyEntries((prev) =>
      prev.map((entry) => {
        if (entry.member === memberId) {
          return {
            ...entry,
            [field]: Math.max(0, parseFloat(val) || 0),
          };
        }
        return entry;
      })
    );
  };

  const handleSaveDaily = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await axios.post('/api/meals/bulk', {
        date,
        entries: dailyEntries,
      });
      if (res.data.success) {
        addNotification('Meals', `Daily meals saved successfully for ${date}`);
        fetchDailyMeals();
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to save daily meals sheet');
    } finally {
      setLoading(false);
    }
  };

  // 3. HISTORY REPORT METHODS
  const fetchHistoryMeals = async () => {
    setLoading(true);
    setError('');
    try {
      let url = `/api/meals?month=${month}`;
      if (memberFilter !== 'all') {
        url += `&memberId=${memberFilter}`;
      }
      const res = await axios.get(url);
      setHistoryMeals(res.data.data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch meal history logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistoryMeals();
    }
  }, [month, memberFilter, activeTab]);

  const handleOpenEdit = (meal) => {
    setEditingMeal(meal);
    setEditForm({
      breakfast: meal.breakfast,
      lunch: meal.lunch,
      dinner: meal.dinner,
    });
    setIsEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await axios.put(`/api/meals/${editingMeal._id}`, editForm);
      if (res.data.success) {
        addNotification('Meals', `Updated meal log for ${editingMeal.member.fullName}`);
        fetchHistoryMeals();
        setIsEditOpen(false);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to update meal log');
    }
  };

  const totalSelectionPortions = selection.breakfast + selection.lunch + selection.dinner;

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Meal Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Record daily served meals and book your portions</p>
        </div>

        {/* Dynamic Tabs Navigation */}
        <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
          <button
            onClick={() => setActiveTab('selection')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeTab === 'selection'
                ? 'bg-white text-indigo-650 shadow-sm dark:bg-slate-800 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            My Meal Selection
          </button>
          
          {canWrite && (
            <button
              onClick={() => setActiveTab('daily')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'daily'
                  ? 'bg-white text-indigo-650 shadow-sm dark:bg-slate-800 dark:text-indigo-400'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Daily Entry Sheet
            </button>
          )}

          <button
            onClick={() => setActiveTab('history')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeTab === 'history'
                ? 'bg-white text-indigo-650 shadow-sm dark:bg-slate-800 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            History & Reports
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-500 border border-rose-500/20">
          {error}
        </div>
      )}

      {/* 1. SELECTION TAB - INDIVIDUAL BOOKING */}
      {activeTab === 'selection' && (
        <div className="space-y-4">
          {selectionLoading ? (
            <div className="flex h-40 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
            </div>
          ) : !memberProfile ? (
            <div className="rounded-xl border border-rose-500/15 bg-rose-500/5 p-6 dark:border-rose-500/25">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-6 w-6 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-200">No Linked Member Profile Found</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-450 mt-1 leading-relaxed">
                    This account is not linked to any registered border profile in the system. 
                    Standard members and managers must have their account linked to a member profile to book/select meals. 
                    Please contact your system Administrator to link your account.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Circular Selection Panel (Col span 2) */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2 space-y-6">
                
                {/* Header configuration */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 dark:border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-indigo-500" />
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-350">Select Date:</span>
                    <input
                      type="date"
                      value={selectDate}
                      onChange={(e) => setSelectDate(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-sm font-semibold outline-none focus:border-indigo-500 dark:border-slate-800"
                    />
                  </div>
                  
                  <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                    Logged in as: {memberProfile.fullName}
                  </span>
                </div>

                {/* Selection circular groups */}
                <div className="space-y-6">
                  
                  {/* Breakfast Selection */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 dark:border-slate-800/60">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-indigo-500/10 p-2.5 text-indigo-650 dark:bg-indigo-500/20 dark:text-indigo-400">
                        <Coffee className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-slate-200">Breakfast Portion</h3>
                        <p className="text-xs text-slate-450 dark:text-slate-500">Portion limit: 1 meal</p>
                      </div>
                    </div>
                    
                    {/* Circular Selector Buttons */}
                    <div className="flex gap-3">
                      {[0, 1].map((val) => {
                        const isSelected = selection.breakfast === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setSelection((prev) => ({ ...prev, breakfast: val }))}
                            className={`flex h-12 w-12 items-center justify-center rounded-full text-xs font-bold border transition-all duration-200 active:scale-95 ${
                              isSelected
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-600/35 ring-4 ring-indigo-500/10'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-350 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800'
                            }`}
                          >
                            {val === 0 ? 'Off' : 'On'}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Lunch Selection */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 dark:border-slate-800/60">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
                        <Sun className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-slate-200">Lunch Portions</h3>
                        <p className="text-xs text-slate-450 dark:text-slate-500">Portion limit: 2 meals</p>
                      </div>
                    </div>
                    
                    {/* Circular Selector Buttons */}
                    <div className="flex gap-3">
                      {[0, 1, 2].map((val) => {
                        const isSelected = selection.lunch === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setSelection((prev) => ({ ...prev, lunch: val }))}
                            className={`flex h-12 w-12 items-center justify-center rounded-full text-xs font-bold border transition-all duration-200 active:scale-95 ${
                              isSelected
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-600/35 ring-4 ring-indigo-500/10'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-350 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800'
                            }`}
                          >
                            {val === 0 ? 'Off' : val === 1 ? '1x' : '2x'}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dinner Selection */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 dark:border-slate-800/60">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">
                        <Moon className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-slate-200">Dinner Portions</h3>
                        <p className="text-xs text-slate-455 dark:text-slate-500">Portion limit: 2 meals</p>
                      </div>
                    </div>
                    
                    {/* Circular Selector Buttons */}
                    <div className="flex gap-3">
                      {[0, 1, 2].map((val) => {
                        const isSelected = selection.dinner === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setSelection((prev) => ({ ...prev, dinner: val }))}
                            className={`flex h-12 w-12 items-center justify-center rounded-full text-xs font-bold border transition-all duration-200 active:scale-95 ${
                              isSelected
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-600/35 ring-4 ring-indigo-500/10'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-355 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800'
                            }`}
                          >
                            {val === 0 ? 'Off' : val === 1 ? '1x' : '2x'}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleSaveSelection}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-505 active:scale-95 disabled:opacity-50 transition-all w-full sm:w-auto"
                  >
                    <Save className="h-4.5 w-4.5" />
                    <span>{loading ? 'Saving...' : 'Confirm Portions'}</span>
                  </button>
                </div>
              </div>

              {/* Side Portions Info Summary (Col span 1) */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-1 space-y-4">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-400">
                  Daily Portions Summary
                </h3>

                <div className="rounded-xl border border-indigo-500/10 bg-indigo-500/5 p-4 dark:border-indigo-500/20 dark:bg-indigo-950/20 text-center space-y-1">
                  <span className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    Total Meals Selected
                  </span>
                  <h2 className="text-3xl font-black text-indigo-650 dark:text-indigo-400">
                    {totalSelectionPortions.toFixed(1)}
                  </h2>
                  <p className="text-[10px] text-slate-400">For Date: {new Date(selectDate).toLocaleDateString()}</p>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>Breakfast portion:</span>
                    <span className="font-semibold">{selection.breakfast === 0 ? 'Off' : '1 portion'}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>Lunch portion:</span>
                    <span className="font-semibold">{selection.lunch === 0 ? 'Off' : selection.lunch === 1 ? '1 portion' : '2 portions'}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>Dinner portion:</span>
                    <span className="font-semibold">{selection.dinner === 0 ? 'Off' : selection.dinner === 1 ? '1 portion' : '2 portions'}</span>
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-850/40 text-[10px] text-slate-500 leading-relaxed space-y-1">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">💡 Selection Rules:</p>
                  <p>1. Make selection changes prior to meal cutoff hours.</p>
                  <p>2. Portions will be logged directly to your account ledger.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. DAILY ENTRY SHEET - MANAGER VIEW */}
      {activeTab === 'daily' && canWrite && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-indigo-500" />
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-350">Select Date:</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-sm font-medium outline-none focus:border-indigo-500 dark:border-slate-800"
              />
            </div>
            
            <button
              onClick={handleSaveDaily}
              disabled={loading || dailyEntries.length === 0}
              className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-600/10 hover:bg-indigo-505 active:scale-95 disabled:pointer-events-none disabled:opacity-50 transition-all"
            >
              <Save className="h-4.5 w-4.5" />
              <span>Save Daily Entry</span>
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex h-32 items-center justify-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></div>
                </div>
              ) : dailyEntries.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-450">No active members found to load. Add members first!</p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-450 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/30">
                      <th className="py-3.5 px-6">Member Name</th>
                      <th className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Coffee className="h-3.5 w-3.5 text-indigo-400" />
                          <span>Breakfast</span>
                        </div>
                      </th>
                      <th className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Sun className="h-3.5 w-3.5 text-amber-450" />
                          <span>Lunch</span>
                        </div>
                      </th>
                      <th className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Moon className="h-3.5 w-3.5 text-violet-400" />
                          <span>Dinner</span>
                        </div>
                      </th>
                      <th className="py-3.5 px-6 text-center font-bold">Total Meals</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                    {dailyEntries.map((entry) => {
                      const total = entry.breakfast + entry.lunch + entry.dinner;
                      return (
                        <tr key={entry.member} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                          <td className="py-3 px-6 font-bold text-slate-800 dark:text-slate-200">
                            {entry.fullName}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex justify-center gap-1.5">
                              {[0, 1].map((val) => {
                                const isSelected = entry.breakfast === val;
                                return (
                                  <button
                                    key={val}
                                    type="button"
                                    onClick={() => handleEntryChange(entry.member, 'breakfast', val)}
                                    className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold border transition-all active:scale-90 ${
                                      isSelected
                                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm ring-2 ring-indigo-500/10'
                                        : 'border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    {val === 0 ? 'Off' : 'On'}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex justify-center gap-1.5">
                              {[0, 1, 2].map((val) => {
                                const isSelected = entry.lunch === val;
                                return (
                                  <button
                                    key={val}
                                    type="button"
                                    onClick={() => handleEntryChange(entry.member, 'lunch', val)}
                                    className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold border transition-all active:scale-90 ${
                                      isSelected
                                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm ring-2 ring-indigo-500/10'
                                        : 'border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    {val === 0 ? 'Off' : val === 1 ? '1x' : '2x'}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex justify-center gap-1.5">
                              {[0, 1, 2].map((val) => {
                                const isSelected = entry.dinner === val;
                                return (
                                  <button
                                    key={val}
                                    type="button"
                                    onClick={() => handleEntryChange(entry.member, 'dinner', val)}
                                    className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold border transition-all active:scale-90 ${
                                      isSelected
                                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm ring-2 ring-indigo-500/10'
                                        : 'border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    {val === 0 ? 'Off' : val === 1 ? '1x' : '2x'}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-3 px-6 text-center font-bold text-slate-900 dark:text-white text-sm">
                            {total.toFixed(1)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. HISTORY REPORT TAB */}
      {activeTab === 'history' && (
        <div className="space-y-4">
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
              <User className="h-4.5 w-4.5 text-slate-400 shrink-0" />
              <select
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
              >
                <option value="all" className="dark:bg-slate-900">All Members</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id} className="dark:bg-slate-900">
                    {m.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* History log listing */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex h-32 items-center justify-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></div>
                </div>
              ) : historyMeals.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-450">No meal records found for this period</p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-455 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/30">
                      <th className="py-3 px-6">Date</th>
                      <th className="py-3 px-6">Member Name</th>
                      <th className="py-3 px-4 text-center">Breakfast</th>
                      <th className="py-3 px-4 text-center">Lunch</th>
                      <th className="py-3 px-4 text-center">Dinner</th>
                      <th className="py-3 px-6 text-center font-bold">Total</th>
                      <th className="py-3 px-6">Recorded By</th>
                      {canWrite && <th className="py-3 px-6 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                    {historyMeals.map((meal) => (
                      <tr key={meal._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                        <td className="py-3 px-6 font-medium text-slate-600 dark:text-slate-400">
                          {new Date(meal.date).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-6 font-bold text-slate-850 dark:text-slate-200">
                          {meal.member?.fullName || 'Deleted Member'}
                        </td>
                        <td className="py-3 px-4 text-center">{meal.breakfast.toFixed(1)}</td>
                        <td className="py-3 px-4 text-center">{meal.lunch.toFixed(1)}</td>
                        <td className="py-3 px-4 text-center">{meal.dinner.toFixed(1)}</td>
                        <td className="py-3 px-6 text-center font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                          {meal.total.toFixed(1)}
                        </td>
                        <td className="py-3 px-6 text-slate-450">
                          {meal.recordedBy?.name || 'System'}
                        </td>
                        {canWrite && (
                          <td className="py-3 px-6 text-right">
                            <button
                              onClick={() => handleOpenEdit(meal)}
                              className="rounded-lg p-1.5 text-slate-550 hover:bg-slate-50 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                              title="Edit"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit single meal log modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title={`Edit Meal Log: ${editingMeal?.member?.fullName || ''}`}
      >
        {editingMeal && (
          <form onSubmit={handleSaveEdit} className="space-y-4 text-slate-750 dark:text-slate-300">
            <div>
              <p className="text-xs text-slate-500 mb-4">
                Updating meal entry for date: <strong className="text-slate-750 dark:text-white">{new Date(editingMeal.date).toLocaleDateString()}</strong>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Breakfast</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={editForm.breakfast}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, breakfast: Math.max(0, parseFloat(e.target.value) || 0) }))}
                  className="w-full rounded-lg border border-slate-200 bg-transparent py-2 text-center text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Lunch</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={editForm.lunch}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, lunch: Math.max(0, parseFloat(e.target.value) || 0) }))}
                  className="w-full rounded-lg border border-slate-200 bg-transparent py-2 text-center text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Dinner</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={editForm.dinner}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, dinner: Math.max(0, parseFloat(e.target.value) || 0) }))}
                  className="w-full rounded-lg border border-slate-200 bg-transparent py-2 text-center text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-850">
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 active:scale-95"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Meals;
