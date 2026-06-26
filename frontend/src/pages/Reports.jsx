import React, { useState, useEffect } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  FileText,
  Download,
  Calendar,
  Filter,
  Eye,
  Table
} from 'lucide-react';

const Reports = () => {
  const [reportType, setReportType] = useState('summary'); // summary, expenses, deposits, meals
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [loading, setLoading] = useState(true);
  const [previewData, setPreviewData] = useState([]);
  const [metaInfo, setMetaInfo] = useState({});
  const [membersList, setMembersList] = useState([]);
  const [selectedMember, setSelectedMember] = useState('all');

  const fetchMembers = async () => {
    try {
      const res = await axios.get('/api/members?status=active');
      if (res.data.success) {
        setMembersList(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadReportData = async () => {
    setLoading(true);
    setPreviewData([]);
    try {
      if (reportType === 'summary') {
        const res = await axios.get(`/api/calculations/summary?month=${month}`);
        if (res.data.success) {
          setPreviewData(res.data.members || []);
          setMetaInfo(res.data.summary || {});
        }
      } else if (reportType === 'expenses') {
        const res = await axios.get(`/api/expenses?month=${month}`);
        if (res.data.success) {
          setPreviewData(res.data.data || []);
        }
      } else if (reportType === 'deposits') {
        let url = `/api/deposits?month=${month}`;
        if (selectedMember !== 'all') url += `&memberId=${selectedMember}`;
        const res = await axios.get(url);
        if (res.data.success) {
          setPreviewData(res.data.data || []);
        }
      } else if (reportType === 'meals') {
        let url = `/api/meals?month=${month}`;
        if (selectedMember !== 'all') url += `&memberId=${selectedMember}`;
        const res = await axios.get(url);
        if (res.data.success) {
          setPreviewData(res.data.data || []);
        }
      }
    } catch (err) {
      console.error('Failed to load report data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  useEffect(() => {
    loadReportData();
  }, [reportType, month, selectedMember]);

  const handleExportExcel = () => {
    if (previewData.length === 0) return;

    let exportRows = [];
    let filename = `SmartMass_Report_${reportType}_${month}.xlsx`;

    if (reportType === 'summary') {
      exportRows = previewData.map((m) => ({
        'Full Name': m.fullName,
        'Active Status': m.status,
        'Breakfast Meals': m.meals.breakfast,
        'Lunch Meals': m.meals.lunch,
        'Dinner Meals': m.meals.dinner,
        'Total Meals': m.meals.total,
        'Meal Cost (৳)': Math.round(m.cost * 100) / 100,
        'Total Deposited (৳)': m.deposit,
        'Net Balance/Due (৳)': Math.round(m.balance * 100) / 100,
      }));
    } else if (reportType === 'expenses') {
      exportRows = previewData.map((e) => ({
        Date: new Date(e.date).toLocaleDateString(),
        Category: e.category,
        'Amount (৳)': e.amount,
        Description: e.description || '',
        Spender: e.spender ? e.spender.fullName : 'Shared Mass',
        'Recorded By': e.recordedBy?.name || 'System',
      }));
    } else if (reportType === 'deposits') {
      exportRows = previewData.map((d) => ({
        Date: new Date(d.date).toLocaleDateString(),
        Member: d.member?.fullName || 'Deleted Member',
        'Amount (৳)': d.amount,
        Description: d.description || '',
        'Recorded By': d.recordedBy?.name || 'System',
      }));
    } else if (reportType === 'meals') {
      exportRows = previewData.map((m) => ({
        Date: new Date(m.date).toLocaleDateString(),
        Member: m.member?.fullName || 'Deleted Member',
        Breakfast: m.breakfast,
        Lunch: m.lunch,
        Dinner: m.dinner,
        Total: m.total,
        'Recorded By': m.recordedBy?.name || 'System',
      }));
    }

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Ledger Data');
    XLSX.writeFile(workbook, filename);
  };

  const handleDownloadPDF = () => {
    if (previewData.length === 0) return;

    const doc = new jsPDF();
    const formattedMonth = new Date(month + '-01').toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
    });

    // Logo & Header
    doc.setFontSize(20);
    doc.setTextColor(99, 102, 241); // indigo
    doc.text('Smart Mass Management System', 14, 20);

    doc.setFontSize(12);
    doc.setTextColor(71, 85, 105);
    doc.text(`Report Type: ${reportType.toUpperCase()}`, 14, 28);
    doc.text(`Period: ${formattedMonth}`, 14, 34);

    let tableHead = [];
    let tableBody = [];
    let startY = 40;

    if (reportType === 'summary') {
      doc.text(`Total Meals: ${metaInfo.totalMeals || 0}  |  Total Expenses: ৳${(metaInfo.totalExpenses || 0).toLocaleString()}  |  Meal Rate: ৳${(metaInfo.mealRate || 0).toFixed(4)}`, 14, startY);
      startY += 8;

      tableHead = [['Name', 'Meals', 'Meal Cost', 'Deposited', 'Net Balance']];
      tableBody = previewData.map((m) => [
        m.fullName,
        m.meals.total.toFixed(1),
        `৳${m.cost.toFixed(2)}`,
        `৳${m.deposit.toFixed(2)}`,
        m.balance >= 0 ? `+৳${m.balance.toFixed(2)}` : `-৳${Math.abs(m.balance).toFixed(2)}`,
      ]);
    } else if (reportType === 'expenses') {
      tableHead = [['Date', 'Category', 'Amount', 'Description', 'Spender']];
      tableBody = previewData.map((e) => [
        new Date(e.date).toLocaleDateString(),
        e.category,
        `৳${e.amount.toLocaleString()}`,
        e.description || '',
        e.spender ? e.spender.fullName : 'Shared Mass',
      ]);
    } else if (reportType === 'deposits') {
      tableHead = [['Date', 'Member', 'Amount', 'Description']];
      tableBody = previewData.map((d) => [
        new Date(d.date).toLocaleDateString(),
        d.member?.fullName || 'Deleted Member',
        `৳${d.amount.toLocaleString()}`,
        d.description || '',
      ]);
    } else if (reportType === 'meals') {
      tableHead = [['Date', 'Member Name', 'Breakfast', 'Lunch', 'Dinner', 'Total']];
      tableBody = previewData.map((m) => [
        new Date(m.date).toLocaleDateString(),
        m.member?.fullName || 'Deleted Member',
        m.breakfast.toFixed(1),
        m.lunch.toFixed(1),
        m.dinner.toFixed(1),
        m.total.toFixed(1),
      ]);
    }

    doc.autoTable({
      head: tableHead,
      body: tableBody,
      startY: startY + 4,
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [99, 102, 241] }, // Indigo header
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    doc.save(`SmartMass_Report_${reportType}_${month}.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Reports Center</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Generate, review, and export tabular accounting details</p>
      </div>

      {/* Settings Grid */}
      <div className="grid gap-4 md:grid-cols-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {/* Report Type */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-655 dark:text-slate-350">Select Report Type</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
          >
            <option value="summary" className="dark:bg-slate-900">Monthly Ledger Sheet</option>
            <option value="expenses" className="dark:bg-slate-900">Detailed Expenses Log</option>
            <option value="deposits" className="dark:bg-slate-900">Deposits Ledger</option>
            <option value="meals" className="dark:bg-slate-900">Meals Count Log</option>
          </select>
        </div>

        {/* Month Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-655 dark:text-slate-350">Select Month</label>
          <div className="relative">
            <Calendar className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-transparent py-1.5 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
            />
          </div>
        </div>

        {/* Member Filter (Visible only for meals/deposits) */}
        {(reportType === 'deposits' || reportType === 'meals') && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-655 dark:text-slate-350">Filter Member</label>
            <select
              value={selectedMember}
              onChange={(e) => setSelectedMember(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
            >
              <option value="all" className="dark:bg-slate-900">All Members</option>
              {membersList.map((m) => (
                <option key={m._id} value={m._id} className="dark:bg-slate-900">
                  {m.fullName}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Actions Button container */}
        <div className="md:col-start-4 flex items-end gap-2">
          <button
            onClick={handleExportExcel}
            disabled={loading || previewData.length === 0}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-850 dark:text-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <Table className="h-4 w-4 text-emerald-500" />
            <span>Excel</span>
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={loading || previewData.length === 0}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2 px-3 text-xs font-bold text-white hover:bg-indigo-550 disabled:opacity-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Preview Section */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="border-b border-slate-100 p-4 dark:border-slate-850/50 bg-slate-50/40 dark:bg-slate-900/10 flex items-center gap-2">
          <Eye className="h-4 w-4 text-indigo-500" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Table Data Preview</h3>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></div>
            </div>
          ) : previewData.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-450">No ledger data to export for this period</p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              {/* Render dynamic headers based on type */}
              <thead>
                {reportType === 'summary' && (
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-455 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-6">Border Name</th>
                    <th className="py-3 px-6 text-center">Total Meals</th>
                    <th className="py-3 px-6 font-bold text-center">Cost Shared</th>
                    <th className="py-3 px-6 font-bold text-center">Total Deposits</th>
                    <th className="py-3 px-6 font-bold text-right">Net Balance / Due</th>
                  </tr>
                )}
                {reportType === 'expenses' && (
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-455 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-6">Category</th>
                    <th className="py-3 px-6 font-bold">Amount</th>
                    <th className="py-3 px-6">Description</th>
                    <th className="py-3 px-6">Spender</th>
                  </tr>
                )}
                {reportType === 'deposits' && (
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-455 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-6">Member Name</th>
                    <th className="py-3 px-6 font-bold">Amount</th>
                    <th className="py-3 px-6">Description</th>
                  </tr>
                )}
                {reportType === 'meals' && (
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-455 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-6">Member Name</th>
                    <th className="py-3 px-4 text-center">Breakfast</th>
                    <th className="py-3 px-4 text-center">Lunch</th>
                    <th className="py-3 px-4 text-center">Dinner</th>
                    <th className="py-3 px-6 text-center font-bold">Total Meals</th>
                  </tr>
                )}
              </thead>

              {/* Render dynamic body */}
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850/40">
                {reportType === 'summary' &&
                  previewData.map((m) => (
                    <tr key={m.memberId} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                      <td className="py-3 px-6 font-bold text-slate-850 dark:text-slate-200">{m.fullName}</td>
                      <td className="py-3 px-6 text-center">{m.meals.total.toFixed(1)}</td>
                      <td className="py-3 px-6 text-center">৳{m.cost.toFixed(2)}</td>
                      <td className="py-3 px-6 text-center">৳{m.deposit.toLocaleString()}</td>
                      <td className={`py-3 px-6 text-right font-bold ${m.balance >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {m.balance >= 0 ? `+৳${m.balance.toFixed(2)}` : `-৳${Math.abs(m.balance).toFixed(2)}`}
                      </td>
                    </tr>
                  ))}

                {reportType === 'expenses' &&
                  previewData.map((e) => (
                    <tr key={e._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                      <td className="py-3 px-6">{new Date(e.date).toLocaleDateString()}</td>
                      <td className="py-3 px-6 font-semibold">{e.category}</td>
                      <td className="py-3 px-6 font-bold">৳{e.amount.toLocaleString()}</td>
                      <td className="py-3 px-6 max-w-xs truncate">{e.description || '-'}</td>
                      <td className="py-3 px-6">{e.spender ? e.spender.fullName : 'Shared Mass'}</td>
                    </tr>
                  ))}

                {reportType === 'deposits' &&
                  previewData.map((d) => (
                    <tr key={d._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                      <td className="py-3 px-6">{new Date(d.date).toLocaleDateString()}</td>
                      <td className="py-3 px-6 font-bold">{d.member?.fullName || 'Deleted'}</td>
                      <td className="py-3 px-6 font-bold">৳{d.amount.toLocaleString()}</td>
                      <td className="py-3 px-6 max-w-xs truncate">{d.description || '-'}</td>
                    </tr>
                  ))}

                {reportType === 'meals' &&
                  previewData.map((m) => (
                    <tr key={m._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                      <td className="py-3 px-6">{new Date(m.date).toLocaleDateString()}</td>
                      <td className="py-3 px-6 font-bold">{m.member?.fullName || 'Deleted'}</td>
                      <td className="py-3 px-4 text-center">{m.breakfast}</td>
                      <td className="py-3 px-4 text-center">{m.lunch}</td>
                      <td className="py-3 px-4 text-center">{m.dinner}</td>
                      <td className="py-3 px-6 text-center font-bold">{m.total}</td>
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

export default Reports;
