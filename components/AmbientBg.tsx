'use client';
import { memo, useEffect, useRef, useState } from 'react';

/**
 * Latar dinamis dari sampul album: gambar sampul diperbesar, di-blur ±42px dan dijenuhkan, lalu memenuhi seluruh layar.
 * Saat lagu berganti, lapisan baru memudar masuk (crossfade 0,8 dtk) di atas lapisan lama, sehingga transisi halus.
 * Lapisan bersifat statis (tidak dianimasikan selain opacity), jadi blur hanya dihitung sekali per lagu.
 * Dimatikan oleh mode hemat / glass mati lewat kelas `.art-bg` (lihat globals.css).
 */
function AmbientBg({ src }: { src?: string }) {
  const [layers, setLayers] = useState<{ src: string; k: number }[]>([]);
  const counter = useRef(0);

  useEffect(() => {
    if (!src) {
      setLayers([]);
      return;
    }
    let off = false;
    const add = () => {
      if (off) return;
      setLayers((l) => (l[l.length - 1]?.src === src ? l : [...l.slice(-1), { src, k: ++counter.current }]));
    };
    const img = new Image();
    img.decoding = 'async';
    img.onload = add;
    img.onerror = () => undefined; // sampul gagal dimuat: pertahankan latar sebelumnya
    img.src = src;
    return () => {
      off = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [src]);

  // Setelah lapisan baru selesai memudar, buang lapisan lama.
  useEffect(() => {
    if (layers.length < 2) return;
    const t = setTimeout(() => setLayers((l) => l.slice(-1)), 900);
    return () => clearTimeout(t);
  }, [layers]);

  return (
    <>
      {layers.map((l) => (
        <div
          key={l.k}
          aria-hidden="true"
          className={`art-bg bg-layer absolute ${layers.length > 1 && l.k !== layers[0].k ? 'bg-fade' : ''}`}
          style={{ backgroundImage: `url("${l.src.replace(/"/g, '%22')}")` }}
        />
      ))}
    </>
  );
}

export default memo(AmbientBg);
