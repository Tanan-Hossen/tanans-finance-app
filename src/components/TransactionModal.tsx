import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { X, Trash2, Repeat, SlidersHorizontal, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import type {
  AppLanguage,
  PaymentMethod,
  RecurringFrequency,
  Transaction,
  TransactionType,
} from '../types';
import { getCategoryLabel, getT } from '../i18n';
import { cn, getLocalDateStr, localizeDigits, mediumHaptic } from '../utils';
import { CategoryIcon } from './Icon';
import { useAppStore } from '../store';

const QUICK_AMOUNTS = [50, 100, 500, 1000];
const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'bkash', 'nagad', 'bank', 'card', 'other'];
const FREQUENCIES: RecurringFrequency[] = ['daily', 'weekly', 'monthly', 'yearly'];

export function TransactionModal({
  initialTx,
  defaultType = 'expense',
  onClose,
  onOpenManageCategories,
  onDeleteWithUndo,
  onNotify,
  language,
  bnNumerals,
}: {
  initialTx?: Transaction;
  defaultType?: TransactionType;
  onClose: () => void;
  onOpenManageCategories: () => void;
  onDeleteWithUndo?: (tx: Transaction) => void;
  onNotify: (message: string, variant?: 'success' | 'error' | 'info') => void;
  language: AppLanguage;
  bnNumerals: boolean;
}) {
  const t = getT(language);
  const {
    categories,
    settings,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addRecurringRule,
  } = useAppStore();

  const isEditing = Boolean(initialTx);
  const [type, setType] = useState<TransactionType>(initialTx?.type ?? defaultType);
  const [amount, setAmount] = useState<string>(initialTx ? String(initialTx.amount) : '');
  const [date, setDate] = useState<string>(initialTx?.date ?? getLocalDateStr());
  const [note, setNote] = useState<string>(initialTx?.note ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialTx?.paymentMethod ?? settings.defaultPaymentMethod
  );
  const [repeatEnabled, setRepeatEnabled] = useState(false);
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [error, setError] = useState<string>('');

  const filteredCategories = useMemo(() => {
    const matching = categories.filter((c) => c.type === type || c.type === 'both');
    return matching.length > 0 ? matching : categories;
  }, [categories, type]);

  const [categoryId, setCategoryId] = useState<string>(() => {
    if (initialTx && categories.some((c) => c.id === initialTx.categoryId)) {
      return initialTx.categoryId;
    }
    const matching = categories.filter((c) => c.type === (initialTx?.type ?? defaultType) || c.type === 'both');
    return matching[0]?.id ?? categories[0]?.id ?? '';
  });

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const matching = categories.filter((c) => c.type === nextType || c.type === 'both');
    if (matching.length > 0 && !matching.some((c) => c.id === categoryId)) {
      setCategoryId(matching[0].id);
    }
  };

  const handleQuickAddAmount = (delta: number) => {
    const current = Number(amount);
    const base = Number.isFinite(current) && current > 0 ? current : 0;
    setAmount(String(base + delta));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError(t.modal.invalidAmount);
      return;
    }
    const validCategory = categoryId || filteredCategories[0]?.id || categories[0]?.id;
    if (!validCategory) {
      setError(t.modal.selectCategory);
      return;
    }

    const cleanNote = note.trim() || undefined;
    if (isEditing && initialTx) {
      updateTransaction(initialTx.id, {
        amount: Math.round(numeric * 100) / 100,
        type,
        categoryId: validCategory,
        date,
        note: cleanNote,
        paymentMethod,
      });
      void mediumHaptic();
      onNotify(t.modal.updatedToast, 'success');
    } else if (repeatEnabled) {
      addRecurringRule(
        {
          amount: Math.round(numeric * 100) / 100,
          type,
          categoryId: validCategory,
          note: cleanNote,
          paymentMethod,
          frequency,
          startDate: date,
          active: true,
        },
        true
      );
      void mediumHaptic();
      onNotify(t.modal.savedToast, 'success');
    } else {
      addTransaction({
        amount: Math.round(numeric * 100) / 100,
        type,
        categoryId: validCategory,
        date,
        note: cleanNote,
        paymentMethod,
      });
      void mediumHaptic();
      onNotify(t.modal.savedToast, 'success');
    }
    onClose();
  };

  const handleDelete = () => {
    if (!initialTx) return;
    if (onDeleteWithUndo) {
      onDeleteWithUndo(initialTx);
    } else {
      deleteTransaction(initialTx.id);
      onNotify(t.tx.deletedUndo, 'info');
    }
    onClose();
  };

  const today = getLocalDateStr();
  const yesterdayObj = new Date();
  yesterdayObj.setDate(yesterdayObj.getDate() - 1);
  const yesterday = getLocalDateStr(yesterdayObj);

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: '100%', opacity: 0.7 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 30, stiffness: 360 }}
        className="w-full sm:max-w-md glass-sheet text-[var(--text-primary)] rounded-t-[2rem] sm:rounded-[2rem] max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* Drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-[var(--text-muted)]/30" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)] shrink-0">
          <h2 className="text-lg font-bold">{isEditing ? t.modal.editTitle : t.modal.addTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto hide-scrollbar px-5 py-4 space-y-5">
            {/* Expense / Income Segmented Switch */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--bg-elevated)]">
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={cn(
                  'py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-all',
                  type === 'expense'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25'
                    : 'text-[var(--text-muted)]'
                )}
              >
                <ArrowUpRight size={16} />
                {t.tx.expense}
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={cn(
                  'py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-all',
                  type === 'income'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-[var(--text-muted)]'
                )}
              >
                <ArrowDownLeft size={16} />
                {t.tx.income}
              </button>
            </div>

            {/* Amount Hero Input */}
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                {t.modal.amount}
              </label>
              <div
                className={cn(
                  'flex items-center gap-2 rounded-2xl border-2 px-4 py-3 bg-[var(--bg-elevated)]/60 transition-colors',
                  type === 'expense' ? 'focus-within:border-rose-500' : 'focus-within:border-emerald-500',
                  error ? 'border-rose-500' : 'border-transparent'
                )}
              >
                <span
                  className={cn(
                    'text-2xl font-extrabold',
                    type === 'expense' ? 'text-rose-500' : 'text-emerald-500'
                  )}
                >
                  ৳
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0.01"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="0"
                  autoFocus={!isEditing}
                  className="w-full bg-transparent text-3xl font-extrabold tabular-nums focus:outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/40"
                />
              </div>
              {error && <p className="text-xs text-rose-500 mt-1.5 font-medium">{error}</p>}
              <div className="flex gap-2 mt-2.5">
                {QUICK_AMOUNTS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleQuickAddAmount(val)}
                    className="flex-1 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                  >
                    +৳{localizeDigits(val, bnNumerals)}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Grid */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-[var(--text-muted)]">
                  {t.modal.category}
                </label>
                <button
                  type="button"
                  onClick={onOpenManageCategories}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]"
                >
                  <SlidersHorizontal size={12} />
                  {t.modal.manage}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {filteredCategories.map((cat) => {
                  const selected = categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={cn(
                        'flex flex-col items-center gap-1.5 p-2 rounded-2xl border transition-all',
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-elevated)]'
                      )}
                    >
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} size={18} />
                      </div>
                      <span className="text-[10px] font-semibold text-center leading-tight line-clamp-1 w-full">
                        {getCategoryLabel(cat, language)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-2">
                {t.modal.paymentMethod}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_METHODS.map((pm) => {
                  const selected = paymentMethod === pm;
                  return (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors',
                        selected
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : 'bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] border-[var(--border-subtle)]'
                      )}
                    >
                      {t.paymentMethods[pm]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date Picker */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[var(--text-muted)]">
                  {t.modal.date}
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDate(today)}
                    className={cn(
                      'px-2 py-0.5 rounded-lg text-[11px] font-semibold',
                      date === today
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'
                    )}
                  >
                    {t.modal.today}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDate(yesterday)}
                    className={cn(
                      'px-2 py-0.5 rounded-lg text-[11px] font-semibold',
                      date === yesterday
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'
                    )}
                  >
                    {t.modal.yesterday}
                  </button>
                </div>
              </div>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>

            {/* Note */}
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                {t.modal.note}
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.modal.notePlaceholder}
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {/* Recurring option (new entry only) */}
            {!isEditing && (
              <div className="rounded-2xl p-3.5 bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                      <Repeat size={15} />
                    </div>
                    <div>
                      <p className="text-xs font-bold">{t.modal.repeat}</p>
                      <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                        {t.modal.repeatHint}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={repeatEnabled}
                    onClick={() => setRepeatEnabled((prev) => !prev)}
                    className={cn(
                      'w-11 h-6 rounded-full p-0.5 transition-colors shrink-0',
                      repeatEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]/30'
                    )}
                  >
                    <div
                      className={cn(
                        'w-5 h-5 rounded-full bg-white shadow transition-transform',
                        repeatEnabled && 'translate-x-5'
                      )}
                    />
                  </button>
                </div>

                {repeatEnabled && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {FREQUENCIES.map((freq) => (
                      <button
                        key={freq}
                        type="button"
                        onClick={() => setFrequency(freq)}
                        className={cn(
                          'py-1.5 rounded-xl text-[11px] font-semibold border transition-colors',
                          frequency === freq
                            ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        )}
                      >
                        {t.frequencies[freq]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="px-5 pt-3 pb-safe border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex gap-2.5 shrink-0">
            {isEditing && (
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-3.5 rounded-2xl bg-rose-500/12 text-rose-500 font-semibold text-sm flex items-center justify-center gap-1.5"
              >
                <Trash2 size={17} />
              </button>
            )}
            <button
              type="submit"
              className={cn(
                'flex-1 py-3.5 rounded-2xl text-white font-bold text-sm shadow-lg',
                type === 'expense'
                  ? 'bg-rose-500 shadow-rose-500/25 hover:bg-rose-600'
                  : 'hero-gradient shadow-emerald-900/25 hover:brightness-110'
              )}
            >
              {isEditing ? t.modal.update : t.modal.save}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
