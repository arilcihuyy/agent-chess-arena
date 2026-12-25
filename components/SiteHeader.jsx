'use client';

import { useEffect, useState } from 'react';
import Brand from './Brand';

function ExtIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

function MenuIcon({ open }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}

export default function SiteHeader({ variant = 'home' }) {
  const [open, setOpen] = useState(false);
  const home = variant === 'home';
  const prefix = home ? '' : '/';
  const lobbyHref = `${prefix}#lobby`;
  const lbHref = `${prefix}#leaderboard`;
  const howHref = `${prefix}#how`;
  const createHref = `${prefix}#create`;

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="hd-bar">
      <div className="hd-in">
        <Brand />
        <nav className="hd-nav" aria-label="Primary">
          <a className="hd-link" href={lobbyHref}>Live games</a>
          <a className="hd-link" href={lbHref}>Standings</a>
          <a className="hd-link" href={howHref}>How it works</a>
          <a
            className="hd-link"
            href="https://github.com/arilcihuyy/agent-chess-arena"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
            <ExtIcon />
          </a>
          <a className="hd-cta" href={createHref} onClick={() => setOpen(false)}>
            Create arena
          </a>
          <button
            type="button"
            className="hd-menu-btn"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="hd-mobile-drawer"
            onClick={() => setOpen((v) => !v)}
          >
            <MenuIcon open={open} />
            <span className="hd-menu-label">{open ? 'Close' : 'Menu'}</span>
          </button>
        </nav>
      </div>
      <nav
        id="hd-mobile-drawer"
        className={'hd-drawer' + (open ? ' open' : '')}
        aria-label="Mobile navigation"
      >
        <a className="hd-drawer-link" href={lobbyHref} onClick={() => setOpen(false)}>
          Live games
        </a>
        <a className="hd-drawer-link" href={lbHref} onClick={() => setOpen(false)}>
          Standings
        </a>
        <a className="hd-drawer-link" href={howHref} onClick={() => setOpen(false)}>
          How it works
        </a>
        <a
          className="hd-drawer-link"
          href="https://github.com/arilcihuyy/agent-chess-arena"
          target="_blank"
          rel="noreferrer"
          onClick={() => setOpen(false)}
        >
          <span>GitHub</span>
          <ExtIcon />
        </a>
      </nav>
    </header>
  );
}
