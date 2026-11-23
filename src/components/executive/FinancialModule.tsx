import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { DepartmentBudgetRequisitionModule } from '../operations/DepartmentBudgetRequisitionModule';
import { FinancialTransactionEntry } from '../../types';
import { DataIntegrityEditButton } from '../common/DataIntegrityEditButton';
import { EditTransactionModal } from '../common/EditTransactionModal';
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Lock,
  ShieldCheck,
  ShieldAlert,
  Users,
  FileSpreadsheet,
  CheckCircle2,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Search,
  Wallet,
  Building2,
  X,
  Clock,
} from 'lucide-react';

const INITIAL_TRANSACTIONS: FinancialTransactionEntry[] = [];

export const FinancialModule: React.FC = () => {
  const { currentUser, addAuditLog, students, staff } = useSchool();
  const [transactions, setTransactions] = useState<FinancialTransactionEntry[]>(() => {
    const saved = localStorage.getItem('julitola_financial_transactions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const isMock = parsed.some((t: any) => t.id === 'tx-101' || t.description?.includes('Cohort Batch #14'));
          if (!isMock) return parsed;
        }
      } catch (e) {}
    }
    localStorage.setItem('julitola_financial_transactions', JSON.stringify([]));
    return [];
  });
  const [filterType, setFilterType] = useState<'ALL' | 'INFLOW' | 'OUTFLOW'>('ALL');
  const [isInputModalOpen, setIsInputModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinancialTransactionEntry | null>(null);

  // Form states for Admin / Director input
  const [txDescription, setTxDescription] = useState('');
  const [txCategory, setTxCategory] = useState<FinancialTransactionEntry['category']>('Tuition');
  const [txType, setTxType] = useState<'INFLOW' | 'OUTFLOW'>('INFLOW');
  const [txAmount, setTxAmount] = useState('');

  const handleSaveTransaction = (txId: string, updates: Partial<FinancialTransactionEntry>) => {
    setTransactions((prev) => {
      const updated = prev.map((t) => (t.id === txId ? { ...t, ...updates } : t));
      localStorage.setItem('julitola_financial_transactions', JSON.stringify(updated));
      return updated;
    });
    addAuditLog(
      `Edited Financial Transaction #${txId}`,
      `Updated within 60-min data integrity window by ${currentUser.name} (${currentUser.role}).`
    );
  };

  // Role permissions
  const isAdmin = currentUser.role === 'Admin Officer' || currentUser.role === 'Administrator';
  const isExecutiveDirector = currentUser.role === 'Executive Director';
  const isChairman = currentUser.role === 'Chairman';
  const isHOS = currentUser.role === 'Head of School';
  const isHOD = currentUser.role === 'HOD';

  const canViewFullFinances = isAdmin || isExecutiveDirector || isChairman;
  const canViewStudentSummaryOnly = isHOS;

  // 1. IF HOD: Restrict overall finances and render Departmental Budget Requisitions
  if (isHOD) {
    return (
      <div className="space-y-6 text-left">
        {/* Partitioning Notice */}
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <strong>Institutional Financial Ledger Restricted:</strong> Heads of Department are restricted from viewing overall school revenue, operational expenses, and staff payroll per institutional policy.
            </div>
          </div>
          <span className="px-2 py-0.5 rounded bg-white text-amber-800 font-bold border border-amber-300 uppercase text-[10px] shrink-0 font-mono">
            Department Scope Active
          </span>
        </div>

        {/* HOD Budget Requisition Engine */}
        <DepartmentBudgetRequisitionModule />
      </div>
    );
  }

  // 2. IF HEAD OF SCHOOL: Render Student Fee Inflow & Debtor Summary ONLY (No overall operating expense or payroll)
  if (canViewStudentSummaryOnly) {
    return (
      <div className="space-y-6 text-left">
        {/* Policy Scoping Notice */}
        <div className="bg-indigo-50/80 border border-indigo-200 p-4 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-indigo-950">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              <strong>Head of School Scope (Job Description):</strong> Displaying student tuition inflow and outstanding fee balances for academic examination clearance. Overall school expenditures, vendor contracts, and staff payroll are restricted to Administration & Executive Directorate.
            </span>
          </div>
          <span className="px-2 py-0.5 text-[9px] font-bold bg-white text-indigo-700 border border-indigo-200 rounded uppercase shrink-0 font-mono">
            Academic Clearance View
          </span>
        </div>

        {/* Student Fee Summary Cards for HOS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <span>Student Fees Collected (Inflow)</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ArrowDownRight className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-2 tabular-nums">
              ₦{students.reduce((acc, s) => acc + (s.amountPaid !== undefined ? s.amountPaid : s.tuitionPaid || 0), 0).toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              {students.length > 0 ? 'Total termly billed tuition collected' : '0 students registered'}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <span>Outstanding Student Debts</span>
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-rose-700 mt-2 tabular-nums">
              ₦{students.reduce((acc, s) => acc + (s.balance !== undefined ? s.balance : s.tuitionBalance || 0), 0).toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              {students.filter(s => (s.balance || s.tuitionBalance || 0) > 0).length} pupils/students with pending balance
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <span>Exam Clearance Rate</span>
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-indigo-700 mt-2 tabular-nums">
              {students.filter(s => s.financialClearance === 'Cleared' || (!s.balance && !s.tuitionBalance)).length} / {students.length}
            </div>
            <div className="text-[11px] text-emerald-700 font-medium mt-1">
              {students.length > 0 ? `${((students.filter(s => s.financialClearance === 'Cleared' || (!s.balance && !s.tuitionBalance)).length / students.length) * 100).toFixed(1)}% of students cleared` : '0% cleared for exam hall dockets'}
            </div>
          </div>
        </div>

        {/* Cohort-by-Cohort Clearance Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Cohort Tuition & Fee Clearance Matrix (HOS Examination Docket Prep)
              </h3>
              <p className="text-xs text-slate-500">
                Track cleared vs uncleared students across each academic year group
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Session 2026/2027 · Term 1
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase text-[10px]">
                  <th className="py-3 px-4 font-semibold">Cohort / Class</th>
                  <th className="py-3 px-4 font-semibold">Total Enrolled</th>
                  <th className="py-3 px-4 font-semibold">Fully Cleared</th>
                  <th className="py-3 px-4 font-semibold">Partial / Debtors</th>
                  <th className="py-3 px-4 font-semibold">Outstanding (NGN)</th>
                  <th className="py-3 px-4 font-semibold text-right">Exam Clearance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { cohort: 'Reception & Nursery', enrolled: 42, cleared: 39, pending: 3, debt: '₦420,000', status: '92.8% Cleared' },
                  { cohort: 'Primary Years 1–3', enrolled: 68, cleared: 62, pending: 6, debt: '₦1,150,000', status: '91.2% Cleared' },
                  { cohort: 'Primary Years 4–6', enrolled: 58, cleared: 52, pending: 6, debt: '₦1,280,000', status: '89.6% Cleared' },
                  { cohort: 'Junior Secondary (Years 7–9)', enrolled: 68, cleared: 59, pending: 9, debt: '₦1,850,000', status: '86.7% Cleared' },
                  { cohort: 'Senior Secondary (Years 10–12)', enrolled: 54, cleared: 44, pending: 10, debt: '₦1,750,000', status: '81.5% Attention' },
                ].map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.cohort}</td>
                    <td className="py-3 px-4 tabular-nums text-slate-700">{row.enrolled} Students</td>
                    <td className="py-3 px-4 tabular-nums font-bold text-emerald-700">{row.cleared}</td>
                    <td className="py-3 px-4 tabular-nums text-rose-700 font-semibold">{row.pending}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums">{row.debt}</td>
                    <td className="py-3 px-4 text-right">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Redacted Banner for other institutional finances */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              School Operating Expenditures, Staff Payroll Ledger, and Net Surplus P&L are partitioned to Administration & Executive Directorate.
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase font-bold text-slate-400">
            Confidential
          </span>
        </div>
      </div>
    );
  }

  // 3. FULL FINANCIAL MANAGEMENT (Admin Officer, Executive Director, Chairman)
  const totalInflow = transactions
    .filter((t) => t.type === 'INFLOW')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalOutflow = transactions
    .filter((t) => t.type === 'OUTFLOW')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalInflow - totalOutflow;

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txDescription.trim() || !txAmount) return;

    const amt = parseFloat(txAmount);
    const newTx: FinancialTransactionEntry = {
      id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      date: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      category: txCategory,
      description: txDescription.trim(),
      type: txType,
      amount: amt,
      status: 'Reconciled',
      authorizedBy: `${currentUser.name} (${currentUser.role})`,
    };

    setTransactions([newTx, ...transactions]);
    addAuditLog(
      `Recorded Financial ${txType}`,
      `${txCategory}: ₦${amt.toLocaleString()} (${txDescription.trim()})`
    );

    setIsInputModalOpen(false);
    setTxDescription('');
    setTxAmount('');
  };

  const filteredTransactions = transactions.filter((t) => {
    if (filterType === 'ALL') return true;
    return t.type === filterType;
  });

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 rounded border border-emerald-200">
              Full Fiduciary Ledger
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">
              Authorized: {currentUser.role}
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Institutional Financial Management & P&L
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Overall revenue reconciliation, staff payroll ledger, vendor disbursements, and capital operating surplus.
          </p>
        </div>

        <button
          onClick={() => setIsInputModalOpen(true)}
          className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ Record Financial Entry</span>
        </button>
      </div>

      {/* 4 Key P&L Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase tracking-wider">
            <span>Total Revenue Inflow</span>
            <span className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ArrowDownRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1.5 tabular-nums">
            ₦{totalInflow.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {transactions.filter(t => t.type === 'INFLOW').length} verified inflow transactions
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase tracking-wider">
            <span>Operating Expenditures</span>
            <span className="w-6 h-6 rounded-md bg-rose-50 text-rose-600 flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-rose-700 mt-1.5 tabular-nums">
            ₦{totalOutflow.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {transactions.filter(t => t.type === 'OUTFLOW').length} verified outflow disbursements
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase tracking-wider">
            <span>Net Operating Surplus</span>
            <span className="w-6 h-6 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className={`text-2xl font-extrabold mt-1.5 tabular-nums ${netBalance >= 0 ? 'text-indigo-700' : 'text-rose-700'}`}>
            ₦{netBalance.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            {totalInflow > 0 ? `${((netBalance / totalInflow) * 100).toFixed(1)}% Net Margin` : '₦0 Current Net Balance'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase tracking-wider">
            <span>Staff Payroll Commitment</span>
            <span className="w-6 h-6 rounded-md bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
            ₦{staff.reduce((acc, s) => acc + (s.netMonthlySalary || 0), 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {staff.length} verified academic & operational staff
          </div>
        </div>
      </div>

      {/* Transaction Register */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Institutional Cash Flow & Reconciled Transactions
            </h3>
            <p className="text-xs text-slate-500">
              Audited entries verified by School Administration & Executive Directorate
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
            {(['ALL', 'INFLOW', 'OUTFLOW'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  filterType === t
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase text-[10px]">
                <th className="py-3 px-4 font-semibold">Transaction Details</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Amount (NGN)</th>
                <th className="py-3 px-4 font-semibold">Authorized Officer</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions (60m Window)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900 max-w-sm">
                    {tx.description}
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {tx.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        tx.type === 'INFLOW'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {tx.type}
                    </span>
                  </td>
                  <td className={`py-3 px-4 font-mono font-bold whitespace-nowrap tabular-nums ${
                    tx.type === 'INFLOW' ? 'text-emerald-700' : 'text-rose-700'
                  }`}>
                    {tx.type === 'INFLOW' ? '+' : '-'}₦{tx.amount.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {tx.authorizedBy}
                  </td>
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap tabular-nums">
                    {tx.date}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {tx.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <DataIntegrityEditButton
                      createdAt={tx.createdAt}
                      recordLabel="Transaction"
                      onEdit={() => setEditingTx(tx)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Record Financial Entry */}
      {isInputModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-left my-8">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Record Financial Transaction
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Authorized for Administration & Executive Directorate
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsInputModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTransaction} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Transaction Type *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTxType('INFLOW')}
                    className={`py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer text-center ${
                      txType === 'INFLOW'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Inflow (Income / Fees)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxType('OUTFLOW')}
                    className={`py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer text-center ${
                      txType === 'OUTFLOW'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Outflow (Expense / Cost)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category *
                </label>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="Tuition">Tuition & Enrollment Fees</option>
                  <option value="Bus Logistics">Transport & Fleet Subvention</option>
                  <option value="Staff Payroll">Staff Salary & Emoluments</option>
                  <option value="Facility & Utilities">Facility, Power & Utilities</option>
                  <option value="Lab Reagents">Science Reagents & Apparatus</option>
                  <option value="ICT & Tech">ICT Infrastructure & Bandwidth</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description *
                </label>
                <input
                  type="text"
                  required
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  placeholder="e.g. Senior Secondary Term 1 Tuition Batch #15"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount (₦) *
                </label>
                <input
                  type="number"
                  required
                  min={500}
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="e.g. 750000"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsInputModalOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Record</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 60-Minute Data Integrity Edit Window Modal */}
      {editingTx && (
        <EditTransactionModal
          record={{ type: 'transaction', data: editingTx }}
          onClose={() => setEditingTx(null)}
          onSaveTransaction={handleSaveTransaction}
        />
      )}
    </div>
  );
};
