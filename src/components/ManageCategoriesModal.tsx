import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Plus, Pencil, Trash2 } from 'lucide-react';
import type { AppLanguage, Category, CategoryScope } from '../types';
import { getCategoryLabel, getT } from '../i18n';
import { cn, localizeDigits } from '../utils';
import { CATEGORY_COLORS, CATEGORY_ICON_NAMES, CategoryIcon } from './Icon';
import { useAppStore } from '../store';

export function ManageCategoriesModal({
  onClose,
  language,
  bnNumerals,
}: {
  onClose: () => void;
  language: AppLanguage;
  bnNumerals: boolean;
}) {
  const t = getT(language);
  const { categories, transactions, addCategory, updateCategory, deleteCategory } = useAppStore();

  const [editing, setEditing] = useState<Category | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [scope, setScope] = useState<CategoryScope>('expense');
  const [icon, setIcon] = useState(CATEGORY_ICON_NAMES[0]);
  const [color, setColor] = useState(CATEGORY_COLORS[0]);

  const startAdd = () => {
    setEditing(null);
    setName('');
    setNameBn('');
    setScope('expense');
    setIcon(CATEGORY_ICON_NAMES[0]);
    setColor(CATEGORY_COLORS[0]);
    setIsAdding(true);
    setConfirmDeleteId(null);
  };

  const startEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setNameBn(cat.nameBn ?? '');
    setScope(cat.type);
    setIcon(cat.icon);
    setColor(cat.color);
    setIsAdding(false);
    setConfirmDeleteId(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (isAdding) {
      addCategory({
        name: name.trim(),
        nameBn: nameBn.trim() || undefined,
        type: scope,
        icon,
        color,
      });
    } else if (editing) {
      updateCategory(editing.id, {
        name: name.trim(),
        nameBn: nameBn.trim() || undefined,
        type: scope,
        icon,
        color,
      });
    }
    setIsAdding(false);
    setEditing(null);
  };

  const txCountByCat = (id: string) => transactions.filter((tx) => tx.categoryId === id).length;

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: '100%', opacity: 0.7 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 30, stiffness: 360 }}
        className="w-full sm:max-w-md glass-sheet text-[var(--text-primary)] rounded-t-[2rem] sm:rounded-[2rem] max-h-[90dvh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)] shrink-0">
          <h2 className="text-lg font-bold">
            {isAdding ? t.categories.addNew : editing ? t.categories.editTitle : t.categories.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-secondary)]"
          >
            <X size={18} />
          </button>
        </div>

        {isAdding || editing ? (
          <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
            <div className="flex-1 overflow-y-auto hide-scrollbar px-5 py-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                  {t.categories.nameEn}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Tea & Snacks"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                  {t.categories.nameBn}
                </label>
                <input
                  type="text"
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  placeholder="যেমন: চা ও নাস্তা"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  {t.categories.type}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['expense', 'income', 'both'] as CategoryScope[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setScope(s)}
                      className={cn(
                        'py-2 rounded-xl text-xs font-semibold border',
                        scope === s
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                      )}
                    >
                      {s === 'expense'
                        ? t.categories.scopeExpense
                        : s === 'income'
                          ? t.categories.scopeIncome
                          : t.categories.scopeBoth}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  {t.categories.icon}
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {CATEGORY_ICON_NAMES.map((iconName) => (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setIcon(iconName)}
                      className={cn(
                        'aspect-square rounded-xl flex items-center justify-center border',
                        icon === iconName
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-transparent bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      )}
                    >
                      <CategoryIcon name={iconName} size={18} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  {t.categories.color}
                </label>
                <div className="grid grid-cols-8 gap-2">
                  {CATEGORY_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={cn(
                        'w-full aspect-square rounded-full transition-transform',
                        color === c ? 'scale-110 ring-2 ring-offset-2 ring-[var(--text-primary)] ring-offset-[var(--bg-surface)]' : ''
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="px-5 pt-3 pb-safe border-t border-[var(--border-subtle)] flex gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditing(null);
                }}
                className="flex-1 py-3 rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold text-sm"
              >
                {t.categories.cancel}
              </button>
              <button
                type="submit"
                className="flex-1 py-3 rounded-2xl hero-gradient text-white font-bold text-sm"
              >
                {t.categories.save}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto hide-scrollbar px-5 py-3 space-y-2">
              {categories.map((cat) => {
                const count = txCountByCat(cat.id);
                const confirming = confirmDeleteId === cat.id;
                return (
                  <div
                    key={cat.id}
                    className="rounded-2xl p-3 bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]"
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
                          <p className="text-sm font-semibold truncate">{getCategoryLabel(cat, language)}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {cat.type === 'expense'
                              ? t.categories.scopeExpense
                              : cat.type === 'income'
                                ? t.categories.scopeIncome
                                : t.categories.scopeBoth}
                            {count > 0 ? ` • ${localizeDigits(count, bnNumerals)}` : ''}
                          </p>
                        </div>
                      </div>

                      {!confirming ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (categories.length <= 1) return;
                              setConfirmDeleteId(cat.id);
                            }}
                            disabled={categories.length <= 1}
                            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 disabled:opacity-30"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-surface)]"
                          >
                            {t.categories.cancel}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteCategory(cat.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-500 text-white"
                          >
                            {t.categories.confirmDelete}
                          </button>
                        </div>
                      )}
                    </div>
                    {confirming && count > 0 && (
                      <p className="text-[11px] text-amber-500 mt-2 font-medium">
                        {localizeDigits(count, bnNumerals)} {t.categories.deleteWarn}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="px-5 pt-3 pb-safe border-t border-[var(--border-subtle)] shrink-0">
              <button
                type="button"
                onClick={startAdd}
                className="w-full py-3.5 rounded-2xl hero-gradient text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/20"
              >
                <Plus size={18} strokeWidth={2.5} />
                {t.categories.addNew}
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
