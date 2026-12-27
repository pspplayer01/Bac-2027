import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

interface SlideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function SlideDrawer({ open, onClose, title, subtitle, children }: SlideDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md h-full med-modal-surface !rounded-none border-r border-[var(--border-strong)] shadow-2xl flex flex-col drawer-slide"
      >
        <div className="px-6 py-5 border-b border-[var(--border-color)] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            {subtitle && (
              <p className="text-xs font-bold text-[var(--accent)] mb-1">{subtitle}</p>
            )}
            <h2 className="text-lg font-extrabold text-[var(--text-primary)] leading-snug">
              <bdi>{title}</bdi>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 med-pill inline-flex items-center justify-center shrink-0 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </aside>
    </div>
  );
}
