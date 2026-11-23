import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { ExpenseVoucherRequisition, VoucherUrgency, VoucherStatus, DepartmentName } from '../../types';
import { sendWeb3FormNotification } from '../../services/web3forms';
import { DataIntegrityEditButton } from '../common/DataIntegrityEditButton';
import { EditTransactionModal } from '../common/EditTransactionModal';
import { isExecutiveDeleteAuthorized } from '../../utils/authVisibility';
import {
  Wallet,
  Plus,
  X,
  FileCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  DollarSign,
  Send,
  Building2,
  FileSpreadsheet,
  AlertTriangle,
  Smartphone,
  ShieldCheck,
  UserCheck,
  Filter,
  Check,
  RotateCcw,
  Sparkles,
  Lock,
  ThumbsUp,
  ThumbsDown,
  Layers,
  ChevronRight,
  Info,
  Trash2,
} from 'lucide-react';

export const DepartmentBudgetRequisitionModule: React.FC = () => {
  const {
    currentUser,
    canRaiseVoucher,
    voucherRequisitions,
    submitVoucherRequisition,
    reviewVoucher,
    updateVoucherRequisition,
    deleteVoucherRequisition,
    purgeMockupVouchers,
    isMockupVouchersPurgedState,
    openSmsSimulationModal,
    triggerRestrictedNotice,
    switchUser,
  } = useSchool();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
  const [purgeMode, setPurgeMode] = useState<'mock-only' | 'clear-all'>('mock-only');
  const [isPurging, setIsPurging] = useState(false);
  const [purgeMessage, setPurgeMessage] = useState<string | null>(null);
  const [deletingVoucherId, setDeletingVoucherId] = useState<string | null>(null);

  const handlePurgeVouchers = async () => {
    setIsPurging(true);
    setPurgeMessage(null);
    try {
      const res = await purgeMockupVouchers(purgeMode === 'clear-all');
      setPurgeMessage(res.message);
      setTimeout(() => {
        setIsPurgeModalOpen(false);
        setPurgeMessage(null);
      }, 1500);
    } catch (e: any) {
      setPurgeMessage(e.message || 'Error purging vouchers');
    } finally {
      setIsPurging(false);
    }
  };

  const handleDeleteSingleVoucher = async (id: string) => {
    await deleteVoucherRequisition(id);
    setDeletingVoucherId(null);
  };
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [selectedUrgency, setSelectedUrgency] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [costGateFilter, setCostGateFilter] = useState<'All' | 'under500k' | 'over500k'>('All');

  // Form states for raising a voucher
  const [item, setItem] = useState('');
  const [department, setDepartment] = useState<DepartmentName>(
    currentUser.department && currentUser.department !== 'Administrative & Secretarial'
      ? currentUser.department
      : 'Science Department'
  );
  const [amount, setAmount] = useState('');
  const [urgency, setUrgency] = useState<VoucherUrgency>('High');
  const [category, setCategory] = useState<ExpenseVoucherRequisition['category']>('Classroom Supplies');
  const [justification, setJustification] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Review Modal state (Mandatory Manager Notes / Reason for Rejection)
  const [reviewTarget, setReviewTarget] = useState<ExpenseVoucherRequisition | null>(null);
  const [reviewDecision, setReviewDecision] = useState<'Approved' | 'Rejected' | null>(null);
  const [managerReviewNotes, setManagerReviewNotes] = useState('');
  const [notesError, setNotesError] = useState<string | null>(null);

  // 60-Minute Data Integrity Edit Modal state
  const [editingVoucher, setEditingVoucher] = useState<ExpenseVoucherRequisition | null>(null);

  // Role checks
  const isHOD = currentUser.role === 'HOD';
  const isAdminOfficer =
    currentUser.role === 'Admin Officer' ||
    currentUser.id === 'usr-admin' ||
    currentUser.name.toLowerCase().includes('damilola');
  const isHeadOfSchool =
    currentUser.role === 'Head of School' ||
    currentUser.id === 'usr-hos' ||
    currentUser.name.toUpperCase().includes('ADEDAYO');
  const isExecutiveDirector =
    currentUser.role === 'Executive Director' || currentUser.id === 'usr-director';
  const isChairman =
    currentUser.role === 'Chairman' || currentUser.id === 'usr-chairman';
  const isProprietress =
    currentUser.role === 'Proprietress' || currentUser.id === 'usr-proprietress';
  const isReviewer = isExecutiveDirector || isChairman || isProprietress || isHeadOfSchool;

  // Filter vouchers
  const filteredVouchers = voucherRequisitions.filter((v) => {
    const matchesSearch =
      v.item.toLowerCase().includes(search.toLowerCase()) ||
      v.code.toLowerCase().includes(search.toLowerCase()) ||
      v.department.toLowerCase().includes(search.toLowerCase()) ||
      v.requestedBy.toLowerCase().includes(search.toLowerCase());

    const matchesDept = selectedDept === 'All' || v.department === selectedDept;
    const matchesUrgency = selectedUrgency === 'All' || v.urgency === selectedUrgency;
    const matchesStatus = selectedStatus === 'All' || v.status === selectedStatus;
    const matchesCostGate =
      costGateFilter === 'All' ||
      (costGateFilter === 'under500k' && v.amount <= 500000) ||
      (costGateFilter === 'over500k' && v.amount > 500000);

    return matchesSearch && matchesDept && matchesUrgency && matchesStatus && matchesCostGate;
  });

  const totalVolume = filteredVouchers.reduce((sum, v) => sum + v.amount, 0);
  const over500kCount = voucherRequisitions.filter((v) => v.amount > 500000).length;
  const pendingEDCount = voucherRequisitions.filter(
    (v) =>
      v.status === 'Pending Executive Approval' ||
      v.status === 'HOS Endorsed - Pending ED Approval' ||
      v.status === 'Pending ED Co-Approval (>₦500k)'
  ).length;
  const pendingBoardCount = voucherRequisitions.filter(
    (v) => v.status === 'Pending Board Co-Approval (>₦500k)'
  ).length;
  const disbursedTotal = voucherRequisitions
    .filter((v) => v.status === 'Approved & Disbursed')
    .reduce((sum, v) => sum + v.amount, 0);

  const handleOpenCreateModal = () => {
    if (!canRaiseVoucher && !isHOD && !isAdminOfficer && !isHeadOfSchool) {
      triggerRestrictedNotice(
        'Raise Departmental Voucher',
        'HODs, School Admin Officer (Ms. Damilola Sikirullahi), or Head of School (ADEDAYO ADEWUNMI)',
        'Voucher requisition creation is partitioned to departmental heads and designated institutional administrators.'
      );
      return;
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item.trim() || !amount) return;

    setIsSubmitting(true);
    const costNum = parseFloat(amount);

    const created = submitVoucherRequisition({
      item: item.trim(),
      department,
      amount: costNum,
      urgency,
      category,
      justification: justification.trim(),
    });

    // Also dispatch email alert via Web3Forms API
    await sendWeb3FormNotification({
      formType: 'Continuous Improvement',
      subject: `Expense Requisition [${costNum > 500000 ? '>₦500k Co-Approval Gate' : '≤₦500k ED Gate'}]: ${item.trim()} (₦${costNum.toLocaleString()}) - ${department}`,
      name: `${currentUser.name} (${currentUser.role})`,
      email: currentUser.email || 'julitola2014@gmail.com',
      message: `A departmental expense voucher requisition has been raised.\n\n• Voucher Code: #${created.code}\n• Item: ${item.trim()}\n• Department: ${department}\n• Amount: ₦${costNum.toLocaleString()}\n• Tiered Approval Gate: ${costNum > 500000 ? 'Strictly Requires Co-Approval from Executive Director PLUS Chairman/Proprietress' : 'Executive Director Single Sign-Off'}\n• Urgency: ${urgency}\n• Category: ${category}\n• Justification: ${justification.trim() || 'Instructional / lab operations'}`,
      details: {
        'Voucher Code': created.code,
        'Item Description': item.trim(),
        'Department': department,
        'Amount (NGN)': `₦${costNum.toLocaleString()}`,
        'Cost Gate': costNum > 500000 ? '> ₦500,000 (Dual Co-Approval)' : '≤ ₦500,000 (Single Sign-off)',
        'Requested By': `${currentUser.name} (${currentUser.role})`,
      },
    });

    setIsSubmitting(false);
    setIsModalOpen(false);
    setItem('');
    setAmount('');
    setJustification('');
  };

  // Open the review modal with mandatory notes
  const handleOpenReview = (voucher: ExpenseVoucherRequisition, decision: 'Approved' | 'Rejected') => {
    setReviewTarget(voucher);
    setReviewDecision(decision);
    setManagerReviewNotes('');
    setNotesError(null);
  };

  // Execute review with mandatory notes validation
  const handleConfirmReview = () => {
    if (!reviewTarget || !reviewDecision) return;

    if (!managerReviewNotes.trim()) {
      setNotesError('Manager Review Notes / Reason for Rejection is strictly mandatory.');
      return;
    }

    reviewVoucher({
      voucherId: reviewTarget.id,
      decision: reviewDecision,
      reviewNotes: managerReviewNotes.trim(),
    });

    setReviewTarget(null);
    setReviewDecision(null);
    setManagerReviewNotes('');
    setNotesError(null);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top Header Card */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-800 bg-indigo-50 rounded border border-indigo-200">
              Institutional Control #1
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">
              Combined Voucher System & ₦500,000 Tiered Approval Limits
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Departmental Expense Voucher Register & Tiered Governance Gate
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 max-w-3xl leading-relaxed">
            Authorized creator roles: <strong>HODs</strong>, <strong>School Admin Officer (Ms. Damilola Sikirullahi)</strong>, and <strong>Head of School (HOS)</strong>.
            Vouchers <strong>≤ ₦500,000</strong> are approved by the Executive Director alone. Vouchers <strong>&gt; ₦500,000</strong> strictly require dual co-approval from Executive Director PLUS Chairman or Proprietress before funds release. Every transaction features a strict <strong>60-minute data integrity edit window</strong>.
          </p>

          {isMockupVouchersPurgedState && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-[11px] font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pure Production Mode: Mockup vouchers purged. Tracking genuine expense requests only.</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
          {/* Purge Mockup Vouchers Button */}
          <button
            type="button"
            onClick={() => setIsPurgeModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors shadow-2xs cursor-pointer"
            title="Permanently remove demo/mockup expense vouchers"
          >
            <Trash2 className="w-4 h-4 text-rose-600" />
            <span>Purge Mockup Vouchers</span>
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Request Funds (Raise Voucher)</span>
          </button>
        </div>
      </div>

      {/* Tiered Cost Gate Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              ≤ ₦500k Single Sign-Off
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
          </div>
          <div className="text-2xl font-extrabold text-blue-700 mt-1 tabular-nums">
            {voucherRequisitions.filter((v) => v.amount <= 500000).length} Vouchers
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Executive Director (Oluwaseun Bamidele) sign-off
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-purple-200 bg-purple-50/20 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 font-mono">
              &gt; ₦500k Co-Approval Gate
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-purple-600 animate-pulse" />
          </div>
          <div className="text-2xl font-extrabold text-purple-800 mt-1 tabular-nums">
            {over500kCount} Vouchers
          </div>
          <div className="text-[11px] text-purple-700 mt-0.5 font-medium">
            Strict Co-Approval: ED + Chairman/Proprietress
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Approved & Disbursed
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
            ₦{disbursedTotal.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Total released departmental funds
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              60-Min Data Integrity
            </span>
            <Clock className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Anti-Tamper Lock Active</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Edits locked after 60m to protect audit trail
          </div>
        </div>
      </div>

      {/* Reviewer Persona Fast Switcher (Testing Aid) */}
      <div className="bg-slate-900 text-white rounded-xl p-3.5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center border border-indigo-500/30">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-white">Tiered Review Persona Fast Switch:</span>
            <span className="text-slate-300 ml-1.5 text-[11px]">
              Active: <strong>{currentUser.name}</strong> ({currentUser.role})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Creator roles */}
          <button
            onClick={() => switchUser('usr-admin')}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
              currentUser.id === 'usr-admin'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            Admin Officer (Damilola)
          </button>

          <button
            onClick={() => switchUser('usr-hos')}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
              isHeadOfSchool
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            HOS (ADEDAYO)
          </button>

          <button
            onClick={() => switchUser('usr-hod-science')}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
              currentUser.id === 'usr-hod-science'
                ? 'bg-cyan-600 text-white shadow-xs'
                : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            HOD Science
          </button>

          <div className="h-4 w-px bg-slate-700 mx-1 hidden sm:block" />

          {/* Reviewer / Co-approver roles */}
          <button
            onClick={() => switchUser('usr-director')}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
              currentUser.id === 'usr-director'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-800 text-indigo-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            <span>Exec Director (Oluwaseun)</span>
          </button>

          <button
            onClick={() => switchUser('usr-chairman')}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
              currentUser.id === 'usr-chairman'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-800 text-amber-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <UserCheck className="w-3 h-3" />
            <span>Chairman (Mr. Ajayi)</span>
          </button>

          <button
            onClick={() => switchUser('usr-proprietress')}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
              currentUser.id === 'usr-proprietress'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-800 text-rose-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <UserCheck className="w-3 h-3" />
            <span>Proprietress (Mrs. Grace)</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by item, code, department, or requester..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          <select
            value={costGateFilter}
            onChange={(e) => setCostGateFilter(e.target.value as any)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 font-bold focus:outline-hidden"
          >
            <option value="All">All Cost Gates</option>
            <option value="under500k">≤ ₦500k (Single Sign-off)</option>
            <option value="over500k">&gt; ₦500k (Strict Co-Approval)</option>
          </select>

          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 focus:outline-hidden font-medium"
          >
            <option value="All">All Departments</option>
            <option value="Science Department">Science Department</option>
            <option value="Primary School">Primary School</option>
            <option value="Humanities Department">Humanities Department</option>
            <option value="Business Studies">Business Studies</option>
            <option value="Entrepreneurship & Tech">Entrepreneurship & Tech</option>
            <option value="Administrative & Secretarial">Administrative & Secretarial</option>
            <option value="Operations & Student Support">Operations & Student Support</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 focus:outline-hidden font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="Pending Executive Approval">Pending Executive Approval</option>
            <option value="Pending Board Co-Approval (>₦500k)">Pending Board Co-Approval</option>
            <option value="Approved & Disbursed">Approved & Disbursed</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Vouchers Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Departmental Expense Voucher Register
            </h3>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-600 rounded-full tabular-nums">
              {filteredVouchers.length} Vouchers
            </span>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Total Cost Volume: <strong className="text-indigo-600">₦{totalVolume.toLocaleString()}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 uppercase text-[10px]">
                <th className="py-3 px-4 font-semibold">Voucher Code & Item</th>
                <th className="py-3 px-4 font-semibold">Department</th>
                <th className="py-3 px-4 font-semibold">Amount & Cost Gate</th>
                <th className="py-3 px-4 font-semibold">Requested By</th>
                <th className="py-3 px-4 font-semibold">Approval Status</th>
                <th className="py-3 px-4 font-semibold text-right">Reviewer Actions & 60m Window</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVouchers.map((voucher) => {
                const exceeds500k = voucher.amount > 500000;
                const isCritical = voucher.urgency === 'Critical / Emergency';
                const isHigh = voucher.urgency === 'High';

                return (
                  <tr key={voucher.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Item & Code */}
                    <td className="py-3.5 px-4 max-w-sm">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                          #{voucher.code}
                        </span>
                        <span className="text-[10px] text-slate-400 tabular-nums">
                          {voucher.date}
                        </span>
                        <span
                          className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border ${
                            isCritical
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : isHigh
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {voucher.urgency}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 leading-snug">
                        {voucher.item}
                      </div>
                      <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {voucher.justification}
                      </div>
                    </td>

                    {/* Department */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-800 block">
                        {voucher.department}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {voucher.category}
                      </span>
                    </td>

                    {/* Amount & Cost Gate */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono font-extrabold text-slate-900 tabular-nums text-sm">
                        ₦{voucher.amount.toLocaleString()}
                      </div>
                      <div className="mt-1">
                        {exceeds500k ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-100 text-purple-900 border border-purple-300">
                            <ShieldCheck className="w-2.5 h-2.5 text-purple-700" />
                            <span>&gt;₦500k Dual Co-Approval</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                            <span>≤₦500k ED Sign-Off</span>
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Requester */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-800">
                        {voucher.requestedBy}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {voucher.requestedByRole} · {voucher.requestedByPhone || 'SMS Active'}
                      </div>
                    </td>

                    {/* Approval Status & Review Notes */}
                    <td className="py-3.5 px-4 min-w-[220px]">
                      <div className="space-y-1">
                        {/* Overall Badge */}
                        <div>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                              voucher.status === 'Approved & Disbursed'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : voucher.status === 'Pending Board Co-Approval (>₦500k)' ||
                                  voucher.status === 'Pending ED Co-Approval (>₦500k)'
                                ? 'bg-purple-50 text-purple-800 border-purple-200'
                                : voucher.status === 'Rejected'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {voucher.status}
                          </span>
                        </div>

                        {/* Co-approval dual stamps for >500k */}
                        {exceeds500k && (
                          <div className="text-[10px] space-y-0.5 text-slate-600 bg-slate-50/80 p-1.5 rounded border border-slate-100">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  voucher.executiveVetting?.status === 'Approved'
                                    ? 'bg-emerald-500'
                                    : voucher.executiveVetting?.status === 'Rejected'
                                    ? 'bg-rose-500'
                                    : 'bg-amber-400'
                                }`}
                              />
                              <span>
                                ED Vetting:{' '}
                                <strong>
                                  {voucher.executiveVetting?.status === 'Approved'
                                    ? 'Approved (Oluwaseun B.)'
                                    : voucher.executiveVetting?.status === 'Rejected'
                                    ? 'Rejected'
                                    : 'Pending'}
                                </strong>
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  voucher.boardCoApproval?.status === 'Approved'
                                    ? 'bg-emerald-500'
                                    : voucher.boardCoApproval?.status === 'Rejected'
                                    ? 'bg-rose-500'
                                    : 'bg-amber-400'
                                }`}
                              />
                              <span>
                                Board Co-Approval:{' '}
                                <strong>
                                  {voucher.boardCoApproval?.status === 'Approved'
                                    ? `Approved (${voucher.boardCoApproval.role || 'Board'})`
                                    : voucher.boardCoApproval?.status === 'Rejected'
                                    ? 'Rejected'
                                    : 'Pending'}
                                </strong>
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Manager Review Notes snippet if present */}
                        {(voucher.managerReviewNotes || voucher.rejectionReason) && (
                          <div className="text-[10px] text-slate-500 italic line-clamp-1">
                            Notes: "{voucher.managerReviewNotes || voucher.rejectionReason}"
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Actions & Vetting Triggers + 60m Edit Button */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {/* 60-Minute Data Integrity Edit Window Button */}
                        <DataIntegrityEditButton
                          createdAt={voucher.createdAt}
                          recordLabel="Voucher"
                          onEdit={() => setEditingVoucher(voucher)}
                        />

                        {/* SMS Alert simulation view */}
                        {voucher.smsSimulationAlert && (
                          <button
                            type="button"
                            onClick={() => openSmsSimulationModal(voucher)}
                            title="View Live Simulated SMS Notification"
                            className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-md transition-colors cursor-pointer border border-slate-200"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Active Review Buttons (Approve / Reject) or Read-Only HOD Status */}
                        {voucher.status !== 'Approved & Disbursed' && voucher.status !== 'Rejected' && (
                          <div className="flex items-center gap-1">
                            {/* Check if HOD account (including Olumorin Folashade Esther) */}
                            {currentUser.role === 'HOD' ||
                            currentUser.id.startsWith('usr-hod-') ||
                            currentUser.id === 'usr-fleet-data' ||
                            currentUser.name.toUpperCase().includes('OLUMORIN') ||
                            currentUser.name.toUpperCase().includes('FOLASHADE') ? (
                              <span
                                className="px-2.5 py-1 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md shadow-2xs select-none inline-flex items-center gap-1"
                                title="Departmental endorsement registered. Awaiting executive approval."
                              >
                                <Clock className="w-3 h-3 text-amber-600" />
                                <span>Endorsed & Awaiting Executive Vetting</span>
                              </span>
                            ) : ['Admin', 'Admin Officer', 'Executive Director', 'Head of School', 'Chairman', 'Proprietress'].includes(
                                currentUser.role
                              ) ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenReview(voucher, 'Approved')}
                                  className="px-2.5 py-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-md transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                                >
                                  <ThumbsUp className="w-3 h-3" />
                                  <span>Approve</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleOpenReview(voucher, 'Rejected')}
                                  className="px-2.5 py-1 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 active:scale-95 rounded-md transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                                >
                                  <ThumbsDown className="w-3 h-3" />
                                  <span>Reject</span>
                                </button>
                              </>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">
                                Pending Executive Review
                              </span>
                            )}
                          </div>
                        )}

                        {voucher.status === 'Approved & Disbursed' && (
                          <span className="px-2 py-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 rounded border border-emerald-200 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Paid</span>
                          </span>
                        )}

                        {/* Individual Delete Action - Strictly restricted to ED, Chairman, Proprietress */}
                        {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                          deletingVoucherId === voucher.id ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 p-0.5 rounded-md ml-1">
                              <span className="text-[10px] font-bold text-rose-700 pl-1">Delete?</span>
                              <button
                                type="button"
                                onClick={() => handleDeleteSingleVoucher(voucher.id)}
                                className="px-1.5 py-0.5 text-[10px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded transition-colors cursor-pointer"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingVoucherId(null)}
                                className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-200 rounded cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeletingVoucherId(voucher.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer border border-transparent hover:border-rose-200 ml-1"
                              title="Permanently delete this voucher (Executive Authority only)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Raise Budget Requisition (Available to HODs, Admin Officer, HOS) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-left my-8">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Raise Departmental Expense Voucher
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Creator: <strong>{currentUser.name}</strong> ({currentUser.role})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              {/* Department & Urgency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Department *
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as DepartmentName)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium"
                  >
                    <option value="Primary School">Primary School (Aiyejugbagbe Grace)</option>
                    <option value="Science Department">Science Department (Sheidu Okehi)</option>
                    <option value="Humanities Department">Humanities Department (Akinola Peculiar)</option>
                    <option value="Business Studies">Business Studies (Olumorin Folashade)</option>
                    <option value="Entrepreneurship & Tech">Entrepreneurship & Tech (Durowaiye Shola)</option>
                    <option value="Administrative & Secretarial">Administrative & Secretarial (Ms. Damilola)</option>
                    <option value="Academic Quality & Records">Academic Quality & Records (HOS)</option>
                    <option value="Operations & Student Support">Operations & Student Support</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Urgency Level *
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as VoucherUrgency)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-bold"
                  >
                    <option value="Normal">Normal Urgency</option>
                    <option value="High">High Urgency</option>
                    <option value="Critical / Emergency">Critical / Emergency (Immediate)</option>
                  </select>
                </div>
              </div>

              {/* Item Description */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Item Description / Required Scope *
                </label>
                <input
                  type="text"
                  required
                  value={item}
                  onChange={(e) => setItem(e.target.value)}
                  placeholder="e.g. WAEC Mock Titration Acids, Phonics Workbooks, Continuous Assessment Printing"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              {/* Amount and Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Amount in ₦ (Naira) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                      ₦
                    </span>
                    <input
                      type="number"
                      required
                      min={1000}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="e.g. 185000 or 650000"
                      className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-mono font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  >
                    <option value="Classroom Supplies">Classroom Supplies</option>
                    <option value="Lab Chemicals & Equipment">Lab Chemicals & Equipment</option>
                    <option value="Printing & Books">Printing & Books</option>
                    <option value="Instructional Aids">Instructional Aids</option>
                    <option value="Maintenance & Repairs">Maintenance & Repairs</option>
                    <option value="Exam Materials">Exam Materials</option>
                    <option value="Departmental Operations">Departmental Operations</option>
                  </select>
                </div>
              </div>

              {/* Cost Gate dynamic hint */}
              {amount && (
                <div
                  className={`p-3 rounded-xl border text-[11px] flex items-start gap-2 ${
                    parseFloat(amount) > 500000
                      ? 'bg-purple-50 border-purple-200 text-purple-900'
                      : 'bg-blue-50 border-blue-200 text-blue-900'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-purple-600" />
                  <div>
                    {parseFloat(amount) > 500000 ? (
                      <div>
                        <strong>₦500,000 Cost Gate Triggered:</strong> This voucher exceeds ₦500,000 (₦{parseFloat(amount).toLocaleString()}). In accordance with institutional controls, it strictly requires co-approval from <strong>Executive Director PLUS either Chairman or Proprietress</strong> before funds release.
                      </div>
                    ) : (
                      <div>
                        <strong>Standard Gate (≤ ₦500,000):</strong> This voucher can be fully approved/rejected by the <strong>Executive Director alone</strong>.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Justification */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Departmental Justification *
                </label>
                <textarea
                  rows={2}
                  required
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  placeholder="Explain why this expenditure is required for syllabus pacing or school operations..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-2 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Submitting...' : 'Submit & Trigger SMS Alert'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Active Review Modal with Mandatory Manager Review Notes */}
      {reviewTarget && reviewDecision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-left my-8">
            <div
              className={`p-4 border-b flex items-center justify-between ${
                reviewDecision === 'Approved' ? 'bg-emerald-50/80 border-emerald-100' : 'bg-rose-50/80 border-rose-100'
              }`}
            >
              <div className="flex items-center gap-2">
                {reviewDecision === 'Approved' ? (
                  <ThumbsUp className="w-4 h-4 text-emerald-700" />
                ) : (
                  <ThumbsDown className="w-4 h-4 text-rose-700" />
                )}
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {reviewDecision === 'Approved' ? 'Approve Voucher Requisition' : 'Reject Voucher Requisition'}
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500">
                    Reviewer: <strong>{currentUser.name}</strong> ({currentUser.role})
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  setReviewTarget(null);
                  setReviewDecision(null);
                }}
                className="p-1 rounded text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Voucher summary card */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-500">
                  <span>#{reviewTarget.code}</span>
                  <span className="text-indigo-700 font-bold text-sm">₦{reviewTarget.amount.toLocaleString()}</span>
                </div>
                <div className="font-bold text-slate-900">{reviewTarget.item}</div>
                <div className="text-[11px] text-slate-600">
                  Requester: <strong>{reviewTarget.requestedBy}</strong> ({reviewTarget.department})
                </div>
                <div className="mt-1">
                  {reviewTarget.amount > 500000 ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-800 bg-purple-100/80 px-1.5 py-0.5 rounded border border-purple-200">
                      <ShieldCheck className="w-3 h-3" />
                      <span>&gt;₦500k Tier: Dual Co-Approval (ED + Chairman/Proprietress Required)</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-500">
                      ≤₦500k Tier: Executive Director Single Sign-Off
                    </span>
                  )}
                </div>
              </div>

              {/* Mandatory Review Notes */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  Manager Review Notes / Reason for Rejection *
                  <span className="text-rose-600 ml-1">(Strictly Mandatory)</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={managerReviewNotes}
                  onChange={(e) => {
                    setManagerReviewNotes(e.target.value);
                    if (e.target.value.trim()) setNotesError(null);
                  }}
                  placeholder={
                    reviewDecision === 'Approved'
                      ? 'e.g. Approved. Funds released for immediate laboratory replenishment from Zenith operational account.'
                      : 'e.g. Rejected. Cost exceeds allocated department quota for this month. Please resubmit revised quotes.'
                  }
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-hidden resize-none ${
                    notesError
                      ? 'border-rose-500 ring-2 ring-rose-200'
                      : 'border-slate-300 focus:ring-2 focus:ring-indigo-500'
                  }`}
                />
                {notesError && (
                  <p className="text-rose-600 text-[11px] font-semibold mt-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>{notesError}</span>
                  </p>
                )}
              </div>

              {/* Live SMS dispatch notice */}
              <div className="p-3 bg-indigo-50/70 border border-indigo-200/80 rounded-xl text-[11px] text-indigo-900 flex items-start gap-2">
                <Smartphone className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p>
                  Upon confirmation, an automated simulated SMS will be dispatched immediately to the applicant (<strong>{reviewTarget.requestedBy}</strong>) containing your review notes and updated disbursement status.
                </p>
              </div>

              {/* Confirm & Cancel */}
              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setReviewTarget(null);
                    setReviewDecision(null);
                  }}
                  className="px-3 py-1.5 font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReview}
                  className={`px-4 py-1.5 font-bold text-white rounded-lg transition-all shadow-xs ${
                    reviewDecision === 'Approved'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  Confirm {reviewDecision === 'Approved' ? 'Approval' : 'Rejection'} & Send SMS
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: 60-Minute Data Integrity Edit Window */}
      {editingVoucher && (
        <EditTransactionModal
          record={{ type: 'voucher', data: editingVoucher }}
          onClose={() => setEditingVoucher(null)}
          onSaveVoucher={updateVoucherRequisition}
        />
      )}

      {/* Purge Vouchers Confirmation Modal */}
      {isPurgeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-left">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Purge Expense Voucher Register
                  </h3>
                  <p className="text-xs text-slate-500">
                    Clean up demo vouchers for pure production financial tracking
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPurgeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 pt-2">
              <label
                onClick={() => setPurgeMode('mock-only')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  purgeMode === 'mock-only'
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="purgeModeVouchers"
                  checked={purgeMode === 'mock-only'}
                  onChange={() => setPurgeMode('mock-only')}
                  className="mt-0.5 text-indigo-600"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    Purge Demo / Mockup Vouchers Only (Recommended)
                  </span>
                  <span className="text-slate-500 block mt-0.5">
                    Deletes sample chemistry, phonics, and debate requisitions. Genuine vouchers raised by your staff will be strictly preserved.
                  </span>
                </div>
              </label>

              <label
                onClick={() => setPurgeMode('clear-all')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  purgeMode === 'clear-all'
                    ? 'border-rose-600 bg-rose-50/50 shadow-2xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="purgeModeVouchers"
                  checked={purgeMode === 'clear-all'}
                  onChange={() => setPurgeMode('clear-all')}
                  className="mt-0.5 text-rose-600"
                />
                <div className="text-xs">
                  <span className="font-bold text-rose-900 block">
                    100% Clean Slate (Delete All Expense Vouchers)
                  </span>
                  <span className="text-slate-500 block mt-0.5">
                    Removes all expense vouchers and resets the register ledger to ₦0 volume.
                  </span>
                </div>
              </label>
            </div>

            {purgeMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{purgeMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPurgeModalOpen(false)}
                disabled={isPurging}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePurgeVouchers}
                disabled={isPurging}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 rounded-lg transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isPurging ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Purging...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm & Purge</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
