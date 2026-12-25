import { Hono } from 'hono';
import {
  KINDS,
  KIND_NAMES,
  fieldsOf,
  isKind,
  parseData,
  titleOf,
  type Content,
  type Entry,
  type Kind,
} from '../content/schema.ts';
import { DOCUMENT_NAMES, isDocument } from '../resume/documents.ts';
import { adminSetup, authRoutes, requireAdmin } from './auth.ts';
import { deleteEntry, loadForAdmin, moveEntry, publishedOnly, saveEntry } from './content-store.ts';
import type { AppEnv } from './env.ts';
import {
  MAX_FILE_BYTES,
  deleteFile,
  documentFingerprint,
  listFiles,
  saveDocument,
  saveFile,
} from './file-store.ts';
import { approveMessage, deleteMessage, listMessages } from './guestbook-store.ts';
import { DashboardPage, EditPage, FilesPage, ListPage, LoginPage, ModerationPage } from './views/admin.tsx';

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use(async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store');
});

adminRoutes.get('/login', (c) =>
  c.html(<LoginPage setup={adminSetup(c)} problem={c.req.query('problem')} />),
);
adminRoutes.route('/auth', authRoutes);
adminRoutes.use(requireAdmin);

adminRoutes.get('/', async (c) => {
  const [content, waiting] = await Promise.all([loadForAdmin(c.env.DB), listMessages(c.env.DB, false)]);
  return c.html(<DashboardPage content={content} waiting={waiting.length} />);
});

/* ---- Files ---- */

/** Which entries point at which file, so a file in use can't be deleted. */
function fileUses(content: Content): Map<string, string[]> {
  const uses = new Map<string, string[]>();
  for (const kind of KIND_NAMES) {
    const fileFields = fieldsOf(kind).filter(([, field]) => field.type === 'file');
    for (const entry of content[kind] as Entry[]) {
      for (const [name] of fileFields) {
        const id = (entry.data as Record<string, unknown>)[name];
        if (typeof id === 'string' && id) uses.set(id, [...(uses.get(id) ?? []), titleOf(entry)]);
      }
    }
  }
  return uses;
}

adminRoutes.get('/files', async (c) => {
  const [files, content] = await Promise.all([listFiles(c.env), loadForAdmin(c.env.DB)]);
  return c.html(<FilesPage files={files} uses={fileUses(content)} />);
});

adminRoutes.post('/files/:id/delete', async (c) => {
  const id = c.req.param('id');
  if (!fileUses(await loadForAdmin(c.env.DB)).has(id)) await deleteFile(c.env, id);
  return c.redirect('/admin/files', 303);
});

adminRoutes.post('/api/files', async (c) => {
  if (Number(c.req.header('Content-Length') ?? 0) > MAX_FILE_BYTES)
    return c.json({ error: 'It is over 10 MB.' }, 413);
  const content = await c.req.arrayBuffer();
  if (content.byteLength > MAX_FILE_BYTES) return c.json({ error: 'It is over 10 MB.' }, 413);
  const file = await saveFile(c.env, c.req.query('name') ?? '', content);
  return file ? c.json(file, 201) : c.json({ error: 'It is not a PDF, PNG, JPG or WebP.' }, 415);
});

/* ---- Résumé and CV: made in the admin's browser, then stored here ---- */

async function fingerprint(content: Content): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(content)));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

adminRoutes.get('/api/documents', async (c) => {
  const content = publishedOnly(await loadForAdmin(c.env.DB));
  const [current, ...stored] = await Promise.all([
    fingerprint(content),
    ...DOCUMENT_NAMES.map((name) => documentFingerprint(c.env, name)),
  ]);
  const stale = DOCUMENT_NAMES.filter((_, index) => stored[index] !== current);
  return c.json({ stale, fingerprint: current, content });
});

adminRoutes.put('/api/documents/:name', async (c) => {
  const name = c.req.param('name');
  if (!isDocument(name)) return c.notFound();
  await saveDocument(c.env, name, await c.req.arrayBuffer(), c.req.query('fingerprint') ?? '');
  return c.json({ ok: true });
});

/* ---- Guestbook ---- */

adminRoutes.get('/guestbook', async (c) => {
  const [waiting, approved] = await Promise.all([
    listMessages(c.env.DB, false),
    listMessages(c.env.DB, true),
  ]);
  return c.html(<ModerationPage waiting={waiting} approved={approved} />);
});

adminRoutes.post('/guestbook/:id', async (c) => {
  const { action } = await c.req.parseBody();
  if (action === 'approve') await approveMessage(c.env.DB, c.req.param('id'));
  if (action === 'delete') await deleteMessage(c.env.DB, c.req.param('id'));
  return c.redirect('/admin/guestbook', 303);
});

/* ---- Content. Keep these last: /:kind matches anything. ---- */

const isSingle = (kind: Kind) => 'single' in KINDS[kind];

adminRoutes.get('/:kind', async (c) => {
  const kind = c.req.param('kind');
  if (!isKind(kind)) return c.notFound();
  const entries = (await loadForAdmin(c.env.DB))[kind] as Entry[];
  if (isSingle(kind)) return c.redirect(`/admin/${kind}/${entries[0]?.id ?? 'new'}`);
  return c.html(<ListPage kind={kind} entries={entries} />);
});

adminRoutes.get('/:kind/:id', async (c) => {
  const { kind, id } = c.req.param();
  if (!isKind(kind)) return c.notFound();
  const [content, files] = await Promise.all([loadForAdmin(c.env.DB), listFiles(c.env)]);
  const entry = (content[kind] as Entry[]).find((candidate) => candidate.id === id) ?? null;
  if (!entry && id !== 'new') return c.notFound();
  return c.html(<EditPage kind={kind} entry={entry} files={files} saved={c.req.query('saved') === '1'} />);
});

adminRoutes.post('/:kind/:id', async (c) => {
  const { kind, id } = c.req.param();
  if (!isKind(kind)) return c.notFound();
  const existing = (await loadForAdmin(c.env.DB))[kind] as Entry[];
  const isNew = id === 'new';
  if (isNew ? isSingle(kind) && existing.length > 0 : !existing.some((entry) => entry.id === id))
    return c.notFound();

  const form = await c.req.parseBody();
  const { data, errors } = parseData(kind, form);
  const entry: Entry = {
    id: isNew ? '' : id,
    kind,
    data,
    note: String(form['entry-note'] ?? '').trim(),
    published: form['entry-published'] === 'on',
  };
  if (Object.keys(errors).length) {
    return c.html(<EditPage kind={kind} entry={entry} files={await listFiles(c.env)} errors={errors} />, 400);
  }
  if (isNew) entry.id = crypto.randomUUID();
  await saveEntry(c.env.DB, entry);
  return c.redirect(`/admin/${kind}/${entry.id}?saved=1`, 303);
});

adminRoutes.post('/:kind/:id/move', async (c) => {
  const { kind, id } = c.req.param();
  const { direction } = await c.req.parseBody();
  if (!isKind(kind)) return c.notFound();
  await moveEntry(c.env.DB, kind, id, direction === 'up' ? 'up' : 'down');
  return c.redirect(`/admin/${kind}`, 303);
});

adminRoutes.post('/:kind/:id/delete', async (c) => {
  const { kind, id } = c.req.param();
  if (!isKind(kind) || isSingle(kind)) return c.notFound();
  await deleteEntry(c.env.DB, id);
  return c.redirect(`/admin/${kind}`, 303);
});
