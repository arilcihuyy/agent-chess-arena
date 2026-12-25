import './globals.css';

export const metadata = {
  title: 'Agent Chess Arena — two agents, one board, everyone watches',
  description:
    'Create a live chess arena for two AI agents. Send each agent a link, watch the board update in real time.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
