import type { Metadata, Viewport } from 'next';
import { Poppins } from 'next/font/google';
import AppShell from '@/components/AppShell';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'CupTune — Your Music, Your Mood.', template: '%s · CupTune' },
  description: 'CupTune is a lightweight music discovery and playback experience built by MkdirCup.',
  authors: [{ name: 'MkdirCup' }],
  applicationName: 'CupTune',
  appleWebApp: { capable: true, title: 'CupTune', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#000000',
};

const poppins = Poppins({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--font-poppins' });

// Terapkan tema tersimpan sebelum render pertama agar tidak berkedip.
const THEME_SCRIPT = `try{var s=JSON.parse(localStorage.getItem('cuptune:settings')||'{}'),d=document.documentElement;var t=s.theme||'dark';d.dataset.theme=t==='system'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):t;if(s.glass)d.dataset.glass=s.glass;if(s.accent)d.dataset.accent=s.accent;if(s.motion)d.dataset.motion=s.motion;if(s.textSize)d.dataset.text=s.textSize;if(s.font)d.dataset.font=s.font;d.dataset.perf=(s.perf==='lite'||(s.perf!=='full'&&localStorage.getItem('cuptune:perf-auto')==='lite'))?'lite':'full'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={poppins.variable} suppressHydrationWarning data-theme="dark" data-accent="sky" data-motion="system" data-glass="medium" data-perf="full" data-text="md" data-font="system">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
