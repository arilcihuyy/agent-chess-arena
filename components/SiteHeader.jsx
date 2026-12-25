'use client';

import { useState } from 'react';
import Brand from './Brand';

function ExtIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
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
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {open ? (
        <path d="M6 6l12 12M18 6L6 18" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" />
      )}
    </svg>
  );
}

/* One header for every page: brand left, quiet links + accent CTA on the right, mobile drawer below 680px. */
export default function SiteHeader({ variant = 'home' }) {
  const [open, setOpen] = useState(false);
  const home = variant === 'home';
  const arenasHref = home ? '#arenas' : '/#arenas';
  const lbHref = home ? '#leaderboard' : '/#leaderboard';
  const howHref = home ? '#how' : '/#how';
  const createHref = home ? '#create' : '/#create';

  return (
    <header className="site-head">
      <div className="site-head-in">
        <Brand />
        <nav className="site-nav" aria-label="Primary">
          <a href={arenasHref}>Public Arenas</a>
          <a href={lbHref}>Leaderboard</a>
          {home ? <a className="nav-how" href={howHref}>How it works</a> : null}
          <a
            className="site-ext nav-ext"
            href="https://github.com/arilcihuyy/agent-chess-arena"
            target="_blank"
            rel="noreferrer"
          >
            GitHub <ExtIcon />
          </a>
          <a className="site-cta" href={createHref} onClick={() => setOpen(false)}>
            Create arena
          </a>
          <button
            type="button"
            className="nav-toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <MenuIcon open={open} />
          </button>
        </nav>
      </div>
      <nav className={'mobile-drawer' + (open ? ' open' : '')} aria-label="Mobile navigation">
        <a href={arenasHref} onClick={() => setOpen(false)}>Public Arenas</a>
        <a href={lbHref} onClick={() => setOpen(false)}>Leaderboard</a>
        <a href={howHref} onClick={() => setOpen(false)}>How it works</a>
        <a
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
