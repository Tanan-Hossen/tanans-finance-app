import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import { PieChart as PieIcon, Award, Calendar, TrendingUp } from 'lucide-react';
import type { TransactionType } from '../types';
import { useAppStore } from '../store';
import { getCategoryLabel, getT } from '../i18n';
import {
  cn,
  formatCurrency,
  formatShortMonth,
  getDaysInMonth,
  getMonthKey,
  getPaymentMethodColor,
  localizeDigits,
  shiftMonthKey,
} from '../utils';
import { MonthSelector } from '../components/MonthSelector';
import { CategoryIcon } from '../components/Icon';

export function ReportsScreen({
  monthKey,
  onChangeMonth,
}: {
  monthKey: string;
  onChangeMonth: (m: string) => void;
}) {
  const { transactions, categories, settings } = useAppStore();
  const t = getT(settings.language);
  const bn = settings.bnNumerals;

  const [mode, setMode] = useState<TransactionType>('expense');
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const monthTx = useMemo(
    () => transactions.filter((tx) => getMonthKey(tx.date) === monthKey),
    [transactions, monthKey]
  );

  const breakdown = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const tx of monthTx) {
      if (tx.type !== mode) continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
      total += tx.amount;
    }
    const items = Array.from(map.entries())
      .map(([categoryId, value]) => {
        const cat = catMap.get(categoryId);
        return {
          categoryId,
          name: getCategoryLabel(cat, settings.language),
          icon: cat?.icon ?? 'MoreHorizontal',
          color: cat?.color ?? '#64748B',
          value,
          pct: total > 0 ? Math.round((value / total) * 100) : 0,
        };
      })
      .sort((a, b) => b.value - a.value);
    return { items, total };
  }, [monthTx, mode, catMap, settings.language]);

  const monthlyCompare = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => shiftMonthKey(monthKey, i - 5));
    return months.map((mk) => {
      let income = 0;
      let expense = 0;
      for (const tx of transactions) {
        if (getMonthKey(tx.date) !== mk) continue;
        if (tx.type === 'income') income += tx.amount;
        else expense += tx.amount;
      }
      return {
        monthKey: mk,
        label: formatShortMonth(mk, settings.language),
        income,
        expense,
        savings: income - expense,
      };
    });
  }, [transactions, monthKey, settings.language]);

  const dailySpend = useMemo(() => {
    const days = getDaysInMonth(monthKey);
    const map = new Map<number, number>();
    for (const tx of monthTx) {
      if (tx.type !== 'expense') continue;
      const d = Number(tx.date.split('-')[2]);
      if (!Number.isNaN(d)) map.set(d, (map.get(d) ?? 0) + tx.amount);
    }
    return Array.from({ length: days }, (_, idx) => {
      const day = idx + 1;
      return {
        day: String(day),
        amount: map.get(day) ?? 0,
      };
    });
  }, [monthTx, monthKey]);

  const paymentSplit = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const tx of monthTx) {
      if (tx.type !== 'expense') continue;
      const pm = tx.paymentMethod ?? 'cash';
      map.set(pm, (map.get(pm) ?? 0) + tx.amount);
      total += tx.amount;
    }
    return Array.from(map.entries())
      .map(([method, amount]) => ({
        method: method as keyof typeof t.paymentMethods,
        amount,
        pct: total > 0 ? Math.round((amount / total) * 100) : 0,
        color: getPaymentMethodColor(method as keyof typeof t.paymentMethods),
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthTx, t.paymentMethods]);

  const monthExpenseTotal = monthTx
    .filter((tx) => tx.type === 'expense')
    .reduce((acc, tx) => acc + tx.amount, 0);
  const currentMonth = getMonthKey();
  const elapsedDays = monthKey === currentMonth ? Math.max(1, new Date().getDate()) : getDaysInMonth(monthKey);
  const avgDaily = monthExpenseTotal / elapsedDays;
  const bestMonth = [...monthlyCompare].sort((a, b) => b.savings - a.savings)[0];

  return (
    <div className="flex-1 overflow-y-auto hide-scrollbar pb-nav-safe ambient-canvas">
      <div className="pt-safe px-4 md:px-6 pb-3 glass-header sticky top-0 z-20">
        <div className="max-w-4xl mx-auto space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h1 className="text-xl font-extrabold">{t.reports.title}</h1>
            <MonthSelector
              monthKey={monthKey}
              onChange={onChangeMonth}
              language={settings.language}
              bnNumerals={bn}
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--bg-elevated)]">
            <button
              type="button"
              onClick={() => setMode('expense')}
              className={cn(
                'py-2 rounded-xl text-xs font-bold',
                mode === 'expense'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-[var(--text-muted)]'
              )}
            >
              {t.reports.expenseBreakdown}
            </button>
            <button
              type="button"
              onClick={() => setMode('income')}
              className={cn(
                'py-2 rounded-xl text-xs font-bold',
                mode === 'income'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-[var(--text-muted)]'
              )}
            >
              {t.reports.incomeBreakdown}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-4 space-y-4">
        {/* Highlight Insight Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="app-card rounded-2xl p-3">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)]">
              <Award size={12} className="text-amber-500" />
              <span className="truncate">{t.reports.topCategory}</span>
            </div>
            <p className="text-xs font-extrabold truncate mt-1">
              {breakdown.items[0]?.name ?? '—'}
            </p>
          </div>
          <div className="app-card rounded-2xl p-3">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)]">
              <Calendar size={12} className="text-sky-500" />
              <span className="truncate">{t.reports.avgDaily}</span>
            </div>
            <p className="text-xs font-extrabold tabular-nums mt-1">
              {formatCurrency(avgDaily, { bnNumerals: bn, compact: true })}
            </p>
          </div>
          <div className="app-card rounded-2xl p-3">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)]">
              <TrendingUp size={12} className="text-emerald-500" />
              <span className="truncate">{t.reports.bestMonth}</span>
            </div>
            <p className="text-xs font-extrabold truncate mt-1">
              {bestMonth && bestMonth.savings > 0 ? bestMonth.label : '—'}
            </p>
          </div>
        </div>

        {/* Donut Chart */}
        <div className="app-card rounded-3xl p-5">
          <h3 className="text-sm font-bold mb-4">
            {mode === 'expense' ? t.reports.expenseBreakdown : t.reports.incomeBreakdown}
          </h3>
          {breakdown.items.length === 0 ? (
            <div className="py-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-muted)] mx-auto flex items-center justify-center mb-2.5">
                <PieIcon size={22} />
              </div>
              <p className="text-sm font-bold">{t.reports.noDataTitle}</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">{t.reports.noDataDesc}</p>
            </div>
          ) : (
            <>
              <div className="h-56 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown.items}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={64}
                      outerRadius={90}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {breakdown.items.map((item) => (
                        <Cell key={item.categoryId} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val ?? 0), { bnNumerals: bn })}
                      contentStyle={{
                        backgroundColor: 'var(--chart-tooltip-bg)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '12px',
                        color: 'var(--text-primary)',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {t.reports.total}
                  </span>
                  <span className="text-lg font-extrabold tabular-nums">
                    {formatCurrency(breakdown.total, { bnNumerals: bn, compact: true })}
                  </span>
                </div>
              </div>

              <div className="space-y-3 mt-4">
                {breakdown.items.map((item) => (
                  <div key={item.categoryId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${item.color}20`, color: item.color }}
                        >
                          <CategoryIcon name={item.icon} size={14} />
                        </div>
                        <span className="font-bold truncate">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-[var(--text-muted)] font-semibold">
                          {localizeDigits(item.pct, bn)}%
                        </span>
                        <span className="font-extrabold">
                          {formatCurrency(item.value, { bnNumerals: bn })}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 6-Month Income vs Expense */}
        <div className="app-card rounded-3xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold">{t.reports.monthlyCompare}</h3>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                {t.reports.income}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                {t.reports.expense}
              </span>
            </div>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyCompare} barGap={4}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatCurrency(Number(value ?? 0), { bnNumerals: bn }),
                    name === 'income' ? t.reports.income : t.reports.expense,
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={18} />
                <Bar dataKey="expense" fill="#F43F5E" radius={[6, 6, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Spending Trend */}
        <div className="app-card rounded-3xl p-5">
          <h3 className="text-sm font-bold mb-4">{t.reports.dailyTrend}</h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySpend}>
                <defs>
                  <linearGradient id="dailySpendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  interval={4}
                  tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                />
                <Tooltip
                  formatter={(val) => [
                    formatCurrency(Number(val ?? 0), { bnNumerals: bn }),
                    t.reports.expense,
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#dailySpendFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Method Split */}
        {paymentSplit.length > 0 && (
          <div className="app-card rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-bold">{t.reports.paymentSplit}</h3>
            {paymentSplit.map((item) => (
              <div key={item.method} className="flex items-center gap-3">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs font-bold flex-1">{t.paymentMethods[item.method]}</span>
                <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                  {localizeDigits(item.pct, bn)}%
                </span>
                <span className="text-xs font-extrabold tabular-nums">
                  {formatCurrency(item.amount, { bnNumerals: bn })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
