import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { FuelProcurementEntry } from '../../types';
import schoolLogo from '../../assets/school-logo.png';
import {
  Fuel,
  Plus,
  Search,
  Calendar,
  DollarSign,
  FileText,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  Lock,
  X,
  ExternalLink,
  Shield,
  Download,
  Filter,
  Trash2,
  AlertTriangle,
} from 'lucide-react';

export const FuelProcurementLedger: React.FC = () => {
  const {
    currentUser,
    fuelProcurements,
    addFuelProcurement,
    deleteFuelProcurement,
    academicSession,
    academicTerm,
    addAuditLog,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'All' | 'Diesel (AGO)' | 'Petrol (PMS)'>('All');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [selectedReceiptImage, setSelectedReceiptImage] = useState<string | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<FuelProcurementEntry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [fuelType, setFuelType] = useState<'Diesel (AGO)' | 'Petrol (PMS)'>('Diesel (AGO)');
  const [liters, setLiters] = useState('');
  const [amountPaid, setAmountPaid] = useState('');
  const [vendorName, setVendorName] = useState('NNPC Mega Station (Lokoja Bypass)');
  const [receiptImage, setReceiptImage] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check if current user has permission to view / upload cash receipts
  const canViewReceipts = [
    'Admin',
    'Admin Officer',
    'Executive Director',
    'Head of School',
    'Chairman',
    'Proprietress',
    'Fleet Coordinator',
    'Fleet Officer',
    'HOD',
  ].includes(currentUser.role) || currentUser.id === 'usr-fleet-coord' || currentUser.id === 'usr-fleet-data';

  const canLogFuel = [
    'Admin',
    'Admin Officer',
    'Executive Director',
    'Head of School',
    'Chairman',
    'Proprietress',
    'Fleet Coordinator',
    'Fleet Officer',
  ].includes(currentUser.role) || currentUser.id === 'usr-fleet-coord' || currentUser.id === 'usr-fleet-data';

  const filtered = fuelProcurements.filter((entry) => {
    const matchSearch =
      entry.vendorName.toLowerCase().includes(search.toLowerCase()) ||
      (entry.notes && entry.notes.toLowerCase().includes(search.toLowerCase())) ||
      entry.loggedBy.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'All' || entry.fuelType === filterType;
    return matchSearch && matchType;
  });

  const totalSpend = filtered.reduce((acc, curr) => acc + curr.amountPaid, 0);
  const totalLiters = filtered.reduce((acc, curr) => acc + curr.liters, 0);
  const dieselSpend = filtered
    .filter((e) => e.fuelType === 'Diesel (AGO)')
    .reduce((acc, curr) => acc + curr.amountPaid, 0);
  const petrolSpend = filtered
    .filter((e) => e.fuelType === 'Petrol (PMS)')
    .reduce((acc, curr) => acc + curr.amountPaid, 0);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liters || !amountPaid || !vendorName) return;

    setIsSubmitting(true);
    const newEntry: Omit<FuelProcurementEntry, 'id' | 'createdAt'> = {
      date,
      fuelType,
      liters: parseFloat(liters),
      amountPaid: parseFloat(amountPaid),
      vendorName,
      receiptImageUrl: receiptImage || undefined,
      loggedBy: `${currentUser.name} (${currentUser.title})`,
      notes: notes || undefined,
    };

    addFuelProcurement(newEntry);
    addAuditLog(
      `Fuel Procurement Logged: ${liters}L ${fuelType}`,
      `₦${parseFloat(amountPaid).toLocaleString()} paid to ${vendorName}. Logged by ${currentUser.name}`
    );

    setIsSubmitting(false);
    setIsLogModalOpen(false);
    setLiters('');
    setAmountPaid('');
    setNotes('');
    setReceiptImage('');
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Fuel Type', 'Liters (L)', 'Amount Paid (NGN)', 'Vendor Name', 'Logged By', 'Notes'];
    const rows = filtered.map((e) => [
      e.date,
      `"${e.fuelType}"`,
      e.liters,
      e.amountPaid,
      `"${e.vendorName}"`,
      `"${e.loggedBy}"`,
      `"${e.notes || ''}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `JTOS_Fuel_Procurement_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-left">
      {noticeMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs font-semibold text-emerald-800 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{noticeMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 cursor-pointer text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* 1. Header with Authentic Branding */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2 rounded-xl bg-purple-50 border border-purple-200 shrink-0">
              <img
                src="/src/assets/school-logo.png"
                onError={(e) => {
                  e.currentTarget.src = schoolLogo;
                }}
                alt="JTOS Official Shield Crest"
                className="w-10 h-10 object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Fuel & Energy Procurement
                </span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs font-semibold text-purple-700">
                  Julitola International Schools (JTIS) · JTOS Suite · {academicSession}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Fuel & Diesel Procurement Ledger
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Simplified campus procurement registry for generator diesel supply and vehicle fleet fuel.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Ledger</span>
            </button>
            {canLogFuel && (
              <button
                type="button"
                onClick={() => setIsLogModalOpen(true)}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Log Procurement</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Total Fuel Volume
          </span>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {totalLiters.toLocaleString()} Liters
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            Across {filtered.length} procurement batches
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Total Amount Disbursed
          </span>
          <div className="text-2xl font-extrabold text-purple-700 tabular-nums">
            ₦{totalSpend.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            Disbursed in {academicSession}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
            Diesel (AGO) Campus Generators
          </span>
          <div className="text-2xl font-extrabold text-emerald-800 tabular-nums">
            ₦{dieselSpend.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium">
            Main Campus 100KVA + Residential Gen
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-800">
            Petrol (PMS) Buses & Vans
          </span>
          <div className="text-2xl font-extrabold text-cyan-800 tabular-nums">
            ₦{petrolSpend.toLocaleString()}
          </div>
          <div className="text-[11px] text-cyan-700 font-medium">
            School transit buses & utility vehicles
          </div>
        </div>
      </div>

      {/* 3. Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by vendor name, officer, or notes..."
            className="text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none w-full"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none font-medium"
          >
            <option value="All">All Fuel Types</option>
            <option value="Diesel (AGO)">Diesel (AGO) Generators</option>
            <option value="Petrol (PMS)">Petrol (PMS) Buses</option>
          </select>
        </div>
      </div>

      {/* 4. Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong>{filtered.length}</strong> of <strong>{fuelProcurements.length}</strong> procurement records
          </span>
          <span className="text-[11px] text-slate-400">Values in Nigerian Naira (₦)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Fuel Type</th>
                <th className="py-3 px-4 font-semibold text-right">Liters (L)</th>
                <th className="py-3 px-4 font-semibold text-right">Amount Paid (₦)</th>
                <th className="py-3 px-4 font-semibold">Vendor Name</th>
                {canViewReceipts && (
                  <th className="py-3 px-4 font-semibold text-center">Cash Receipt</th>
                )}
                <th className="py-3 px-4 font-semibold">Logged By</th>
                <th className="py-3 px-4 font-semibold">Purpose & Notes</th>
                <th className="py-3 px-4 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={canViewReceipts ? 9 : 8}
                    className="py-12 text-center text-xs text-slate-400"
                  >
                    No fuel procurement records match your criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {entry.date}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                          entry.fuelType === 'Diesel (AGO)'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : 'bg-cyan-50 text-cyan-800 border-cyan-300'
                        }`}
                      >
                        {entry.fuelType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                      {entry.liters.toLocaleString()} L
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-extrabold text-purple-700 whitespace-nowrap">
                      ₦{entry.amountPaid.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {entry.vendorName}
                    </td>

                    {/* Cash Receipts Image Column (Hidden from general staff) */}
                    {canViewReceipts && (
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {entry.receiptImageUrl ? (
                          <button
                            type="button"
                            onClick={() => setSelectedReceiptImage(entry.receiptImageUrl!)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded cursor-pointer transition-colors"
                          >
                            <ImageIcon className="w-3 h-3" />
                            <span>View Receipt</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">No receipt attached</span>
                        )}
                      </td>
                    )}

                    <td className="py-3 px-4 text-[11px] text-slate-600 whitespace-nowrap">
                      {entry.loggedBy}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-500 max-w-xs truncate">
                      {entry.notes || '—'}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {canLogFuel ? (
                        <button
                          type="button"
                          onClick={() => setEntryToDelete(entry)}
                          title="Delete entry in case of wrong inputation"
                          className="p-1.5 rounded-lg text-rose-600 hover:text-white hover:bg-rose-600 transition-colors cursor-pointer border border-rose-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Modal: Log New Procurement */}
      {isLogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-5 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Fuel className="w-5 h-5 text-emerald-700" />
                <h3 className="text-base font-bold text-slate-900">
                  Log Fuel & Diesel Procurement
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsLogModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Procurement Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Fuel Type
                  </label>
                  <select
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none font-semibold text-slate-900"
                  >
                    <option value="Diesel (AGO)">Diesel (AGO) - Generators</option>
                    <option value="Petrol (PMS)">Petrol (PMS) - Buses/Vans</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Volume in Liters (L)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={liters}
                    onChange={(e) => setLiters(e.target.value)}
                    placeholder="e.g. 250"
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none font-mono font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Amount Paid (₦)
                  </label>
                  <input
                    type="number"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    placeholder="e.g. 325000"
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none font-mono font-bold text-purple-700"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Vendor Name
                </label>
                <input
                  type="text"
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  placeholder="e.g. NNPC Mega Station, TotalEnergies, Bovas Petroleum"
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none font-medium"
                  required
                />
              </div>

              {/* Image Upload for Cash Receipt (Hidden from general staff) */}
              {canViewReceipts && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Upload Cash Receipt Image (PNG / JPG)
                  </label>
                  <div className="border border-dashed border-slate-300 rounded-lg p-3 text-center bg-slate-50/70 hover:bg-slate-50 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="receipt-file-input"
                    />
                    <label
                      htmlFor="receipt-file-input"
                      className="cursor-pointer flex flex-col items-center justify-center gap-1.5 text-xs text-slate-600"
                    >
                      <Upload className="w-5 h-5 text-purple-600" />
                      <span className="font-semibold text-purple-700">
                        {receiptImage ? 'Receipt selected (Click to replace)' : 'Click to upload receipt photo'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Hidden from general staff per procurement security guidelines
                      </span>
                    </label>
                  </div>
                  {receiptImage && (
                    <div className="mt-2 flex items-center gap-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-semibold">Receipt snapshot ready for attachment</span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notes / Operating Purpose
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Generator 100KVA morning refuel for school exams and lab practicals..."
                  rows={2}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer shadow-sm"
                >
                  {isSubmitting ? 'Recording...' : 'Record Procurement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal: Cash Receipt Preview */}
      {selectedReceiptImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-purple-700" />
                <h4 className="text-sm font-bold text-slate-900">
                  Verified Cash Receipt Image
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceiptImage(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center max-h-[400px]">
              <img
                src={selectedReceiptImage}
                alt="Procurement Cash Receipt"
                className="object-contain max-h-[380px] w-full"
              />
            </div>

            <div className="flex justify-between items-center text-xs text-slate-500 pt-1">
              <span>Security verified · Hidden from general staff</span>
              <button
                type="button"
                onClick={() => setSelectedReceiptImage(null)}
                className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Modal: Confirm Erroneous Record Deletion */}
      {entryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-left">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Confirm Fuel Entry Deletion
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Correcting wrong inputation or duplicate entry in the campus fuel registry.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2 font-medium">
              <div className="flex justify-between">
                <span className="text-slate-500">Record ID:</span>
                <span className="font-mono font-bold text-slate-900">{entryToDelete.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Procurement Date:</span>
                <span className="text-slate-800">{entryToDelete.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fuel & Volume:</span>
                <span className="font-bold text-slate-900">
                  {entryToDelete.fuelType} · {entryToDelete.liters.toLocaleString()} L
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid:</span>
                <span className="font-bold text-purple-700">₦{entryToDelete.amountPaid.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vendor Station:</span>
                <span className="text-slate-800">{entryToDelete.vendorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Logged By:</span>
                <span className="text-slate-700">{entryToDelete.loggedBy}</span>
              </div>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px] leading-relaxed">
              <strong>Audit Notice:</strong> This action permanently deletes this record and recalculates campus fuel volume metrics. An audit entry will be logged under your officer credentials.
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setEntryToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  setIsDeleting(true);
                  await deleteFuelProcurement(entryToDelete.id);
                  addAuditLog(
                    `Fuel Procurement Removed: ${entryToDelete.id}`,
                    `${entryToDelete.liters}L ${entryToDelete.fuelType} from ${entryToDelete.vendorName} deleted for inputation correction.`
                  );
                  setNoticeMessage(`Fuel procurement record ${entryToDelete.id} successfully removed.`);
                  setTimeout(() => setNoticeMessage(null), 4000);
                  setIsDeleting(false);
                  setEntryToDelete(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer transition-colors shadow-sm"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete Entry'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
