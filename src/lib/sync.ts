import { supabase, ensureSession } from './supabase';

export interface Progress {
  kupang: number;
  stamps: string[];
  watak: 'perantau' | 'pelancong' | null;
  arrival: string | null;
  mission: number;
  bag?: boolean;
  items?: string[];
  look?: Record<string, unknown> | null;
  licence?: boolean;
  flags?: Record<string, unknown>;
  updated_at?: string;
}

type Upload = { progress: Progress; owner: Promise<string | null>; attempts: number };
let timer: ReturnType<typeof setTimeout> | null = null;
let pending: Upload | null = null;
let uploading = false;
let lastOk = true;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

const extrasUnavailable = (error: { code?: string } | null) =>
  error?.code === '42703' || error?.code === 'PGRST204';
const sessionUser = async () => (await supabase?.auth.getSession())?.data.session?.user.id ?? null;

function schedule(delay: number) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, delay);
}

/** Publish only cosmetic progress, one snapshot at a time. */
export function queueSync(state: Progress): void {
  if (!supabase) return;
  pending = {
    progress: JSON.parse(JSON.stringify(state)) as Progress,
    owner: sessionUser().catch(() => null),
    attempts: 0,
  };
  schedule(2500);
}

/** Upload the latest queued snapshot right now (used before a deliberate restart). */
export async function flushNow(): Promise<boolean> {
  if (timer) { clearTimeout(timer); timer = null; }
  for (let i = 0; i < 4; i++) {
    while (uploading) await sleep(120); // an upload already in flight must finish before the newest snapshot goes out
    if (pending) await flush();
    if (!pending && lastOk) return true;
    if (!pending && !lastOk) return false;
  }
  return false;
}

function retry(job: Upload, detail: unknown) {
  lastOk = false;
  console.warn('[merayap] sync failed', detail);
  if (!pending && job.attempts < 3) {
    job.attempts++;
    pending = job;
    schedule(2000 * job.attempts);
  }
}

async function flush(): Promise<void> {
  timer = null;
  if (!supabase || !pending || uploading) return;
  const job = pending;
  pending = null;
  uploading = true;
  try {
    const [owner, current] = await Promise.all([job.owner, sessionUser()]);
    if (owner && current !== owner) return; // The queued save belongs to a previous session.
    const uid = current ?? await ensureSession();
    if (!uid) { retry(job, 'No session'); return; }
    job.owner = Promise.resolve(uid);
    const p = job.progress;
    const base = {
      player_id: uid, city: 'kb', kupang: p.kupang, stamps: p.stamps, watak: p.watak,
      arrival: p.arrival, mission: p.mission, updated_at: p.updated_at ?? new Date().toISOString(),
    };
    const full = { ...base, bag: !!p.bag, items: p.items ?? [], look: p.look ?? null, licence: !!p.licence, flags: p.flags ?? {} };
    let { error } = await supabase.from('player_progress').upsert(full);
    if (extrasUnavailable(error)) ({ error } = await supabase.from('player_progress').upsert(base));
    if (error) retry(job, error.message); else lastOk = true;
  } catch (error) {
    retry(job, error);
  } finally {
    uploading = false;
    if (pending && !timer) schedule(0);
  }
}

/** Progress saved on the server for the signed-in player, used to continue on a new device or browser. */
export async function loadProgress(expectedUser?: string): Promise<Progress | null> {
  if (!supabase) return null;
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user.id;
  if (!uid || (expectedUser && uid !== expectedUser)) return null;
  const q = (cols: string) => supabase!.from('player_progress').select(cols).eq('player_id', uid).eq('city', 'kb').maybeSingle();
  const base = 'kupang, stamps, watak, arrival, mission, updated_at';
  let r = await q(base + ', bag, items, look, licence, flags');
  if (extrasUnavailable(r.error)) r = await q(base);
  if (r.error || !r.data) return null;
  const d = r.data as unknown as Progress;
  if (!d.look) delete d.look; // keep the local look when the server has none
  return d;
}
