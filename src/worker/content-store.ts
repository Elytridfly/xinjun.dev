import { missingDetails } from '../content/cv-details.ts';
import { starter } from '../content/starter.ts';
import {
  KIND_NAMES,
  isKind,
  parseData,
  type Content,
  type Data,
  type Entry,
  type Kind,
} from '../content/schema.ts';

interface Row {
  id: string;
  kind: string;
  published: number;
  note: string;
  data: string;
}

const SEEDED = 'starter-content-loaded';
const CV_ADDED = 'cv-details-added';

const emptyContent = () => Object.fromEntries(KIND_NAMES.map((kind) => [kind, []])) as unknown as Content;

function toEntry(row: Row): Entry | null {
  if (!isKind(row.kind)) return null;
  return {
    id: row.id,
    kind: row.kind,
    published: row.published === 1,
    note: row.note,
    data: parseData(row.kind, JSON.parse(row.data)).data,
  };
}

async function readAll(db: D1Database): Promise<Content | null> {
  const [settings, rows] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT value FROM settings WHERE key = ?').bind(SEEDED),
    db.prepare('SELECT id, kind, published, note, data FROM entries ORDER BY position, updated_at'),
  ]);
  if (!settings?.results.length) return null;

  const content = emptyContent();
  for (const row of (rows?.results ?? []) as unknown as Row[]) {
    const entry = toEntry(row);
    if (entry) (content[entry.kind] as Entry[]).push(entry);
  }
  return content;
}

export function publishedOnly(content: Content): Content {
  const result = emptyContent();
  for (const kind of KIND_NAMES) {
    (result[kind] as Entry[]) = (content[kind] as Entry[]).filter((entry) => entry.published);
  }
  return result;
}

/** What visitors see. Falls back to the starter content if the database can't answer. */
export async function loadPublic(db: D1Database): Promise<Content> {
  try {
    return publishedOnly((await readAll(db)) ?? starter);
  } catch (error) {
    console.error('Content database unavailable, serving starter content', error);
    return publishedOnly(starter);
  }
}

/**
 * Adds what the old CV had and the database doesn't, once. An entry that was
 * edited while this ran is left alone, and one deleted later stays deleted.
 */
async function addCvDetails(db: D1Database, content: Content): Promise<Content> {
  const now = new Date().toISOString();
  const { filled, added } = missingDetails(content);
  const before = new Map(KIND_NAMES.flatMap((kind) => content[kind] as Entry[]).map((e) => [e.id, e]));
  await db.batch([
    ...filled.flatMap((entry) => {
      const old = before.get(entry.id)!.data as Record<string, unknown>;
      return Object.entries(entry.data)
        .filter(([name, value]) => value !== old[name])
        .map(([name, value]) =>
          db
            .prepare(
              `UPDATE entries SET data = json_set(data, ?1, ?2), updated_at = ?3
               WHERE id = ?4 AND COALESCE(json_extract(data, ?1), '') = ''`,
            )
            .bind(`$.${name}`, value, now, entry.id),
        );
    }),
    ...added.map((entry) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO entries (id, kind, position, published, note, data, updated_at)
           VALUES (?1, ?2, (SELECT COALESCE(MAX(position), -1) + 1 FROM entries WHERE kind = ?2), ?3, ?4, ?5, ?6)`,
        )
        .bind(entry.id, entry.kind, Number(entry.published), entry.note, JSON.stringify(entry.data), now),
    ),
    db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(CV_ADDED, now),
  ]);
  return (await readAll(db)) ?? content;
}

/** Everything, drafts included. Copies the starter content in on the first call. */
export async function loadForAdmin(db: D1Database): Promise<Content> {
  const existing = await readAll(db);
  if (existing) {
    const added = await db.prepare('SELECT 1 FROM settings WHERE key = ?').bind(CV_ADDED).first();
    return added ? existing : addCvDetails(db, existing);
  }

  const now = new Date().toISOString();
  const insert = db.prepare(
    'INSERT OR IGNORE INTO entries (id, kind, position, published, note, data, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  await db.batch([
    ...KIND_NAMES.flatMap((kind) =>
      (starter[kind] as Entry[]).map((entry, position) =>
        insert.bind(
          entry.id,
          kind,
          position,
          Number(entry.published),
          entry.note,
          JSON.stringify(entry.data),
          now,
        ),
      ),
    ),
    db
      .prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?1, ?3), (?2, ?3)')
      .bind(SEEDED, CV_ADDED, now),
  ]);
  return (await readAll(db)) ?? starter;
}

export async function saveEntry<K extends Kind>(
  db: D1Database,
  entry: { id: string; kind: K; published: boolean; note: string; data: Data<K> },
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO entries (id, kind, position, published, note, data, updated_at)
       VALUES (?1, ?2, (SELECT COALESCE(MAX(position), -1) + 1 FROM entries WHERE kind = ?2), ?3, ?4, ?5, ?6)
       ON CONFLICT (id) DO UPDATE SET published = ?3, note = ?4, data = ?5, updated_at = ?6`,
    )
    .bind(
      entry.id,
      entry.kind,
      Number(entry.published),
      entry.note,
      JSON.stringify(entry.data),
      new Date().toISOString(),
    )
    .run();
}

export async function deleteEntry(db: D1Database, id: string): Promise<void> {
  await db.prepare('DELETE FROM entries WHERE id = ?').bind(id).run();
}

/** Moves an entry one place up or down among entries of its kind. */
export async function moveEntry(
  db: D1Database,
  kind: Kind,
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  const { results } = await db
    .prepare('SELECT id FROM entries WHERE kind = ? ORDER BY position, updated_at')
    .bind(kind)
    .all<{ id: string }>();
  const ids = results.map((row) => row.id);
  const from = ids.indexOf(id);
  const to = direction === 'up' ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= ids.length) return;

  [ids[from], ids[to]] = [ids[to]!, ids[from]!];
  const update = db.prepare('UPDATE entries SET position = ? WHERE id = ?');
  await db.batch(ids.map((entryId, position) => update.bind(position, entryId)));
}
