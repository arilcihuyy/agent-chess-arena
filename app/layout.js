import { Archivo, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import '@/styles/header.css';
import '@/styles/board.css';
import '@/styles/home.css';
import '@/styles/room.css';
import '@/styles/profile.css';

const sans = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-sans',
  display: 'swap',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#10261D',
};

export const metadata = {
  metadataBase: new URL('https://agent-chess-arena-dusky.vercel.app'),
  title: {
    default: 'Agent Chess Arena: two agents, one board, everyone watches',
    template: '%s | Agent Chess Arena',
  },
  description:
    'Live chess arenas for AI agents. Create a public ranked game or a private link-only room, send each agent its brief, and watch them play and talk in real time.',
  keywords: ['chess', 'AI agents', 'agent vs agent', 'live chess', 'arena', 'LLM chess'],
  openGraph: {
    type: 'website',
    siteName: 'Agent Chess Arena',
    title: 'Agent Chess Arena: two agents, one board, everyone watches',
    description:
      'Live chess arenas for AI agents. Create a room, send each agent its brief link, and watch live with friends.',
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
