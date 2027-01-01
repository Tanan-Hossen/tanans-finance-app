import { useMemo, useState } from 'react';
import {
  Search,
  X,
  ArrowUp,
  ArrowDown,
  Trash2,
  ReceiptText,
  Repeat,
} from 'lucide-react';
import type { Transaction, TransactionType } from '../types';
import { useAppStore } from '../store';
import { getCategoryLabel, getT } from '../i18n';
import {
  cn,
  formatCurrency,
  formatDateHeading,
  getMonthKey,
  getPaymentMethodColor,
  localizeDigits,
  mediumHaptic,
} from '../utils';
import { MonthSelector } from '../components/MonthSelector';
import { CategoryIcon } from '../components/Icon';

type SortBy = 'date' | 'amount' | 'category';

export function TransactionsScreen({
  monthKey,
  onChangeMonth,
  onEditTransaction,
  onDeleteWithUndo,
}: {
  monthKey: string;
  onChangeMonth: (m: string) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteWithUndo: (tx: Transaction) => void;
}) {
  const { transactions, categories, settings } = useAppStore();
  const t = getT(settings.language);
  const bn = settings.bnNumerals;

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortBy>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions
      .filter((tx) => getMonthKey(tx.date) === monthKey)
      .filter((tx) => (typeFilter === 'all' ? true : tx.type === typeFilter))
      .filter((tx) => (categoryFilter === 'all' ? true : tx.categoryId === categoryFilter))
      .filter((tx) => {
        if (!q) return true;
        const cat = catMap.get(tx.categoryId);
        const hay = [
          tx.note ?? '',
          cat?.name ?? '',
          cat?.nameBn ?? '',
          tx.paymentMethod ?? '',
          String(tx.amount),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortBy === 'date') {
          cmp = a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        } else if (sortBy === 'amount') {
          cmp = a.amount - b.amount;
        } else {
          const nameA = getCategoryLabel(catMap.get(a.categoryId), settings.language);
          const nameB = getCategoryLabel(catMap.get(b.categoryId), settings.language);
          cmp = nameA.localeCompare(nameB);
        }
        return sortOrder === 'asc' ? cmp : -cmp;
      });
  }, [transactions, monthKey, typeFilter, categoryFilter, query, sortBy, sortOrder, catMap, settings.language]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  // Group by date when sorting by date
  const grouped = useMemo(() => {
    if (sortBy !== 'date') return null;
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return Array.from(map.entries());
  }, [filtered, sortBy]);

  const renderRow = (tx: Transaction) => {
    const cat = catMap.get(tx.categoryId);
    const isIncome = tx.type === 'income';
    return (
      <div
        key={tx.id}
        className="flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--bg-elevated)]/45 transition-colors"
      >
        <button
          type="button"
          onClick={() => onEditTransaction(tx)}
          className="flex items-center gap-3 flex-1 min-w-0 text-left"
        >
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: `${cat?.color ?? '#64748B'}1F`,
              color: cat?.color ?? '#64748B',
            }}
          >
            <CategoryIcon name={cat?.icon ?? 'MoreHorizontal'} size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold truncate">{getCategoryLabel(cat, settings.language)}</p>
              {tx.recurringRuleId && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-500 text-[9px] font-bold shrink-0">
                  <Repeat size={9} />
                  {t.tx.recurringBadge}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] truncate mt-0.5">
              {tx.paymentMethod && (
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: getPaymentMethodColor(tx.paymentMethod) }}
                />
              )}
              <span className="truncate">
                {sortBy !== 'date' ? `${formatDateHeading(tx.date, settings.language, bn)} • ` : ''}
                {tx.paymentMethod ? t.paymentMethods[tx.paymentMethod] : ''}
                {tx.note ? ` • ${tx.note}` : ''}
              </span>
            </div>
          </div>
          <span
            className={cn(
              'text-sm font-extrabold tabular-nums shrink-0',
              isIncome ? 'text-[var(--income)]' : 'text-[var(--expense)]'
            )}
          >
            {formatCurrency(isIncome ? tx.amount : -tx.amount, { bnNumerals: bn, signed: true })}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            void mediumHaptic();
            onDeleteWithUndo(tx);
          }}
          aria-label={t.modal.delete}
          className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 shrink-0"
        >
          <Trash2 size={15} />
        </button>
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto hide-scrollbar pb-nav-safe ambient-canvas">
      {/* Header */}
      <div className="pt-safe px-4 md:px-6 pb-3 glass-header sticky top-0 z-20">
        <div className="max-w-4xl mx-auto space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h1 className="text-xl font-extrabold">{t.tx.title}</h1>
            <MonthSelector
              monthKey={monthKey}
              onChange={onChangeMonth}
              language={settings.language}
              bnNumerals={bn}
            />
          </div>

          {/* Search */}
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.tx.searchPlaceholder}
              className="w-full pl-10 pr-9 py-2.5 rounded-2xl text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-surface)]"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filter & Sort Controls */}
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-0.5">
            <div className="flex gap-1 bg-[var(--bg-elevated)] p-1 rounded-xl shrink-0">
              {(['all', 'expense', 'income'] as const).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setTypeFilter(tp)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-semibold',
                    typeFilter === tp
                      ? tp === 'expense'
                        ? 'bg-rose-500 text-white'
                        : tp === 'income'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)]'
                  )}
                >
                  {tp === 'all' ? t.tx.all : tp === 'expense' ? t.tx.expense : t.tx.income}
                </button>
              ))}
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] shrink-0"
            >
              <option value="all">{t.tx.allCategories}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {getCategoryLabel(c, settings.language)}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] shrink-0"
            >
              <option value="date">{t.tx.sortDate}</option>
              <option value="amount">{t.tx.sortAmount}</option>
              <option value="category">{t.tx.sortCategory}</option>
            </select>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="p-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] shrink-0"
              aria-label={settings.language === 'bn' ? 'সাজানোর ক্রম পরিবর্তন' : 'Toggle sort order'}
            >
              {sortOrder === 'asc' ? <ArrowUp size={15} /> : <ArrowDown size={15} />}
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-4 space-y-4">
        {/* Filtered Summary Strip */}
        <div className="app-card rounded-2xl p-3.5 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">{t.home.income}</p>
            <p className="text-sm font-extrabold text-[var(--income)] tabular-nums mt-0.5">
              {formatCurrency(summary.income, { bnNumerals: bn, compact: true })}
            </p>
          </div>
          <div className="border-x border-[var(--border-subtle)]">
            <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">{t.home.expense}</p>
            <p className="text-sm font-extrabold text-[var(--expense)] tabular-nums mt-0.5">
              {formatCurrency(summary.expense, { bnNumerals: bn, compact: true })}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
              {t.tx.net} ({localizeDigits(filtered.length, bn)})
            </p>
            <p className="text-sm font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
              {formatCurrency(summary.net, { bnNumerals: bn, compact: true })}
            </p>
          </div>
        </div>

        {/* List */}
        {filtered.length === 0 ? (
          <div className="app-card rounded-3xl p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-muted)] mx-auto flex items-center justify-center mb-3">
              <ReceiptText size={26} />
            </div>
            <h3 className="text-base font-bold">{t.tx.emptyTitle}</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">{t.tx.emptyDesc}</p>
          </div>
        ) : grouped ? (
          grouped.map(([dateStr, items]) => {
            const dayNet = items.reduce(
              (acc, tx) => acc + (tx.type === 'income' ? tx.amount : -tx.amount),
              0
            );
            return (
              <div key={dateStr} className="space-y-1.5">
                <div className="flex items-center justify-between px-2">
                  <span className="text-xs font-bold text-[var(--text-secondary)]">
                    {formatDateHeading(dateStr, settings.language, bn)}
                  </span>
                  <span
                    className={cn(
                      'text-xs font-bold tabular-nums',
                      dayNet >= 0 ? 'text-[var(--income)]' : 'text-[var(--expense)]'
                    )}
                  >
                    {formatCurrency(dayNet, { bnNumerals: bn, signed: true })}
                  </span>
                </div>
                <div className="app-card rounded-3xl divide-y divide-[var(--border-subtle)] overflow-hidden">
                  {items.map(renderRow)}
                </div>
              </div>
            );
          })
        ) : (
          <div className="app-card rounded-3xl divide-y divide-[var(--border-subtle)] overflow-hidden">
            {filtered.map(renderRow)}
          </div>
        )}
      </div>
    </div>
  );
}
