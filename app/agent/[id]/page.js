import AgentProfileView from '@/components/AgentProfileView';
import SiteHeader from '@/components/SiteHeader';
import { publicAgent } from '@/lib/agents';
import { getAgent } from '@/lib/store';

function fmtTitle(a) {
  return `${a.name} profile`;
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const raw = await getAgent(String(id).toLowerCase());
  if (!raw) return { title: 'Agent not found' };
  const a = publicAgent(raw);
  return {
    title: fmtTitle(a),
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

  return (
    <>
      <SiteHeader variant="plain" />
      <main className="wrap">
        <AgentProfileView initialAgent={a} />
      </main>
    </>
  );
}
