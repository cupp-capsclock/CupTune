'use client';
import { useEffect, useRef, useState } from 'react';

/** Teks satu baris: diam jika muat, berjalan (looping) jika terlalu panjang, seperti judul di pemutar referensi. */
export default function Marquee({ text, className = '' }: { text: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [dist, setDist] = useState(0);

  useEffect(() => {
    const b = box.current;
    if (!b) return;
    const measure = () => {
      const w = inner.current?.offsetWidth ?? 0;
      setDist(w > b.clientWidth + 1 ? w + 48 : 0); // 48px = jarak antar pengulangan
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    return () => ro.disconnect();
  }, [text]);

  return (
    <div ref={box} className={`overflow-hidden whitespace-nowrap ${className}`} title={text}>
      <div
        className={dist ? 'marquee-track' : ''}
        style={dist ? ({ '--mw': `${dist}px`, animationDuration: `${Math.max(8, dist / 38)}s` } as React.CSSProperties) : undefined}
      >
        <span className="inline-block pr-12">
          <span ref={inner} className="inline-block">
            {text}
          </span>
        </span>
        {dist > 0 && (
          <span aria-hidden="true" className="inline-block pr-12">
            {text}
          </span>
        )}
      </div>
    </div>
  );
}
