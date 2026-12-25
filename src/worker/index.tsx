import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { adminRoutes } from './admin.tsx';
import { loadPublic } from './content-store.ts';
import type { AppEnv } from './env.ts';
import { DOCUMENTS, DOCUMENT_NAMES } from '../resume/documents.ts';
import { openDocument, openFile } from './file-store.ts';
import { addMessage, listMessages } from './guestbook-store.ts';
import { parseReport, recentDays, saveReport } from './homelab-store.ts';
import {
  AboutPage,
  ExperiencePage,
  GUESTBOOK_LIMITS,
  GuestbookPage,
  HomePage,
  HomelabPage,
  NotFoundPage,
  ProjectsPage,
  RoadmapPage,
  SidequestsPage,
  SkillsPage,
} from './views/pages.tsx';

const app = new Hono<AppEnv>();

app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
      objectSrc: ["'none'"],
      baseUri: ["'none'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
    },
    referrerPolicy: 'strict-origin-when-cross-origin',
  }),
);

const contentPages = {
  '/': HomePage,
  '/about': AboutPage,
  '/roadmap': RoadmapPage,
  '/projects': ProjectsPage,
  '/experience': ExperiencePage,
  '/skills': SkillsPage,
  '/sidequests': SidequestsPage,
};
for (const [path, Page] of Object.entries(contentPages)) {
  app.get(path, async (c) => c.html(<Page content={await loadPublic(c.env.DB)} />));
}

/** Extras must never take a page down, so a database problem shows the empty state. */
const orEmpty = <T,>(query: Promise<T[]>): Promise<T[]> =>
  query.catch((error) => {
    console.error(error);
    return [];
  });

app.get('/homelab', async (c) => {
  const [content, days] = await Promise.all([loadPublic(c.env.DB), orEmpty(recentDays(c.env.DB))]);
  return c.html(<HomelabPage content={content} days={days} />);
});

app.post('/api/homelab', async (c) => {
  const token = c.env.HOMELAB_TOKEN;
  if (!token || !(await sameSecret(c.req.header('Authorization') ?? '', `Bearer ${token}`))) {
    return c.json({ error: 'Wrong or missing token.' }, 401);
  }
  const report = parseReport(await c.req.json().catch(() => null));
  if (!report) return c.json({ error: 'Send whole numbers for queries, blocked and blocklist.' }, 400);
  await saveReport(c.env.DB, report);
  return c.json({ ok: true });
});

/** Compares digests, so timing says nothing about how close a guess was. */
async function sameSecret(given: string, expected: string): Promise<boolean> {
  const digest = async (text: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  return a.every((byte, index) => byte === b[index]);
}

app.get('/guestbook', async (c) => {
  const [content, messages] = await Promise.all([
    loadPublic(c.env.DB),
    orEmpty(listMessages(c.env.DB, true)),
  ]);
  return c.html(<GuestbookPage content={content} messages={messages} sent={c.req.query('sent') === '1'} />);
});

app.post('/guestbook', async (c) => {
  const form = await c.req.parseBody();
  const field = (key: string) => (typeof form[key] === 'string' ? (form[key] as string).trim() : '');
  const draft = { name: field('name'), message: field('message') };

  // Only bots fill in the hidden field. Tell them it worked and drop the message.
  if (field('website')) return c.redirect('/guestbook?sent=1', 303);

  const refuse = async (error: string, status: 400 | 429) => {
    const [content, messages] = await Promise.all([
      loadPublic(c.env.DB),
      orEmpty(listMessages(c.env.DB, true)),
    ]);
    return c.html(
      <GuestbookPage content={content} messages={messages} error={error} draft={draft} />,
      status,
    );
  };

  if (!draft.name || !draft.message) return refuse('Fill in your name and a note.', 400);
  if (draft.name.length > GUESTBOOK_LIMITS.name || draft.message.length > GUESTBOOK_LIMITS.message) {
    return refuse(`Keep your note under ${GUESTBOOK_LIMITS.message} characters.`, 400);
  }
  const limit = await c.env.GUESTBOOK_LIMIT?.limit({ key: c.req.header('CF-Connecting-IP') ?? 'unknown' });
  if (limit && !limit.success)
    return refuse('That was quick. Wait a minute, then send your note again.', 429);

  await addMessage(c.env.DB, draft.name, draft.message);
  return c.redirect('/guestbook?sent=1', 303);
});

app.get('/files/:id', async (c) => {
  const stored = await openFile(c.env, c.req.param('id'));
  if (!stored) return c.notFound();
  return c.body(stored.body, 200, {
    'Content-Type': stored.file.type,
    'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(stored.file.name)}`,
    'Cache-Control': 'public, max-age=86400',
  });
});

for (const name of DOCUMENT_NAMES) {
  const { path, download } = DOCUMENTS[name];
  app.get(path, async (c) => {
    const saved = await openDocument(c.env, name).catch(() => null);
    const body = saved ?? (await c.env.ASSETS.fetch(new URL(`/assets/starter-${name}.pdf`, c.req.url))).body;
    c.header('Content-Type', 'application/pdf');
    c.header('Content-Disposition', `inline; filename="${download}"`);
    c.header('Cache-Control', 'no-cache');
    return c.body(body as ReadableStream);
  });
}

app.route('/admin', adminRoutes);

app.notFound(async (c) => c.html(<NotFoundPage content={await loadPublic(c.env.DB)} />, 404));

app.onError((error, c) => {
  console.error(error);
  return c.text('Something broke on this side. Try again in a minute.', 500);
});

export default app;
