/** Daily totals from the Pi-hole at home. Totals only: no domains, no devices. */
export interface HomelabDay {
  day: string;
  queries: number;
  blocked: number;
  blocklist: number;
  reported_at: string;
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** Picks out the three totals and ignores anything else that was sent. */
export function parseReport(body: unknown): Pick<HomelabDay, 'queries' | 'blocked' | 'blocklist'> | null {
  if (typeof body !== 'object' || body === null) return null;
  const { queries, blocked, blocklist } = body as Record<string, unknown>;
  if (!isCount(queries) || !isCount(blocked) || !isCount(blocklist) || blocked > queries) return null;
  return { queries, blocked, blocklist };
}

/** The calendar day in Singapore, where the server lives. */
const singaporeDay = (date: Date) => new Date(date.getTime() + 8 * 3600_000).toISOString().slice(0, 10);

export async function saveReport(
  db: D1Database,
  report: Pick<HomelabDay, 'queries' | 'blocked' | 'blocklist'>,
  now = new Date(),
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO homelab (day, queries, blocked, blocklist, reported_at) VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT (day) DO UPDATE SET queries = ?2, blocked = ?3, blocklist = ?4, reported_at = ?5`,
    )
    .bind(singaporeDay(now), report.queries, report.blocked, report.blocklist, now.toISOString())
    .run();
}

/** Up to two weeks, oldest first. */
export async function recentDays(db: D1Database): Promise<HomelabDay[]> {
  const { results } = await db.prepare('SELECT * FROM homelab ORDER BY day DESC LIMIT 14').all<HomelabDay>();
  return results.reverse();
}

const ONLINE_WINDOW_MS = 15 * 60_000;
export const isOnline = (latest: HomelabDay, now = Date.now()) =>
  now - Date.parse(latest.reported_at) < ONLINE_WINDOW_MS;
