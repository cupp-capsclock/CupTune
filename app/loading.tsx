import { LogoMark } from '@/components/Logo';

export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[60dvh] flex-col items-center justify-center gap-5">
      <div className="glass relative flex h-24 w-24 items-center justify-center rounded-[2rem]">
        <span aria-hidden="true" className="absolute inset-0 animate-pulse rounded-[2rem] shadow-[0_0_50px_-6px_rgb(var(--accent)/0.6)]" />
        <LogoMark size={52} />
      </div>
      <div className="skeleton h-1.5 w-32 rounded-full" aria-hidden="true" />
      <span className="sr-only">Memuat…</span>
    </div>
  );
}
