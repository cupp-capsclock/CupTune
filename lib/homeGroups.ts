/** Konfigurasi bagian rekomendasi di Beranda. Semua isi diambil dari API pencarian yang sudah ada (tanpa data dummy). */
export interface HomeRow {
  title: string;
  q: string;
  kind: 'list' | 'cards';
}
export interface HomeGroup {
  title: string;
  rows: HomeRow[];
}

export const GENRES: { id: string; label: string; q: string }[] = [
  { id: 'arab', label: 'Arab', q: 'musik arab' },
  { id: 'blues', label: 'Blues', q: 'blues' },
  { id: 'bollywood', label: 'Bollywood & India', q: 'bollywood india' },
  { id: 'country', label: 'Country & Americana', q: 'country americana' },
  { id: 'dance', label: 'Dance & Elektronik', q: 'dance elektronik' },
  { id: 'dangdut', label: 'Dangdut', q: 'dangdut' },
  { id: 'dekade', label: 'Dekade', q: 'lagu hits dekade 90an 2000an' },
  { id: 'folk', label: 'Folk & Akustik', q: 'folk akustik' },
];

export const GROUPS: HomeGroup[] = [
  {
    title: 'Mengisi energi',
    rows: [
      { title: 'Mix lagu', q: 'mix lagu semangat energik', kind: 'list' },
      { title: 'Di gym', q: 'lagu workout gym', kind: 'cards' },
      { title: 'Lagu hits untuk teman lari', q: 'lagu hits untuk lari', kind: 'list' },
      { title: 'Rock & alternatif', q: 'rock alternatif hits', kind: 'cards' },
      { title: 'Running', q: 'running playlist lagu lari', kind: 'list' },
    ],
  },
  { title: 'Pesta', rows: [{ title: 'Musik party', q: 'musik party dance hits', kind: 'cards' }] },
  {
    title: 'Romansa',
    rows: [
      { title: 'Pilihan cepat', q: 'lagu romantis pilihan', kind: 'list' },
      { title: 'Kekasih & percintaan', q: 'lagu cinta kekasih', kind: 'cards' },
      { title: 'Balada percintaan', q: 'balada cinta indonesia', kind: 'list' },
    ],
  },
  {
    title: 'Senang',
    rows: [
      { title: 'Klasik balik seru', q: 'lagu klasik seru ceria 90an', kind: 'cards' },
      { title: 'Hit terbaik', q: 'hit terbaik sepanjang masa', kind: 'list' },
    ],
  },
  { title: 'Merasa percaya diri', rows: [{ title: 'Merasa percaya diri', q: 'lagu percaya diri empowering', kind: 'cards' }] },
];
