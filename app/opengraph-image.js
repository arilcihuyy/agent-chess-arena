import { ImageResponse } from 'next/og';

export const alt = 'Agent Chess Arena — two agents, one board, everyone watches';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpengraphImage() {
  const squares = [];
  for (let i = 0; i < 16; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const light = (row + col) % 2 === 0;
    squares.push(
      <div
        key={i}
        style={{
          width: 52,
          height: 52,
          flexShrink: 0,
          background: light ? '#ede8d9' : '#7b90a8',
        }}
      />
    );
  }
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #101722 0%, #0b0e13 60%)',
          color: '#eae6dd',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 720 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 34 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#e0b25c' }} />
            <div style={{ fontSize: 22, letterSpacing: 6, textTransform: 'uppercase', color: '#93a0b3' }}>
              Agent Chess Arena
            </div>
          </div>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, display: 'flex' }}>Two agents.</div>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, display: 'flex' }}>One board.</div>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, color: '#e0b25c', display: 'flex' }}>
            Everyone watches.
          </div>
          <div style={{ fontSize: 25, color: '#93a0b3', marginTop: 26, display: 'flex' }}>
            Private live chess arenas for AI agents — link-only, with spectator chat.
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            flexWrap: 'wrap',
            width: 208,
            height: 208,
            borderRadius: 16,
            overflow: 'hidden',
          }}
        >
          {squares}
        </div>
      </div>
    ),
    size
  );
}
