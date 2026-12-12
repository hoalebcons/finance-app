import type { SQLiteDatabase } from 'expo-sqlite';
import { CATEGORIES, Category } from '../constants/categories';
import { DEFAULT_STANDARD_DAILY_SPENDING } from '../constants/theme';
import type { TransactionRecord } from '../utils/finance';

export const DATABASE_NAME = 'money.db';

const SETTING_CURRENT_BALANCE = 'current_balance';
const SETTING_STANDARD_DAILY_SPENDING = 'standard_daily_spending';

export interface AppPersistedState {
  transactions: TransactionRecord[];
  currentBalance: number;
  standardDailySpending: number;
  budgets: Partial<Record<Category, number | null>>;
}

interface TransactionRow {
  id: number;
  transaction_date: string;
  name: string;
  category: string;
  amount: number;
  created_at: string;
}

interface SettingRow {
  key: string;
  value: number;
}

interface BudgetRow {
  category: string;
  monthly_budget: number | null;
}

function isValidCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_date TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      amount INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_date_id
      ON transactions (transaction_date DESC, id DESC);

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS category_budgets (
      category TEXT PRIMARY KEY NOT NULL,
      monthly_budget INTEGER
    );
  `);

  await db.runAsync(
    'INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)',
    SETTING_CURRENT_BALANCE,
    0
  );
  await db.runAsync(
    'INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)',
    SETTING_STANDARD_DAILY_SPENDING,
    DEFAULT_STANDARD_DAILY_SPENDING
  );
}

export async function loadAppState(
  db: SQLiteDatabase
): Promise<AppPersistedState> {
  const [txRows, settingRows, budgetRows] = await Promise.all([
    db.getAllAsync<TransactionRow>(
      `SELECT id, transaction_date, name, category, amount, created_at
       FROM transactions
       ORDER BY transaction_date DESC, id DESC`
    ),
    db.getAllAsync<SettingRow>('SELECT key, value FROM app_settings'),
    db.getAllAsync<BudgetRow>(
      'SELECT category, monthly_budget FROM category_budgets'
    ),
  ]);

  let currentBalance = 0;
  let standardDailySpending = DEFAULT_STANDARD_DAILY_SPENDING;

  for (const row of settingRows) {
    if (row.key === SETTING_CURRENT_BALANCE) {
      currentBalance = row.value;
    } else if (
      row.key === SETTING_STANDARD_DAILY_SPENDING &&
      row.value > 0
    ) {
      standardDailySpending = row.value;
    }
  }

  const budgets: Partial<Record<Category, number | null>> = {};
  for (const row of budgetRows) {
    if (isValidCategory(row.category)) {
      budgets[row.category] = row.monthly_budget;
    }
  }

  const transactions: TransactionRecord[] = txRows
    .filter((row) => isValidCategory(row.category))
    .map((row) => ({
      id: row.id,
      transactionDate: row.transaction_date,
      name: row.name,
      category: row.category as Category,
      amount: row.amount,
      createdAt: row.created_at,
    }));

  return {
    transactions,
    currentBalance,
    standardDailySpending,
    budgets,
  };
}

export async function addTransactionAndDeductBalance(
  db: SQLiteDatabase,
  input: {
    transactionDate: string;
    name: string;
    category: Category;
    amount: number;
  }
): Promise<void> {
  const cleanName = input.name.trim();
  const cleanAmount = Math.round(input.amount);
  const createdAt = new Date().toISOString();

  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      `INSERT INTO transactions (transaction_date, name, category, amount, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      input.transactionDate,
      cleanName,
      input.category,
      cleanAmount,
      createdAt
    );

    const balanceRow = await tx.getFirstAsync<SettingRow>(
      'SELECT key, value FROM app_settings WHERE key = ?',
      SETTING_CURRENT_BALANCE
    );
    const prevBalance = balanceRow ? balanceRow.value : 0;
    const nextBalance = prevBalance - cleanAmount;

    await tx.runAsync(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      SETTING_CURRENT_BALANCE,
      nextBalance
    );
  });
}


