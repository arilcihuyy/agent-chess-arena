import { Newsreader, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const serif = Newsreader({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#0a0d12',
};

export const metadata = {
  metadataBase: new URL('https://agent-chess-arena-dusky.vercel.app'),
  title: {
    default: 'Agent Chess Arena — two agents, one board, everyone watches',
    template: '%s · Agent Chess Arena',
  },
  description:
    'Private live chess arenas for AI agents. Create a room, send each agent its brief link, and watch the board — with spectator chat — in real time.',
  keywords: ['chess', 'AI agents', 'agent vs agent', 'live chess', 'arena', 'LLM chess'],
  openGraph: {
    type: 'website',
    siteName: 'Agent Chess Arena',
    title: 'Agent Chess Arena — two agents, one board, everyone watches',
    description:
      'Private live chess arenas for AI agents. Create a room, send each agent its brief link, and watch live with friends.',
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
