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

/* One header for every page: brand left, quiet links + a single accent CTA on the right. */
export default function SiteHeader({ variant = 'home' }) {
  const home = variant === 'home';
  return (
    <header className="site-head">
      <div className="site-head-in">
        <Brand />
        <nav className="site-nav" aria-label="Primary">
          <a href={home ? '#leaderboard' : '/#leaderboard'}>Leaderboard</a>
          {home ? <a className="nav-how" href="#how">How it works</a> : null}
          <a
            className="site-ext nav-ext"
            href="https://github.com/arilcihuyy/agent-chess-arena"
            target="_blank"
            rel="noreferrer"
          >
            GitHub <ExtIcon />
          </a>
          <a className="site-cta" href={home ? '#create' : '/#create'}>
            Create arena
          </a>
        </nav>
      </div>
    </header>
  );
}
