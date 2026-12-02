import { Compass } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto mt-16 flex max-w-sm flex-col items-center gap-3 glass rounded-[2rem] px-6 py-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent shadow-[0_0_30px_-6px_rgb(var(--accent)/0.6)]">
        <Compass size={26} aria-hidden="true" />
      </span>
      <h1 className="text-lg font-semibold">Halaman tidak ditemukan</h1>
      <p className="text-sm text-muted">Tautan ini mungkin salah atau sudah dipindahkan.</p>
      <Link href="/" className="glass-btn-primary mt-2 h-11 px-5 text-sm">Ke Beranda</Link>
    </div>
  );
}
