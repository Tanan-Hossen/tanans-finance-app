import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  SlidersHorizontal,
  Plus,
  Pause,
  Play,
  Trash2,
  Repeat,
  AlertTriangle,
  CheckCircle2,
  X,
  Pencil,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import type { PaymentMethod, RecurringFrequency, TransactionType } from '../types';
import { useAppStore } from '../store';
import { getCategoryLabel, getT } from '../i18n';
import {
  cn,
  formatCurrency,
  getDaysInMonth,
  getLocalDateStr,
  getMonthKey,
  localizeDigits,
} from '../utils';
import { MonthSelector } from '../components/MonthSelector';
import { CategoryIcon } from '../components/Icon';

const FREQUENCIES: RecurringFrequency[] = ['daily', 'weekly', 'monthly', 'yearly'];
const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'bkash', 'nagad', 'bank', 'card', 'other'];

export function BudgetScreen({
  monthKey,
  onChangeMonth,
  onOpenManageCategories,
}: {
  monthKey: string;
  onChangeMonth: (m: string) => void;
  onOpenManageCategories: () => void;
}) {
  const {
    transactions,
    categories,
    budgets,
    recurringRules,
    settings,
    setBudget,
    updateSettings,
    addRecurringRule,
    updateRecurringRule,
    deleteRecurringRule,
  } = useAppStore();

  const t = getT(settings.language);
  const bn = settings.bnNumerals;

  const [subTab, setSubTab] = useState<'budgets' | 'recurring'>('budgets');
  const [editingOverall, setEditingOverall] = useState(false);
  const [overallInput, setOverallInput] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catBudgetInput, setCatBudgetInput] = useState('');

  // Recurring modal state
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [ruleType, setRuleType] = useState<TransactionType>('expense');
  const [ruleAmount, setRuleAmount] = useState('');
  const [ruleCatId, setRuleCatId] = useState('');
  const [ruleFreq, setRuleFreq] = useState<RecurringFrequency>('monthly');
  const [ruleStart, setRuleStart] = useState(getLocalDateStr());
  const [ruleMethod, setRuleMethod] = useState<PaymentMethod>(settings.defaultPaymentMethod);
  const [ruleNote, setRuleNote] = useState('');

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense' || c.type === 'both'),
    [categories]
  );

  const monthExpenses = useMemo(
    () => transactions.filter((tx) => tx.type === 'expense' && getMonthKey(tx.date) === monthKey),
    [transactions, monthKey]
  );

  const totalSpent = useMemo(
    () => monthExpenses.reduce((acc, tx) => acc + tx.amount, 0),
    [monthExpenses]
  );

  const daysInMonth = getDaysInMonth(monthKey);
  const currentMonth = getMonthKey();
  const remainingDays =
    monthKey === currentMonth
      ? Math.max(1, daysInMonth - new Date().getDate() + 1)
      : daysInMonth;

  const categoryBudgetsSum = budgets.reduce((acc, b) => acc + b.amount, 0);
  const effectiveOverall = settings.overallBudget > 0 ? settings.overallBudget : categoryBudgetsSum;
  const overallRemaining = effectiveOverall - totalSpent;
  const overallPct = effectiveOverall > 0 ? Math.min(100, (totalSpent / effectiveOverall) * 100) : 0;
  const overOverall = effectiveOverall > 0 && totalSpent > effectiveOverall;
  const nearOverall =
    effectiveOverall > 0 && !overOverall && (totalSpent / effectiveOverall) * 100 >= settings.budgetAlertThreshold;

  const chartData = useMemo(() => {
    const daily = new Map<number, number>();
    for (const tx of monthExpenses) {
      const day = Number(tx.date.split('-')[2]);
      if (!Number.isNaN(day)) {
        daily.set(day, (daily.get(day) ?? 0) + tx.amount);
      }
    }
    const maxDay = monthKey === currentMonth ? new Date().getDate() : daysInMonth;
    const rows: { day: string; value: number }[] = [];
    let cum = 0;
    for (let d = 1; d <= maxDay; d++) {
      cum += daily.get(d) ?? 0;
      if (d === 1 || d % 3 === 0 || d === maxDay) {
        rows.push({ day: String(d).padStart(2, '0'), value: Math.round(cum * 100) / 100 });
      }
    }
    return rows;
  }, [monthExpenses, monthKey, currentMonth, daysInMonth]);

  const categoryRows = useMemo(() => {
    return expenseCategories
      .map((cat) => {
        const limit = budgets.find((b) => b.categoryId === cat.id)?.amount ?? 0;
        const spent = monthExpenses
          .filter((tx) => tx.categoryId === cat.id)
          .reduce((acc, tx) => acc + tx.amount, 0);
        const pct = limit > 0 ? (spent / limit) * 100 : 0;
        return { cat, limit, spent, pct };
      })
      .sort((a, b) => (b.limit > 0 ? 1 : 0) - (a.limit > 0 ? 1 : 0) || b.spent - a.spent);
  }, [expenseCategories, budgets, monthExpenses]);

  const openOverallEditor = () => {
    setOverallInput(settings.overallBudget > 0 ? String(settings.overallBudget) : '');
    setEditingOverall(true);
  };

  const saveOverall = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(overallInput);
    updateSettings({ overallBudget: Number.isFinite(val) && val > 0 ? Math.round(val * 100) / 100 : 0 });
    setEditingOverall(false);
  };

  const openCatEditor = (catId: string, currentLimit: number) => {
    setEditingCatId(catId);
    setCatBudgetInput(currentLimit > 0 ? String(currentLimit) : '');
  };

  const saveCatBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCatId) return;
    const val = Number(catBudgetInput);
    setBudget(editingCatId, Number.isFinite(val) && val > 0 ? Math.round(val * 100) / 100 : 0);
    setEditingCatId(null);
  };

  const openAddRule = () => {
    const matching = categories.filter((c) => c.type === ruleType || c.type === 'both');
    setRuleCatId(matching[0]?.id ?? categories[0]?.id ?? '');
    setRuleAmount('');
    setRuleNote('');
    setRuleStart(getLocalDateStr());
    setRuleMethod(settings.defaultPaymentMethod);
    setShowRuleModal(true);
  };

  const saveRule = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(ruleAmount);
    if (!Number.isFinite(numeric) || numeric <= 0 || !ruleCatId) return;
    addRecurringRule(
      {
        amount: Math.round(numeric * 100) / 100,
        type: ruleType,
        categoryId: ruleCatId,
        note: ruleNote.trim() || undefined,
        paymentMethod: ruleMethod,
        frequency: ruleFreq,
        startDate: ruleStart,
        active: true,
      },
      false
    );
    setShowRuleModal(false);
  };

  const editingCatObj = editingCatId ? catMap.get(editingCatId) : undefined;
  const ruleMatchingCats = categories.filter((c) => c.type === ruleType || c.type === 'both');

  return (
    <div className="flex-1 overflow-y-auto hide-scrollbar pb-nav-safe ambient-canvas">
      {/* Sticky Top */}
      <div className="pt-safe px-4 md:px-6 pb-3 glass-header sticky top-0 z-20">
        <div className="max-w-4xl mx-auto space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h1 className="text-xl font-extrabold">{t.budget.title}</h1>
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
              onClick={() => setSubTab('budgets')}
              className={cn(
                'py-2 rounded-xl text-xs font-bold',
                subTab === 'budgets'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              )}
            >
              {t.budget.tabBudgets}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('recurring')}
              className={cn(
                'py-2 rounded-xl text-xs font-bold',
                subTab === 'recurring'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              )}
            >
              {t.budget.tabRecurring} ({localizeDigits(recurringRules.length, bn)})
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-4 space-y-4">
        {subTab === 'budgets' ? (
          <>
            {/* Overall Budget Hero Card */}
            <div className="app-card rounded-3xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    {t.budget.overallBudget}
                  </p>
                  <h2 className="text-3xl font-extrabold tabular-nums mt-0.5">
                    {effectiveOverall > 0
                      ? formatCurrency(effectiveOverall, { bnNumerals: bn })
                      : '—'}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {effectiveOverall > 0
                      ? overOverall
                        ? `${t.budget.overBy} ${formatCurrency(Math.abs(overallRemaining), { bnNumerals: bn })}`
                        : `${formatCurrency(overallRemaining / remainingDays, { bnNumerals: bn })} ${t.budget.dailyAllowance}`
                      : t.budget.noBudgetSet}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openOverallEditor}
                  className="px-3.5 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Pencil size={13} />
                  {settings.overallBudget > 0 ? t.budget.editBudget : t.budget.setBudget}
                </button>
              </div>

              {effectiveOverall > 0 && (
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-[var(--text-secondary)]">
                      {t.budget.spent}: {formatCurrency(totalSpent, { bnNumerals: bn })}
                    </span>
                    <span
                      className={cn(
                        overOverall
                          ? 'text-rose-500'
                          : nearOverall
                            ? 'text-amber-500'
                            : 'text-[var(--income)]'
                      )}
                    >
                      {localizeDigits(Math.round((totalSpent / effectiveOverall) * 100), bn)}%
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${overallPct}%` }}
                      transition={{ duration: 0.6 }}
                      className={cn(
                        'h-full rounded-full',
                        overOverall
                          ? 'bg-rose-500'
                          : nearOverall
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      )}
                    />
                  </div>
                </div>
              )}

              {/* Cumulative Chart */}
              <div className="pt-2">
                <p className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wide mb-2">
                  {t.budget.cumulativeTrend}
                </p>
                <div className="h-36 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <XAxis
                        dataKey="day"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                      />
                      <Tooltip
                        formatter={(value) => [
                          formatCurrency(Number(value ?? 0), { bnNumerals: bn }),
                          t.budget.spent,
                        ]}
                        contentStyle={{
                          backgroundColor: 'var(--chart-tooltip-bg)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '12px',
                          color: 'var(--text-primary)',
                          fontSize: '12px',
                        }}
                      />
                      {effectiveOverall > 0 && (
                        <ReferenceLine
                          y={effectiveOverall}
                          stroke="#F43F5E"
                          strokeDasharray="4 4"
                          strokeOpacity={0.7}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        dot={false}
                        activeDot={{ r: 5, fill: '#10B981' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Category Budgets Header */}
            <div className="flex items-center justify-between px-1 pt-1">
              <h3 className="text-sm font-bold">{t.budget.categoriesTitle}</h3>
              <button
                type="button"
                onClick={onOpenManageCategories}
                className="text-xs font-semibold text-[var(--accent)] inline-flex items-center gap-1"
              >
                <SlidersHorizontal size={13} />
                {t.budget.manageCategories}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categoryRows.map(({ cat, limit, spent, pct }) => {
                const isOver = limit > 0 && spent > limit;
                const isNear = limit > 0 && !isOver && pct >= settings.budgetAlertThreshold;
                const barWidth = limit > 0 ? Math.min(100, pct) : spent > 0 ? 100 : 0;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => openCatEditor(cat.id, limit)}
                    className="app-card rounded-2xl p-4 text-left space-y-3 hover:border-[var(--accent)]/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                        >
                          <CategoryIcon name={cat.icon} size={19} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">
                            {getCategoryLabel(cat, settings.language)}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {limit > 0
                              ? `${formatCurrency(limit / daysInMonth, { bnNumerals: bn })} ${t.budget.perDayLabel}`
                              : t.budget.unbudgeted}
                          </p>
                        </div>
                      </div>
                      <Pencil size={13} className="text-[var(--text-muted)] shrink-0" />
                    </div>

                    <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                      <span>{formatCurrency(spent, { bnNumerals: bn })}</span>
                      <span className="text-[var(--text-muted)]">
                        {limit > 0 ? formatCurrency(limit, { bnNumerals: bn }) : '—'}
                      </span>
                    </div>

                    <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-500',
                          limit === 0
                            ? 'bg-slate-400/50'
                            : isOver
                              ? 'bg-rose-500'
                              : isNear
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                        )}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      {limit === 0 ? (
                        <span className="text-[var(--text-muted)]">
                          {spent > 0 ? t.budget.unbudgeted : t.budget.noSpendYet}
                        </span>
                      ) : isOver ? (
                        <>
                          <AlertTriangle size={13} className="text-rose-500" />
                          <span className="text-rose-500">
                            {t.budget.exceeded} ({localizeDigits(Math.round(pct), bn)}%)
                          </span>
                        </>
                      ) : isNear ? (
                        <>
                          <AlertTriangle size={13} className="text-amber-500" />
                          <span className="text-amber-500">
                            {t.budget.nearLimit} ({localizeDigits(Math.round(pct), bn)}%)
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={13} className="text-emerald-500" />
                          <span className="text-emerald-500">{t.budget.onTrack}</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold">{t.budget.recurringTitle}</h3>
              <button
                type="button"
                onClick={openAddRule}
                className="px-3 py-1.5 rounded-xl hero-gradient text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Plus size={14} />
                {t.budget.addRecurring}
              </button>
            </div>

            {recurringRules.length === 0 ? (
              <div className="app-card rounded-3xl p-10 text-center">
                <div className="w-14 h-14 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] mx-auto flex items-center justify-center mb-3">
                  <Repeat size={26} />
                </div>
                <h4 className="text-base font-bold">{t.budget.noRecurring}</h4>
                <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs mx-auto">
                  {t.budget.noRecurringDesc}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recurringRules.map((rule) => {
                  const cat = catMap.get(rule.categoryId);
                  const isIncome = rule.type === 'income';
                  return (
                    <div
                      key={rule.id}
                      className={cn(
                        'app-card rounded-2xl p-4 flex items-center gap-3',
                        !rule.active && 'opacity-60'
                      )}
                    >
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${cat?.color ?? '#64748B'}20`,
                          color: cat?.color ?? '#64748B',
                        }}
                      >
                        <CategoryIcon name={cat?.icon ?? 'MoreHorizontal'} size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold truncate">
                            {getCategoryLabel(cat, settings.language)}
                          </p>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                            {t.frequencies[rule.frequency]}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                          {rule.active ? `${t.budget.nextDue}: ${rule.nextDueDate}` : t.budget.paused}
                          {rule.note ? ` • ${rule.note}` : ''}
                        </p>
                        <p
                          className={cn(
                            'text-xs font-extrabold tabular-nums mt-0.5',
                            isIncome ? 'text-[var(--income)]' : 'text-[var(--expense)]'
                          )}
                        >
                          {formatCurrency(isIncome ? rule.amount : -rule.amount, {
                            bnNumerals: bn,
                            signed: true,
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateRecurringRule(rule.id, { active: !rule.active })}
                          className="p-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                          title={rule.active ? t.budget.pause : t.budget.resume}
                        >
                          {rule.active ? <Pause size={15} /> : <Play size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRecurringRule(rule.id)}
                          className="p-2 rounded-xl bg-rose-500/10 text-rose-500"
                          title={t.modal.delete}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Overall Budget Edit Modal */}
      {editingOverall && (
        <div
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setEditingOverall(false)}
        >
          <form
            onSubmit={saveOverall}
            className="w-full max-w-sm glass-sheet rounded-3xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{t.budget.overallBudget}</h3>
              <button type="button" onClick={() => setEditingOverall(false)} className="p-1.5 rounded-full bg-[var(--bg-elevated)]">
                <X size={16} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                {t.budget.limitAmount}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={overallInput}
                onChange={(e) => setOverallInput(e.target.value)}
                placeholder="e.g. 25000"
                autoFocus
                className="w-full rounded-xl px-4 py-3 text-xl font-bold bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              />
            </div>
            <div className="flex gap-2">
              {settings.overallBudget > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({ overallBudget: 0 });
                    setEditingOverall(false);
                  }}
                  className="px-4 py-3 rounded-xl bg-rose-500/12 text-rose-500 text-xs font-bold"
                >
                  {t.budget.clearLimit}
                </button>
              )}
              <button type="submit" className="flex-1 py-3 rounded-xl hero-gradient text-white text-sm font-bold">
                {t.categories.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Category Budget Modal */}
      {editingCatId && editingCatObj && (
        <div
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setEditingCatId(null)}
        >
          <form
            onSubmit={saveCatBudget}
            className="w-full max-w-sm glass-sheet rounded-3xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${editingCatObj.color}20`, color: editingCatObj.color }}
                >
                  <CategoryIcon name={editingCatObj.icon} size={18} />
                </div>
                <h3 className="text-base font-bold">{getCategoryLabel(editingCatObj, settings.language)}</h3>
              </div>
              <button type="button" onClick={() => setEditingCatId(null)} className="p-1.5 rounded-full bg-[var(--bg-elevated)]">
                <X size={16} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                {t.budget.limitAmount}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={catBudgetInput}
                onChange={(e) => setCatBudgetInput(e.target.value)}
                placeholder="e.g. 5000"
                autoFocus
                className="w-full rounded-xl px-4 py-3 text-xl font-bold bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setBudget(editingCatId, 0);
                  setEditingCatId(null);
                }}
                className="px-4 py-3 rounded-xl bg-rose-500/12 text-rose-500 text-xs font-bold"
              >
                {t.budget.clearLimit}
              </button>
              <button type="submit" className="flex-1 py-3 rounded-xl hero-gradient text-white text-sm font-bold">
                {t.categories.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Recurring Rule Modal */}
      {showRuleModal && (
        <div
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => e.target === e.currentTarget && setShowRuleModal(false)}
        >
          <form
            onSubmit={saveRule}
            className="w-full sm:max-w-md glass-sheet rounded-t-[2rem] sm:rounded-[2rem] overflow-hidden flex flex-col max-h-[90dvh]"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
              <h3 className="text-base font-bold">{t.budget.addRecurring}</h3>
              <button type="button" onClick={() => setShowRuleModal(false)} className="p-1.5 rounded-full bg-[var(--bg-elevated)]">
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto hide-scrollbar">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--bg-elevated)]">
                {(['expense', 'income'] as const).map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => {
                      setRuleType(tp);
                      const match = categories.filter((c) => c.type === tp || c.type === 'both');
                      if (match.length > 0) setRuleCatId(match[0].id);
                    }}
                    className={cn(
                      'py-2 rounded-xl text-xs font-bold',
                      ruleType === tp
                        ? tp === 'expense'
                          ? 'bg-rose-500 text-white'
                          : 'bg-emerald-600 text-white'
                        : 'text-[var(--text-muted)]'
                    )}
                  >
                    {tp === 'expense' ? t.tx.expense : t.tx.income}
                  </button>
                ))}
              </div>

              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0.01"
                required
                value={ruleAmount}
                onChange={(e) => setRuleAmount(e.target.value)}
                placeholder="৳ 0"
                className="w-full rounded-xl px-4 py-3 text-xl font-bold bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              />

              <select
                value={ruleCatId}
                onChange={(e) => setRuleCatId(e.target.value)}
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              >
                {ruleMatchingCats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getCategoryLabel(c, settings.language)}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-4 gap-1.5">
                {FREQUENCIES.map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setRuleFreq(freq)}
                    className={cn(
                      'py-2 rounded-xl text-xs font-semibold border',
                      ruleFreq === freq
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                    )}
                  >
                    {t.frequencies[freq]}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setRuleMethod(pm)}
                    className={cn(
                      'px-3 py-1 rounded-full text-xs font-semibold border',
                      ruleMethod === pm
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                    )}
                  >
                    {t.paymentMethods[pm]}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                  {t.budget.startDate}
                </label>
                <input
                  type="date"
                  required
                  value={ruleStart}
                  onChange={(e) => setRuleStart(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                />
              </div>

              <input
                type="text"
                value={ruleNote}
                onChange={(e) => setRuleNote(e.target.value)}
                placeholder={t.modal.notePlaceholder}
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              />
            </div>

            <div className="px-5 pt-3 pb-safe border-t border-[var(--border-subtle)]">
              <button type="submit" className="w-full py-3.5 rounded-2xl hero-gradient text-white font-bold text-sm">
                {t.modal.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
