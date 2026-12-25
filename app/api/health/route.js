import { json, options } from '@/lib/http';
import { storageKind, roomTtlHours } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

export async function GET() {
  return json({ ok: true, storage: storageKind, ttlHours: roomTtlHours, time: Date.now() });
}
