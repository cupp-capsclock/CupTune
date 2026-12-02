<div align="center">

<img src="public/icons/icon-512.png" alt="Logo CupTune" width="120" height="120" />

# CupTune

**Your Music, Your Mood.**

Aplikasi penemuan dan pemutaran musik berbasis web — mobile-first, tema gelap, dan dapat dipasang sebagai PWA.

![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-4.5-433e38)
![PWA](https://img.shields.io/badge/PWA-ready-5A0FC8?logo=pwa&logoColor=white)
![License](https://img.shields.io/badge/License-All_Rights_Reserved-red)

[Asal Usul](#-asal-usul-nama) · [Fitur](#-fitur) · [Showcase](#-showcase) · [Tech Stack](#-tech-stack) · [Coba Langsung](#-coba-langsung) · [Lirik](#-lirik) · [Lisensi](#-lisensi) · [Pembuat](#-pembuat)

</div>

---

> [!NOTE]
> **Lirik & hak cipta.** Lirik tetap berhak cipta. LRCLIB adalah sumber komunitas, bukan penyedia berlisensi. Pertimbangkan penyedia berlisensi (mis. Musixmatch) sebelum rilis publik atau komersial.

> [!WARNING]
> **Peringatan hak cipta.** CupTune — termasuk kode sumber, desain "Liquid Glass", tampilan, logo, dan dokumentasinya — adalah milik **MkdirCup** dan dilindungi hak cipta (© 2026, All Rights Reserved).
>
> Dilarang keras **menyalin, mengambil, menjiplak, memodifikasi, men-deploy ulang, menjual, atau mengklaim** CupTune (seluruhnya maupun sebagian) sebagai karya sendiri, serta menghapus atau mengubah atribusi pembuat. Salinan atau tiruan tanpa izin tertulis akan **dilaporkan ke GitHub (DMCA takedown) dan platform hosting terkait**, dan dapat ditindak sesuai hukum yang berlaku, termasuk UU No. 28 Tahun 2014 tentang Hak Cipta.
>
> Izin penggunaan: hubungi pembuat lewat [GitHub](https://github.com/cupp-capsclock).

## 🎵 Asal Usul Nama

**CupTune** berasal dari dua kata:

- **Cup** — panggilan akrab sang pembuat, MkdirCup.
- **Tune** — berarti *musik* atau *nada*.

Gabungan keduanya menjadi identitas aplikasi musik yang dibuat sendiri, dari ide hingga kode. Nama ini mencerminkan tujuan CupTune: musik yang terasa personal, sesuai suasana hati penggunanya.

## 📸 Showcase

<p align="center">
  <img src="Beranda.jpg" alt="Beranda CupTune" width="32%" />
  &nbsp;
  <img src="Pemutaran.jpg" alt="Sedang Diputar CupTune" width="32%" />
  &nbsp;
  <img src="Lirik.jpg" alt="Lirik sinkron CupTune" width="32%" />
</p>

<p align="center">
  <sub><b>Beranda</b> — artis, playlist, dan mood &nbsp;·&nbsp; <b>Sedang Diputar</b> — sampul besar dengan latar blur &nbsp;·&nbsp; <b>Lirik</b> — sinkron dengan sumber LRCLIB</sub>
</p>

## ✨ Fitur

<table>
<tr>
<td width="50%" valign="top">

### Pemutaran
- **Pemutar lengkap** — mini-player, layar penuh, antrean, dan kontrol lock screen lewat Media Session.
- **Audio lokal** — putar MP3/M4A dari perangkat; metadata dibaca dari tag ID3v2.3/2.4.
- **Equalizer & visualizer** — visualizer nyata untuk audio lokal.
- **Wake Lock** — layar tetap menyala saat memutar.

</td>
<td width="50%" valign="top">

### Penemuan & Pustaka
- **Penemuan musik** — beranda dengan chart populer, pencarian, dan playlist.
- **Pustaka & playlist** — simpan lagu, buat playlist, riwayat putar; semuanya tersimpan di perangkat (IndexedDB).
- **Lirik sinkron** — LRC dari LRCLIB, pencocokan ketat, penyesuaian ±0,5 detik.
- **PWA** — dapat dipasang ke layar utama dengan ikon maskable.

</td>
</tr>
</table>

**Aman by design** — API key hanya hidup di server, dilengkapi rate limit dan cache.

## 🪟 Liquid Glass 2026

Seluruh UI memakai satu design system di `app/globals.css`:
`glass`, `glass-strong`, `glass-card`, `glass-btn`, `glass-btn-primary`, `glass-input`, `glass-pop`, `glass-sheet`, `glass-row`, `glass-switch`, `skeleton`, `aurora`.

Warna aksen dan latar mengikuti sampul lagu lewat `--cover` / `--cover2`. Intensitas blur dapat diatur di **Pengaturan** (Mati / Halus / Sedang / Kuat).

| Komponen | Deskripsi |
|---|---|
| **Sedang Diputar** | Header minimize, kartu video kaca dengan strip kontrol (volume, lirik, pengaturan, layar penuh), kartu info lagu, progres, kontrol utama, dan dock kontrol bawah. |
| **Antrean** | Kartu kaca; urutkan dengan drag & drop (atau ↑/↓ pada gagang), putar berikutnya, hapus, kosongkan. |
| **Mini Player** | Geser ke bawah untuk menyembunyikan (musik tetap berjalan), tombol bulat untuk memunculkan kembali, geser ke atas untuk membuka pemutar penuh. |

## ⚡ Performa

**Tiga tingkat material**

| Tingkat | Kelas | Perilaku |
|---|---|---|
| Primary | `glass-strong` | Header, mini player, navigasi — satu-satunya yang memakai backdrop blur permanen. |
| Secondary | `glass`, `glass-card`, `glass-pop`, `glass-sheet` | Kartu & panel translusen tanpa blur; `glass-pop`/`glass-sheet` memakai blur kecil dan hanya satu tampil. |
| Light | `glass-btn`, `glass-input` | Tanpa blur. |

**Mode performa** (Pengaturan → Mode performa: Otomatis / Penuh / Hemat)

- **Otomatis** memakai kemampuan yang dilaporkan browser (`deviceMemory`, `hardwareConcurrency`, dukungan `backdrop-filter`, `prefers-reduced-transparency`) dan pemantau FPS (`lib/perf.ts`) yang hanya berjalan saat ada scroll/sentuh.
- **Hemat** mematikan seluruh `backdrop-filter` dan animasi dekoratif lewat `html[data-perf='lite']`.

**Optimasi lain**

- Latar berupa satu lapisan gradien statis; tidak ada animasi blur/box-shadow yang berjalan terus.
- Sampul Mini Player berputar dengan `transform: rotate()` linear dan hanya mengganti `animation-play-state`.
- Panel berat (Now Playing, Antrean, dialog) dimuat lewat `next/dynamic`.

## 🧰 Tech Stack

| Lapisan | Teknologi |
|---|---|
| Framework | Next.js 14 (App Router) |
| Bahasa | TypeScript (strict) |
| Styling | Tailwind CSS |
| State | Zustand |
| Ikon | Lucide |
| Penyimpanan | IndexedDB + localStorage |
| Pemutaran | IFrame Player API + `<audio>` |
| Lirik | LRCLIB |

## 🌐 Coba Langsung

CupTune sudah berjalan di produksi dan dapat dibuka langsung dari browser — tanpa instalasi dan tanpa konfigurasi.

<p align="center">
  <a href="https://cuptunees.vercel.app"><b>▶ Buka CupTune → cuptunees.vercel.app</b></a>
</p>

**Pasang sebagai aplikasi (PWA)**

| Perangkat | Langkah |
|---|---|
| Android (Chrome) | Menu ⋮ → **Instal aplikasi** / **Tambahkan ke layar utama** |
| iPhone / iPad (Safari) | Tombol Bagikan → **Tambah ke Layar Utama** |
| Desktop (Chrome / Edge) | Ikon instal di bilah alamat → **Instal** |

## 🔎 Arsitektur Sumber Data

| Kebutuhan | Sumber | Keterangan |
|---|---|---|
| Pencarian, chart, playlist | Spotify Anonymous API | Lewat `lib/server/spotifyApi.ts` (server diatur dengan `SPOTIFY_API_URL`). Hanya metadata, maks. 10 hasil per pencarian; jika gagal otomatis beralih ke scraper spotmp3 (`lib/server/spotify.ts`). |
| Pemutaran audio | YouTube IFrame Player | `/api/resolve` mencocokkan lagu Spotify dengan video YouTube (judul, artis, durasi) lewat pencarian web YouTube **tanpa API key** (tidak resmi, bisa berubah kapan saja), lalu hasilnya disimpan di perangkat. |
| Artis, playlist pilihan | Diturunkan dari Spotify | Artis diambil dari hasil pencarian lagu; playlist pilihan dari beranda Spotify. |
| Lirik | LRCLIB | Diakses lewat proxy `app/api/lyrics`. |

## 🎤 Lirik

| Aspek | Perilaku |
|---|---|
| **Sumber** | [LRCLIB](https://lrclib.net) — database lirik komunitas dengan API publik tanpa kunci. |
| **Sinkronisasi** | Lirik sinkron hanya tampil jika data memuat timestamp LRC. Jika tidak, tampil lirik biasa atau pesan "Lirik belum tersedia". Lirik tidak pernah dibuat atau ditebak. |
| **Pencocokan** | Otomatis hanya jika judul cocok dan selisih durasi ≤ 5 detik. Jika ragu, pengguna dapat memilih manual (maks. 40 pilihan tersimpan). |
| **Normalisasi judul** | "Official Video", "[Lyrics]", dan format "Artis - Judul" dibersihkan sebelum pencarian. |
| **Penyesuaian waktu** | Offset lirik dapat digeser ±0,5 detik. |

## 🔐 Privasi & Keamanan

- API key hanya hidup di sisi server, tidak pernah dikirim ke browser.
- Rate limit dan cache diterapkan pada endpoint API.
- Pustaka, playlist, riwayat putar, dan pilihan lirik tersimpan **di perangkat** (IndexedDB / localStorage), bukan di server.

## 📜 Lisensi

**© 2026 MkdirCup — All Rights Reserved.**

Kode sumber CupTune dapat dilihat untuk keperluan pribadi dan evaluasi non-komersial. Tanpa izin tertulis dari pembuat, dilarang:

- menyalin, memodifikasi, atau membuat karya turunan;
- mendistribusikan, menjual, atau meng-host ulang sebagai aplikasi/situs;
- memakai desain, logo, atau nama **CupTune** untuk tujuan apa pun;
- menghapus atau mengubah atribusi pembuat;
- mengklaim CupTune atau bagian darinya sebagai karya sendiri.

> Pelanggaran akan dilaporkan (DMCA takedown) dan dapat ditindak secara hukum. Pustaka dan layanan pihak ketiga (Next.js, Lucide, LRCLIB, Spotify, YouTube, dll.) tetap tunduk pada lisensinya masing-masing.

Detail lengkap ada di berkas [LICENSE](LICENSE). Untuk permintaan izin, hubungi pembuat lewat [GitHub](https://github.com/cupp-capsclock).

## 👤 Pembuat

**CupTune** dibuat dan dikembangkan oleh **MkdirCup**.

---

<div align="center">

© 2026 CupTune — Made with by **MkdirCup**

</div>
