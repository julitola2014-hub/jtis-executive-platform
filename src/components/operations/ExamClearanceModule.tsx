import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { Student, FinancialClearanceStatus } from '../../types';
import { sendWeb3FormNotification } from '../../services/web3forms';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Printer,
  DollarSign,
  CreditCard,
  UserCheck,
  Lock,
  Unlock,
  FileText,
  Building2,
  User,
  Eye,
  EyeOff,
  Clock,
  Sparkles,
  ArrowRight,
  GraduationCap,
  X,
  Send,
  AlertCircle,
} from 'lucide-react';

export const ExamClearanceModule: React.FC = () => {
  const {
    students,
    currentUser,
    toggleStudentClearance,
    bulkUpdateClearance,
    addAuditLog,
    triggerRestrictedNotice,
    switchUser,
  } = useSchool();

  // Search & Filter States
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | FinancialClearanceStatus>('All');
  const [hideBlockedStudents, setHideBlockedStudents] = useState(false);
  const [highlightNonCleared, setHighlightNonCleared] = useState(true);

  // Modal for Payment & Clearance by Admin Officer (Ms. Damilola Sikirullahi)
  const [paymentModalStudent, setPaymentModalStudent] = useState<Student | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Bank Transfer' | 'POS Terminal' | 'Cash Bank Teller'>('Bank Transfer');
  const [clearanceRemarks, setClearanceRemarks] = useState('');
  const [newStatus, setNewStatus] = useState<FinancialClearanceStatus>('Cleared');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Print Roster Modal
  const [isPrintRosterOpen, setIsPrintRosterOpen] = useState(false);

  // Check if current user is authorized gatekeeper (Ms. Damilola Sikirullahi or Executive Directorate)
  const isAuthorizedGatekeeper =
    currentUser.id === 'usr-admin' ||
    currentUser.role === 'Admin Officer' ||
    currentUser.name.includes('Damilola') ||
    currentUser.role === 'Executive Director' ||
    currentUser.role === 'Chairman' ||
    currentUser.role === 'Director' ||
    currentUser.role === 'Proprietress';

  // Distinct classes list
  const classesList = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className && s.status !== 'GRADUATED' && s.status !== 'LEFT' && s.status !== 'TRANSFERRED') {
        set.add(s.className);
      }
    });
    return Array.from(set).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, '') || '0', 10);
      const numB = parseInt(b.replace(/\D/g, '') || '0', 10);
      return numA - numB;
    });
  }, [students]);

  // Active examination candidates (non-graduated, non-transferred)
  const examCandidates = useMemo(() => {
    return students.filter(
      (s) => s.status !== 'GRADUATED' && s.status !== 'LEFT' && s.status !== 'TRANSFERRED'
    );
  }, [students]);

  // Clearance stats
  const stats = useMemo(() => {
    const total = examCandidates.length;
    const cleared = examCandidates.filter((s) => s.financialClearance === 'Cleared').length;
    const arrears = examCandidates.filter((s) => s.financialClearance === 'Arrears').length;
    const blocked = examCandidates.filter((s) => s.financialClearance === 'Blocked').length;
    const totalArrearsAmount = examCandidates.reduce((sum, s) => {
      if (s.financialClearance === 'Arrears' || s.financialClearance === 'Blocked') {
        return sum + (s.tuitionBalance || 0);
      }
      return sum;
    }, 0);

    return {
      total,
      cleared,
      clearedPct: total > 0 ? Math.round((cleared / total) * 100) : 0,
      arrears,
      arrearsPct: total > 0 ? Math.round((arrears / total) * 100) : 0,
      blocked,
      blockedPct: total > 0 ? Math.round((blocked / total) * 100) : 0,
      totalArrearsAmount,
    };
  }, [examCandidates]);

  // Filtered roster candidates
  const filteredCandidates = useMemo(() => {
    return examCandidates.filter((s) => {
      const matchSearch =
        s.fullName.toLowerCase().includes(search.toLowerCase()) ||
        s.admissionNo.toLowerCase().includes(search.toLowerCase()) ||
        s.className.toLowerCase().includes(search.toLowerCase());

      const matchClass = classFilter === 'All' || s.className === classFilter;
      const matchStatus = statusFilter === 'All' || s.financialClearance === statusFilter;

      // When strict exam mode is turned on: filter out students who are not cleared
      if (hideBlockedStudents && s.financialClearance !== 'Cleared') {
        return false;
      }

      return matchSearch && matchClass && matchStatus;
    });
  }, [examCandidates, search, classFilter, statusFilter, hideBlockedStudents]);

  // Open payment logging modal
  const handleOpenPaymentModal = (student: Student) => {
    if (!isAuthorizedGatekeeper) {
      triggerRestrictedNotice(
        'Exam Clearance Gatekeeper Authorization Required',
        'Admin Officer (Ms. Damilola Sikirullahi)',
        `You are logged in as ${currentUser.name} (${currentUser.role}). Only Admin Officer Ms. Damilola Sikirullahi has statutory authority to toggle financial clearance flags upon receipt of tuition payments.`
      );
      return;
    }

    setPaymentModalStudent(student);
    const balance = student.tuitionBalance || 45000;
    setPaymentAmount(balance.toString());
    setReceiptNumber(`RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    setClearanceRemarks(`Full term tuition cleared via bank verification.`);
    setNewStatus('Cleared');
  };

  // Direct toggle handler
  const handleQuickToggleStatus = (student: Student, targetStatus: FinancialClearanceStatus) => {
    if (!isAuthorizedGatekeeper) {
      triggerRestrictedNotice(
        'Exam Clearance Gatekeeper Authorization Required',
        'Admin Officer (Ms. Damilola Sikirullahi)',
        `You are logged in as ${currentUser.name} (${currentUser.role}). Examination Rosters are read-only for invigilation staff. Only Ms. Damilola Sikirullahi (Admin Officer) is authorized to toggle clearance flags.`
      );
      return;
    }

    const newBalance = targetStatus === 'Cleared' ? 0 : targetStatus === 'Arrears' ? 25000 : 75000;
    toggleStudentClearance(student.id, targetStatus, {
      tuitionBalance: newBalance,
      notes: `Status updated by ${currentUser.name}`,
    });
    setToastMessage(`Updated clearance status for ${student.fullName} to ${targetStatus}`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Submit payment & update clearance
  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalStudent) return;

    setIsSubmittingPayment(true);
    const amountNum = parseFloat(paymentAmount) || 0;
    const previousBalance = paymentModalStudent.tuitionBalance || 0;
    const remainingBalance = Math.max(0, previousBalance - amountNum);

    const determinedStatus: FinancialClearanceStatus =
      newStatus || (remainingBalance === 0 ? 'Cleared' : 'Arrears');

    toggleStudentClearance(paymentModalStudent.id, determinedStatus, {
      tuitionBalance: remainingBalance,
      notes: `${clearanceRemarks} (Receipt #${receiptNumber}, Method: ${paymentMethod}, Paid: ₦${amountNum.toLocaleString()})`,
    });

    // Send Web3Forms notification
    await sendWeb3FormNotification({
      formType: 'Finance & Tuition',
      subject: `Exam Clearance Gate: ${paymentModalStudent.fullName} [${determinedStatus}]`,
      name: `${currentUser.name} (Admin Officer)`,
      email: currentUser.email || 'julitola2014@gmail.com',
      message: `Tuition payment logged and Exam Clearance Flag set.\n\n• Student: ${paymentModalStudent.fullName} (${paymentModalStudent.admissionNo})\n• Class: ${paymentModalStudent.className}\n• Amount Logged: ₦${amountNum.toLocaleString()}\n• New Tuition Balance: ₦${remainingBalance.toLocaleString()}\n• Status: ${determinedStatus}\n• Receipt No: ${receiptNumber}\n• Method: ${paymentMethod}\n• Logged by: Ms. Damilola Sikirullahi (Admin)`,
      details: {
        'Student ID': paymentModalStudent.admissionNo,
        'Student Name': paymentModalStudent.fullName,
        'Class': paymentModalStudent.className,
        'Amount Paid': `₦${amountNum.toLocaleString()}`,
        'Remaining Balance': `₦${remainingBalance.toLocaleString()}`,
        'Clearance Status': determinedStatus,
        'Receipt': receiptNumber,
      },
    });

    setIsSubmittingPayment(false);
    setToastMessage(`Payment of ₦${amountNum.toLocaleString()} logged for ${paymentModalStudent.fullName}. Status: ${determinedStatus}`);
    setPaymentModalStudent(null);
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Toast Banner */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2 text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Institutional Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 rounded border border-emerald-200 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              Module 3: Exam Clearance Gate & Tuition Ledger
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">
              Academic Session 2026/2027
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Examination Clearance Gate & Candidate Invigilation Roster
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
            Statutory financial clearance gatekeeping per Julitola International Schools standards. Tuition verification by{' '}
            <strong>Ms. Damilola Sikirullahi (Admin Officer)</strong> controls exam eligibility. Teachers and the{' '}
            <strong>Head of School (ADEDAYO ADEWUNMI)</strong> access real-time rosters with automatic visual warnings and roster exclusion filters.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick switch to Ms. Damilola Sikirullahi if not already signed in */}
          {!isAuthorizedGatekeeper && (
            <button
              onClick={() => switchUser('usr-admin')}
              className="px-3 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Switch session to Ms. Damilola Sikirullahi (Admin Officer)"
            >
              <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>Switch to Ms. Damilola (Admin)</span>
            </button>
          )}

          {isAuthorizedGatekeeper && currentUser.id !== 'usr-hos' && (
            <button
              onClick={() => switchUser('usr-hos')}
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Preview view as Head of School (ADEDAYO ADEWUNMI)"
            >
              <GraduationCap className="w-3.5 h-3.5 text-slate-600" />
              <span>Preview as HOS (ADEDAYO)</span>
            </button>
          )}

          <button
            onClick={() => setIsPrintRosterOpen(true)}
            className="px-3.5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Generate Official Exam Roster</span>
          </button>
        </div>
      </div>

      {/* Role Authority Indicator Bar */}
      <div
        className={`rounded-xl p-4 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs ${
          isAuthorizedGatekeeper
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
            : 'bg-amber-50/80 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              isAuthorizedGatekeeper
                ? 'bg-emerald-100 border-emerald-300 text-emerald-700'
                : 'bg-amber-100 border-amber-300 text-amber-700'
            }`}
          >
            {isAuthorizedGatekeeper ? (
              <Unlock className="w-4 h-4" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
          </div>
          <div>
            <div className="font-bold flex items-center gap-2">
              <span>
                {isAuthorizedGatekeeper
                  ? 'Financial Gatekeeper Authority: Active (Ms. Damilola Sikirullahi / Directorate)'
                  : `Invigilation Roster Mode: Read-Only (${currentUser.name} · ${currentUser.role})`}
              </span>
              <span
                className={`text-[9px] font-bold px-1.5 py-0.2 rounded border uppercase ${
                  isAuthorizedGatekeeper
                    ? 'bg-emerald-200/60 border-emerald-400 text-emerald-900'
                    : 'bg-amber-200/60 border-amber-400 text-amber-900'
                }`}
              >
                {isAuthorizedGatekeeper ? 'Toggle Permitted' : 'Roster Highlighting Active'}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {isAuthorizedGatekeeper
                ? 'You are authorized to log tuition payment receipts, clear students for examinations, or place students in Arrears/Blocked.'
                : 'Clearance flags are managed exclusively by Ms. Damilola Sikirullahi. Non-cleared students are highlighted below with automatic exclusion options.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
          <button
            onClick={() => setHighlightNonCleared(!highlightNonCleared)}
            className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors flex items-center gap-1.5 border cursor-pointer ${
              highlightNonCleared
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {highlightNonCleared ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Highlight Alerts ({highlightNonCleared ? 'ON' : 'OFF'})</span>
          </button>

          <button
            onClick={() => setHideBlockedStudents(!hideBlockedStudents)}
            className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors flex items-center gap-1.5 border cursor-pointer ${
              hideBlockedStudents
                ? 'bg-rose-700 text-white border-rose-700'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Strict Hall Mode ({hideBlockedStudents ? 'Filtered' : 'All'})</span>
          </button>
        </div>
      </div>

      {/* KPI Cards: Clearance Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Candidates */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Exam Candidates
            </span>
            <GraduationCap className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {stats.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Active enrolled learners
          </div>
        </div>

        {/* Cleared Candidates */}
        <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/30 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Cleared for Exams
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-800 mt-1 tabular-nums">
            {stats.cleared}{' '}
            <span className="text-xs text-emerald-600 font-semibold">({stats.clearedPct}%)</span>
          </div>
          <div className="text-[11px] text-emerald-700 mt-1 font-semibold">
            Hall Entry Pass Granted
          </div>
        </div>

        {/* Arrears */}
        <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/30 shadow-2xs">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Arrears / Attention
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-800 mt-1 tabular-nums">
            {stats.arrears}{' '}
            <span className="text-xs text-amber-600 font-semibold">({stats.arrearsPct}%)</span>
          </div>
          <div className="text-[11px] text-amber-700 mt-1 font-semibold">
            Partial Tuition Balance
          </div>
        </div>

        {/* Blocked */}
        <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/30 shadow-2xs">
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Blocked from Hall
            </span>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-800 mt-1 tabular-nums">
            {stats.blocked}{' '}
            <span className="text-xs text-rose-600 font-semibold">({stats.blockedPct}%)</span>
          </div>
          <div className="text-[11px] text-rose-700 mt-1 font-semibold">
            ₦{stats.totalArrearsAmount.toLocaleString()} Debt Total
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate name, admission number, or class..."
              className="text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none w-full focus:bg-white focus:border-slate-400"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs">
            {/* Class filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Class:</span>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 outline-none"
              >
                <option value="All">All Cohorts ({examCandidates.length})</option>
                {classesList.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Status filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Clearance:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Cleared">Cleared (Eligible)</option>
                <option value="Arrears">Arrears (Partial)</option>
                <option value="Blocked">Blocked (Ineligible)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Quick bulk action bar for Admin Officer */}
        {isAuthorizedGatekeeper && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs flex-wrap gap-2">
            <span className="text-slate-500 font-medium">
              Admin Batch Operations for <strong>{classFilter === 'All' ? 'All Classes' : classFilter}</strong>:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const targetIds = filteredCandidates.map((c) => c.id);
                  bulkUpdateClearance(targetIds, 'Cleared');
                  setToastMessage(`Batch cleared ${targetIds.length} students for examinations.`);
                  setTimeout(() => setToastMessage(null), 3000);
                }}
                className="px-2.5 py-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors cursor-pointer"
              >
                ✓ Batch Clear Selected ({filteredCandidates.length})
              </button>

              <button
                type="button"
                onClick={() => {
                  const arrearsIds = filteredCandidates
                    .filter((c) => (c.tuitionBalance || 0) > 0)
                    .map((c) => c.id);
                  bulkUpdateClearance(arrearsIds, 'Blocked');
                  setToastMessage(`Marked ${arrearsIds.length} indebted students as Blocked.`);
                  setTimeout(() => setToastMessage(null), 3000);
                }}
                className="px-2.5 py-1 text-[11px] font-bold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-md transition-colors cursor-pointer"
              >
                ✕ Block Candidates with Outstanding Debt
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Examination Candidate Roster Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-700" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Candidate Examination Invigilation Roster
            </h2>
            <span className="px-2 py-0.5 text-[10px] font-bold text-slate-700 bg-slate-200/80 rounded-full tabular-nums">
              {filteredCandidates.length} students shown
            </span>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            {hideBlockedStudents && (
              <span className="text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded mr-2">
                Strict Gate Enabled: Non-Cleared Excluded
              </span>
            )}
            Official JTOS Examination Entry Ledger
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/60 text-slate-600 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-semibold">Adm No.</th>
                <th className="py-3 px-4 font-semibold">Candidate Name</th>
                <th className="py-3 px-4 font-semibold">Class Cohort</th>
                <th className="py-3 px-4 font-semibold">Tuition Balance</th>
                <th className="py-3 px-4 font-semibold text-center">Financial Clearance Flag</th>
                <th className="py-3 px-4 font-semibold">Verification Audit Note</th>
                <th className="py-3 px-4 font-semibold text-right">Gatekeeper Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCandidates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No candidates matched the current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredCandidates.map((student) => {
                  const status = student.financialClearance || 'Cleared';
                  const isBlocked = status === 'Blocked';
                  const isArrears = status === 'Arrears';
                  const isCleared = status === 'Cleared';
                  const balance = student.tuitionBalance || 0;

                  // Highlighting row logic for Invigilator / Head of School
                  let rowStyle = 'hover:bg-slate-50/80 transition-colors';
                  if (highlightNonCleared) {
                    if (isBlocked) {
                      rowStyle = 'bg-rose-50/50 hover:bg-rose-50 border-l-4 border-l-rose-500 text-slate-900';
                    } else if (isArrears) {
                      rowStyle = 'bg-amber-50/40 hover:bg-amber-50 border-l-4 border-l-amber-500 text-slate-900';
                    }
                  }

                  return (
                    <tr key={student.id} className={rowStyle}>
                      {/* Admission Number */}
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {student.admissionNo}
                      </td>

                      {/* Candidate Name */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {student.fullName}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {student.gender} · {student.learnerType || 'Day Learner'}
                        </div>
                      </td>

                      {/* Class */}
                      <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded font-bold bg-slate-100 text-slate-800 text-[11px]">
                          {student.className}
                        </span>
                      </td>

                      {/* Tuition Balance */}
                      <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums">
                        {balance > 0 ? (
                          <span className="font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                            ₦{balance.toLocaleString()}
                          </span>
                        ) : (
                          <span className="font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            ₦0 (Fully Paid)
                          </span>
                        )}
                      </td>

                      {/* Financial Clearance Flag */}
                      <td className="py-3 px-4 whitespace-nowrap text-center">
                        {isCleared && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-300 rounded-full shadow-2xs">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            <span>CLEARED · EXAM PASS</span>
                          </span>
                        )}
                        {isArrears && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-amber-800 bg-amber-100/90 border border-amber-300 rounded-full shadow-2xs">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                            <span>ARREARS · ATTENTION</span>
                          </span>
                        )}
                        {isBlocked && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-rose-800 bg-rose-100 border border-rose-300 rounded-full shadow-2xs">
                            <XCircle className="w-3.5 h-3.5 text-rose-700" />
                            <span>BLOCKED FROM EXAM</span>
                          </span>
                        )}
                      </td>

                      {/* Verification Audit Note */}
                      <td className="py-3 px-4 text-[11px] text-slate-600 max-w-xs truncate">
                        {student.clearanceRemarks || (
                          isCleared
                            ? 'Verified cleared by Julitola Bursary ledger.'
                            : isBlocked
                            ? 'Tuition outstanding. Blocked until bank evidence.'
                            : 'Partial payment recorded.'
                        )}
                        {student.lastReceiptNo && (
                          <div className="text-[10px] text-slate-400 font-mono">
                            Ref: {student.lastReceiptNo}
                          </div>
                        )}
                      </td>

                      {/* Gatekeeper Actions */}
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        {isAuthorizedGatekeeper ? (
                          <div className="inline-flex items-center gap-1">
                            {/* Fast toggle dropdown for Admin */}
                            <select
                              value={status}
                              onChange={(e) =>
                                handleQuickToggleStatus(student, e.target.value as FinancialClearanceStatus)
                              }
                              className="text-[11px] font-bold py-1 px-2 rounded border border-slate-300 bg-white text-slate-800 outline-none cursor-pointer hover:border-slate-400"
                            >
                              <option value="Cleared">Set Cleared</option>
                              <option value="Arrears">Set Arrears</option>
                              <option value="Blocked">Set Blocked</option>
                            </select>

                            {/* Log Payment button */}
                            <button
                              type="button"
                              onClick={() => handleOpenPaymentModal(student)}
                              className="p-1 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 rounded border border-emerald-200 transition-colors cursor-pointer"
                              title="Log Tuition Payment & Clear"
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          // For Head of School & Teachers: Read-only view with fast restriction notice on click
                          <button
                            type="button"
                            onClick={() =>
                              triggerRestrictedNotice(
                                'Exam Clearance Flag Authorization',
                                'Admin Officer (Ms. Damilola Sikirullahi)',
                                `You are currently signed in as ${currentUser.name} (${currentUser.role}). Examination Rosters are strictly invigilation-only for academic staff. To adjust clearance flags, request tuition clearance through Ms. Damilola Sikirullahi (Admin Officer).`
                              )
                            }
                            className="text-[11px] text-slate-400 hover:text-slate-600 font-medium px-2 py-0.5 rounded border border-slate-200 hover:bg-slate-50 transition-colors"
                          >
                            Read-Only Roster
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Log Tuition Payment & Issue Clearance (Ms. Damilola Sikirullahi) */}
      {paymentModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-left my-8">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center border border-emerald-200">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    Log Tuition Payment & Update Clearance Flag
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Authorized Officer: <strong>Ms. Damilola Sikirullahi</strong> (Admin)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPaymentModalStudent(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="p-5 space-y-4 text-xs">
              {/* Student Details Summary */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    {paymentModalStudent.fullName}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    ID: {paymentModalStudent.admissionNo} · Class: {paymentModalStudent.className}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">
                    Outstanding Debt
                  </div>
                  <div className="font-bold text-rose-700 text-sm">
                    ₦{(paymentModalStudent.tuitionBalance || 0).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Amount to pay */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Amount Received (₦) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₦</span>
                  <input
                    type="number"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="e.g. 45000"
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 text-slate-900 font-bold focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              {/* Payment Method & Receipt */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Payment Channel *
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-medium outline-none"
                  >
                    <option value="Bank Transfer">Bank Transfer (Access/GTB)</option>
                    <option value="POS Terminal">School POS Terminal</option>
                    <option value="Cash Bank Teller">Direct Bank Teller Deposit</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Receipt / Reference No. *
                  </label>
                  <input
                    type="text"
                    required
                    value={receiptNumber}
                    onChange={(e) => setReceiptNumber(e.target.value)}
                    placeholder="e.g. RCP-2026-0881"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 outline-none"
                  />
                </div>
              </div>

              {/* Target Clearance Flag */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Grant Exam Clearance Status *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Cleared', 'Arrears', 'Blocked'] as FinancialClearanceStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setNewStatus(st)}
                      className={`py-2 px-3 rounded-lg font-bold text-center border transition-all cursor-pointer ${
                        newStatus === st
                          ? st === 'Cleared'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : st === 'Arrears'
                            ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                            : 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Remarks */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Clearance Audit Remarks & Notes
                </label>
                <textarea
                  rows={2}
                  value={clearanceRemarks}
                  onChange={(e) => setClearanceRemarks(e.target.value)}
                  placeholder="e.g. Verified by Admin Officer via school bank credit alert."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-800 outline-none"
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalStudent(null)}
                  className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPayment}
                  className="px-5 py-2 font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isSubmittingPayment ? 'Saving...' : 'Authorize Clearance'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Exam Hall Invigilation Roster Modal */}
      {isPrintRosterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col text-left overflow-hidden">
            {/* Modal Controls (no-print) */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 no-print">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Official Examination Entry Hall Roster · Julitola International Schools Standards
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Class: <strong>{classFilter}</strong> · Candidates:{' '}
                    <strong>{filteredCandidates.length}</strong>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Roster</span>
                </button>
                <button
                  onClick={() => setIsPrintRosterOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Content */}
            <div className="p-8 overflow-y-auto flex-1 font-serif text-slate-900 space-y-6">
              {/* Crest & Header */}
              <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between">
                <div>
                  <div className="text-xl font-black uppercase tracking-wider text-slate-900 font-sans">
                    JULITOLA EDUCATIONAL FOUNDATION
                  </div>
                  <div className="text-xs text-slate-600 uppercase tracking-widest font-sans mt-0.5">
                    Julitola International Schools Institutional Governance Standard
                  </div>
                  <div className="text-sm font-bold text-slate-800 font-sans mt-2">
                    OFFICIAL EXAMINATION ENTRY PASS ROSTER · 2026/2027 ACADEMIC SESSION
                  </div>
                  <div className="text-xs text-slate-500 font-sans">
                    Cohort: <strong>{classFilter === 'All' ? 'Whole School Unified' : classFilter}</strong> · Generated: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </div>
                </div>

                <div className="border-2 border-slate-900 p-3 rounded-lg text-center font-sans text-xs">
                  <div className="font-black text-slate-900 uppercase">GATE STATUS</div>
                  <div className="text-emerald-700 font-bold mt-0.5">FINANCIALLY VETTED</div>
                  <div className="text-[10px] text-slate-500">Bursary Clearance Gate</div>
                </div>
              </div>

              {/* Roster Table */}
              <table className="w-full text-left text-xs border border-slate-300 font-sans">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                    <th className="py-2 px-3 border-r border-slate-300 font-bold">#</th>
                    <th className="py-2 px-3 border-r border-slate-300 font-bold">Adm No.</th>
                    <th className="py-2 px-3 border-r border-slate-300 font-bold">Candidate Full Name</th>
                    <th className="py-2 px-3 border-r border-slate-300 font-bold">Class</th>
                    <th className="py-2 px-3 border-r border-slate-300 font-bold text-center">Clearance Flag</th>
                    <th className="py-2 px-3 font-bold text-center">Hall Invigilator Check</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredCandidates.map((c, idx) => (
                    <tr key={c.id} className={c.financialClearance === 'Blocked' ? 'bg-rose-50/50' : ''}>
                      <td className="py-2 px-3 border-r border-slate-300 font-mono">{idx + 1}</td>
                      <td className="py-2 px-3 border-r border-slate-300 font-mono font-bold">{c.admissionNo}</td>
                      <td className="py-2 px-3 border-r border-slate-300 font-semibold">{c.fullName}</td>
                      <td className="py-2 px-3 border-r border-slate-300">{c.className}</td>
                      <td className="py-2 px-3 border-r border-slate-300 text-center font-bold">
                        {c.financialClearance === 'Cleared' && (
                          <span className="text-emerald-700">✓ CLEARED</span>
                        )}
                        {c.financialClearance === 'Arrears' && (
                          <span className="text-amber-700">⚠ ARREARS (₦{(c.tuitionBalance || 0).toLocaleString()})</span>
                        )}
                        {c.financialClearance === 'Blocked' && (
                          <span className="text-rose-700">✕ BLOCKED</span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-center text-slate-400 font-mono">
                        [ &nbsp; &nbsp; &nbsp; ]
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Institutional Sign-off Block */}
              <div className="pt-8 grid grid-cols-2 gap-12 font-sans text-xs">
                <div className="space-y-12">
                  <div className="border-b border-slate-400 pb-1 w-3/4">
                    <span className="text-slate-400 text-[10px] block">Verified & Stamped by:</span>
                    <strong className="text-slate-900">Ms. Damilola Sikirullahi</strong>
                    <div className="text-[10px] text-slate-500">School Admin Officer & Tuition Bursar</div>
                  </div>
                  <div className="text-[10px] text-slate-400">Date: ________________________</div>
                </div>

                <div className="space-y-12">
                  <div className="border-b border-slate-400 pb-1 w-3/4">
                    <span className="text-slate-400 text-[10px] block">Chief Invigilator & Counter-Sign:</span>
                    <strong className="text-slate-900">ADEDAYO ADEWUNMI</strong>
                    <div className="text-[10px] text-slate-500">Head of School (HOS)</div>
                  </div>
                  <div className="text-[10px] text-slate-400">Date: ________________________</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
