import { useSyncExternalStore } from 'react';
import type {
  AppSettings,
  AppState,
  Budget,
  Category,
  RecurringRule,
  Transaction,
} from './types';
import { advanceRecurringDate, generateId, getLocalDateStr } from './utils';

const STORAGE_KEY = 'hisab_nikash_v2_data';
const LEGACY_KEYS = ['hishabnikash_data_v1'];

export const DEFAULT_CATEGORIES: Category[] = [
  // Expenses
  { id: 'exp_food', name: 'Food & Dining', nameBn: 'খাবার', icon: 'UtensilsCrossed', color: '#F97316', type: 'expense' },
  { id: 'exp_grocery', name: 'Groceries', nameBn: 'বাজার', icon: 'ShoppingCart', color: '#14B8A6', type: 'expense' },
  { id: 'exp_transport', name: 'Transport', nameBn: 'যাতায়াত', icon: 'Car', color: '#F43F5E', type: 'expense' },
  { id: 'exp_rent', name: 'Rent & Housing', nameBn: 'বাসা ভাড়া', icon: 'Home', color: '#8B5CF6', type: 'expense' },
  { id: 'exp_bills', name: 'Bills & Utilities', nameBn: 'বিল', icon: 'Zap', color: '#F59E0B', type: 'expense' },
  { id: 'exp_recharge', name: 'Mobile & Net', nameBn: 'রিচার্জ ও নেট', icon: 'Smartphone', color: '#06B6D4', type: 'expense' },
  { id: 'exp_health', name: 'Health', nameBn: 'চিকিৎসা', icon: 'Pill', color: '#EF4444', type: 'expense' },
  { id: 'exp_education', name: 'Education', nameBn: 'পড়াশোনা', icon: 'GraduationCap', color: '#6366F1', type: 'expense' },
  { id: 'exp_shopping', name: 'Shopping', nameBn: 'কেনাকাটা', icon: 'ShoppingBag', color: '#EC4899', type: 'expense' },
  { id: 'exp_fun', name: 'Entertainment', nameBn: 'বিনোদন', icon: 'Coffee', color: '#A855F7', type: 'expense' },
  { id: 'exp_other', name: 'Other', nameBn: 'অন্যান্য', icon: 'MoreHorizontal', color: '#64748B', type: 'both' },
  // Income
  { id: 'inc_salary', name: 'Salary', nameBn: 'বেতন', icon: 'Briefcase', color: '#10B981', type: 'income' },
  { id: 'inc_freelance', name: 'Freelancing', nameBn: 'ফ্রিল্যান্সিং', icon: 'Laptop', color: '#0EA5E9', type: 'income' },
  { id: 'inc_tutor', name: 'Tutoring', nameBn: 'টিউশন', icon: 'BookOpen', color: '#3B82F6', type: 'income' },
  { id: 'inc_business', name: 'Business', nameBn: 'ব্যবসা', icon: 'TrendingUp', color: '#22C55E', type: 'income' },
  { id: 'inc_gift', name: 'Gift / Bonus', nameBn: 'উপহার / বোনাস', icon: 'Gift', color: '#EAB308', type: 'income' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'en',
  bnNumerals: false,
  overallBudget: 0,
  budgetAlertThreshold: 80,
  defaultPaymentMethod: 'cash',
};

function createInitialState(): AppState {
  return {
    version: 2,
    transactions: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    budgets: [],
    recurringRules: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function normalizeDate(raw: unknown): string {
  if (typeof raw === 'string') {
    const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
    if (isoMatch) return isoMatch[1];
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return getLocalDateStr(parsed);
  }
  return getLocalDateStr();
}

function sanitizeState(raw: Partial<AppState> | null | undefined): AppState {
  const fallback = createInitialState();
  if (!raw || typeof raw !== 'object') return fallback;

  const categories: Category[] = Array.isArray(raw.categories) && raw.categories.length > 0
    ? raw.categories
        .filter((c): c is Category => Boolean(c && typeof c.id === 'string' && typeof c.name === 'string'))
        .map((c) => ({
          id: c.id,
          name: c.name,
          nameBn: typeof c.nameBn === 'string' ? c.nameBn : undefined,
          icon: typeof c.icon === 'string' ? c.icon : 'MoreHorizontal',
          color: typeof c.color === 'string' ? c.color : '#64748B',
          type: c.type === 'income' || c.type === 'expense' || c.type === 'both' ? c.type : 'both',
        }))
    : fallback.categories;

  const catIds = new Set(categories.map((c) => c.id));
  const fallbackCatId = categories.find((c) => c.id === 'exp_other')?.id ?? categories[0].id;

  const transactions: Transaction[] = Array.isArray(raw.transactions)
    ? raw.transactions
        .filter((t): t is Transaction => Boolean(t && typeof t.amount === 'number' && Number.isFinite(t.amount) && t.amount > 0))
        .map((t) => ({
          id: typeof t.id === 'string' && t.id ? t.id : generateId(),
          amount: Number(t.amount),
          type: t.type === 'income' ? 'income' : 'expense',
          categoryId: catIds.has(t.categoryId) ? t.categoryId : fallbackCatId,
          date: normalizeDate(t.date),
          createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
          note: typeof t.note === 'string' && t.note.trim() ? t.note.trim() : undefined,
          paymentMethod: t.paymentMethod ?? 'cash',
          recurringRuleId: typeof t.recurringRuleId === 'string' ? t.recurringRuleId : undefined,
        }))
    : [];

  const budgets: Budget[] = Array.isArray(raw.budgets)
    ? raw.budgets
        .filter((b): b is Budget => Boolean(b && catIds.has(b.categoryId) && typeof b.amount === 'number' && b.amount >= 0))
        .map((b) => ({ categoryId: b.categoryId, amount: Number(b.amount) }))
    : [];

  const recurringRules: RecurringRule[] = Array.isArray(raw.recurringRules)
    ? raw.recurringRules
        .filter((r): r is RecurringRule => Boolean(r && typeof r.id === 'string' && r.amount > 0))
        .map((r) => ({
          id: r.id,
          amount: Number(r.amount),
          type: r.type === 'income' ? 'income' : 'expense',
          categoryId: catIds.has(r.categoryId) ? r.categoryId : fallbackCatId,
          note: typeof r.note === 'string' && r.note.trim() ? r.note.trim() : undefined,
          paymentMethod: r.paymentMethod ?? 'cash',
          frequency: ['daily', 'weekly', 'monthly', 'yearly'].includes(r.frequency) ? r.frequency : 'monthly',
          startDate: normalizeDate(r.startDate),
          nextDueDate: normalizeDate(r.nextDueDate),
          active: r.active !== false,
          createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
        }))
    : [];

  const settings: AppSettings = {
    theme: raw.settings?.theme === 'light' ? 'light' : 'dark',
    language: raw.settings?.language === 'bn' ? 'bn' : 'en',
    bnNumerals: Boolean(raw.settings?.bnNumerals),
    overallBudget: typeof raw.settings?.overallBudget === 'number' && raw.settings.overallBudget >= 0
      ? raw.settings.overallBudget
      : 0,
    budgetAlertThreshold:
      typeof raw.settings?.budgetAlertThreshold === 'number'
        ? Math.min(100, Math.max(50, raw.settings.budgetAlertThreshold))
        : 80,
    defaultPaymentMethod: raw.settings?.defaultPaymentMethod ?? 'cash',
  };

  return {
    version: 2,
    transactions,
    categories,
    budgets,
    recurringRules,
    settings,
  };
}

function processDueRecurring(state: AppState): { state: AppState; added: number } {
  const today = getLocalDateStr();
  let added = 0;
  const newTx: Transaction[] = [];
  const nextRules = state.recurringRules.map((rule) => {
    if (!rule.active) return rule;
    let due = rule.nextDueDate;
    let guard = 0;
    while (due <= today && guard < 12) {
      const alreadyExists = state.transactions.some(
        (t) => t.recurringRuleId === rule.id && t.date === due
      );
      if (!alreadyExists) {
        newTx.push({
          id: generateId(),
          amount: rule.amount,
          type: rule.type,
          categoryId: rule.categoryId,
          date: due,
          createdAt: new Date().toISOString(),
          note: rule.note,
          paymentMethod: rule.paymentMethod ?? 'cash',
          recurringRuleId: rule.id,
        });
        added++;
      }
      due = advanceRecurringDate(due, rule.frequency);
      guard++;
    }
    return due !== rule.nextDueDate ? { ...rule, nextDueDate: due } : rule;
  });

  if (added === 0 && nextRules.every((r, i) => r === state.recurringRules[i])) {
    return { state, added: 0 };
  }

  return {
    state: {
      ...state,
      transactions: [...newTx, ...state.transactions],
      recurringRules: nextRules,
    },
    added,
  };
}

function loadInitialState(): AppState {
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing) {
      const parsed = JSON.parse(existing) as Partial<AppState>;
      return processDueRecurring(sanitizeState(parsed)).state;
    }
    for (const legacyKey of LEGACY_KEYS) {
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw) as Partial<AppState>;
        const migrated = sanitizeState(legacyParsed);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch (err) {
    console.warn('Could not load saved state:', err);
  }
  return createInitialState();
}

let currentState: AppState = loadInitialState();
const listeners = new Set<() => void>();

function persistAndEmit() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
  } catch (err) {
    console.warn('Could not persist state:', err);
  }
  for (const listener of listeners) listener();
}

