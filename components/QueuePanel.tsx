'use client';
import { GripVertical, ListMusic, SkipForward, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent as RPointerEvent } from 'react';
import { fmtTime } from '@/lib/format';
import { confirmDialog } from '@/stores/dialogs';
import { usePlayer } from '@/stores/player';
import Artwork from './Artwork';
import { EmptyState } from './States';
import { NowBars } from './TrackRow';

const GAP = 8; // jarak antar kartu (px), dipakai untuk menggeser kartu saat drag
type Drag = { from: number; to: number };

export default function QueuePanel() {
  const open = usePlayer((s) => s.queueOpen);
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const status = usePlayer((s) => s.status);
  const p = usePlayer.getState;

  const scrollRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const origin = useRef({ y: 0, scroll: 0, h: 0 });
  const lastTo = useRef(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        p().setQueueOpen(false);
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [open, p]);

  // Kunci unik per lagu (antrean boleh memuat id yang sama lebih dari sekali).
  const keys = useMemo(() => {
    const seen = new Map<string, number>();
    return queue.map((t) => {
      const n = (seen.get(t.id) ?? 0) + 1;
      seen.set(t.id, n);
      return `${t.id}#${n}`;
    });
  }, [queue]);

  if (!open) return null;

  const clear = async () => {
    if (queue.length <= 1) return;
    if (await confirmDialog({ title: 'Kosongkan antrean?', message: 'Semua lagu setelah lagu yang sedang diputar akan dihapus dari antrean.', confirmLabel: 'Kosongkan', danger: true })) p().clearQueue();
  };

  /* ───────── Drag & drop (Pointer Events; hanya lewat gagang, jadi scroll & ketukan tetap normal) ───────── */
  const targetAt = (clientY: number) => {
    const ul = listRef.current;
    if (!ul) return 0;
    const y = clientY - ul.getBoundingClientRect().top;
    const kids = Array.from(ul.children) as HTMLElement[];
    let to = 0;
    kids.forEach((k, i) => {
      if (y >= k.offsetTop) to = i;
    });
    return to;
  };

  const onDown = (e: RPointerEvent<HTMLButtonElement>, i: number) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const kid = listRef.current?.children[i] as HTMLElement | undefined;
    origin.current = { y: e.clientY, scroll: scrollRef.current?.scrollTop ?? 0, h: (kid?.offsetHeight ?? 64) + GAP };
    lastTo.current = i;
    setDrag({ from: i, to: i });
    if (typeof navigator.vibrate === 'function') navigator.vibrate(10);
  };

  const onMove = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const sc = scrollRef.current;
    if (sc) {
      // gulir otomatis di dekat tepi atas/bawah daftar
      const r = sc.getBoundingClientRect();
      if (e.clientY < r.top + 56) sc.scrollTop -= 12;
      else if (e.clientY > r.bottom - 56) sc.scrollTop += 12;
    }
    // Kartu yang diseret digerakkan langsung lewat DOM (transform), tanpa render ulang React per gerakan.
    const dy = e.clientY - origin.current.y + ((sc?.scrollTop ?? 0) - origin.current.scroll);
    const el = listRef.current?.children[drag.from] as HTMLElement | undefined;
    if (el) el.style.transform = `translateY(${dy}px) scale(1.03)`;
    // State hanya berubah saat posisi tujuan berpindah, sehingga render ulang jarang terjadi.
    const to = targetAt(e.clientY);
    if (to !== lastTo.current) {
      lastTo.current = to;
      setDrag({ from: drag.from, to });
    }
  };

  const onUp = () => {
    if (drag && drag.from !== drag.to) p().moveInQueue(drag.from, drag.to);
    setDrag(null);
  };

  // Alternatif keyboard untuk gagang: ↑ / ↓ memindahkan lagu satu posisi.
  const onKeyHandle = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key === 'ArrowUp' && i > 0) {
      e.preventDefault();
      p().moveInQueue(i, i - 1);
    } else if (e.key === 'ArrowDown' && i < queue.length - 1) {
      e.preventDefault();
      p().moveInQueue(i, i + 1);
    }
  };

  const shift = (i: number) => {
    if (!drag) return 0;
    if (i === drag.from) return 0;
    if (drag.from < drag.to && i > drag.from && i <= drag.to) return -origin.current.h;
    if (drag.from > drag.to && i >= drag.to && i < drag.from) return origin.current.h;
    return 0;
  };

  return (
    <div className="fixed inset-0 z-[75] flex justify-end" role="presentation">
      <div className="absolute inset-0 animate-fade bg-black/50" onClick={() => p().setQueueOpen(false)} />
      <aside role="dialog" aria-modal="true" aria-label="Antrean pemutaran" className="glass-strong relative flex h-full w-full animate-slide-in flex-col pt-[env(safe-area-inset-top)] sm:max-w-sm sm:rounded-l-[2rem]">
        <header className="flex items-center justify-between gap-2 px-4 pb-3 pt-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Antrean</h2>
            <p className="text-xs text-muted">
              {queue.length} lagu{queue.length > 1 ? ' · tahan gagang ⋮⋮ untuk mengurutkan' : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={clear} disabled={queue.length <= 1} className="glass-btn h-10 gap-1.5 px-4 text-sm">
              <Trash2 size={15} aria-hidden="true" /> Kosongkan
            </button>
            <button onClick={() => p().setQueueOpen(false)} aria-label="Tutup antrean" className="glass-btn h-10 w-10">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div ref={scrollRef} className={`no-scrollbar flex-1 overflow-y-auto px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] ${drag ? 'select-none' : ''}`}>
          {queue.length === 0 ? (
            <EmptyState icon={<ListMusic size={30} aria-hidden="true" />} title="Antrean kosong" text="Putar lagu atau pilih “Tambah ke antrean” dari menu lagu." />
          ) : (
            <ul ref={listRef} className="relative space-y-2">
              {queue.map((t, i) => {
                const cur = i === index;
                const dragging = drag?.from === i;
                return (
                  <li
                    key={keys[i]}
                    data-active={cur}
                    style={{ transform: dragging ? 'scale(1.03)' : `translateY(${shift(i)}px)`, transition: dragging ? 'none' : drag ? 'transform .2s var(--ease-liquid)' : undefined, zIndex: dragging ? 5 : undefined }}
                    className={`glass-card flex items-center gap-1 !rounded-2xl ${dragging ? 'ring-1 ring-accent/60' : ''}`}
                  >
                    <button
                      onPointerDown={(e) => onDown(e, i)}
                      onPointerMove={onMove}
                      onPointerUp={onUp}
                      onPointerCancel={() => setDrag(null)}
                      onKeyDown={(e) => onKeyHandle(e, i)}
                      aria-label={`Ubah urutan ${t.title}. Gunakan panah atas dan bawah.`}
                      className="flex h-14 w-9 shrink-0 cursor-grab touch-none items-center justify-center text-muted active:cursor-grabbing"
                    >
                      <GripVertical size={18} aria-hidden="true" />
                    </button>
                    <button onClick={() => p().jumpTo(i)} aria-label={`Putar ${t.title}`} aria-current={cur ? 'true' : undefined} className="flex min-w-0 flex-1 items-center gap-3 py-2 text-left">
                      <Artwork track={t} size={44} className="!rounded-xl shadow-md" />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm ${cur ? 'font-semibold text-accent' : 'font-medium'}`}>{t.title}</span>
                        <span className="block truncate text-xs text-muted">
                          {cur && status === 'playing' ? 'Sedang diputar · ' : cur ? 'Lagu saat ini · ' : ''}
                          {t.artist}
                          {t.durationSec ? ` · ${fmtTime(t.durationSec)}` : ''}
                        </span>
                      </span>
                      {cur && status === 'playing' && <NowBars />}
                    </button>
                    {i > index + 1 && (
                      <button onClick={() => p().playNextFromQueue(i)} aria-label={`Putar ${t.title} berikutnya`} className="glass-btn !border-transparent !bg-transparent !shadow-none h-9 w-9 text-muted">
                        <SkipForward size={16} aria-hidden="true" />
                      </button>
                    )}
                    <button onClick={() => p().removeFromQueue(i)} aria-label={`Hapus ${t.title} dari antrean`} className="glass-btn !border-transparent !bg-transparent !shadow-none mr-1 h-9 w-9 text-muted">
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
