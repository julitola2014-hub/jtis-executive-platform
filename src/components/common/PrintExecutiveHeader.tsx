import React from 'react';
import { SCHOOL_INFO } from '../../data/mockData';
import { JuliTolaLogo } from './JuliTolaLogo';
import { useSchool } from '../../context/SchoolContext';
import { canViewFinancialData } from '../../utils/authVisibility';

interface PrintExecutiveHeaderProps {
  subtitle?: string;
  forceVisible?: boolean;
  className?: string;
}

export const PrintExecutiveHeader: React.FC<PrintExecutiveHeaderProps> = ({
  subtitle = 'Official Executive Summary & Board Governance Briefing',
  forceVisible = false,
  className = '',
}) => {
  const { currentUser } = useSchool();
  const isExecutive = canViewFinancialData(currentUser.role);

  const currentDateStr = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className={`print-executive-header ${forceVisible ? 'block' : 'print-only'} ${className}`}>
      {/* Top Classification Banner */}
      <div className="print-executive-header-top flex items-center justify-between pb-2 mb-3 border-b border-slate-300 text-[10px]">
        <div className="flex items-center gap-2">
          <span className={`print-board-classification ${!isExecutive ? 'bg-amber-100 text-amber-900 border-amber-300' : ''}`}>
            {isExecutive
              ? 'STRICTLY CONFIDENTIAL · BOARD OF GOVERNORS DOSSIER (FULL FINANCIAL CLEARANCE)'
              : 'ACADEMIC ROSTER & OPERATIONAL DOSSIER (STAFF COPY · FINANCIALS MASKED)'}
          </span>
          <span className="text-slate-500">Document Class: Executive Governance</span>
        </div>
        <div className="text-slate-500 font-medium">
          JTOS Institutional Governance Accreditation Ref: JTOS/JIS/2026-A1
        </div>
      </div>

      {/* Main Lockup */}
      <div className="flex items-start justify-between gap-6 pb-3 border-b-2 border-slate-900">
        <div className="flex items-center gap-3.5">
          <div className="p-1 rounded-lg border border-slate-300 bg-white">
            <JuliTolaLogo size={52} />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-slate-950 uppercase leading-tight font-serif">
              {SCHOOL_INFO.name}
            </h1>
            <p className="text-[11px] font-semibold text-slate-600 italic">
              "{SCHOOL_INFO.motto}"
            </p>
            <p className="text-[9.5px] text-slate-500 mt-0.5">
              {SCHOOL_INFO.address} · Tel: {SCHOOL_INFO.contactPhone}
            </p>
          </div>
        </div>

        <div className="text-right text-[10px] space-y-0.5 shrink-0">
          <div className="font-extrabold text-slate-950 uppercase tracking-wider text-[11px]">
            {subtitle}
          </div>
          <div className="text-slate-700 font-semibold">{SCHOOL_INFO.session} · {SCHOOL_INFO.term}</div>
          <div className="text-slate-500">
            Printed by: <strong>{currentUser.name}</strong> ({currentUser.role})
          </div>
          <div className="text-slate-500">Board Meeting Reference Date: <strong>{currentDateStr}</strong></div>
          <div className="text-emerald-800 font-semibold text-[9px]">
            ✓ Audited & Certified from Live Departmental Registers
          </div>
        </div>
      </div>

      {/* Non-Executive Staff Advisory Banner (Printed when non-executive accounts print) */}
      {!isExecutive && (
        <div className="print-staff-financial-restricted-banner mt-2.5 p-2 bg-amber-50 border border-amber-300 rounded text-[8.5pt] text-amber-950 font-medium">
          <strong>CONFIDENTIALITY ENFORCEMENT NOTICE:</strong> Sensitive financial records, fee collection balances, tuition figures, and expenditure vouchers are masked from this printout in accordance with institutional data governance policy for role <em>{currentUser.role}</em>.
        </div>
      )}
    </div>
  );
};

export interface PrintExecutiveFooterProps {
  forceVisible?: boolean;
  className?: string;
}

export const PrintExecutiveFooter: React.FC<PrintExecutiveFooterProps> = ({
  forceVisible = false,
  className = '',
}) => {
  return (
    <div className={`print-executive-footer ${forceVisible ? 'block' : 'print-only'} ${className}`}>
      <div className="flex items-center justify-between text-[8px] text-slate-500 px-1 py-1 border-t border-slate-300">
        <div>
          © 2026 Julitola International Schools (JTIS)
        </div>
        <div>
          Governance Standard: {SCHOOL_INFO.consultant}
        </div>
        <div className="tabular-nums">
          Certified Academic Session 2026/2027
        </div>
      </div>
    </div>
  );
};
