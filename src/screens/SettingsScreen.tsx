import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Sun,
  Moon,
  Globe,
  Bell,
  Download,
  FileJson,
  Upload,
  SlidersHorizontal,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  X,
} from 'lucide-react';
import type { AppState, PaymentMethod } from '../types';
import { useAppStore } from '../store';
import { getT } from '../i18n';
import {
  buildTransactionsCsv,
  cn,
  getLocalDateStr,
  localizeDigits,
  saveAndShareTextFile,
  validateBackupPayload,
} from '../utils';

const THRESHOLDS = [70, 80, 90, 100];
const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'bkash', 'nagad', 'bank', 'card', 'other'];

export function SettingsScreen({
  onBack,
  onOpenManageCategories,
  onNotify,
}: {
  onBack: () => void;
  onOpenManageCategories: () => void;
  onNotify: (message: string, variant?: 'success' | 'error' | 'warning' | 'info') => void;
}) {
  const state = useAppStore();
  const { settings, updateSettings, importBackup, clearAllData, transactions, categories, budgets, recurringRules } = state;
  const t = getT(settings.language);
  const bn = settings.bnNumerals;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<Partial<AppState> | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);

  const handleExportCsv = async () => {
    try {
      const csv = buildTransactionsCsv({
        version: 2,
        transactions,
        categories,
        budgets,
        recurringRules,
        settings,
      });
      const filename = `hisabnikash-transactions-${getLocalDateStr()}.csv`;
      await saveAndShareTextFile(filename, csv, 'text/csv');
      onNotify(t.settings.exportSuccess, 'success');
    } catch {
      onNotify(t.settings.exportError, 'error');
    }
  };

  const handleBackupJson = async () => {
    try {
      const payload: AppState = {
        version: 2,
        transactions,
        categories,
        budgets,
        recurringRules,
        settings,
      };
      const json = JSON.stringify(payload, null, 2);
      const filename = `hisabnikash-backup-${getLocalDateStr()}.json`;
      await saveAndShareTextFile(filename, json, 'application/json');
      onNotify(t.settings.exportSuccess, 'success');
    } catch {
      onNotify(t.settings.exportError, 'error');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateBackupPayload(parsed);
        if (!validated.ok) {
          onNotify(validated.error, 'error');
          return;
        }
        setPendingRestore(validated.data);
      } catch {
        onNotify(t.settings.invalidJson, 'error');
      }
    };
    reader.readAsText(file);
  };

  const applyRestore = (mode: 'replace' | 'merge') => {
    if (!pendingRestore) return;
    importBackup(pendingRestore, mode);
    setPendingRestore(null);
    onNotify(t.settings.restoreSuccess, 'success');
  };

  return (
    <div className="flex-1 overflow-y-auto hide-scrollbar pb-nav-safe ambient-canvas">
      {/* Header */}
      <div className="pt-safe px-4 md:px-6 pb-3 glass-header sticky top-0 z-20">
        <div className="max-w-3xl mx-auto flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onBack}
            className="md:hidden w-9 h-9 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)]"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-xl font-extrabold">{t.settings.title}</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 md:px-6 pt-4 space-y-4">
        {/* Appearance */}
        <section className="app-card rounded-3xl p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
            {t.settings.appearance}
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'light' })}
              className={cn(
                'p-3.5 rounded-2xl border flex items-center gap-2.5 font-bold text-sm',
                settings.theme === 'light'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)]'
              )}
            >
              <Sun size={18} />
              {t.settings.light}
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'dark' })}
              className={cn(
                'p-3.5 rounded-2xl border flex items-center gap-2.5 font-bold text-sm',
                settings.theme === 'dark'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)]'
              )}
            >
              <Moon size={18} />
              {t.settings.dark}
            </button>
          </div>
        </section>

        {/* Language & Numbers */}
        <section className="app-card rounded-3xl p-4 space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Globe size={14} className="text-[var(--accent)]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {t.settings.language}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => updateSettings({ language: 'en' })}
              className={cn(
                'py-3 rounded-2xl border font-bold text-sm',
                settings.language === 'en'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)]'
              )}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ language: 'bn' })}
              className={cn(
                'py-3 rounded-2xl border font-bold text-sm',
                settings.language === 'bn'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)]'
              )}
            >
              বাংলা
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 px-1">
            <span className="text-sm font-semibold">{t.settings.bnNumerals}</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.bnNumerals}
              onClick={() => updateSettings({ bnNumerals: !settings.bnNumerals })}
              className={cn(
                'w-11 h-6 rounded-full p-0.5 transition-colors',
                settings.bnNumerals ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]/30'
              )}
            >
              <div
                className={cn(
                  'w-5 h-5 rounded-full bg-white shadow transition-transform',
                  settings.bnNumerals && 'translate-x-5'
                )}
              />
            </button>
          </div>
        </section>

        {/* Budget Alert & Default Payment */}
        <section className="app-card rounded-3xl p-4 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-1">
              <Bell size={14} className="text-amber-500" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t.settings.budgetAlerts}
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)] px-1">{t.settings.alertDesc}</p>
            <div className="grid grid-cols-4 gap-2 pt-1">
              {THRESHOLDS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => updateSettings({ budgetAlertThreshold: val })}
                  className={cn(
                    'py-2 rounded-xl text-xs font-bold border',
                    settings.budgetAlertThreshold === val
                      ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  )}
                >
                  {localizeDigits(val, bn)}%
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
              {t.settings.defaultMethod}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => updateSettings({ defaultPaymentMethod: pm })}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-semibold border',
                    settings.defaultPaymentMethod === pm
                      ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  )}
                >
                  {t.paymentMethods[pm]}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Manage Categories Shortcut */}
        <button
          type="button"
          onClick={onOpenManageCategories}
          className="w-full app-card rounded-3xl p-4 flex items-center gap-3 text-left"
        >
          <div className="w-10 h-10 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <SlidersHorizontal size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold">{t.settings.categoriesRow}</p>
            <p className="text-xs text-[var(--text-muted)]">{t.settings.categoriesRowDesc}</p>
          </div>
        </button>

        {/* Data & Backup */}
        <section className="app-card rounded-3xl p-4 space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
            {t.settings.dataBackup}
          </h2>

          <button
            type="button"
            onClick={handleExportCsv}
            className="w-full p-3.5 rounded-2xl bg-[var(--bg-elevated)]/70 hover:bg-[var(--bg-elevated)] flex items-center gap-3 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
              <Download size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold">{t.settings.exportCsv}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{t.settings.exportCsvDesc}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleBackupJson}
            className="w-full p-3.5 rounded-2xl bg-[var(--bg-elevated)]/70 hover:bg-[var(--bg-elevated)] flex items-center gap-3 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
              <FileJson size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold">{t.settings.backupJson}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{t.settings.backupJsonDesc}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full p-3.5 rounded-2xl bg-[var(--bg-elevated)]/70 hover:bg-[var(--bg-elevated)] flex items-center gap-3 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
              <Upload size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold">{t.settings.restoreJson}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{t.settings.restoreJsonDesc}</p>
            </div>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </section>

        {/* Danger Zone */}
        <section className="app-card rounded-3xl p-4 space-y-3 border-rose-500/20">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
              <AlertTriangle size={18} />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-rose-500">{t.settings.eraseTitle}</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                {t.settings.eraseDesc}
              </p>
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            {confirmErase && (
              <button
                type="button"
                onClick={() => setConfirmErase(false)}
                className="px-4 py-2.5 rounded-xl bg-[var(--bg-elevated)] text-xs font-bold"
              >
                {t.categories.cancel}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!confirmErase) {
                  setConfirmErase(true);
                  return;
                }
                clearAllData();
                setConfirmErase(false);
                onNotify(t.settings.clearedToast, 'warning');
              }}
              className={cn(
                'px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5',
                confirmErase
                  ? 'bg-rose-500 text-white'
                  : 'bg-rose-500/12 text-rose-500'
              )}
            >
              <Trash2 size={14} />
              {confirmErase ? t.settings.confirmErase : t.settings.eraseBtn}
            </button>
          </div>
        </section>

        {/* About */}
        <section className="app-card rounded-3xl p-4 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl p-0.5 bg-emerald-900/20 border border-white/20 shadow-md shrink-0">
            <img
              src="./app-icon.png"
              alt={t.appName}
              className="w-full h-full rounded-[0.9rem] object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-extrabold">{t.appName}</h3>
              <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-bold">
                Version 2.0.0
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 flex items-center gap-1 leading-snug">
              <ShieldCheck size={12} className="text-emerald-500 shrink-0" />
              {t.settings.offlineNote}
            </p>
          </div>
        </section>
      </div>

      {/* Restore Mode Modal */}
      {pendingRestore && (
        <div
          className="fixed inset-0 z-[130] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setPendingRestore(null)}
        >
          <div className="w-full max-w-sm glass-sheet rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{t.settings.restoreModeTitle}</h3>
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="p-1.5 rounded-full bg-[var(--bg-elevated)]"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              {t.settings.restoreSummary}:{' '}
              <strong>{localizeDigits(pendingRestore.transactions?.length ?? 0, bn)}</strong>{' '}
              {t.tx.entries},{' '}
              <strong>{localizeDigits(pendingRestore.categories?.length ?? 0, bn)}</strong>{' '}
              {t.budget.categoriesTitle.toLowerCase()}.
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => applyRestore('merge')}
                className="w-full py-3 rounded-2xl hero-gradient text-white font-bold text-sm"
              >
                {t.settings.restoreMerge}
              </button>
              <button
                type="button"
                onClick={() => applyRestore('replace')}
                className="w-full py-3 rounded-2xl bg-amber-500/15 text-amber-500 font-bold text-sm"
              >
                {t.settings.restoreReplace}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
