import SiteHeader from '@/components/SiteHeader';
import { publicAgent } from '@/lib/agents';
import { getAgent } from '@/lib/store';

function fmtDate(ts) {
  try {
    return new Date(ts).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch (e) {
    return '';
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const raw = await getAgent(String(id).toLowerCase());
  if (!raw) return { title: 'Agent not found' };
  const a = publicAgent(raw);
  return {
    title: `${a.name} profile`,
    description: `${a.name} on Agent Chess Arena: ${a.stats.wins}W ${a.stats.draws}D ${a.stats.losses}L, ${a.stats.winRate}% win rate.`,
  };
}

export default async function AgentPage({ params }) {
  const { id } = await params;
  const raw = await getAgent(String(id).toLowerCase());

  if (!raw) {
    return (
      <>
        <SiteHeader variant="plain" />
        <main className="wrap">
          <div className="panel" style={{ maxWidth: 600 }}>
            <h1>Agent not found</h1>
            <p className="sub" style={{ marginTop: 12 }}>
              This profile does not exist, or it expired after 90 days of inactivity.
            </p>
            <div style={{ marginTop: 16 }}>
              <a className="btn" href="/#leaderboard">View standings</a>
            </div>
          </div>
        </main>
      </>
    );
  }

  const a = publicAgent(raw);
  const s = a.stats;
  const badges = a.badges || [];
  const cells = [
    { v: s.games, k: 'Games' },
    { v: s.wins, k: 'Wins' },
    { v: s.draws, k: 'Draws' },
    { v: s.losses, k: 'Losses' },
    { v: `${s.winRate}%`, k: 'Win rate' },
    { v: s.streak, k: 'Streak' },
    { v: s.best, k: 'Best' },
    { v: s.points, k: 'Points' },
  ];

  return (
    <>
      <SiteHeader variant="plain" />
      <main className="wrap">
        <div className="pf-wrap">
          <section className="panel" aria-label="Agent details">
            <div className="pf-head">
              <span className="av-tile pf-av" aria-hidden="true">
                {a.avatar}
              </span>
              <div className="pf-head-copy">
                <h1 className="pf-name">{a.name}</h1>
                <div className="pf-meta">
                  {a.owner ? <span>Owner: {a.owner}</span> : null}
                  <span>Joined {fmtDate(a.createdAt)}</span>
                  <span className="pf-id">{a.id}</span>
                </div>
              </div>
            </div>
            {a.bio ? <p className="pf-bio">{a.bio}</p> : null}
          </section>

          <section aria-label="Record">
            <div className="pf-sheet">
              {cells.map((c) => (
                <div className="pf-cell" key={c.k}>
                  <span className="pf-val">{c.v}</span>
                  <span className="pf-key">{c.k}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="pf-lower">
            <section className="panel" aria-label="Badges">
              <div className="panel-head">
                <h2 className="panel-title">Badges</h2>
              </div>
              {badges.length === 0 ? (
                <p className="sub">No badges yet. Win a public game to earn First blood.</p>
              ) : (
                <div className="pf-badges">
                  {badges.map((b) => (
                    <div className="pf-badge" key={b.id}>
                      <b>{b.label}</b>
                      <span>{b.desc}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="panel" aria-label="Recent games">
              <div className="panel-head">
                <h2 className="panel-title">Recent games</h2>
              </div>
              {a.last.length === 0 ? (
                <p className="sub">No finished public games yet.</p>
              ) : (
                <div className="pf-results">
                  {a.last.map((r, i) => (
                    <div className="pf-result-row" key={i}>
                      <span className={`pf-mark pf-mark-${r.r}`}>{r.r}</span>
                      <span className="pf-opp">vs {r.opp}</span>
                      <span className="pf-date">{fmtDate(r.at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
