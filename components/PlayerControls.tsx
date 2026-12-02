'use client';
import { Loader2, Pause, Play, Volume1, Volume2, VolumeX } from 'lucide-react';
import { useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { fmtTime } from '@/lib/format';
import { usePlayer } from '@/stores/player';
import { useProgress } from '@/stores/progress';

export function PlayPauseButton({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' | 'plain' }) {
  const status = usePlayer((s) => s.status);
  const toggle = usePlayer((s) => s.toggle);
  const Icon = status === 'loading' ? Loader2 : status === 'playing' ? Pause : Play;
  const label = status === 'playing' ? 'Jeda' : status === 'loading' ? 'Memuat, tekan untuk menjeda' : 'Putar';
  const cls = size === 'plain' ? 'flex h-20 w-20 items-center justify-center rounded-full text-tone-on active:scale-90' : size === 'lg' ? 'glass-btn-primary play-main h-[76px] w-[76px] shadow-[0_0_44px_-4px_rgb(var(--accent)/0.65),inset_0_1px_0_rgb(255_255_255/0.55)]' : size === 'md' ? 'glass-btn-primary h-11 w-11' : 'glass-btn-primary h-10 w-10';
  const px = size === 'plain' ? 44 : size === 'lg' ? 34 : 20;
  return (
    <button onClick={toggle} aria-label={label} className={`${cls} transition-transform`}>
      <span key={status} className="inline-flex animate-pop">
        <Icon size={px} className={status === 'loading' ? 'animate-spin' : ''} fill={status === 'loading' ? 'none' : 'currentColor'} aria-hidden="true" />
      </span>
    </button>
  );
}

export function ProgressLine() {
  const pos = useProgress((s) => s.position);
  const dur = useProgress((s) => s.duration);
  const pct = dur > 0 ? Math.min(100, (pos / dur) * 100) : 0;
  return (
    <div className="absolute inset-x-7 bottom-[3px] h-[3px] overflow-hidden rounded-full bg-white/10" aria-hidden="true">
      <div className="h-full rounded-full bg-gradient-to-r from-accent to-[rgb(var(--cover2))] shadow-[0_0_8px_rgb(var(--accent))] transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function SeekBar({ flat = false, middle }: { flat?: boolean; middle?: ReactNode }) {
  const pos = useProgress((s) => s.position);
  const dur = useProgress((s) => s.duration);
  const seek = usePlayer((s) => s.seek);
  const [drag, setDrag] = useState<number | null>(null);
  const dragging = useRef(false);
  const value = drag ?? pos;
  const pct = dur > 0 ? Math.min(100, Math.max(0, (value / dur) * 100)) : 0;
  const commit = (v: number) => {
    dragging.current = false;
    setDrag(null);
    seek(v);
  };
  const x = `calc(12px + (100% - 24px) * ${pct / 100})`;
  const motion = drag === null ? 'transition-[width,left] duration-300 ease-out' : '';
  // Input transparan di atas bar: tetap slider native, jadi sentuh/geser/keyboard untuk seek tetap bekerja.
  const input = (
    <input
      type="range"
      min={0}
      max={dur > 0 ? Math.floor(dur) : 1}
      step={1}
      value={Math.min(value, dur > 0 ? dur : 1)}
      disabled={dur <= 0}
      aria-label="Posisi lagu"
      aria-valuetext={`${fmtTime(value)} dari ${fmtTime(dur)}`}
      onPointerDown={() => (dragging.current = true)}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (dragging.current) setDrag(v);
        else seek(v);
      }}
      onPointerUp={(e) => commit(Number((e.target as HTMLInputElement).value))}
      onPointerCancel={() => commit(pos)}
      className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
    />
  );
  const times = (
    <div className={flat ? 'mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center text-[17px] tabular-nums text-white' : 'flex justify-between px-1 text-xs font-medium tabular-nums text-tone-on/80'}>
      <span>{fmtTime(value)}</span>
      {flat && <span>{middle}</span>}
      <span className="text-right">{dur > 0 ? fmtTime(dur) : '--:--'}</span>
    </div>
  );
  if (flat) {
    return (
      <div>
        <div className="relative h-8">
          <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-white/[0.28]">
            <div className={`h-full rounded-full bg-[#e8e8e8] ${drag === null ? 'transition-[width] duration-300 ease-out' : ''}`} style={{ width: `${pct}%` }} />
          </div>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_1px_6px_rgb(0_0_0/0.45)] transition-opacity duration-150 ${drag !== null ? 'opacity-100' : 'opacity-0'}`}
            style={{ left: `${pct}%` }}
          />
          {input}
        </div>
        {times}
      </div>
    );
  }
  return (
    <div>
      <div className="relative h-10">
        {/* alur kaca */}
        <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 overflow-hidden rounded-full border border-white/15 bg-white/10 shadow-[inset_0_2px_5px_rgb(0_0_0/0.4)]">
          <div className={`relative h-full rounded-full bg-gradient-to-r from-accent to-[rgb(var(--cover2))] shadow-[0_0_14px_rgb(var(--accent)/0.7)] ${motion}`} style={{ width: x }}>
            <span className="absolute inset-x-2 top-[2px] h-[3px] rounded-full bg-white/45" />
          </div>
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70 bg-[radial-gradient(circle_at_35%_30%,#fff,rgb(215_225_255/0.85))] shadow-[0_2px_10px_rgb(0_0_0/0.45),0_0_16px_rgb(var(--accent)/0.75)] ${motion} ${drag !== null ? 'scale-125' : ''}`}
          style={{ left: x, transition: drag === null ? undefined : 'transform .15s var(--ease-spring)' }}
        />
        {input}
      </div>
      {times}
    </div>
  );
}

/** Baris volume: ikon bisu · slider · ikon suara penuh. */
export function VolumeRow() {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const setVolume = usePlayer((s) => s.setVolume);
  const toggleMute = usePlayer((s) => s.toggleMute);
  const v = muted ? 0 : volume;
  const Low = muted || volume === 0 ? VolumeX : Volume1;
  return (
    <div className="flex items-center gap-3.5">
      <button onClick={toggleMute} aria-label={muted ? 'Aktifkan suara' : 'Bisukan'} aria-pressed={muted} className="flex h-10 w-6 shrink-0 items-center justify-center text-white/70 active:scale-90">
        <Low size={21} aria-hidden="true" />
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={v}
        onChange={(e) => setVolume(Number(e.target.value))}
        aria-label="Volume"
        style={{ '--p': `${v}%` } as CSSProperties}
        className="range-flat min-w-0"
      />
      <button onClick={() => setVolume(100)} aria-label="Volume maksimum" className="flex h-10 w-6 shrink-0 items-center justify-center text-white/70 active:scale-90">
        <Volume2 size={21} aria-hidden="true" />
      </button>
    </div>
  );
}

export function VolumeControl({ className = '' }: { className?: string }) {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const setVolume = usePlayer((s) => s.setVolume);
  const toggleMute = usePlayer((s) => s.toggleMute);
  const Icon = muted || volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button onClick={toggleMute} aria-label={muted ? 'Aktifkan suara' : 'Bisukan'} aria-pressed={muted} className="glass-btn h-10 w-10">
        <Icon size={20} aria-hidden="true" />
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={muted ? 0 : volume}
        onChange={(e) => setVolume(Number(e.target.value))}
        aria-label="Volume"
        style={{ '--p': `${muted ? 0 : volume}%` } as CSSProperties}
        className="range min-w-0"
      />
    </div>
  );
}