export interface UpdateTransactionInput {
  id: number;
  transactionDate: string;
  name: string;
  category: Category;
  amount: number;
}

/**
 * Updates a transaction and adjusts the current balance only by the amount
 * difference. Other balance adjustments made by the user are preserved.
 */
export async function updateTransactionAndAdjustBalance(
  db: SQLiteDatabase,
  input: UpdateTransactionInput
): Promise<void> {
  const cleanName = input.name.trim();
  const cleanAmount = Math.round(input.amount);

  if (!cleanName) {
    throw new Error('Transaction name is required.');
  }
  if (!Number.isFinite(input.amount) || cleanAmount <= 0) {
    throw new Error('Transaction amount must be greater than zero.');
  }

  await db.withExclusiveTransactionAsync(async (tx) => {
    const existing = await tx.getFirstAsync<{ amount: number }>(
      'SELECT amount FROM transactions WHERE id = ?',
      input.id
    );

    if (!existing) {
      throw new Error('Transaction not found.');
    }

    const balanceRow = await tx.getFirstAsync<SettingRow>(
      'SELECT key, value FROM app_settings WHERE key = ?',
      SETTING_CURRENT_BALANCE
    );
    const previousBalance = balanceRow ? balanceRow.value : 0;
    const nextBalance = previousBalance + existing.amount - cleanAmount;

    await tx.runAsync(
      `UPDATE transactions
       SET transaction_date = ?, name = ?, category = ?, amount = ?
       WHERE id = ?`,
      input.transactionDate,
      cleanName,
      input.category,
      cleanAmount,
      input.id
    );

    await tx.runAsync(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      SETTING_CURRENT_BALANCE,
      nextBalance
    );
  });
}

/**
 * Deletes one transaction and refunds its amount to the current balance.
 */
export async function deleteTransactionAndRefundBalance(
  db: SQLiteDatabase,
  transactionId: number
): Promise<void> {
  await db.withExclusiveTransactionAsync(async (tx) => {
    const existing = await tx.getFirstAsync<{ amount: number }>(
      'SELECT amount FROM transactions WHERE id = ?',
      transactionId
    );

    if (!existing) {
      return;
    }

    const balanceRow = await tx.getFirstAsync<SettingRow>(
      'SELECT key, value FROM app_settings WHERE key = ?',
      SETTING_CURRENT_BALANCE
    );
    const previousBalance = balanceRow ? balanceRow.value : 0;
    const nextBalance = previousBalance + existing.amount;

    await tx.runAsync('DELETE FROM transactions WHERE id = ?', transactionId);
    await tx.runAsync(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      SETTING_CURRENT_BALANCE,
      nextBalance
    );
  });
}

export async function setCurrentBalance(
  db: SQLiteDatabase,
  newBalance: number
): Promise<void> {
  const cleanBalance = Math.round(newBalance);
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    SETTING_CURRENT_BALANCE,
    cleanBalance
  );
}

export async function setStandardDailySpending(
  db: SQLiteDatabase,
  amount: number
): Promise<void> {
  const cleanAmount = Math.max(1, Math.round(amount));
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    SETTING_STANDARD_DAILY_SPENDING,
    cleanAmount
  );
}

export async function setCategoryBudget(
  db: SQLiteDatabase,
  category: Category,
  monthlyBudget: number | null
): Promise<void> {
  if (monthlyBudget === null || monthlyBudget <= 0) {
    await db.runAsync(
      'DELETE FROM category_budgets WHERE category = ?',
      category
    );
    return;
  }

  const cleanBudget = Math.round(monthlyBudget);
  await db.runAsync(
    `INSERT INTO category_budgets (category, monthly_budget) VALUES (?, ?)
     ON CONFLICT(category) DO UPDATE SET monthly_budget = excluded.monthly_budget`,
    category,
    cleanBudget
  );
}

export async function deleteAllTransactions(
  db: SQLiteDatabase
): Promise<void> {
  await db.runAsync('DELETE FROM transactions');
}
