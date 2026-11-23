import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { Student, FinancialClearanceStatus } from '../../types';
import {
  GraduationCap,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Ban,
  ShieldCheck,
  Printer,
  DollarSign,
  UserCheck,
  Lock,
  Edit2,
  FileSpreadsheet,
  Check,
  AlertCircle,
  Eye,
  SlidersHorizontal,
  X,
  Send,
  Building2,
} from 'lucide-react';

export const ExamClearanceGateModule: React.FC = () => {
  const {
    students,
    currentUser,
    toggleStudentClearance,
    bulkUpdateClearance,
    switchUser,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('All');
  const [rosterMode, setRosterMode] = useState<'highlight' | 'filter-eligible' | 'uncleared-only'>(
    'highlight'
  );
  const [selectedDepartment, setSelectedDepartment] = useState('All');

  // Payment Recording Modal for Ms. Damilola Sikirullahi
  const [paymentModalStudent, setPaymentModalStudent] = useState<Student | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentReceipt, setPaymentReceipt] = useState('');
  const [paymentClearance, setPaymentClearance] = useState<FinancialClearanceStatus>('Cleared');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Role checks
  const isAdminOfficer =
    currentUser.role === 'Admin Officer' ||
    currentUser.id === 'usr-admin' ||
    currentUser.name.toLowerCase().includes('damilola');

  const isExecutive =
    currentUser.role === 'Executive Director' ||
    currentUser.role === 'Chairman' ||
    currentUser.role === 'Proprietress';

  const canManageClearance = isAdminOfficer || isExecutive;
  const isHeadOfSchool = currentUser.role === 'Head of School' || currentUser.id === 'usr-hos';

  // Extract unique active classes
  const classesList = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className && s.status !== 'GRADUATED' && s.status !== 'INACTIVE' && s.status !== 'LEFT') {
        set.add(s.className);
      }
    });
    return Array.from(set).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, '') || '0', 10);
      const numB = parseInt(b.replace(/\D/g, '') || '0', 10);
      return numA - numB;
    });
  }, [students]);

  // Active students only
  const activeStudents = useMemo(() => {
    return students.filter(
      (s) =>
        s.status !== 'GRADUATED' &&
        s.status !== 'INACTIVE' &&
        s.status !== 'LEFT' &&
        s.status !== 'TRANSFERRED'
    );
  }, [students]);

  // Overall Clearance Statistics
  const stats = useMemo(() => {
    const total = activeStudents.length;
    const cleared = activeStudents.filter((s) => s.financialClearance === 'Cleared').length;
    const arrears = activeStudents.filter((s) => s.financialClearance === 'Arrears').length;
    const blocked = activeStudents.filter((s) => s.financialClearance === 'Blocked').length;
    const totalOutstanding = activeStudents.reduce((sum, s) => sum + (s.tuitionBalance || 0), 0);
    const clearancePercentage = total > 0 ? ((cleared / total) * 100).toFixed(1) : '0';

    return {
      total,
      cleared,
      arrears,
      blocked,
      totalOutstanding,
      clearancePercentage,
    };
  }, [activeStudents]);

  // Filtered Roster according to Mode and filters
  const filteredRoster = useMemo(() => {
    return activeStudents.filter((student) => {
      const matchesSearch =
        student.fullName.toLowerCase().includes(search.toLowerCase()) ||
        student.admissionNo.toLowerCase().includes(search.toLowerCase()) ||
        student.className.toLowerCase().includes(search.toLowerCase());

      const matchesClass = selectedClass === 'All' || student.className === selectedClass;
      const matchesDept = selectedDepartment === 'All' || student.department === selectedDepartment;

      // Mode filter:
      // 'highlight' -> show all matching search/class
      // 'filter-eligible' -> RESTRICT: automatically filter out students not cleared for exams!
      // 'uncleared-only' -> show only Arrears & Blocked
      let matchesMode = true;
      if (rosterMode === 'filter-eligible') {
        matchesMode = student.financialClearance === 'Cleared';
      } else if (rosterMode === 'uncleared-only') {
        matchesMode = student.financialClearance === 'Arrears' || student.financialClearance === 'Blocked';
      }

      return matchesSearch && matchesClass && matchesDept && matchesMode;
    });
  }, [activeStudents, search, selectedClass, selectedDepartment, rosterMode]);

  const handleOpenPaymentModal = (student: Student) => {
    setPaymentModalStudent(student);
    setPaymentAmount(student.tuitionBalance ? String(student.tuitionBalance) : '0');
    setPaymentReceipt(`JT-TUITION-${Math.floor(1000 + Math.random() * 9000)}`);
    setPaymentClearance('Cleared');
    setPaymentNotes('Full tuition arrears cleared via bank deposit.');
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalStudent) return;

    const paidNum = parseFloat(paymentAmount) || 0;
    const newBal = Math.max(0, (paymentModalStudent.tuitionBalance || 0) - paidNum);

    toggleStudentClearance(paymentModalStudent.id, paymentClearance, {
      tuitionBalance: newBal,
      notes: `${paymentNotes} [Receipt: #${paymentReceipt}]`,
    });

    setPaymentModalStudent(null);
  };

  const handlePrintRoster = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-left">
      {/* Module Banner */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-800 bg-rose-50 rounded border border-rose-200">
              Module 3: Exam Clearance Gate
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">
              Tuition Ledger & Examination Roster Controller
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Exam Clearance Gate & Examination Rosters
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Enforcing strict tuition clearance standards: <strong>Ms. Damilola Sikirullahi (Admin Officer)</strong> manages financial clearance flags based on verified tuition receipts. Head of School (ADEDAYO ADEWUNMI) and Teachers' examination rosters automatically highlight or filter out candidates who are not cleared for exams.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
          <button
            onClick={handlePrintRoster}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>Print Official Exam Roster</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Total Candidates
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {stats.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Active enrolled students</div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            <span>Cleared (Eligible)</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
            {stats.cleared}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            {stats.clearancePercentage}% exam hall eligible
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-700">
            <span>In Arrears (Pending)</span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">
            {stats.arrears}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Partial fee debt flagged</div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-rose-700">
            <span>Blocked (Denied)</span>
            <Ban className="w-3.5 h-3.5 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 mt-1 tabular-nums">
            {stats.blocked}
          </div>
          <div className="text-[11px] text-rose-700 font-semibold mt-0.5">
            Entry restricted at gate
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs col-span-2 md:col-span-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Outstanding Tuition
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums font-mono">
            ₦{stats.totalOutstanding.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Recoverable balance</div>
        </div>
      </div>

      {/* Role Permission Banner */}
      <div className={`p-4 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        canManageClearance
          ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
          : 'bg-blue-50/80 border-blue-200 text-blue-950'
      }`}>
        <div className="flex items-center gap-2.5">
          {canManageClearance ? (
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <Lock className="w-5 h-5 text-blue-600 shrink-0" />
          )}
          <div>
            <div className="font-bold">
              {canManageClearance
                ? 'Authorized Financial Clearance Officer Mode Active'
                : 'Examination Roster Controller (Head of School & Teachers View)'}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              {canManageClearance ? (
                <>
                  Logged in as <strong>{currentUser.name}</strong> ({currentUser.role}). You have full authority to toggle student clearance flags, record tuition receipts, and manage arrears.
                </>
              ) : (
                <>
                  Clearance Flag editing is strictly reserved for <strong>Ms. Damilola Sikirullahi (Admin Officer)</strong>. Head of School (ADEDAYO ADEWUNMI) and Teachers use the mode toggle below to filter out or highlight uncleared candidates.
                </>
              )}
            </div>
          </div>
        </div>

        {!canManageClearance && (
          <button
            onClick={() => switchUser('usr-admin')}
            className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer self-start sm:self-auto shrink-0 shadow-2xs"
          >
            Switch to Admin (Ms. Damilola Sikirullahi)
          </button>
        )}
      </div>

      {/* Mode Selector and Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Roster Mode Toggle Buttons */}
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
              Examination Roster Display Gate Mode:
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 p-1 bg-slate-100/70 gap-1 flex-wrap text-xs">
              <button
                type="button"
                onClick={() => setRosterMode('highlight')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  rosterMode === 'highlight'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-blue-600" />
                <span>All Candidates (Highlight Uncleared)</span>
              </button>

              <button
                type="button"
                onClick={() => setRosterMode('filter-eligible')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  rosterMode === 'filter-eligible'
                    ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                <span>Exam-Ready Roster Only (Filter Out Uncleared)</span>
              </button>

              <button
                type="button"
                onClick={() => setRosterMode('uncleared-only')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  rosterMode === 'uncleared-only'
                    ? 'bg-rose-600 text-white shadow-2xs font-bold'
                    : 'text-rose-700 hover:bg-rose-50'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-300" />
                <span>Gate Marshals / Debtors Only ({stats.arrears + stats.blocked})</span>
              </button>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative flex-1 max-w-xs self-start lg:self-end">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate name, admission no..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Secondary Filters: Class & Department */}
        <div className="flex items-center gap-3 pt-2 border-t border-slate-100 flex-wrap text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600">Cohort / Class:</span>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-2.5 py-1 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 font-bold focus:outline-hidden"
            >
              <option value="All">All Cohorts ({activeStudents.length})</option>
              {classesList.map((c) => (
                <option key={c} value={c}>
                  {c} ({activeStudents.filter((s) => s.className === c).length})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600">Division:</span>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="px-2.5 py-1 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 font-medium focus:outline-hidden"
            >
              <option value="All">All Divisions</option>
              <option value="Secondary School">Secondary School</option>
              <option value="Primary School">Primary School</option>
            </select>
          </div>

          <span className="text-slate-400 text-xs ml-auto">
            Displaying <strong>{filteredRoster.length}</strong> candidates
          </span>
        </div>
      </div>

      {/* Roster Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Official Examination Hall Roster & Clearance Register
            </h3>
            <p className="text-xs text-slate-500">
              {rosterMode === 'filter-eligible'
                ? 'Showing ONLY verified cleared candidates permitted to sit for examinations'
                : rosterMode === 'uncleared-only'
                ? 'Showing uncleared candidates (Arrears & Blocked) detained at exam gate'
                : 'All candidates with clearance badges and exam hall permission flags'}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Academic Session 2026/2027 · Term 1 Exams
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 uppercase text-[10px]">
                <th className="py-3 px-4 font-semibold">Adm No & Candidate Name</th>
                <th className="py-3 px-4 font-semibold">Cohort / Class</th>
                <th className="py-3 px-4 font-semibold">Tuition Status (Ledger)</th>
                <th className="py-3 px-4 font-semibold">Financial Clearance Flag</th>
                <th className="py-3 px-4 font-semibold">Exam Hall Admission Gate</th>
                <th className="py-3 px-4 font-semibold text-right">
                  {canManageClearance ? 'Toggle Clearance (Admin)' : 'Clearance Info'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRoster.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No student records found matching the active clearance criteria.
                  </td>
                </tr>
              ) : (
                filteredRoster.map((student) => {
                  const clearance = student.financialClearance || 'Cleared';
                  const isCleared = clearance === 'Cleared';
                  const isArrears = clearance === 'Arrears';
                  const isBlocked = clearance === 'Blocked';

                  // Warning highlighting for uncleared in default mode
                  const rowWarningClass =
                    rosterMode === 'highlight' && !isCleared
                      ? isBlocked
                        ? 'bg-rose-50/70 hover:bg-rose-100/60'
                        : 'bg-amber-50/70 hover:bg-amber-100/60'
                      : 'hover:bg-slate-50/80 transition-colors';

                  return (
                    <tr key={student.id} className={rowWarningClass}>
                      {/* Name & Adm */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                            {student.admissionNo}
                          </span>
                          <span className="font-bold text-slate-900">{student.fullName}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {student.department} · {student.learnerType || 'Day'}
                        </div>
                      </td>

                      {/* Class */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                          {student.className}
                        </span>
                      </td>

                      {/* Tuition Ledger */}
                      <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums">
                        <div>
                          Paid: <strong className="text-emerald-700">₦{(student.tuitionPaid || 195000).toLocaleString()}</strong>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Balance:{' '}
                          <strong className={isCleared ? 'text-slate-600' : 'text-rose-600'}>
                            ₦{(student.tuitionBalance || 0).toLocaleString()}
                          </strong>
                        </div>
                      </td>

                      {/* Financial Clearance Flag */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-black uppercase tracking-wide border ${
                            isCleared
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : isArrears
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-rose-100 text-rose-800 border-rose-300'
                          }`}
                        >
                          {isCleared && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                          {isArrears && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                          {isBlocked && <Ban className="w-3.5 h-3.5 text-rose-600" />}
                          <span>{clearance}</span>
                        </span>
                      </td>

                      {/* Exam Hall Gate Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isCleared ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>ADMITTED TO EXAM HALL</span>
                          </span>
                        ) : isArrears ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <span>CONDITIONAL / PENDING BURSARY</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold text-rose-800 bg-rose-50 border border-rose-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                            <span>EXAM GATE DENIED (BLOCKED)</span>
                          </span>
                        )}
                      </td>

                      {/* Admin Toggle Action */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {canManageClearance ? (
                          <div className="inline-flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
                            <button
                              type="button"
                              onClick={() => toggleStudentClearance(student.id, 'Cleared')}
                              title="Mark Cleared (Full Access)"
                              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                isCleared
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              Cleared
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleStudentClearance(student.id, 'Arrears')}
                              title="Mark Arrears (Pending)"
                              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                isArrears
                                  ? 'bg-amber-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              Arrears
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleStudentClearance(student.id, 'Blocked')}
                              title="Mark Blocked (Restricted)"
                              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                isBlocked
                                  ? 'bg-rose-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              Blocked
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenPaymentModal(student)}
                              title="Update Payment & Receipt"
                              className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors cursor-pointer"
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-mono">
                            {student.clearedBy ? student.clearedBy.split(' ')[0] : 'Verified'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer sign-off docket for print */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600">
          <div>
            <strong>Institutional Authentication:</strong> Certified by{' '}
            <strong>Ms. Damilola Sikirullahi</strong> (School Administrative Officer) &{' '}
            <strong>ADEDAYO ADEWUNMI</strong> (Head of School).
          </div>
          <div className="font-mono text-slate-500">
            Official Seal: JULITOLA ACADEMIC BOARD 2026/2027
          </div>
        </div>
      </div>

      {/* Modal: Record Tuition Payment & Clearance Update */}
      {paymentModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-left my-8">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Record Tuition Payment & Update Clearance
                </h3>
              </div>
              <button
                onClick={() => setPaymentModalStudent(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 text-sm">
                  {paymentModalStudent.fullName}
                </div>
                <div className="text-slate-600">
                  Admission No: <strong className="font-mono">{paymentModalStudent.admissionNo}</strong> · Class: <strong>{paymentModalStudent.className}</strong>
                </div>
                <div className="text-slate-600">
                  Current Balance: <strong className="text-rose-600 font-mono">₦{(paymentModalStudent.tuitionBalance || 0).toLocaleString()}</strong>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tuition Payment Amount (₦) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono font-bold tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Receipt / Teller Reference *
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentReceipt}
                    onChange={(e) => setPaymentReceipt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    New Clearance Flag *
                  </label>
                  <select
                    value={paymentClearance}
                    onChange={(e) => setPaymentClearance(e.target.value as FinancialClearanceStatus)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-bold"
                  >
                    <option value="Cleared">Cleared (Exam Hall Eligible)</option>
                    <option value="Arrears">Arrears (Pending Balance)</option>
                    <option value="Blocked">Blocked (Restricted Entry)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Clearance Notes & Bursary Details
                </label>
                <textarea
                  rows={2}
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalStudent(null)}
                  className="px-3 py-1.5 font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all"
                >
                  Save Payment & Update Flag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
