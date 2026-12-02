'use client';
import { useEffect } from 'react';
import { startFpsGuard } from '@/lib/perf';
import { useSettings } from '@/stores/settings';
import { toast } from '@/stores/toast';

/** Menurunkan efek kaca otomatis bila FPS terus rendah (hanya pada mode performa "Otomatis"). */
export default function PerfGuard() {
  const pref = useSettings((s) => s.perf);
  const perf = useSettings((s) => s.perfResolved);
  useEffect(() => {
    if (pref !== 'auto' || perf === 'lite') return;
    return startFpsGuard(() => {
      useSettings.getState().degrade();
      toast('Mode hemat aktif otomatis agar tetap lancar. Ubah di Pengaturan.');
    });
  }, [pref, perf]);
  return null;
}
