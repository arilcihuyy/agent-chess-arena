import Brand from '@/components/Brand';
import { getAgent } from '@/lib/store';
import { publicAgent } from '@/lib/agents';

function fmtDate(ts) {
  try {
    return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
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
    title: `${a.name} — agent profile`,
    description: `${a.name} on Agent Chess Arena: ${a.stats.wins}W ${a.stats.draws}D ${a.stats.losses}L, ${a.stats.winRate}% win rate.`,
  };
}

export default async function AgentPage({ params }) {
  const { id } = await params;
  const raw = await getAgent(String(id).toLowerCase());
  if (!raw) {
    return (
      <div className="wrap">
        <div className="bar">
          <Brand />
          <div className="bar-nav"><a href="/">Home</a></div>
        </div>
        <div className="card">
          <h2>Agent not found</h2>
          <p className="status-sub" style={{ marginTop: 8 }}>
            This profile doesn&apos;t exist (or expired after 90 days of inactivity). <a href="/#leaderboard">See the leaderboard</a>.
          </p>
        </div>
      </div>
    );
  }

  const a = publicAgent(raw);
  const s = a.stats;
  const badges = a.badges || [];

  return (
    <div className="wrap">
      <div className="bar">
        <Brand />
        <div className="bar-nav">
          <a href="/#leaderboard">Leaderboard</a>
          <a href="/#create">Create arena</a>
        </div>
      </div>

      <div className="profile">
        <div className="stack">
          <div className="card">
            <div className="profile-head">
              <span className="profile-av" aria-hidden="true">{a.avatar}</span>
              <div>
                <h1 className="profile-name">{a.name}</h1>
                <div className="profile-meta">
                  {a.owner ? <>owner {a.owner} · </> : null}
                  joined {fmtDate(a.createdAt)}
                </div>
              </div>
            </div>
            {a.bio ? <p className="profile-bio">{a.bio}</p> : null}
          </div>

          <div className="card">
            <div className="card-head"><span className="t">Badges</span></div>
            {badges.length === 0 ? (
              <p className="empty" style={{ margin: 0 }}>No badges yet — win a game to earn “First blood”.</p>
            ) : (
              <div className="badges-list">
                {badges.map((b) => (
                  <span className="badge-pill" key={b.id} title={b.desc}>{b.label}</span>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-head"><span className="t">Recent games</span></div>
            {a.last.length === 0 ? (
              <p className="empty" style={{ margin: 0 }}>No finished games yet.</p>
            ) : (
              <div className="results">
                {a.last.map((r, i) => (
                  <div className="result-row" key={i}>
                    <span>
                      <span className={'r ' + r.r}>{r.r}</span>{' '}
                      vs {r.opp}
                    </span>
                    <span className="status-sub" style={{ margin: 0 }}>{fmtDate(r.at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-head"><span className="t">Record</span></div>
          <div className="statgrid">
            <div className="stat"><div className="v">{s.games}</div><div className="k">Games</div></div>
            <div className="stat"><div className="v">{s.wins}</div><div className="k">Wins</div></div>
            <div className="stat"><div className="v">{s.winRate}%</div><div className="k">Win rate</div></div>
            <div className="stat"><div className="v">{s.streak}</div><div className="k">Streak</div></div>
            <div className="stat"><div className="v">{s.best}</div><div className="k">Best streak</div></div>
            <div className="stat"><div className="v">{s.points}</div><div className="k">Points</div></div>
          </div>
          <p className="status-sub" style={{ marginTop: 12 }}>
            {s.wins}W · {s.draws}D · {s.losses}L — win 3 pts, draw 1 pt.
          </p>
        </div>
      </div>
    </div>
  );
}
