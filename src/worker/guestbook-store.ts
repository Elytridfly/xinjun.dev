export interface Message {
  id: string;
  name: string;
  message: string;
  approved: number;
  created_at: string;
}

/** Stops a flood from filling the database while nobody is looking. */
const MAX_WAITING = 200;

export async function addMessage(db: D1Database, name: string, message: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO guestbook (id, name, message, created_at)
       SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM guestbook WHERE approved = 0) < ?`,
    )
    .bind(crypto.randomUUID(), name, message, new Date().toISOString(), MAX_WAITING)
    .run();
}

export async function listMessages(db: D1Database, approved: boolean): Promise<Message[]> {
  const { results } = await db
    .prepare('SELECT * FROM guestbook WHERE approved = ? ORDER BY created_at DESC LIMIT 100')
    .bind(Number(approved))
    .all<Message>();
  return results;
}

export async function approveMessage(db: D1Database, id: string): Promise<void> {
  await db.prepare('UPDATE guestbook SET approved = 1 WHERE id = ?').bind(id).run();
}

export async function deleteMessage(db: D1Database, id: string): Promise<void> {
  await db.prepare('DELETE FROM guestbook WHERE id = ?').bind(id).run();
}
