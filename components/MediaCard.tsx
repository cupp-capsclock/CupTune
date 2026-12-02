'use client';
import { MoreVertical, Music2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

interface Props {
  title: string;
  subtitle: string;
  thumb?: string;
  round?: boolean;
  wide?: boolean; // thumbnail 16:9 (video musik)
  onClick?: () => void;
  href?: string;
  onMenu?: () => void;
  label: string;
}

/** Kartu carousel: sampul persegi (atau 16:9 / bulat), judul + subjudul satu baris. Tanpa kaca, tanpa blur. */
export default function MediaCard({ title, subtitle, thumb, round, wide, onClick, href, onMenu, label }: Props) {
  const [bad, setBad] = useState(false);
  const art = (
    <span className={`relative block w-full overflow-hidden bg-ytile ${wide ? 'aspect-video rounded-xl' : round ? 'aspect-square rounded-full' : 'aspect-square rounded-xl'}`}>
      {thumb && !bad ? (
        <img src={thumb} alt={`Sampul ${title}`} loading="lazy" decoding="async" onError={() => setBad(true)} className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-ysub">
          <Music2 size={28} aria-hidden="true" />
        </span>
      )}
    </span>
  );
  const text = (
    <span className={`mt-2 block ${round ? 'text-center' : ''}`}>
      <span className="block truncate text-[15px] font-medium leading-5 text-ytext">{title}</span>
      <span className="block truncate text-[13px] leading-[18px] text-ysub">{subtitle}</span>
    </span>
  );
  const cls = 'y-press block w-full text-left';
  return (
    <div className={`relative shrink-0 ${wide ? 'w-60 sm:w-72' : 'w-[8.75rem] sm:w-40'}`}>
      {href ? (
        <Link href={href} aria-label={label} className={cls}>
          {art}
          {text}
        </Link>
      ) : (
        <button onClick={onClick} aria-label={label} className={cls}>
          {art}
          {text}
        </button>
      )}
      {onMenu && (
        <button onClick={onMenu} aria-label={`Menu untuk ${title}`} className="absolute right-1.5 top-1.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white">
          <MoreVertical size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
