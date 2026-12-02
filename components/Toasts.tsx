'use client';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useToast } from '@/stores/toast';

export default function Toasts() {
  const toasts = useToast((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[100] flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'err' ? 'alert' : 'status'}
          className={`glass-pop pointer-events-auto flex max-w-sm items-center gap-2.5 !rounded-full py-2.5 pl-3 pr-4 text-sm ${t.kind === 'err' ? '!border-red-400/50 text-red-200' : ''}`}
          style={{ transformOrigin: 'top center' }}
        >
          {t.kind === 'err' ? <AlertCircle size={18} className="shrink-0 text-red-300" aria-hidden="true" /> : <CheckCircle2 size={18} className="shrink-0 text-accent" aria-hidden="true" />}
          <span className="min-w-0">{t.msg}</span>
        </div>
      ))}
    </div>
  );
}
