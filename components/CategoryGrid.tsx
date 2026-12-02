'use client';
import Link from 'next/link';
import { Section } from './Section';

export interface Category {
  id: string;
  label: string;
  q?: string; // dipakai sebagai pencarian
}

/** Grid kategori: 4 baris, mengalir ke kanan. Kategori suasana (mood) memakai tombol; genre membuka pencarian. */
export default function CategoryGrid({ title, subtitle, items, selected, onSelect }: { title: string; subtitle?: string; items: Category[]; selected?: string | null; onSelect?: (id: string) => void }) {
  return (
    <Section title={title} subtitle={subtitle} kind="cards">
      <div className="grid w-max grid-flow-col grid-rows-4 gap-x-2.5 gap-y-2 [grid-auto-columns:9.75rem] md:[grid-auto-columns:11rem]">
        {items.map((c) => {
          const on = selected === c.id;
          const cls = `y-press flex h-11 items-center rounded-lg px-3.5 text-left text-[15px] font-medium ${on ? 'bg-lav text-lav-fg' : 'bg-ytile text-ytext'}`;
          return c.q ? (
            <Link key={c.id} href={`/cari?q=${encodeURIComponent(c.q)}`} className={cls}>
              <span className="truncate">{c.label}</span>
            </Link>
          ) : (
            <button key={c.id} onClick={() => onSelect?.(c.id)} aria-pressed={on} className={cls}>
              <span className="truncate">{c.label}</span>
            </button>
          );
        })}
      </div>
    </Section>
  );
}
