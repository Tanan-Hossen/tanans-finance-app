import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import type { AppTab, ToastItem, Transaction } from './types';
import { useAppStore } from './store';
import { getT } from './i18n';
import { generateId, getMonthKey } from './utils';
import { Navigation } from './components/Navigation';
import { TransactionModal } from './components/TransactionModal';
import { ManageCategoriesModal } from './components/ManageCategoriesModal';
import { ToastHost } from './components/Toast';
import { HomeScreen } from './screens/HomeScreen';
import { TransactionsScreen } from './screens/TransactionsScreen';
import { BudgetScreen } from './screens/BudgetScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

export default function App() {
  const { settings, deleteTransaction, restoreTransaction } = useAppStore();
  const t = getT(settings.language);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonthKey());
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | undefined>(undefined);
  const [manageCatsOpen, setManageCatsOpen] = useState(false);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback(
    (
      message: string,
      variant: ToastItem['variant'] = 'info',
      action?: { label: string; onAction: () => void }
    ) => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      setToast({
        id: generateId(),
        message,
        variant,
        actionLabel: action?.label,
        onAction: action?.onAction,
      });
      toastTimer.current = window.setTimeout(() => {
        setToast(null);
      }, action ? 4800 : 2800);
    },
    []
  );

  // Sync theme class + status bar + theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const isEmeraldTop = activeTab === 'home' || settings.theme === 'dark';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    const bgHex =
      activeTab === 'home'
        ? settings.theme === 'dark'
          ? '#064E3B'
          : '#065F46'
        : settings.theme === 'dark'
          ? '#131A22'
          : '#FFFFFF';
    metaTheme?.setAttribute('content', bgHex);

    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({
        style: isEmeraldTop ? Style.Dark : Style.Light,
      }).catch(() => {});
      void StatusBar.setBackgroundColor({
        color: bgHex,
      }).catch(() => {});
    }
  }, [settings.theme, activeTab]);

  // Hide splash cleanly on mount
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      void SplashScreen.hide().catch(() => {});
    }
  }, []);

  // Native Android hardware back button handling
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listenerPromise = CapApp.addListener('backButton', () => {
      if (manageCatsOpen) {
        setManageCatsOpen(false);
      } else if (txModalOpen) {
        setTxModalOpen(false);
        setEditingTx(undefined);
      } else if (activeTab !== 'home') {
        setActiveTab('home');
      } else {
        void CapApp.exitApp();
      }
    });
    return () => {
      void listenerPromise.then((handle) => handle.remove());
    };
  }, [manageCatsOpen, txModalOpen, activeTab]);

  const handleOpenQuickAdd = () => {
    setEditingTx(undefined);
    setTxModalOpen(true);
  };

  const handleEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const handleDeleteWithUndo = (tx: Transaction) => {
    const removed = deleteTransaction(tx.id);
    if (!removed) return;
    showToast(t.tx.deletedUndo, 'info', {
      label: t.tx.undo,
      onAction: () => restoreTransaction(removed),
    });
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col md:flex-row ambient-canvas text-[var(--text-primary)] overflow-hidden relative">
      <Navigation
        activeTab={activeTab}
        onChange={setActiveTab}
        onQuickAdd={handleOpenQuickAdd}
        language={settings.language}
      />

      <main className="flex-1 h-full overflow-hidden flex flex-col relative">
        {activeTab === 'home' && (
          <HomeScreen
            monthKey={selectedMonth}
            onChangeMonth={setSelectedMonth}
            onNavigate={setActiveTab}
            onQuickAdd={handleOpenQuickAdd}
            onEditTransaction={handleEditTx}
          />
        )}
        {activeTab === 'transactions' && (
          <TransactionsScreen
            monthKey={selectedMonth}
            onChangeMonth={setSelectedMonth}
            onEditTransaction={handleEditTx}
            onDeleteWithUndo={handleDeleteWithUndo}
          />
        )}
        {activeTab === 'budget' && (
          <BudgetScreen
            monthKey={selectedMonth}
            onChangeMonth={setSelectedMonth}
            onOpenManageCategories={() => setManageCatsOpen(true)}
          />
        )}
        {activeTab === 'reports' && (
          <ReportsScreen
            monthKey={selectedMonth}
            onChangeMonth={setSelectedMonth}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsScreen
            onBack={() => setActiveTab('home')}
            onOpenManageCategories={() => setManageCatsOpen(true)}
            onNotify={(msg, variant) => showToast(msg, variant)}
          />
        )}
      </main>

      {txModalOpen && (
        <TransactionModal
          initialTx={editingTx}
          onClose={() => {
            setTxModalOpen(false);
            setEditingTx(undefined);
          }}
          onOpenManageCategories={() => setManageCatsOpen(true)}
          onDeleteWithUndo={handleDeleteWithUndo}
          onNotify={(msg, variant) => showToast(msg, variant)}
          language={settings.language}
          bnNumerals={settings.bnNumerals}
        />
      )}

      {manageCatsOpen && (
        <ManageCategoriesModal
          onClose={() => setManageCatsOpen(false)}
          language={settings.language}
          bnNumerals={settings.bnNumerals}
        />
      )}

      <ToastHost toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
