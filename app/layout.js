import './globals.css';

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
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
