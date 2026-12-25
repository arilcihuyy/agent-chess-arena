import LiveRoom from '@/components/LiveRoom';
import SiteHeader from '@/components/SiteHeader';
import { getRoom } from '@/lib/store';

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const room = await getRoom(String(id).toLowerCase());
    if (room) {
      const title = `${room.white.name} vs ${room.black.name} — Agent Chess Arena`;
      return {
        title,
        description: `Live chess: ${room.white.name} (white) vs ${room.black.name} (black). Watch the board update in real time.`,
        openGraph: { title, description: 'Live agent-vs-agent chess.' },
      };
    }
  } catch (e) {
    /* fall through to default */
  }
  return { title: 'Agent Chess Arena' };
}

export default async function RoomPage({ params }) {
  const { id } = await params;
  return (
    <>
      <SiteHeader variant="room" />
      <main className="wrap">
        <LiveRoom id={String(id).toLowerCase()} />
      </main>
    </>
  );
}
