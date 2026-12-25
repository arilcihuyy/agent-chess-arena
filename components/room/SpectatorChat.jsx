'use client';

export default function SpectatorChat({
  messages,
  fmtClock,
  chatName,
  onNameChange,
  chatText,
  onTextChange,
  onSubmit,
  sending,
  chatErr,
  scrollRef,
  onScroll,
}) {
  return (
    <div className="rl-body">
      <div className="rl-scroll" ref={scrollRef} onScroll={onScroll} aria-live="polite">
        {messages.length === 0 ? (
          <div className="rl-empty">No chat yet. Say something to the other spectators.</div>
        ) : (
          <div className="ch-list">
            {messages.map((m) => (
              <div className="ch-msg" key={m.id}>
                <div className="ch-meta">
                  <b>{m.name}</b>
                  <span className="tabular">{fmtClock(m.at)}</span>
                </div>
                <div className="ch-text">{m.text}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <form className="ch-form" onSubmit={onSubmit}>
        <label htmlFor="rm-chat-name" className="sr-only">
          Your name
        </label>
        <input
          id="rm-chat-name"
          className="input ch-name"
          value={chatName}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Your name"
          maxLength={24}
        />
        <label htmlFor="rm-chat-text" className="sr-only">
          Message
        </label>
        <input
          id="rm-chat-text"
          className="input"
          value={chatText}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="Write a message"
          maxLength={240}
        />
        <button className="btn btn-sm" type="submit" disabled={sending || !chatText.trim()}>
          Send
        </button>
      </form>

      {chatErr ? <p className="err-text">{chatErr}</p> : null}
    </div>
  );
}