function patchState(patch: Partial<AppState>) {
  currentState = { ...currentState, ...patch };
  persistAndEmit();
}

export const store = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot(): AppState {
    return currentState;
  },

  addTransaction(tx: Omit<Transaction, 'id' | 'createdAt'>): Transaction {
    const created: Transaction = {
      ...tx,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    patchState({ transactions: [created, ...currentState.transactions] });
    return created;
  },

  restoreTransaction(tx: Transaction) {
    if (currentState.transactions.some((t) => t.id === tx.id)) return;
    patchState({ transactions: [tx, ...currentState.transactions] });
  },

  updateTransaction(id: string, patch: Partial<Omit<Transaction, 'id'>>) {
    patchState({
      transactions: currentState.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  },

  deleteTransaction(id: string): Transaction | undefined {
    const target = currentState.transactions.find((t) => t.id === id);
    if (!target) return undefined;
    patchState({ transactions: currentState.transactions.filter((t) => t.id !== id) });
    return target;
  },

  addRecurringRule(rule: Omit<RecurringRule, 'id' | 'createdAt' | 'nextDueDate'>, createFirstNow = false) {
    const id = generateId();
    const today = getLocalDateStr();
    let nextDue = rule.startDate;
    if (createFirstNow && rule.startDate <= today) {
      this.addTransaction({
        amount: rule.amount,
        type: rule.type,
        categoryId: rule.categoryId,
        date: rule.startDate,
        note: rule.note,
        paymentMethod: rule.paymentMethod,
        recurringRuleId: id,
      });
      nextDue = advanceRecurringDate(rule.startDate, rule.frequency);
    }
    const created: RecurringRule = {
      ...rule,
      id,
      nextDueDate: nextDue,
      createdAt: new Date().toISOString(),
    };
    patchState({ recurringRules: [created, ...currentState.recurringRules] });
  },

  updateRecurringRule(id: string, patch: Partial<Omit<RecurringRule, 'id'>>) {
    patchState({
      recurringRules: currentState.recurringRules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  },

  deleteRecurringRule(id: string) {
    patchState({
      recurringRules: currentState.recurringRules.filter((r) => r.id !== id),
    });
  },

  setBudget(categoryId: string, amount: number) {
    const clean = Math.max(0, Number.isFinite(amount) ? amount : 0);
    const exists = currentState.budgets.find((b) => b.categoryId === categoryId);
    if (clean === 0) {
      patchState({ budgets: currentState.budgets.filter((b) => b.categoryId !== categoryId) });
      return;
    }
    if (exists) {
      patchState({
        budgets: currentState.budgets.map((b) =>
          b.categoryId === categoryId ? { ...b, amount: clean } : b
        ),
      });
    } else {
      patchState({ budgets: [...currentState.budgets, { categoryId, amount: clean }] });
    }
  },

  addCategory(cat: Omit<Category, 'id'>) {
    patchState({ categories: [...currentState.categories, { ...cat, id: generateId() }] });
  },

  updateCategory(id: string, patch: Partial<Omit<Category, 'id'>>) {
    patchState({
      categories: currentState.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  },

  deleteCategory(id: string): boolean {
    if (currentState.categories.length <= 1) return false;
    const remaining = currentState.categories.filter((c) => c.id !== id);
    const fallbackId = remaining.find((c) => c.id === 'exp_other')?.id ?? remaining[0].id;
    patchState({
      categories: remaining,
      budgets: currentState.budgets.filter((b) => b.categoryId !== id),
      transactions: currentState.transactions.map((t) =>
        t.categoryId === id ? { ...t, categoryId: fallbackId } : t
      ),
      recurringRules: currentState.recurringRules.map((r) =>
        r.categoryId === id ? { ...r, categoryId: fallbackId } : r
      ),
    });
    return true;
  },

  updateSettings(patch: Partial<AppSettings>) {
    patchState({ settings: { ...currentState.settings, ...patch } });
  },

  importBackup(raw: Partial<AppState>, mode: 'replace' | 'merge') {
    const incoming = sanitizeState(raw);
    if (mode === 'replace') {
      currentState = processDueRecurring(incoming).state;
      persistAndEmit();
      return;
    }

    const catMap = new Map(currentState.categories.map((c) => [c.id, c]));
    for (const c of incoming.categories) {
      if (!catMap.has(c.id)) catMap.set(c.id, c);
    }

    const txIds = new Set(currentState.transactions.map((t) => t.id));
    const mergedTx = [
      ...currentState.transactions,
      ...incoming.transactions.filter((t) => !txIds.has(t.id)),
    ].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

    const budgetMap = new Map(currentState.budgets.map((b) => [b.categoryId, b]));
    for (const b of incoming.budgets) {
      if (!budgetMap.has(b.categoryId)) budgetMap.set(b.categoryId, b);
    }

    const ruleIds = new Set(currentState.recurringRules.map((r) => r.id));
    const mergedRules = [
      ...currentState.recurringRules,
      ...incoming.recurringRules.filter((r) => !ruleIds.has(r.id)),
    ];

    currentState = {
      ...currentState,
      categories: Array.from(catMap.values()),
      transactions: mergedTx,
      budgets: Array.from(budgetMap.values()),
      recurringRules: mergedRules,
    };
    persistAndEmit();
  },

  clearAllData() {
    const keepSettings = currentState.settings;
    currentState = {
      ...createInitialState(),
      settings: {
        ...keepSettings,
        overallBudget: 0,
      },
    };
    persistAndEmit();
  },
};

export function useAppStore() {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return {
    ...state,
    addTransaction: store.addTransaction.bind(store),
    restoreTransaction: store.restoreTransaction.bind(store),
    updateTransaction: store.updateTransaction.bind(store),
    deleteTransaction: store.deleteTransaction.bind(store),
    addRecurringRule: store.addRecurringRule.bind(store),
    updateRecurringRule: store.updateRecurringRule.bind(store),
    deleteRecurringRule: store.deleteRecurringRule.bind(store),
    setBudget: store.setBudget.bind(store),
    addCategory: store.addCategory.bind(store),
    updateCategory: store.updateCategory.bind(store),
    deleteCategory: store.deleteCategory.bind(store),
    updateSettings: store.updateSettings.bind(store),
    importBackup: store.importBackup.bind(store),
    clearAllData: store.clearAllData.bind(store),
  };
}
