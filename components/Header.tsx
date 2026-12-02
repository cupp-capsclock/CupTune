'use client';
import { History, ListMusic, Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePlayer } from '@/stores/player';
import { Wordmark } from './Logo';

/** Header ringkas: logo di kiri, tiga ikon di kanan, latar datar (tanpa kaca/blur). Aman terhadap status bar Android. */
export default function Header() {
  const count = usePlayer((s) => s.queue.length);
  const path = usePathname();
  if (path === '/pengaturan') return null; // Pengaturan memakai header sendiri (tombol kembali + judul)
  const btn = 'y-press relative flex h-11 w-11 items-center justify-center rounded-full text-ysub hover:text-ytext';
  return (
    <header className="sticky top-0 z-30 bg-ybg px-4 pt-[env(safe-area-inset-top)] md:px-8">
      <div className="flex h-12 items-center justify-between">
        <Link href="/" className="md:invisible" aria-label="CupTune, ke Beranda">
          <Wordmark />
        </Link>
        <div className="-mr-2 flex items-center">
          <Link href="/pustaka?tab=riwayat" className={btn} aria-label="Riwayat pemutaran" data-tip="Riwayat">
            <History size={24} aria-hidden="true" />
          </Link>
          <button onClick={() => usePlayer.getState().setQueueOpen(true)} className={btn} aria-label={`Antrean, ${count} lagu`} data-tip="Antrean">
            <ListMusic size={24} aria-hidden="true" />
            {count > 0 && <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-lav px-1 text-center text-[10px] font-bold leading-4 text-lav-fg">{count > 99 ? '99+' : count}</span>}
          </button>
          <Link href="/pengaturan" className={btn} aria-label="Pengaturan" data-tip="Pengaturan">
            <Settings size={24} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
