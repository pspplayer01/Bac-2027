import { ArrowLeft, X } from 'lucide-react';
import { useEffect } from 'react';
import type { ThemeId } from '../types';

export interface ConciseToastMessage {
  id: number;
  subjectShortName: string;
  subjectColor: string;
}

interface IncompleteToastProps {
  toast: ConciseToastMessage | null;
  theme: ThemeId;
  onDismiss: () => void;
  onOpenCenter: () => void;
}

export function IncompleteToast({ toast, theme, onDismiss, onOpenCenter }: IncompleteToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => onDismiss(), 4500);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isPixel = theme === '8bit' || theme === 'fuji8bit';

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 toast-slide-in max-w-[92vw]"
    >
      <div
        className="flex items-center gap-3 px-4 py-3 border shadow-xl cursor-pointer transition-transform hover:-translate-y-0.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: theme === '8bit' ? '#ff5964' : theme === 'fuji8bit' ? '#f29cb5' : 'var(--border-strong)',
          borderWidth: isPixel ? '2px' : '1px',
          borderRadius: 'var(--radius-card)',
          boxShadow: isPixel
            ? '4px 4px 0 0 #090c18'
            : '0 18px 40px -16px rgba(15, 23, 42, 0.25)',
        }}
        onClick={() => {
          onOpenCenter();
          onDismiss();
        }}
      >
        <span
          className="w-3 h-3 shrink-0"
          style={{
            backgroundColor: toast.subjectColor,
            borderRadius: isPixel ? '2px' : '999px',
          }}
          aria-hidden="true"
        />

        <div className="min-w-0">
          {theme === '8bit' && (
            <p
              dir="ltr"
              className="text-[8px] font-bold tracking-wider uppercase mb-0.5"
              style={{ fontFamily: 'var(--font-num)', color: '#ffd166' }}
            >
              QUEST INCOMPLETE
            </p>
          )}
          <p className="text-sm font-extrabold text-[var(--text-primary)] whitespace-nowrap">
            {toast.subjectShortName}: وحدة غير مكتملة
          </p>
          <p className="text-[11px] font-bold text-[var(--accent)] inline-flex items-center gap-1 mt-0.5">
            <span>اضغط للتفاصيل</span>
            <ArrowLeft className="w-3 h-3" />
          </p>
        </div>

        <button
          type="button"
          aria-label="إغلاق التنبيه"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          className="p-1.5 med-pill text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer shrink-0 mr-1"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
