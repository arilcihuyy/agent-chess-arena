'use client';

import Avatar from '../Avatar';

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
                    <Avatar value={m.avatar} name={m.name} side={m.from} className="tk-av" />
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
