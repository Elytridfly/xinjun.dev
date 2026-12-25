import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import type { Bindings } from '../src/worker/env.ts';
import app from '../src/worker/index.tsx';

const ORIGIN = 'http://localhost';
const PDF = new TextEncoder().encode('%PDF-1.7 test');

let platform: Awaited<ReturnType<typeof getPlatformProxy<Bindings>>>;
let env: Bindings;
let cookie: string;

const request = (path: string, init: RequestInit = {}) => app.request(ORIGIN + path, init, env);
const asAdmin = (path: string, init: RequestInit = {}) =>
  request(path, { ...init, headers: { Cookie: cookie, Origin: ORIGIN, ...init.headers } });
const form = (fields: Record<string, string>) => ({ method: 'POST', body: new URLSearchParams(fields) });
const page = async (path: string) => (await request(path)).text();

beforeAll(async () => {
  platform = await getPlatformProxy<Bindings>({ persist: false, envFiles: [] });
  env = {
    DB: platform.env.DB,
    FILES: platform.env.FILES,
    ASSETS: { fetch: async () => new Response('starter pdf') } as unknown as Bindings['ASSETS'],
    ADMIN_GITHUB_ID: '1',
    SESSION_SECRET: 'test-secret',
    HOMELAB_TOKEN: 'test-token',
    DEV_LOGIN: '1',
  };
  const schema = readFileSync('migrations/0001_init.sql', 'utf8').replace(/^--.*$/gm, '');
  for (const statement of schema.split(';').filter((sql) => sql.trim()))
    await env.DB.prepare(statement).run();
});
afterAll(() => platform.dispose());

beforeEach(async () => {
  for (const table of ['entries', 'files', 'guestbook', 'homelab', 'settings']) {
    await env.DB.prepare(`DELETE FROM ${table}`).run();
  }
  const login = await request('/admin/auth/start');
  cookie = login.headers.get('Set-Cookie')!.split(';')[0]!;
});

describe('public pages', () => {
  const paths = [
    '/',
    '/about',
    '/roadmap',
    '/projects',
    '/experience',
    '/skills',
    '/sidequests',
    '/homelab',
    '/guestbook',
  ];
  it.each(paths)('%s loads and shows no drafts', async (path) => {
    const response = await request(path);
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain('DRAFT');
  });

  it('never shows a phone number', async () => {
    for (const path of paths) expect(await page(path)).not.toMatch(/(\+65|\b[89]\d{3}) ?\d{4}\b/);
  });

  it('still works when the database is down', async () => {
    const broken = {
      ...env,
      DB: { batch: () => Promise.reject(new Error('down')) } as unknown as D1Database,
    };
    const response = await app.request(`${ORIGIN}/projects`, {}, broken);
    expect(await response.text()).toContain('Pasta-La-Vision');
  });

  it('answers unknown addresses with a 404 page', async () => {
    expect((await request('/nowhere')).status).toBe(404);
  });
});

describe('admin access', () => {
  it('sends visitors to the sign-in page', async () => {
    const response = await request('/admin/project');
    expect(response.headers.get('Location')).toBe('/admin/login');
  });

  it('rejects a tampered session', async () => {
    const forged = await request('/admin', { headers: { Cookie: cookie.replace('1.', '2.') } });
    expect(forged.status).toBe(302);
  });

  it('refuses development sign-in on any other host', async () => {
    const response = await app.request('https://xinjun.dev/admin/auth/start', {}, env);
    expect(response.headers.get('Set-Cookie')).toBeNull();
    expect(response.headers.get('Location')).toBe('/admin/login');
  });

  it('blocks changes sent from another site', async () => {
    const response = await asAdmin('/admin/skill/new', {
      ...form({ name: 'X' }),
      headers: { Origin: 'https://evil.example' },
    });
    expect(response.status).toBe(403);
  });

  it('blocks uploads without a session', async () => {
    expect((await request('/admin/api/files', { method: 'POST', body: PDF })).status).toBe(401);
  });
});

describe('editing content', () => {
  const skill = { name: 'Soldering', group: 'Embedded', proof: 'Everywhere' };

  it('adds, hides and deletes an entry', async () => {
    const created = await asAdmin('/admin/skill/new', form({ ...skill, 'entry-published': 'on' }));
    const path = created.headers.get('Location')!.split('?')[0]!;
    expect(await page('/skills')).toContain('Soldering');

    await asAdmin(path, form(skill));
    expect(await page('/skills')).not.toContain('Soldering');

    await asAdmin(`${path}/delete`, form({}));
    expect((await asAdmin(path)).status).toBe(404);
  });

  it('keeps what was typed when a field is wrong', async () => {
    const response = await asAdmin(
      '/admin/project/new',
      form({ title: 'Kept title', category: 'Web', tagline: 'x', repo: 'javascript:alert(1)' }),
    );
    expect(response.status).toBe(400);
    const html = await response.text();
    expect(html).toContain('Kept title');
    expect(html).toContain('must be a full address');
  });

  it('escapes markup in content', async () => {
    await asAdmin(
      '/admin/skill/new',
      form({ ...skill, name: '<script>x</script>', 'entry-published': 'on' }),
    );
    expect(await page('/skills')).not.toContain('<script>x');
  });

  it('moves an entry up', async () => {
    await asAdmin('/admin/sidequest');
    await asAdmin('/admin/sidequest/starter-sidequest-2/move', form({ direction: 'up' }));
    const html = await page('/sidequests');
    expect(html.indexOf('<h2>Scuba diving')).toBeLessThan(html.indexOf('<h2>Skateboarding'));
  });
});

