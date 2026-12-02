'use client';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useEq } from '@/stores/eq';
import { usePlayer } from '@/stores/player';
import { useLibrary } from '@/stores/library';
import { useSearches } from '@/stores/searches';
import { useSettings } from '@/stores/settings';
import ActionSheet from './ActionSheet';
import BottomNav from './BottomNav';
import MiniPlayer from './MiniPlayer';
import Header from './Header';
import PlayerEngine from './PlayerEngine';
import Sidebar from './Sidebar';
import PerfGuard from './PerfGuard';
import Toasts from './Toasts';

// Panel berat dimuat terpisah (code-split) agar halaman pertama lebih ringan.
const ExpandedPlayer = dynamic(() => import('./ExpandedPlayer'), { ssr: false });
const QueuePanel = dynamic(() => import('./QueuePanel'), { ssr: false });
const AddToPlaylistDialog = dynamic(() => import('./AddToPlaylistDialog'), { ssr: false });
const DialogHost = dynamic(() => import('./DialogHost'), { ssr: false });

/** Halaman yang tidak memakai Mini Player maupun Bottom Dock: Pengaturan dan semua turunannya (?k=… memakai rute yang sama). */
const isBare = (path: string | null) => !!path && (path === '/pengaturan' || path.startsWith('/pengaturan/'));

export default function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  // Dihitung dari pathname pada render yang sama dengan pergantian halaman, jadi tidak ada kedipan sesaat.
  const bare = isBare(path);

  // Musik tetap berjalan (PlayerEngine selalu terpasang); hanya UI-nya yang dilepas. Pemutar penuh ikut ditutup.
  useEffect(() => {
    if (bare) usePlayer.getState().setExpanded(false);
  }, [bare]);

  useEffect(() => {
    useSettings.getState().hydrate();
    useEq.getState().hydrate();
    useSearches.getState().hydrate();
    void useLibrary.getState().load();
  }, []);

  return (
    <div className="min-h-dvh">
      <div className="aurora" aria-hidden="true" />
      <a href="#main" className="sr-only z-[100] rounded bg-accent px-3 py-2 text-accent-fg focus:not-sr-only focus:fixed focus:left-2 focus:top-2">
        Lewati ke konten
      </a>
      <Sidebar />
      <div className="md:pl-60">
        <Header />
        <main
          id="main"
          className={`mx-auto max-w-5xl px-4 md:px-8 ${bare ? 'pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:pb-8' : 'pb-[calc(10.5rem+env(safe-area-inset-bottom))] md:pb-32'}`}
        >
          {children}
          <footer className="mt-12 border-t border-white/10 pt-4 text-center text-xs text-muted">© 2026 CupTune — Made by MkdirCup</footer>
        </main>
      </div>
      {!bare && <BottomNav />}
      {!bare && <MiniPlayer />}
      <ExpandedPlayer />
      <QueuePanel />
      <PlayerEngine />
      <PerfGuard />
      <ActionSheet />
      <AddToPlaylistDialog />
      <DialogHost />
      <Toasts />
    </div>
  );
}
