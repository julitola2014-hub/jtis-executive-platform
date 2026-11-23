import { canViewFinancialData } from './authVisibility';
import { Role } from '../types';

/**
 * Print Layout Engine for Executive Summary (A4 Portrait)
 * Configures the document DOM, enforces clean CSS print rules,
 * and masks all restricted financial sections if a non-executive account prints.
 */
export function printExecutiveSummary(role?: Role | string | null): void {
  const isAuthorized = canViewFinancialData(role);
  const prevTitle = document.title;

  // Set descriptive title for browser PDF generation
  document.title = isAuthorized
    ? 'Julitola_International_Schools_JTIS_Board_Executive_Summary_A4'
    : 'Julitola_International_Schools_JTIS_Operational_Summary_A4';

  // Toggle non-executive print restriction classes on body and html
  if (!isAuthorized) {
    document.body.classList.add('non-executive-print-restricted');
    document.documentElement.classList.add('non-executive-print-restricted');
  } else {
    document.body.classList.remove('non-executive-print-restricted');
    document.documentElement.classList.remove('non-executive-print-restricted');
  }

  // Trigger browser print engine
  window.print();

  // Restore title after print dialog closes
  setTimeout(() => {
    document.title = prevTitle;
  }, 1000);
}

/**
 * Specialized Print-to-PDF Engine for Daily Briefing Summary (Formal Board-Ready PDF)
 * Isolates the formal briefing document and embeds PrintExecutiveHeader + PrintExecutiveFooter,
 * setting the document title for crisp browser PDF printing.
 */
export function printDailyBriefingBoardDocument(role?: Role | string | null, dateStr?: string): void {
  const isAuthorized = canViewFinancialData(role);
  const prevTitle = document.title;
  const safeDate = (dateStr || new Date().toISOString().split('T')[0]).replace(/[^a-zA-Z0-9_-]/g, '_');

  // Set descriptive title for browser PDF generation
  document.title = isAuthorized
    ? `JTOS_Board_Daily_Executive_Briefing_Dossier_${safeDate}`
    : `JTOS_Operational_Daily_Briefing_Dossier_${safeDate}`;

  // Toggle non-executive print restriction classes on body and html
  if (!isAuthorized) {
    document.body.classList.add('non-executive-print-restricted');
    document.documentElement.classList.add('non-executive-print-restricted');
  } else {
    document.body.classList.remove('non-executive-print-restricted');
    document.documentElement.classList.remove('non-executive-print-restricted');
  }

  // Activate briefing-specific print isolation class
  document.body.classList.add('print-briefing-isolated');
  document.documentElement.classList.add('print-briefing-isolated');

  // Trigger browser print
  window.print();

  // Cleanup handler
  const cleanup = () => {
    document.title = prevTitle;
    document.body.classList.remove('print-briefing-isolated');
    document.documentElement.classList.remove('print-briefing-isolated');
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);
  setTimeout(cleanup, 2000);
}
