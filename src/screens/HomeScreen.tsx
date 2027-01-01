import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Sun,
  Moon,
  Settings,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Repeat,
  TrendingUp,
  CalendarDays,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { AppTab, Transaction } from '../types';
import { useAppStore } from '../store';
import { getCategoryLabel, getT } from '../i18n';
import {
  cn,
  formatCurrency,
  formatDateHeading,
  getDaysInMonth,
  getLocalDateStr,
  getMonthKey,
  localizeDigits,
} from '../utils';
import { MonthSelector } from '../components/MonthSelector';
import { CategoryIcon } from '../components/Icon';

export function HomeScreen({
  monthKey,
  onChangeMonth,
  onNavigate,
  onQuickAdd,
  onEditTransaction,
}: {
  monthKey: string;
  onChangeMonth: (m: string) => void;
  onNavigate: (tab: AppTab) => void;
  onQuickAdd: () => void;
  onEditTransaction: (tx: Transaction) => void;
}) {
  const { transactions, categories, budgets, recurringRules, settings, updateSettings } = useAppStore();
  const t = getT(settings.language);
  const bn = settings.bnNumerals;

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const monthTx = useMemo(
    () =>
      transactions
        .filter((tx) => getMonthKey(tx.date) === monthKey)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [transactions, monthKey]
  );

  const totalIncome = useMemo(
    () => monthTx.filter((tx) => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0),
    [monthTx]
  );

  const totalExpense = useMemo(
    () => monthTx.filter((tx) => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0),
    [monthTx]
  );

  const netBalance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : null;
  const spentRatio = totalIncome > 0 ? Math.min(100, (totalExpense / totalIncome) * 100) : totalExpense > 0 ? 100 : 0;

  const today = getLocalDateStr();
  const todaySpent = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'expense' && tx.date === today)
        .reduce((acc, tx) => acc + tx.amount, 0),
    [transactions, today]
  );

  const currentMonth = getMonthKey();
  const elapsedDays = monthKey === currentMonth ? Math.max(1, new Date().getDate()) : getDaysInMonth(monthKey);
  const avgDailySpend = totalExpense / elapsedDays;
  const activeRecurringCount = recurringRules.filter((r) => r.active).length;

  // Smart budget alerts
  const overallBudget = settings.overallBudget;
  const overallPct = overallBudget > 0 ? (totalExpense / overallBudget) * 100 : 0;
  const overOverall = overallBudget > 0 && totalExpense > overallBudget;
  const nearOverall = overallBudget > 0 && !overOverall && overallPct >= settings.budgetAlertThreshold;

  const categoryAlerts = useMemo(() => {
    return budgets
      .filter((b) => b.amount > 0)
      .map((b) => {
        const spent = monthTx
          .filter((tx) => tx.type === 'expense' && tx.categoryId === b.categoryId)
          .reduce((acc, tx) => acc + tx.amount, 0);
        const pct = (spent / b.amount) * 100;
        return { budget: b, spent, pct, cat: catMap.get(b.categoryId) };
      })
      .filter((item) => item.pct >= settings.budgetAlertThreshold)
      .sort((a, b) => b.pct - a.pct);
  }, [budgets, monthTx, settings.budgetAlertThreshold, catMap]);

  const topExpenseCategories = useMemo(() => {
    const totals = new Map<string, number>();
    for (const tx of monthTx) {
      if (tx.type !== 'expense') continue;
      totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return Array.from(totals.entries())
      .map(([categoryId, amount]) => ({
        categoryId,
        amount,
        cat: catMap.get(categoryId),
        pct: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
  }, [monthTx, catMap, totalExpense]);

  const recentTx = monthTx.slice(0, 6);

  return (
    <div className="flex-1 overflow-y-auto hide-scrollbar pb-nav-safe ambient-canvas">
      {/* Top Hero Header */}
      <div className="hero-gradient pt-safe px-5 pb-16 rounded-b-[2.5rem] text-white relative overflow-hidden">
        {/* Subtle luminous depth orbs */}
        <div className="absolute -top-20 -right-14 w-56 h-56 rounded-full bg-emerald-300/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-12 w-52 h-52 rounded-full bg-teal-300/15 blur-3xl pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        <div className="max-w-4xl mx-auto relative z-10">
          <div className="flex items-center justify-between pt-2 pb-4 gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl p-1 hero-glass-logo shrink-0 flex items-center justify-center">
                <img
                  src="./app-icon.png"
                  alt={t.appName}
                  className="w-full h-full rounded-[0.7rem] object-cover"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-[17px] font-extrabold tracking-tight leading-snug truncate">
                  {t.appName}
                </h1>
                <p className="text-[11px] text-white/80 leading-snug truncate">{t.tagline}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => updateSettings({ language: settings.language === 'en' ? 'bn' : 'en' })}
                className="h-9 px-3 rounded-xl hero-glass-btn text-[11px] font-bold hover:brightness-110"
                title={settings.language === 'en' ? 'Switch to Bangla' : 'ইংরেজিতে যান'}
              >
                {settings.language === 'en' ? 'বাং' : 'EN'}
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
                className="w-9 h-9 rounded-xl hero-glass-btn flex items-center justify-center hover:brightness-110"
                aria-label={settings.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              >
                {settings.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="md:hidden w-9 h-9 rounded-xl hero-glass-btn flex items-center justify-center hover:brightness-110"
                aria-label={t.nav.settings}
              >
                <Settings size={16} />
              </button>
            </div>
          </div>

          <div className="flex justify-center pt-1">
            <MonthSelector
              monthKey={monthKey}
              onChange={onChangeMonth}
              language={settings.language}
              bnNumerals={bn}
              variant="glass"
            />
          </div>

          {/* Net Balance Display */}
          <div className="text-center mt-5">
            <p className="text-xs uppercase tracking-widest text-white/75 font-semibold">
              {t.home.balance}
            </p>
            <motion.h2
              key={`${monthKey}-${netBalance}`}
              initial={{ opacity: 0.6, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-extrabold tracking-tight mt-1 tabular-nums"
            >
              {formatCurrency(netBalance, { bnNumerals: bn })}
            </motion.h2>
            {savingsRate !== null && (
              <div className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-semibold">
                <TrendingUp size={12} />
                <span>
                  {t.home.savingsRate}: {localizeDigits(savingsRate, bn)}%
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Overlapping Main Content */}
      <div className="max-w-4xl mx-auto px-4 md:px-6 -mt-9 space-y-4 relative z-20">
        {/* Income / Expense Split Glass Card */}
        <div className="app-card rounded-[1.75rem] p-4 md:p-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl p-3.5 bg-[var(--income-soft)]">
              <div className="flex items-center gap-2 text-[var(--income)] text-xs font-bold mb-1">
                <div className="w-6 h-6 rounded-full bg-[var(--income)]/15 flex items-center justify-center">
                  <ArrowDownLeft size={14} />
                </div>
                {t.home.income}
              </div>
              <p className="text-lg md:text-xl font-extrabold tabular-nums text-[var(--text-primary)]">
                {formatCurrency(totalIncome, { bnNumerals: bn })}
              </p>
            </div>

            <div className="rounded-2xl p-3.5 bg-[var(--expense-soft)]">
              <div className="flex items-center gap-2 text-[var(--expense)] text-xs font-bold mb-1">
                <div className="w-6 h-6 rounded-full bg-[var(--expense)]/15 flex items-center justify-center">
                  <ArrowUpRight size={14} />
                </div>
                {t.home.expense}
              </div>
              <p className="text-lg md:text-xl font-extrabold tabular-nums text-[var(--text-primary)]">
                {formatCurrency(totalExpense, { bnNumerals: bn })}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] mb-1.5">
              <span>
                {totalIncome > 0
                  ? `${localizeDigits(Math.round(spentRatio), bn)}% ${t.home.ofIncomeSpent}`
                  : t.home.noIncomeYet}
              </span>
              {overallBudget > 0 && (
                <span>
                  {formatCurrency(totalExpense, { bnNumerals: bn, compact: true })} /{' '}
                  {formatCurrency(overallBudget, { bnNumerals: bn, compact: true })}
                </span>
              )}
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${spentRatio}%` }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className={cn(
                  'h-full rounded-full',
                  spentRatio > 95
                    ? 'bg-rose-500'
                    : spentRatio > 75
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                )}
              />
            </div>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-3 gap-3 pt-0.5">
          <div className="app-card rounded-2xl p-3.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wide">
              <CalendarDays size={12} className="text-[var(--accent)] shrink-0" />
              <span className="truncate">{t.home.today}</span>
            </div>
            <p className="text-[15px] font-extrabold tabular-nums mt-1.5">
              {formatCurrency(todaySpent, { bnNumerals: bn, compact: true })}
            </p>
          </div>
          <div className="app-card rounded-2xl p-3.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wide">
              <Sparkles size={12} className="text-amber-500 shrink-0" />
              <span className="truncate">{t.home.dailyAvg}</span>
            </div>
            <p className="text-[15px] font-extrabold tabular-nums mt-1.5">
              {formatCurrency(avgDailySpend, { bnNumerals: bn, compact: true })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="app-card rounded-2xl p-3.5 text-left"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wide">
              <Repeat size={12} className="text-sky-500 shrink-0" />
              <span className="truncate">{t.home.recurring}</span>
            </div>
            <p className="text-[15px] font-extrabold tabular-nums mt-1.5">
              {localizeDigits(activeRecurringCount, bn)}
            </p>
          </button>
        </div>

        {/* Smart Budget Alert Banner */}
        {(overOverall || nearOverall || categoryAlerts.length > 0) && (
          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className={cn(
              'w-full rounded-2xl p-3.5 border flex items-center gap-3 text-left',
              overOverall || categoryAlerts.some((c) => c.pct >= 100)
                ? 'bg-[var(--expense-soft)] border-rose-500/25'
                : 'bg-[var(--warning-soft)] border-amber-500/25'
            )}
          >
            <div
              className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                overOverall || categoryAlerts.some((c) => c.pct >= 100)
                  ? 'bg-rose-500/20 text-rose-500'
                  : 'bg-amber-500/20 text-amber-500'
              )}
            >
              <AlertTriangle size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold">{t.home.budgetAlertTitle}</p>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {overOverall
                  ? `${t.home.budgetAlertOver} ${formatCurrency(totalExpense - overallBudget, { bnNumerals: bn })}`
                  : nearOverall
                    ? `${t.home.budgetAlertNear} ${localizeDigits(Math.round(overallPct), bn)}% ${t.home.budgetAlertOf}`
                    : `${getCategoryLabel(categoryAlerts[0].cat, settings.language)} (${localizeDigits(
                        Math.round(categoryAlerts[0].pct),
                        bn
                      )}%) — ${t.home.categoryAlertSuffix}`}
              </p>
            </div>
            <span className="text-[11px] font-bold text-[var(--accent)] shrink-0">{t.home.review}</span>
          </button>
        )}

        {/* Top Categories */}
        {topExpenseCategories.length > 0 && (
          <section className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold">{t.home.topCategories}</h3>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-semibold text-[var(--accent)] inline-flex items-center gap-0.5"
              >
                {t.home.seeAll}
                <ChevronRight size={14} />
              </button>
            </div>
            <div className="flex gap-2.5 overflow-x-auto hide-scrollbar pb-1">
              {topExpenseCategories.map((item) => {
                const cat = item.cat;
                return (
                  <button
                    key={item.categoryId}
                    type="button"
                    onClick={() => onNavigate('reports')}
                    className="app-card rounded-2xl p-3 min-w-[116px] shrink-0 text-left flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center"
                        style={{
                          backgroundColor: `${cat?.color ?? '#64748B'}20`,
                          color: cat?.color ?? '#64748B',
                        }}
                      >
                        <CategoryIcon name={cat?.icon ?? 'MoreHorizontal'} size={18} />
                      </div>
                      <span className="text-[10px] font-bold text-[var(--text-muted)] tabular-nums">
                        {localizeDigits(item.pct, bn)}%
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-bold truncate">
                        {getCategoryLabel(cat, settings.language)}
                      </p>
                      <p className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                        {formatCurrency(item.amount, { bnNumerals: bn, compact: true })}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Recent Transactions */}
        <section className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold">{t.home.recentTransactions}</h3>
            {monthTx.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="text-xs font-semibold text-[var(--accent)] inline-flex items-center gap-0.5"
              >
                {t.home.seeAll}
                <ChevronRight size={14} />
              </button>
            )}
          </div>

          {recentTx.length > 0 ? (
            <div className="app-card rounded-3xl divide-y divide-[var(--border-subtle)] overflow-hidden">
              {recentTx.map((tx) => {
                const cat = catMap.get(tx.categoryId);
                const isIncome = tx.type === 'income';
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-[var(--bg-elevated)]/50 transition-colors"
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
                        <p className="text-sm font-bold truncate">
                          {getCategoryLabel(cat, settings.language)}
                        </p>
                        {tx.recurringRuleId && (
                          <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-500 text-[9px] font-bold">
                            {t.tx.recurringBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {formatDateHeading(tx.date, settings.language, bn)}
                        {tx.paymentMethod ? ` • ${t.paymentMethods[tx.paymentMethod]}` : ''}
                        {tx.note ? ` • ${tx.note}` : ''}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'text-sm font-extrabold tabular-nums shrink-0',
                        isIncome ? 'text-[var(--income)]' : 'text-[var(--expense)]'
                      )}
                    >
                      {formatCurrency(isIncome ? tx.amount : -tx.amount, {
                        bnNumerals: bn,
                        signed: true,
                      })}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="app-card rounded-[1.75rem] px-6 py-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] border border-emerald-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] mx-auto flex items-center justify-center mb-3.5">
                <Wallet size={26} strokeWidth={2.1} />
              </div>
              <h4 className="text-base font-bold leading-snug">{t.home.emptyTitle}</h4>
              <p className="text-xs text-[var(--text-muted)] mt-1.5 max-w-xs mx-auto leading-relaxed">
                {t.home.emptyDesc}
              </p>
              <button
                type="button"
                onClick={onQuickAdd}
                className="mt-5 px-6 py-2.5 rounded-2xl hero-gradient text-white text-xs font-bold shadow-[0_10px_22px_-6px_rgba(5,150,105,0.5),inset_0_1px_0_rgba(255,255,255,0.32)] ring-1 ring-white/20 inline-flex items-center gap-1.5 hover:brightness-110"
              >
                {t.home.quickAdd}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