describe('files', () => {
  const upload = (name: string, body: BodyInit) =>
    asAdmin(`/admin/api/files?name=${encodeURIComponent(name)}`, { method: 'POST', body });

  it('serves an uploaded certificate and protects it while in use', async () => {
    const { id } = await (await upload('Award.pdf', PDF)).json<{ id: string }>();
    const file = await request(`/files/${id}`);
    expect(file.headers.get('Content-Type')).toBe('application/pdf');
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(PDF);

    await asAdmin('/admin/award/new', form({ title: 'Prize', certificate: id, 'entry-published': 'on' }));
    expect(await page('/experience')).toContain(`/files/${id}`);
    await asAdmin(`/admin/files/${id}/delete`, form({}));
    expect((await request(`/files/${id}`)).status).toBe(200);
  });

  it('refuses a web page that is named like a PDF', async () => {
    expect((await upload('fake.pdf', '<script>alert(1)</script>')).status).toBe(415);
  });
});

describe('résumé and CV', () => {
  const status = async () =>
    (await asAdmin('/admin/api/documents')).json<{ stale: string[]; fingerprint: string }>();

  it('go stale when content changes and are replaced one by one', async () => {
    expect(await (await request('/cv.pdf')).text()).toBe('starter pdf');
    const { stale, fingerprint } = await status();
    expect(stale).toEqual(['resume', 'cv']);

    const store = (name: string) =>
      asAdmin(`/admin/api/documents/${name}?fingerprint=${fingerprint}`, { method: 'PUT', body: PDF });
    await store('cv');
    expect((await status()).stale).toEqual(['resume']);
    expect(await (await request('/cv.pdf')).text()).toContain('%PDF');
    expect(await (await request('/resume.pdf')).text()).toBe('starter pdf');
    await store('resume');
    expect((await status()).stale).toEqual([]);

    await asAdmin(
      '/admin/skill/new',
      form({ name: 'New', group: 'Web', proof: 'Here', 'entry-published': 'on' }),
    );
    expect((await status()).stale).toEqual(['resume', 'cv']);
  });

  it('refuses a document that does not exist', async () => {
    expect((await asAdmin('/admin/api/documents/other', { method: 'PUT', body: PDF })).status).toBe(404);
  });
});

describe('adding what the old CV had to a site that is already in use', () => {
  const put = (id: string, kind: string, position: number, data: object) =>
    env.DB.prepare(
      "INSERT INTO entries (id, kind, position, published, note, data, updated_at) VALUES (?, ?, ?, 1, '', ?, '')",
    )
      .bind(id, kind, position, JSON.stringify(data))
      .run();
  const read = async (id: string) => {
    const row = await env.DB.prepare('SELECT data FROM entries WHERE id = ?')
      .bind(id)
      .first<{ data: string }>();
    return row && JSON.parse(row.data);
  };

  beforeEach(async () => {
    await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('starter-content-loaded', '')").run();
    await put('starter-project-4', 'project', 0, {
      title: 'Gourmet, renamed',
      when: 'Aug 2024',
      story: 'Mine',
    });
    await put('mine', 'project', 1, { title: 'solar TRACKER', story: 'My own words' });
    await asAdmin('/admin');
  });

  it('fills empty fields, keeps edits, and brings back nothing that was deleted', async () => {
    const gourmet = await read('starter-project-4');
    expect(gourmet).toMatchObject({ title: 'Gourmet, renamed', when: 'Aug 2024', story: 'Mine' });
    expect(gourmet.details).toContain('AstraDB');
    expect(await read('starter-project-3')).toBeNull();
  });

  it('adds new entries, but not one that is there under the same title', async () => {
    expect(await read('cv-project-library-system')).toMatchObject({ title: 'Raspberry Pi library system' });
    expect(await read('cv-project-solar-tracker')).toBeNull();
    expect(await read('mine')).toMatchObject({ story: 'My own words' });
  });

  it('runs once, so deleting an added entry is final', async () => {
    await asAdmin('/admin/project/cv-project-library-system/delete', form({}));
    await asAdmin('/admin');
    expect(await read('cv-project-library-system')).toBeNull();
  });
});

describe('home server reports', () => {
  const report = (body: unknown, token = 'test-token') =>
    request('/api/homelab', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { Authorization: `Bearer ${token}` },
    });

  it('shows the totals', async () => {
    expect((await report({ queries: 12000, blocked: 3000, blocklist: 99 })).status).toBe(200);
    const html = await page('/homelab');
    expect(html).toContain('12,000');
    expect(html).toContain('25%');
    expect(html).toContain('Online now');
  });

  it('refuses a wrong token and impossible numbers', async () => {
    expect((await report({ queries: 1, blocked: 0, blocklist: 0 }, 'guess')).status).toBe(401);
    expect((await report({ queries: 1, blocked: 2, blocklist: 0 })).status).toBe(400);
  });
});

describe('guestbook', () => {
  it('holds a note until it is approved', async () => {
    await request('/guestbook', form({ name: 'Ann', message: 'Nice island' }));
    expect(await page('/guestbook')).not.toContain('Nice island');

    const note = await env.DB.prepare('SELECT id FROM guestbook').first<{ id: string }>();
    await asAdmin(`/admin/guestbook/${note!.id}`, form({ action: 'approve' }));
    expect(await page('/guestbook')).toContain('Nice island');
  });

  it('drops notes from bots and rejects empty ones', async () => {
    await request('/guestbook', form({ name: 'Bot', message: 'Buy', website: 'spam.example' }));
    expect(await env.DB.prepare('SELECT id FROM guestbook').first()).toBeNull();
    expect((await request('/guestbook', form({ name: '', message: '' }))).status).toBe(400);
  });
});
