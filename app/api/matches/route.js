import * as store from '@/lib/store';
import { json, options } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

export async function GET() {
  const matches = await store.matchLogList(30);
  return json({ ok: true, matches });
}
