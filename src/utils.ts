import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import type { AppLanguage, AppState, PaymentMethod, RecurringFrequency } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function localizeDigits(value: string | number, useBn: boolean): string {
  return useBn ? toBnDigits(value) : String(value);
}

/**
 * Returns local calendar date as YYYY-MM-DD (prevents UTC+6 midnight off-by-one bugs).
 */
export function getLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(date: Date | string = new Date()): string {
  if (typeof date === 'string') {
    const match = /^(\d{4}-\d{2})/.exec(date);
    if (match) return match[1];
    return getMonthKey(new Date(date));
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function parseLocalDate(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m - 1) + delta, 1);
  return getMonthKey(d);
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function advanceRecurringDate(dateStr: string, frequency: RecurringFrequency): string {
  const d = parseLocalDate(dateStr);
  switch (frequency) {
    case 'daily':
      d.setDate(d.getDate() + 1);
      break;
    case 'weekly':
      d.setDate(d.getDate() + 7);
      break;
    case 'monthly': {
      const targetDay = d.getDate();
      d.setDate(1);
      d.setMonth(d.getMonth() + 1);
      const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(targetDay, maxDay));
      break;
    }
    case 'yearly': {
      const targetMonth = d.getMonth();
      const targetDay = d.getDate();
      d.setFullYear(d.getFullYear() + 1, targetMonth, 1);
      const maxDay = new Date(d.getFullYear(), targetMonth + 1, 0).getDate();
      d.setDate(Math.min(targetDay, maxDay));
      break;
    }
  }
  return getLocalDateStr(d);
}

const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTHS_SHORT_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTHS_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];

export function formatMonthYear(monthKey: string, language: AppLanguage = 'en', bnNumerals = false): string {
  const [y, m] = monthKey.split('-').map(Number);
  const name = language === 'bn' ? MONTHS_BN[m - 1] : MONTHS_EN[m - 1];
  const yearStr = localizeDigits(y, bnNumerals);
  return `${name} ${yearStr}`;
}

export function formatShortMonth(monthKey: string, language: AppLanguage = 'en'): string {
  const [, m] = monthKey.split('-').map(Number);
  if (language === 'bn') {
    return MONTHS_BN[m - 1].slice(0, 4);
  }
  return MONTHS_SHORT_EN[m - 1];
}

export function formatDateHeading(
  dateStr: string,
  language: AppLanguage = 'en',
  bnNumerals = false
): string {
  const today = getLocalDateStr();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateStr(yesterdayDate);

  if (dateStr === today) return language === 'bn' ? 'আজ' : 'Today';
  if (dateStr === yesterday) return language === 'bn' ? 'গতকাল' : 'Yesterday';

  const d = parseLocalDate(dateStr);
  const day = localizeDigits(d.getDate(), bnNumerals);
  const year = localizeDigits(d.getFullYear(), bnNumerals);
  if (language === 'bn') {
    return `${day} ${MONTHS_BN[d.getMonth()]}, ${year}`;
  }
  return `${d.getDate()} ${MONTHS_SHORT_EN[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatCurrency(
  amount: number,
  options?: { bnNumerals?: boolean; compact?: boolean; signed?: boolean }
): string {
  const bnNumerals = options?.bnNumerals ?? false;
  const compact = options?.compact ?? false;
  const signed = options?.signed ?? false;
  const safe = Number.isFinite(amount) ? amount : 0;
  const isNeg = safe < 0;
  const abs = Math.abs(safe);

  let numStr: string;
  if (compact && abs >= 100000) {
    numStr = `${(abs / 100000).toFixed(abs >= 1000000 ? 1 : 2).replace(/\.00?$/, '')}L`;
  } else if (compact && abs >= 1000) {
    numStr = `${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1).replace(/\.0$/, '')}k`;
  } else {
    const hasFraction = Math.abs(abs - Math.round(abs)) > 0.001;
    numStr = abs.toLocaleString('en-IN', {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    });
  }

  const finalNum = localizeDigits(numStr, bnNumerals);
  const sign = isNeg ? '-' : signed && safe > 0 ? '+' : '';
  return `${sign}৳${finalNum}`;
}

export function getPaymentMethodColor(method?: PaymentMethod): string {
  switch (method) {
    case 'bkash':
      return '#E2136E';
    case 'nagad':
      return '#F97316';
    case 'bank':
      return '#3B82F6';
    case 'card':
      return '#8B5CF6';
    case 'cash':
      return '#10B981';
    default:
      return '#64748B';
  }
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCsv(state: AppState): string {
  const header = ['Date', 'Type', 'Category', 'Category (BN)', 'Amount (BDT)', 'Payment Method', 'Note', 'Recurring'];
  const catMap = new Map(state.categories.map((c) => [c.id, c]));
  const rows = [...state.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .map((tx) => {
      const cat = catMap.get(tx.categoryId);
      return [
        tx.date,
        tx.type,
        cat?.name ?? 'Other',
        cat?.nameBn ?? '',
        tx.amount.toFixed(2),
        tx.paymentMethod ?? 'cash',
        tx.note ?? '',
        tx.recurringRuleId ? 'Yes' : 'No',
      ].map(escapeCsvCell).join(',');
    });
  // Prefix UTF-8 BOM so Microsoft Excel / Sheets properly render Bengali text
  return '\uFEFF' + [header.join(','), ...rows].join('\n');
}

export async function saveAndShareTextFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<'shared' | 'downloaded'> {
  if (Capacitor.isNativePlatform()) {
    const result = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: filename,
      url: result.uri,
      dialogTitle: `Share ${filename}`,
    });
    return 'shared';
  }

  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'downloaded';
}

export function validateBackupPayload(raw: unknown): { ok: true; data: Partial<AppState> } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid JSON file.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.transactions) && !Array.isArray(obj.categories)) {
    return { ok: false, error: 'Backup file is missing transactions or categories.' };
  }
  if (obj.transactions !== undefined && !Array.isArray(obj.transactions)) {
    return { ok: false, error: 'Transactions field must be an array.' };
  }
  if (obj.categories !== undefined && !Array.isArray(obj.categories)) {
    return { ok: false, error: 'Categories field must be an array.' };
  }
  return { ok: true, data: obj as Partial<AppState> };
}

export async function lightHaptic(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Ignore on devices without vibrator support
  }
}

export async function mediumHaptic(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Medium });
  } catch {
    // Ignore
  }
}
