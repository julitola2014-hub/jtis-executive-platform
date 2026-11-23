import React, { useState, useEffect } from 'react';
import { X, Clock, ShieldCheck, AlertCircle, Save, CheckCircle2, Lock } from 'lucide-react';
import { ExpenseVoucherRequisition, FuelAuditLogEntry, FinancialTransactionEntry } from '../../types';
import { checkIntegrityWindow, IntegrityWindowStatus } from '../../utils/dataIntegrity';

export type EditableRecord =
  | { type: 'voucher'; data: ExpenseVoucherRequisition }
  | { type: 'fleet'; data: FuelAuditLogEntry }
  | { type: 'transaction'; data: FinancialTransactionEntry };

interface EditTransactionModalProps {
  record: EditableRecord | null;
  onClose: () => void;
  onSaveVoucher?: (voucherId: string, updates: Partial<ExpenseVoucherRequisition>) => void;
  onSaveFleet?: (logId: string, updates: Partial<FuelAuditLogEntry>) => void;
  onSaveTransaction?: (txId: string, updates: Partial<FinancialTransactionEntry>) => void;
}

export const EditTransactionModal: React.FC<EditTransactionModalProps> = ({
  record,
  onClose,
  onSaveVoucher,
  onSaveFleet,
  onSaveTransaction,
}) => {
  if (!record) return null;

  const createdAt =
    record.type === 'voucher'
      ? record.data.createdAt
      : record.type === 'fleet'
      ? record.data.createdAt
      : record.data.createdAt;

  const [status, setStatus] = useState<IntegrityWindowStatus>(() => checkIntegrityWindow(createdAt));
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form states based on record type
  // 1. Voucher form
  const [vchItem, setVchItem] = useState(record.type === 'voucher' ? record.data.item : '');
  const [vchAmount, setVchAmount] = useState(record.type === 'voucher' ? String(record.data.amount) : '');
  const [vchJustification, setVchJustification] = useState(
    record.type === 'voucher' ? record.data.justification : ''
  );
  const [vchUrgency, setVchUrgency] = useState(record.type === 'voucher' ? record.data.urgency : 'Normal');

  // 2. Fleet form
  const [fleetLiters, setFleetLiters] = useState(
    record.type === 'fleet' ? String(record.data.litersPurchased) : ''
  );
  const [fleetCost, setFleetCost] = useState(record.type === 'fleet' ? String(record.data.cost) : '');
  const [fleetMileage, setFleetMileage] = useState(
    record.type === 'fleet' ? String(record.data.currentMileage) : ''
  );
  const [fleetStation, setFleetStation] = useState(
    record.type === 'fleet' ? record.data.fillingStation : ''
  );
  const [fleetPurpose, setFleetPurpose] = useState(record.type === 'fleet' ? record.data.purpose : '');

  // 3. Transaction form
  const [txDescription, setTxDescription] = useState(
    record.type === 'transaction' ? record.data.description : ''
  );
  const [txAmount, setTxAmount] = useState(
    record.type === 'transaction' ? String(record.data.amount) : ''
  );
  const [txCategory, setTxCategory] = useState(
    record.type === 'transaction' ? record.data.category : 'Tuition'
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setStatus(checkIntegrityWindow(createdAt));
    }, 1000);
    return () => clearInterval(interval);
  }, [createdAt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!status.isEditable) {
      setErrorMessage('Data integrity edit window expired. Cannot modify historical entry.');
      return;
    }

    if (record.type === 'voucher' && onSaveVoucher) {
      const amt = parseFloat(vchAmount);
      onSaveVoucher(record.data.id, {
        item: vchItem.trim(),
        amount: isNaN(amt) ? record.data.amount : amt,
        justification: vchJustification.trim(),
        urgency: vchUrgency as any,
        lastEditedAt: new Date().toISOString(),
      });
      setSuccessMessage('Voucher record updated successfully within 60-min window!');
      setTimeout(() => onClose(), 800);
    } else if (record.type === 'fleet' && onSaveFleet) {
      const liters = parseFloat(fleetLiters);
      const cost = parseFloat(fleetCost);
      const mileage = parseFloat(fleetMileage);
      onSaveFleet(record.data.id, {
        litersPurchased: isNaN(liters) ? record.data.litersPurchased : liters,
        cost: isNaN(cost) ? record.data.cost : cost,
        currentMileage: isNaN(mileage) ? record.data.currentMileage : mileage,
        fillingStation: fleetStation.trim(),
        purpose: fleetPurpose.trim(),
        costPerLiter: Math.round(cost / Math.max(1, liters)),
        lastEditedAt: new Date().toISOString(),
      });
      setSuccessMessage('Fleet log updated successfully within 60-min window!');
      setTimeout(() => onClose(), 800);
    } else if (record.type === 'transaction' && onSaveTransaction) {
      const amt = parseFloat(txAmount);
      onSaveTransaction(record.data.id, {
        description: txDescription.trim(),
        amount: isNaN(amt) ? record.data.amount : amt,
        category: txCategory as any,
        lastEditedAt: new Date().toISOString(),
      });
      setSuccessMessage('Financial transaction updated successfully within 60-min window!');
      setTimeout(() => onClose(), 800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-left my-8">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${status.isEditable ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
              {status.isEditable ? <Clock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-slate-900">
                  Edit {record.type === 'voucher' ? 'Expense Voucher' : record.type === 'fleet' ? 'Fleet Fuel Log' : 'Financial Transaction'}
                </h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700">
                  {record.type === 'voucher' ? record.data.code : record.type === 'fleet' ? record.data.receiptNumber : record.data.id}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                60-Minute Institutional Data Integrity Window
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 60-Minute Timer Banner */}
        <div className={`px-4 py-2.5 flex items-center justify-between text-xs border-b ${
          status.isEditable
            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${status.isEditable ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            <span className="font-semibold">
              {status.isEditable ? 'Active Edit Window:' : 'Integrity Window Expired:'}
            </span>
            <span className="font-mono font-bold">
              {status.formattedTimeRemaining}
            </span>
          </div>
          <span className="text-[10px] text-slate-500">
            Submitted at {status.submissionTimeString}
          </span>
        </div>

        {/* Success toast */}
        {successMessage && (
          <div className="m-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error toast */}
        {errorMessage && (
          <div className="m-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-center justify-between font-semibold">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-600 hover:text-rose-900 cursor-pointer font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Expired alert */}
        {!status.isEditable && (
          <div className="p-4 m-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-amber-950">
              <Lock className="w-3.5 h-3.5 text-amber-700" />
              <span>Record Permanently Locked</span>
            </div>
            <p className="text-[11px] text-amber-800">
              More than 60 minutes have elapsed since this record was committed to the platform. Editing is disabled to maintain immutable audit trails and prevent retrospective tampering.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Form fields for Voucher */}
          {record.type === 'voucher' && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Item Description *
                </label>
                <input
                  type="text"
                  required
                  disabled={!status.isEditable}
                  value={vchItem}
                  onChange={(e) => setVchItem(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100 disabled:text-slate-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Amount (₦) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    disabled={!status.isEditable}
                    value={vchAmount}
                    onChange={(e) => setVchAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Urgency Level
                  </label>
                  <select
                    disabled={!status.isEditable}
                    value={vchUrgency}
                    onChange={(e) => setVchUrgency(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100 font-bold"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Critical / Emergency">Critical / Emergency</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Justification
                </label>
                <textarea
                  rows={2}
                  disabled={!status.isEditable}
                  value={vchJustification}
                  onChange={(e) => setVchJustification(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100 resize-none"
                />
              </div>
            </>
          )}

          {/* Form fields for Fleet */}
          {record.type === 'fleet' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Liters Purchased *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    disabled={!status.isEditable}
                    value={fleetLiters}
                    onChange={(e) => setFleetLiters(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Cost in ₦ (Naira) *
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    disabled={!status.isEditable}
                    value={fleetCost}
                    onChange={(e) => setFleetCost(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Current Mileage (km/hrs)
                  </label>
                  <input
                    type="number"
                    disabled={!status.isEditable}
                    value={fleetMileage}
                    onChange={(e) => setFleetMileage(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Filling Station / Depot
                  </label>
                  <input
                    type="text"
                    disabled={!status.isEditable}
                    value={fleetStation}
                    onChange={(e) => setFleetStation(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Operational Purpose / Route Run
                </label>
                <input
                  type="text"
                  disabled={!status.isEditable}
                  value={fleetPurpose}
                  onChange={(e) => setFleetPurpose(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100"
                />
              </div>
            </>
          )}

          {/* Form fields for Transaction */}
          {record.type === 'transaction' && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Transaction Description *
                </label>
                <input
                  type="text"
                  required
                  disabled={!status.isEditable}
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Amount (₦) *
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    disabled={!status.isEditable}
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    disabled={!status.isEditable}
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden disabled:bg-slate-100"
                  >
                    <option value="Tuition">Tuition & Enrollment</option>
                    <option value="Bus Logistics">Transport & Fleet</option>
                    <option value="Staff Payroll">Staff Salary & Emoluments</option>
                    <option value="Facility & Utilities">Facility & Utilities</option>
                    <option value="Lab Reagents">Science Reagents</option>
                    <option value="ICT & Tech">ICT Infrastructure</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!status.isEditable}
              className="px-4 py-2 font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save & Seal Revision</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
