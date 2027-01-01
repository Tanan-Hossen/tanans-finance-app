import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import type { AppLanguage } from '../types';
import { formatMonthYear, getMonthKey, shiftMonthKey } from '../utils';

export function MonthSelector({
  monthKey,
  onChange,
  language,
  bnNumerals,
  variant = 'surface',
}: {
  monthKey: string;
  onChange: (next: string) => void;
  language: AppLanguage;
  bnNumerals: boolean;
  variant?: 'surface' | 'glass';
}) {
  const currentMonth = getMonthKey();
  const isCurrent = monthKey === currentMonth;

  const wrapperClass =
    variant === 'glass'
      ? 'hero-glass-btn text-white'
      : 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]';

  const btnClass =
    variant === 'glass'
      ? 'hover:bg-white/15 text-white/95'
      : 'hover:bg-[var(--bg-surface)] text-[var(--text-secondary)]';

  return (
    <div className={`inline-flex items-center gap-0.5 rounded-full px-1 py-1 ${wrapperClass}`}>
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, -1))}
        className={`w-7 h-7 rounded-full flex items-center justify-center ${btnClass}`}
        aria-label={language === 'bn' ? 'আগের মাস' : 'Previous month'}
      >
        <ChevronLeft size={16} />
      </button>
      <button
        type="button"
        onClick={() => !isCurrent && onChange(currentMonth)}
        className="px-2.5 py-0.5 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap leading-snug"
        title={isCurrent ? undefined : language === 'bn' ? 'চলতি মাসে যান' : 'Jump to current month'}
      >
        <Calendar size={13} className={variant === 'glass' ? 'opacity-85' : 'text-[var(--accent)]'} />
        <span>{formatMonthYear(monthKey, language, bnNumerals)}</span>
      </button>
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, 1))}
        className={`w-7 h-7 rounded-full flex items-center justify-center ${btnClass}`}
        aria-label={language === 'bn' ? 'পরের মাস' : 'Next month'}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
