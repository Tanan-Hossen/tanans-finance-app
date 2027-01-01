export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'cash' | 'bkash' | 'nagad' | 'bank' | 'card' | 'other';

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type CategoryScope = 'expense' | 'income' | 'both';

export type AppTheme = 'dark' | 'light';

export type AppLanguage = 'en' | 'bn';

export type AppTab = 'home' | 'transactions' | 'budget' | 'reports' | 'settings';

export interface Category {
  id: string;
  name: string;
  nameBn?: string;
  icon: string;
  color: string;
  type: CategoryScope;
}

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  /** Local date string formatted as YYYY-MM-DD (avoids UTC+6 midnight drift) */
  date: string;
  createdAt: string;
  note?: string;
  paymentMethod?: PaymentMethod;
  recurringRuleId?: string;
}

export interface RecurringRule {
  id: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  note?: string;
  paymentMethod?: PaymentMethod;
  frequency: RecurringFrequency;
  startDate: string; // YYYY-MM-DD
  nextDueDate: string; // YYYY-MM-DD
  active: boolean;
  createdAt: string;
}

export interface Budget {
  categoryId: string;
  amount: number;
}

export interface AppSettings {
  theme: AppTheme;
  language: AppLanguage;
  bnNumerals: boolean;
  overallBudget: number;
  budgetAlertThreshold: number; // percentage, e.g. 80
  defaultPaymentMethod: PaymentMethod;
}

export interface AppState {
  version: 2;
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  settings: AppSettings;
}

export interface ToastItem {
  id: string;
  message: string;
  variant: 'info' | 'success' | 'warning' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}
