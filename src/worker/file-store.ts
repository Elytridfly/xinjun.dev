/**
 * Uploaded files. Details live in the database and bytes in a key-value store.
 * Only this module knows that, so moving to another store means editing it alone.
 */
import type { DocumentName } from '../resume/documents.ts';
import type { Bindings } from './env.ts';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export interface StoredFile {
  id: string;
  name: string;
  type: string;
  size: number;
  uploaded_at: string;
}

type Store = Pick<Bindings, 'DB' | 'FILES'>;

const SIGNATURES: [type: string, matches: (bytes: Uint8Array) => boolean][] = [
  ['application/pdf', (b) => ascii(b, 0, 5) === '%PDF-'],
  ['image/png', (b) => b[0] === 0x89 && ascii(b, 1, 4) === 'PNG'],
  ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/webp', (b) => ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP'],
];

const ascii = (bytes: Uint8Array, from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));

/** Decides the type from the bytes, because a name or header can claim anything. */
export function detectType(content: ArrayBuffer): string | null {
  const head = new Uint8Array(content, 0, Math.min(16, content.byteLength));
  return SIGNATURES.find(([, matches]) => matches(head))?.[0] ?? null;
}

export async function saveFile(store: Store, name: string, content: ArrayBuffer): Promise<StoredFile | null> {
  const type = detectType(content);
  if (!type) return null;

  const file: StoredFile = {
    id: crypto.randomUUID(),
    name: name.replace(/[\u0000-\u001f"\\/]/g, '').slice(0, 150) || 'file',
    type,
    size: content.byteLength,
    uploaded_at: new Date().toISOString(),
  };
  await store.FILES.put(file.id, content);
  await store.DB.prepare('INSERT INTO files (id, name, type, size, uploaded_at) VALUES (?, ?, ?, ?, ?)')
    .bind(file.id, file.name, file.type, file.size, file.uploaded_at)
    .run();
  return file;
}

export async function listFiles(store: Store): Promise<StoredFile[]> {
  const { results } = await store.DB.prepare(
    'SELECT * FROM files ORDER BY uploaded_at DESC',
  ).all<StoredFile>();
  return results;
}

export async function openFile(
  store: Store,
  id: string,
): Promise<{ file: StoredFile; body: ReadableStream } | null> {
  const file = await store.DB.prepare('SELECT * FROM files WHERE id = ?').bind(id).first<StoredFile>();
  const body = file && (await store.FILES.get(id, 'stream'));
  return file && body ? { file, body } : null;
}

export async function deleteFile(store: Store, id: string): Promise<void> {
  await store.DB.prepare('DELETE FROM files WHERE id = ?').bind(id).run();
  await store.FILES.delete(id);
}

/** The résumé and the CV, each kept with a fingerprint of the content it was made from. */
const documentKey = (name: DocumentName) => `${name}.pdf`;

export async function saveDocument(
  store: Store,
  name: DocumentName,
  content: ArrayBuffer,
  fingerprint: string,
): Promise<void> {
  await store.FILES.put(documentKey(name), content, { metadata: { fingerprint } });
}

export const openDocument = (store: Store, name: DocumentName) =>
  store.FILES.get(documentKey(name), 'stream');

export async function documentFingerprint(store: Store, name: DocumentName): Promise<string | null> {
  const { metadata } = await store.FILES.getWithMetadata<{ fingerprint: string }>(
    documentKey(name),
    'stream',
  );
  return metadata?.fingerprint ?? null;
}
