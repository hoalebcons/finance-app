import { CATEGORIES, Category } from '../constants/categories';

export type HealthLabel =
  | 'Very Bad'
  | 'Bad'
  | 'Moderate'
  | 'Good'
  | 'Very Good';

export interface HealthStatus {
  label: HealthLabel;
  ratio: number;
  color: string;
  badgeBg: string;
  badgeText: string;
  levelIndex: 0 | 1 | 2 | 3 | 4;
}

export interface TransactionRecord {
  id: number;
  transactionDate: string; // YYYY-MM-DD
  name: string;
  category: Category;
  amount: number;
  createdAt: string;
}

export interface CategoryMetrics {
  category: Category;
  monthlyBudget: number | null;
  actualSpending: number;
  transactionCount: number;
  remainingBudget: number | null;
  remainingPerDay: number | null;
  aov: number;
  exceededAmount: number;
  progressRatio: number; // capped at 1 for visual bar
}

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIsoDate(referenceDate: Date = new Date()): string {
  return formatIsoDate(referenceDate);
}

export function getCurrentYearMonth(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Counts remaining spending days until the 1st day of next month.
 * Includes today and excludes the 1st day of next month.
 */
export function getRemainingDaysInMonth(referenceDate: Date = new Date()): number {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const day = referenceDate.getDate();

  const todayUtc = Date.UTC(year, month, day);
  const nextMonthFirstUtc = Date.UTC(year, month + 1, 1);
  const diffDays = Math.round((nextMonthFirstUtc - todayUtc) / 86_400_000);
  return Math.max(1, diffDays);
}

export function getFirstDayOfNextMonthIso(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const nextMonthFirst = new Date(year, month + 1, 1);
  return formatIsoDate(nextMonthFirst);
}

export function formatVnd(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const absStr = Math.abs(rounded).toString();
  const grouped = absStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${grouped} ₫`;
}

export function formatIntegerSeparators(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const absStr = Math.abs(rounded).toString();
  return `${sign}${absStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export function calculateRemainingPerDay(
  currentBalance: number,
  remainingDays: number
): number {
  const safeDays = Math.max(1, remainingDays);
  return currentBalance / safeDays;
}

export function calculateHealthRatio(
  remainingPerDay: number,
  standardDailySpending: number
): number {
  if (standardDailySpending <= 0) {
    return 0;
  }
  return remainingPerDay / standardDailySpending;
}

export function getHealthStatus(ratio: number): HealthStatus {
  if (ratio < 0.5) {
    return {
      label: 'Very Bad',
      ratio,
      color: '#DC2626',
      badgeBg: '#FEE2E2',
      badgeText: '#991B1B',
      levelIndex: 0,
    };
  }
  if (ratio < 0.75) {
    return {
      label: 'Bad',
      ratio,
      color: '#EA580C',
      badgeBg: '#FFEDD5',
      badgeText: '#9A3412',
      levelIndex: 1,
    };
  }
  if (ratio < 0.9) {
    return {
      label: 'Moderate',
      ratio,
      color: '#CA8A04',
      badgeBg: '#FEF9C3',
      badgeText: '#854D0E',
      levelIndex: 2,
    };
  }
  if (ratio < 1.0) {
    return {
      label: 'Good',
      ratio,
      color: '#65A30D',
      badgeBg: '#ECFCCB',
      badgeText: '#3F6212',
      levelIndex: 3,
    };
  }
  return {
    label: 'Very Good',
    ratio,
    color: '#16A34A',
    badgeBg: '#DCFCE7',
    badgeText: '#14532D',
    levelIndex: 4,
  };
}

export function calculateAllCategoryMetrics(
  transactions: TransactionRecord[],
  budgets: Partial<Record<Category, number | null>>,
  currentYearMonth: string,
  remainingDays: number
): CategoryMetrics[] {
  const safeDays = Math.max(1, remainingDays);

  return CATEGORIES.map((category) => {
    const monthlyTx = transactions.filter(
      (tx) =>
        tx.category === category &&
        tx.transactionDate.startsWith(currentYearMonth)
    );
    const actualSpending = monthlyTx.reduce((sum, tx) => sum + tx.amount, 0);
    const transactionCount = monthlyTx.length;
    const aov = transactionCount > 0 ? actualSpending / transactionCount : 0;

    const rawBudget = budgets[category];
    const monthlyBudget =
      typeof rawBudget === 'number' && rawBudget > 0 ? rawBudget : null;

    if (monthlyBudget === null) {
      return {
        category,
        monthlyBudget: null,
        actualSpending,
        transactionCount,
        remainingBudget: null,
        remainingPerDay: null,
        aov,
        exceededAmount: 0,
        progressRatio: 0,
      };
    }

    const remainingBudget = monthlyBudget - actualSpending;
    const remainingPerDay = remainingBudget / safeDays;
    const exceededAmount =
      actualSpending > monthlyBudget ? actualSpending - monthlyBudget : 0;
    const progressRatio = Math.min(1, actualSpending / monthlyBudget);

    return {
      category,
      monthlyBudget,
      actualSpending,
      transactionCount,
      remainingBudget,
      remainingPerDay,
      aov,
      exceededAmount,
      progressRatio,
    };
  });
}
