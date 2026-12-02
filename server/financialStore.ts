import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { readStudentState } from './studentStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface FinancialTransaction {
  id: string;
  date: string;
  createdAt: string;
  category: 'Tuition' | 'Bus Logistics' | 'Staff Payroll' | 'Facility & Utilities' | 'Lab Reagents' | 'ICT & Tech' | 'Boarding & Catering' | 'General Operations';
  description: string;
  type: 'INFLOW' | 'OUTFLOW';
  amount: number;
  status: 'Reconciled' | 'Pending Verification';
  authorizedBy: string;
  academicSession?: string;
  academicTerm?: string;
}

export interface BudgetRequisition {
  id: string;
  code: string;
  item: string;
  department: string;
  amount: number;
  urgency: 'Standard' | 'Urgent' | 'Critical / Emergency';
  category: string;
  justification: string;
  requestedBy: string;
  requestedByRole: string;
  date: string;
  status: string;
  hosVetting?: {
    status: string;
    vettedBy?: string;
    vettedAt?: string;
    comments?: string;
  };
  executiveVetting?: {
    status: string;
    vettedBy?: string;
    vettedAt?: string;
    comments?: string;
  };
}

const DATA_DIR = path.resolve(__dirname, 'data');
const TRANSACTIONS_FILE = path.resolve(DATA_DIR, 'financial_transactions.json');
const VOUCHERS_FILE = path.resolve(DATA_DIR, 'budget_vouchers.json');

const INITIAL_TRANSACTIONS: FinancialTransaction[] = [];

const INITIAL_VOUCHERS: BudgetRequisition[] = [];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readFinancialTransactions(): FinancialTransaction[] {
  ensureDataDir();
  try {
    if (fs.existsSync(TRANSACTIONS_FILE)) {
      const raw = fs.readFileSync(TRANSACTIONS_FILE, 'utf-8');
      return JSON.parse(raw);
    }
    // Write initial
    fs.writeFileSync(TRANSACTIONS_FILE, JSON.stringify(INITIAL_TRANSACTIONS, null, 2), 'utf-8');
    return INITIAL_TRANSACTIONS;
  } catch (err) {
    console.warn('Error reading financial transactions, using defaults:', err);
    return INITIAL_TRANSACTIONS;
  }
}

export function readBudgetVouchers(): BudgetRequisition[] {
  ensureDataDir();
  try {
    if (fs.existsSync(VOUCHERS_FILE)) {
      const raw = fs.readFileSync(VOUCHERS_FILE, 'utf-8');
      return JSON.parse(raw);
    }
    fs.writeFileSync(VOUCHERS_FILE, JSON.stringify(INITIAL_VOUCHERS, null, 2), 'utf-8');
    return INITIAL_VOUCHERS;
  } catch (err) {
    console.warn('Error reading budget vouchers, using defaults:', err);
    return INITIAL_VOUCHERS;
  }
}

/**
 * Builds an aggregated financial overview.
 * If isAuthorized is false, all monetary figures are completely masked.
 */
export function buildFinancialOverview(isAuthorized: boolean) {
  const transactions = readFinancialTransactions();
  const vouchers = readBudgetVouchers();
  const studentState = readStudentState();

  // Aggregate student fee compliance metrics from persistent student store
  let totalBilled = 0;
  let totalPaid = 0;
  let totalBalance = 0;
  let clearedCount = 0;
  let arrearsCount = 0;
  let blockedCount = 0;

  for (const s of studentState.students) {
    const inv = typeof s.invoiceAmount === 'number' ? s.invoiceAmount : (typeof s.tuitionPaid === 'number' && typeof s.tuitionBalance === 'number' ? s.tuitionPaid + s.tuitionBalance : 0);
    const paid = typeof s.amountPaid === 'number' ? s.amountPaid : (typeof s.tuitionPaid === 'number' ? s.tuitionPaid : 0);
    const bal = typeof s.balance === 'number' ? s.balance : (typeof s.tuitionBalance === 'number' ? s.tuitionBalance : Math.max(0, inv - paid));

    totalBilled += inv;
    totalPaid += paid;
    totalBalance += bal;

    const clearance = s.financialClearance || (bal <= 0 ? 'Cleared' : bal > 100000 ? 'Blocked' : 'Arrears');
    if (clearance === 'Cleared') clearedCount++;
    else if (clearance === 'Blocked') blockedCount++;
    else arrearsCount++;
  }

  const overallCollectionPct = totalBilled > 0 ? Number(((totalPaid / totalBilled) * 100).toFixed(1)) : 0;

  let totalInflow = 0;
  let totalOutflow = 0;
  for (const t of transactions) {
    if (t.type === 'INFLOW') totalInflow += t.amount;
    else if (t.type === 'OUTFLOW') totalOutflow += t.amount;
  }
  const netOperationalBalance = totalInflow - totalOutflow;

  if (!isAuthorized) {
    // Completely mask any sensitive financial details
    return {
      accessStatus: 'RESTRICTED',
      roleNotice: 'Monetary figures masked. User does not possess an authorized executive role (Chairman, Executive Director, Head of School, Admin Officer, Proprietress).',
      feeComplianceMetrics: {
        totalRosteredStudents: studentState.students.length,
        clearanceBreakdown: {
          clearedStudentsCount: clearedCount,
          arrearsStudentsCount: arrearsCount,
          blockedStudentsCount: blockedCount,
        },
        financialFigures: '[MASKED - EXECUTIVE CLEARANCE REQUIRED]',
        totalBilledTuition: '[MASKED]',
        totalTuitionCollected: '[MASKED]',
        outstandingArrears: '[MASKED]',
        collectionRate: '[MASKED]',
      },
      institutionalTransactions: transactions.map((t) => ({
        id: t.id,
        date: t.date,
        category: t.category,
        description: t.description,
        type: t.type,
        status: t.status,
        authorizedBy: t.authorizedBy,
        amount: '[MASKED - CONFIDENTIAL]',
      })),
      budgetRequisitions: vouchers.map((v) => ({
        id: v.id,
        code: v.code,
        item: v.item,
        department: v.department,
        urgency: v.urgency,
        category: v.category,
        status: v.status,
        amount: '[MASKED - CONFIDENTIAL]',
      })),
    };
  }

  // Fully authorized executive view
  return {
    accessStatus: 'AUTHORIZED_EXECUTIVE',
    feeComplianceMetrics: {
      totalRosteredStudents: studentState.students.length,
      totalBilledTuitionNaira: totalBilled,
      totalTuitionCollectedNaira: totalPaid,
      outstandingArrearsNaira: totalBalance,
      collectionPercentage: overallCollectionPct,
      clearanceBreakdown: {
        clearedStudentsCount: clearedCount,
        arrearsStudentsCount: arrearsCount,
        blockedStudentsCount: blockedCount,
      },
    },
    institutionalLedger: {
      totalInflowNaira: totalInflow,
      totalOutflowNaira: totalOutflow,
      netOperationalBalanceNaira: netOperationalBalance,
      transactionCount: transactions.length,
      transactions: transactions,
    },
    budgetRequisitions: {
      totalRequisitionsCount: vouchers.length,
      requisitions: vouchers,
    },
  };
}
