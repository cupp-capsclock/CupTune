'use client';
import { ArrowLeft, ChevronRight, Search, SearchX, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LogoMark } from './Logo';
import { Group, IconTile, SettingRow } from './settings/controls';
import type { Item } from './settings/controls';
import { APP_VERSION, CATS, useItems } from './settings/useItems';

let pushedInApp = false; // true bila detail dibuka dari daftar di sesi ini, jadi tombol kembali = history.back()

function groupBy(items: Item[]): [string, Item[]][] {
  const m = new Map<string, Item[]>();
  for (const it of items) m.set(it.group, [...(m.get(it.group) ?? []), it]);
  return [...m.entries()];
}

export default function SettingsView() {
  const router = useRouter();
  const params = useSearchParams();
  const k = params.get('k');
  const cat = CATS.find((c) => c.id === k) ?? null;
  const items = useItems();
  const [q, setQ] = useState('');
  const prev = useRef<string | null | undefined>(undefined);
  const anim = prev.current === undefined ? '' : cat ? 'gs-enter' : 'gs-back';

  useEffect(() => {
    if (prev.current !== undefined) window.scrollTo({ top: 0 });
    prev.current = k && cat ? k : null;
  }, [k, cat]);

  const open = (id: string) => {
    pushedInApp = true;
    router.push(`/pengaturan?k=${id}`);
  };
  const back = () => {
    if (cat) {
      if (pushedInApp) router.back();
      else router.replace('/pengaturan');
    } else if (typeof history !== 'undefined' && history.length > 1) router.back();
    else router.push('/');
  };

  const term = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!term) return [];
    const words = term.split(/\s+/);
    return items.filter((it) => {
      const c = CATS.find((x) => x.id === it.cat);
      const hay = `${it.title} ${it.desc ?? ''} ${it.kw ?? ''} ${it.group} ${c?.title ?? ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [items, term]);

  return (
    <div className="gs-page mx-auto max-w-2xl">
      <div className="sticky top-0 z-30 -mx-4 bg-ybg/90 px-4 pt-[env(safe-area-inset-top)] md:-mx-8 md:px-8">
        <div className="flex h-14 items-center gap-1">
          <button onClick={back} aria-label="Kembali" className="y-press -ml-2 flex h-11 w-11 items-center justify-center rounded-full text-fg">
            <ArrowLeft size={24} aria-hidden="true" />
          </button>
          {cat && <h1 className="gs-enter truncate text-lg font-semibold">{cat.title}</h1>}
        </div>
      </div>

      <div key={cat?.id ?? 'home'} className={anim}>
        {!cat ? (
          <>
            <h1 className="mt-1 text-[34px] font-bold leading-10 tracking-tight">Pengaturan</h1>
            <p className="mt-1 text-sm text-muted">Sesuaikan tampilan, pemutaran, dan data CupTune.</p>

            <label className="gs-search mt-5">
              <Search size={20} className="shrink-0 text-muted" aria-hidden="true" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari pengaturan" aria-label="Cari pengaturan" enterKeyHint="search" className="min-w-0 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
              {q && (
                <button type="button" onClick={() => setQ('')} aria-label="Hapus pencarian" className="y-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted">
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </label>

            {term ? (
              results.length === 0 ? (
                <div className="mt-12 flex flex-col items-center gap-3 text-center text-muted" role="status">
                  <SearchX size={36} aria-hidden="true" />
                  <p className="text-sm">Tidak ada pengaturan yang cocok dengan “{q.trim()}”.</p>
                </div>
              ) : (
                <>
                  <p className="mt-5 px-1 text-sm font-semibold text-accent" role="status">{results.length} hasil</p>
                  <div className="gs-group mt-2">
                    {results.map((it) => (
                      <SettingRow key={it.id} item={it} tag={CATS.find((c) => c.id === it.cat)?.title} />
                    ))}
                  </div>
                </>
              )
            ) : (
              [...new Set(CATS.map((c) => c.section))].map((sec) => (
                <Group key={sec} title={sec}>
                  {CATS.filter((c) => c.section === sec).map((c) => (
                    <button key={c.id} onClick={() => open(c.id)} className="gs-row flex items-center gap-3 px-3.5 py-3.5">
                      <IconTile Icon={c.Icon} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium leading-5">{c.title}</span>
                        <span className="mt-0.5 block text-[13px] leading-[18px] text-muted">{c.desc}</span>
                      </span>
                      <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
                    </button>
                  ))}
                </Group>
              ))
            )}
          </>
        ) : (
          <>
            {cat.id === 'tentang' && (
              <div className="gs-group mt-2">
                <div className="gs-row flex items-center gap-4 px-4 py-5">
                  <LogoMark size={56} />
                  <div>
                    <h2 className="text-lg font-semibold leading-6">CupTune</h2>
                    <p className="text-sm text-muted">Your Music, Your Mood. · v{APP_VERSION}</p>
                  </div>
                </div>
              </div>
            )}
            {groupBy(items.filter((it) => it.cat === cat.id)).map(([g, list]) => (
              <Group key={g} title={g}>
                {list.map((it) => (
                  <SettingRow key={it.id} item={it} />
                ))}
              </Group>
            ))}
            {cat.note && <p className="mt-5 px-1 text-[13px] leading-5 text-muted">{cat.note}</p>}
          </>
        )}
      </div>
    </div>
  );
}
