import { json, options } from '@/lib/http';
import { storageKind } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

export async function GET() {
  return json({ ok: true, storage: storageKind, time: Date.now() });
}
