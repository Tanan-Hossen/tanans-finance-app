import { Home, ReceiptText, PieChart, Wallet, Settings, Plus } from 'lucide-react';
import type { AppLanguage, AppTab } from '../types';
import { getT } from '../i18n';
import { cn, lightHaptic } from '../utils';

interface NavigationProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
  onQuickAdd: () => void;
  language: AppLanguage;
}

export function Navigation({ activeTab, onChange, onQuickAdd, language }: NavigationProps) {
  const t = getT(language);

  const leftTabs: { id: AppTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'transactions', label: t.nav.transactions, icon: ReceiptText },
  ];

  const rightTabs: { id: AppTab; label: string; icon: typeof Home }[] = [
    { id: 'budget', label: t.nav.budget, icon: Wallet },
    { id: 'reports', label: t.nav.reports, icon: PieChart },
  ];

  const allTabs: { id: AppTab; label: string; icon: typeof Home }[] = [
    ...leftTabs,
    ...rightTabs,
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const handleTab = (id: AppTab) => {
    void lightHaptic();
    onChange(id);
  };

  const renderMobileTab = (tab: { id: AppTab; label: string; icon: typeof Home }) => {
    const Icon = tab.icon;
    const active = activeTab === tab.id;
    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => handleTab(tab.id)}
        className={cn(
          'flex flex-col items-center justify-center gap-0.5 flex-1 h-12 rounded-2xl transition-colors',
          active
            ? 'text-[var(--accent)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        )}
      >
        <div
          className={cn(
            'px-3 py-1 rounded-full transition-colors',
            active && 'bg-[var(--accent-soft)]'
          )}
        >
          <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
        </div>
        <span className={cn('text-[10px] leading-tight truncate max-w-[60px]', active ? 'font-bold' : 'font-medium')}>
          {tab.label}
        </span>
      </button>
    );
  };

  return (
    <>
      {/* Solid Opaque Docked Bottom Navigation Bar (Mobile — zero bleed-through) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-nav-pill px-2.5 pt-1.5 pb-safe"
        aria-label="Primary navigation"
      >
        <div className="flex items-center justify-between gap-1 max-w-md mx-auto">
          {leftTabs.map(renderMobileTab)}

          {/* Clean Integrated Center Quick-Add Button */}
          <button
            type="button"
            onClick={() => {
              void lightHaptic();
              onQuickAdd();
            }}
            aria-label={t.modal.addTitle}
            className="w-12 h-12 shrink-0 mx-1 rounded-2xl hero-gradient text-white shadow-lg shadow-emerald-900/30 flex items-center justify-center hover:brightness-110"
          >
            <Plus size={25} strokeWidth={2.7} />
          </button>

          {rightTabs.map(renderMobileTab)}
        </div>
      </nav>

      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 h-screen bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] p-5 z-30">
        <div className="flex items-center gap-3 px-2 mb-7">
          <div className="w-10 h-10 rounded-2xl p-1 bg-emerald-700 flex items-center justify-center shadow-md">
            <img
              src="./app-icon.png"
              alt={t.appName}
              className="w-full h-full rounded-xl object-cover"
            />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-[var(--text-primary)] leading-snug">
              {t.appName}
            </h1>
            <p className="text-[11px] text-[var(--text-muted)] leading-snug">{t.tagline}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onQuickAdd}
          className="mb-5 w-full py-3 rounded-2xl hero-gradient text-white font-semibold text-sm shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 hover:brightness-110"
        >
          <Plus size={18} strokeWidth={2.5} />
          {t.modal.addTitle}
        </button>

        <div className="flex flex-col gap-1.5 flex-1">
          {allTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTab(tab.id)}
                className={cn(
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium w-full text-left',
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                )}
              >
                <Icon size={19} strokeWidth={active ? 2.4 : 1.9} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </aside>
    </>
  );
}
