import React from 'react';
import { X } from 'lucide-react';

export const inputCls = 'w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:border-leaf-500 focus:ring-2 focus:ring-leaf-200 outline-none';
export const btnPrimary = 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-br from-leaf-500 to-leaf-700 hover:from-leaf-400 hover:to-leaf-600 shadow-sm disabled:opacity-50';
export const btnGhost = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50';

export const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode; className?: string }> = ({ label, hint, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="block text-[11px] font-bold text-slate-600 mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[10px] text-slate-400 mt-0.5">{hint}</span>}
  </label>
);

export const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ title, onClose, children, wide }) => (
  <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/50 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className={`bg-white w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-xl animate-rise`}>
      <div className="sticky top-0 bg-white/95 backdrop-blur px-5 py-4 border-b border-slate-100 flex items-center justify-between z-10">
        <h3 className="font-display text-lg font-semibold text-slate-900">{title}</h3>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100"><X className="w-4 h-4" /></button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  </div>
);

const tone: Record<string, string> = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200', amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-rose-50 text-rose-700 border-rose-200', slate: 'bg-slate-100 text-slate-600 border-slate-200',
  blue: 'bg-sky-50 text-sky-700 border-sky-200', purple: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};
export const Pill: React.FC<{ t: keyof typeof tone; children: React.ReactNode }> = ({ t, children }) => (
  <span className={`inline-block self-start px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${tone[t]}`}>{children}</span>
);

export const Empty: React.FC<{ icon: React.ElementType; title: string; text: string; children?: React.ReactNode }> = ({ icon: Icon, title, text, children }) => (
  <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-slate-300 bg-white/60">
    <div className="mx-auto w-12 h-12 rounded-2xl bg-leaf-50 text-leaf-600 flex items-center justify-center mb-3"><Icon className="w-6 h-6" /></div>
    <div className="font-display font-semibold text-slate-900">{title}</div>
    <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{text}</p>
    <div className="mt-4 flex justify-center gap-2">{children}</div>
  </div>
);
