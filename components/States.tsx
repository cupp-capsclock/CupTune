'use client';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="glass flex items-start gap-3 rounded-3xl border-red-400/30 p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-300">
        <AlertTriangle size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-relaxed">{message}</p>
        {onRetry && (
          <button onClick={onRetry} className="glass-btn mt-3 h-10 gap-2 px-4 text-sm font-medium">
            <RefreshCw size={14} aria-hidden="true" /> Coba lagi
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="glass flex flex-col items-center gap-2 rounded-[2rem] border-dashed px-6 py-10 text-center">
      {icon && <div className="mb-1 flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 text-accent shadow-[0_0_36px_-8px_rgb(var(--accent)/0.55)]">{icon}</div>}
      <h3 className="font-semibold">{title}</h3>
      {text && <p className="max-w-xs text-sm text-muted">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function CardSkeleton({ wide = false }: { wide?: boolean }) {
  return (
    <div className={`shrink-0 ${wide ? 'w-60 sm:w-72' : 'w-[8.75rem] sm:w-40'}`} aria-hidden="true">
      <div className={`y-skel w-full rounded-xl ${wide ? 'aspect-video' : 'aspect-square'}`} />
      <div className="y-skel mt-2 h-3 w-4/5 rounded-full" />
      <div className="y-skel mt-1.5 h-3 w-1/2 rounded-full" />
    </div>
  );
}

export function RowSkeleton({ n = 6 }: { n?: number }) {
  return (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="glass flex items-center gap-3 rounded-2xl p-2">
          <div className="skeleton h-12 w-12 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-3/5 rounded-full" />
            <div className="skeleton h-3 w-2/5 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
