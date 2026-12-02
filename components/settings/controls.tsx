'use client';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';

export type IconType = LucideIcon;
export interface Opt<T extends string = string> {
  id: T;
  label: string;
}

/** Spesifikasi kontrol sebuah pengaturan. Semua nilai dan aksi terhubung ke store nyata (tidak ada tombol dekoratif). */
export type Spec =
  | { t: 'switch'; value: boolean; onChange: (v: boolean) => void }
  | { t: 'select'; value: string; options: Opt[]; onChange: (v: string) => void }
  | { t: 'slider'; value: number; min: number; max: number; step: number; onChange: (v: number) => void; shown: string; marks?: [string, string] }
  | { t: 'action'; onClick: () => void; danger?: boolean; trailing?: string }
  | { t: 'link'; href: string; trailing?: string }
  | { t: 'info'; value?: string }
  | { t: 'body'; body: ReactNode };

export interface Item {
  id: string;
  cat: string;
  group: string;
  Icon: IconType;
  title: string;
  desc?: string;
  kw?: string; // kata kunci tambahan untuk pencarian
  spec: Spec;
}

export function Switch({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" data-on={on} className="gs-switch2">
      <span>
        <Check size={14} strokeWidth={3} />
      </span>
    </span>
  );
}

export function IconTile({ Icon, danger }: { Icon: IconType; danger?: boolean }) {
  return (
    <span className="gs-icon" data-danger={danger ? 'true' : undefined}>
      <Icon size={19} strokeWidth={2} aria-hidden="true" />
    </span>
  );
}

function Head({ Icon, title, desc, danger, tag }: { Icon: IconType; title: string; desc?: string; danger?: boolean; tag?: string }) {
  return (
    <>
      <IconTile Icon={Icon} danger={danger} />
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-medium leading-5 ${danger ? 'text-red-400' : 'text-fg'}`}>{title}</span>
        {desc && <span className="mt-0.5 block text-[13px] leading-[18px] text-muted">{desc}</span>}
        {tag && <span className="mt-0.5 block text-[11px] font-medium text-accent">{tag}</span>}
      </span>
    </>
  );
}

const PAD = 'flex items-center gap-3 px-3.5 py-3';

/** Satu baris pengaturan. Bentuk (tombol/tautan/pilihan/slider) mengikuti `spec`. */
export function SettingRow({ item, tag }: { item: Item; tag?: string }) {
  const { spec, Icon, title, desc } = item;
  if (spec.t === 'switch') {
    return (
      <button role="switch" aria-checked={spec.value} onClick={() => spec.onChange(!spec.value)} className={`gs-row ${PAD}`}>
        <Head Icon={Icon} title={title} desc={desc} tag={tag} />
        <Switch on={spec.value} />
      </button>
    );
  }
  if (spec.t === 'select') {
    const cur = spec.options.find((o) => o.id === spec.value);
    return (
      <div className={`gs-row ${PAD}`}>
        <Head Icon={Icon} title={title} desc={desc} tag={tag} />
        <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-accent" aria-hidden="true">
          {cur?.label}
          <ChevronDown size={16} />
        </span>
        <select aria-label={title} value={spec.value} onChange={(e) => spec.onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
          {spec.options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }
  if (spec.t === 'slider') {
    const pct = ((spec.value - spec.min) / (spec.max - spec.min)) * 100;
    return (
      <div className="gs-row px-3.5 py-3">
        <div className="flex items-center gap-3">
          <Head Icon={Icon} title={title} desc={desc} tag={tag} />
          <span className="shrink-0 text-sm font-medium tabular-nums text-accent">{spec.shown}</span>
        </div>
        <input
          type="range"
          min={spec.min}
          max={spec.max}
          step={spec.step}
          value={spec.value}
          onChange={(e) => spec.onChange(Number(e.target.value))}
          aria-label={title}
          aria-valuetext={spec.shown}
          style={{ '--p': `${pct}%` } as CSSProperties}
          className="range mt-1"
        />
        {spec.marks && (
          <div className="-mt-1 flex justify-between px-0.5 text-[11px] text-muted">
            <span>{spec.marks[0]}</span>
            <span>{spec.marks[1]}</span>
          </div>
        )}
      </div>
    );
  }
  if (spec.t === 'action') {
    return (
      <button onClick={spec.onClick} className={`gs-row ${PAD}`}>
        <Head Icon={Icon} title={title} desc={desc} danger={spec.danger} tag={tag} />
        {spec.trailing && <span className="shrink-0 text-sm text-muted">{spec.trailing}</span>}
      </button>
    );
  }
  if (spec.t === 'link') {
    return (
      <Link href={spec.href} className={`gs-row ${PAD}`}>
        <Head Icon={Icon} title={title} desc={desc} tag={tag} />
        {spec.trailing && <span className="shrink-0 text-sm text-muted">{spec.trailing}</span>}
        <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
      </Link>
    );
  }
  if (spec.t === 'info') {
    return (
      <div className={`gs-row ${PAD}`}>
        <Head Icon={Icon} title={title} desc={desc} tag={tag} />
        {spec.value && <span className="max-w-[45%] shrink-0 text-right text-sm text-muted">{spec.value}</span>}
      </div>
    );
  }
  return (
    <div className="gs-row px-3.5 py-3">
      <div className="flex items-start gap-3">
        <Head Icon={Icon} title={title} desc={desc} tag={tag} />
      </div>
      <div className="mt-3">{spec.body}</div>
    </div>
  );
}

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mt-6" aria-label={title}>
      {title && <h2 className="mb-2 px-1 text-sm font-semibold text-accent">{title}</h2>}
      <div className="gs-group">{children}</div>
    </section>
  );
}

/** Pilihan bergaya tile (tema, aksen, dst). */
export function OptionTiles<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string; Icon?: IconType }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className="gs-opt flex h-[4.5rem] flex-col items-center justify-center gap-1.5 rounded-2xl border border-[var(--gs-edge)] bg-fg/5 text-[13px] font-medium text-fg">
          {o.Icon && <o.Icon size={22} strokeWidth={1.9} aria-hidden="true" />}
          {o.label}
        </button>
      ))}
    </div>
  );
}
