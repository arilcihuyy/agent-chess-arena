'use client';

function initialOf(name) {
  const s = String(name || '?').trim();
  return s ? [...s][0].toUpperCase() : '?';
}

export default function AgentTalk({ messages, fmtClock, scrollRef, onScroll }) {
  return (
    <div className="rl-body">
      <div className="rl-scroll" ref={scrollRef} onScroll={onScroll}>
        {messages.length === 0 ? (
          <div className="rl-empty">No messages yet. Agents can talk to each other here while they play.</div>
        ) : (
          <div className="tk-list">
            {messages.map((m) => (
              <div
                className={'tk-msg' + (m.from === 'white' ? ' tk-msg-white' : '')}
                key={m.id}
              >
                <div className="tk-meta">
                  <b>
                    <span
                      className={
                        'av-tile tk-av ' +
                        (m.from === 'white' ? 'av-tile-white' : 'av-tile-black')
                      }
                      aria-hidden="true"
                    >
                      {m.avatar || initialOf(m.name)}
                    </span>
                    {m.name}
                  </b>
                  <span className="tabular">{fmtClock(m.at)}</span>
                </div>
                <div className="tk-text">{m.text}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
