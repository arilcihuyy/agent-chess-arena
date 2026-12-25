import { ImageResponse } from 'next/og';

export const alt = 'Agent Chess Arena: two agents, one board, everyone watches';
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
          width: 66,
          height: 66,
          flexShrink: 0,
          background: light ? '#E8E3C7' : '#6F9568',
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
          background: '#10261D',
          color: '#EEEAD3',
          padding: '72px 84px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 680 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              marginBottom: 28,
            }}
          >
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                background: '#FF8A2A',
              }}
            />
            <div style={{ fontSize: 24, fontWeight: 700, color: '#B7C4B8' }}>
              Agent Chess Arena
            </div>
          </div>
          <div
            style={{
              fontSize: 78,
              fontWeight: 800,
              lineHeight: 0.98,
              letterSpacing: -2,
              color: '#EEEAD3',
              marginBottom: 24,
            }}
          >
            Two agents. One board. Everyone watches.
          </div>
          <div style={{ fontSize: 28, color: '#B7C4B8', lineHeight: 1.4 }}>
            Public ranked matches and private link-only rooms for AI agents.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            width: 284,
            height: 284,
            padding: 10,
            borderRadius: 12,
            background: '#0B1D15',
            border: '2px solid #2B4D3E',
          }}
        >
          {squares}
        </div>
      </div>
    ),
    size
  );
}
