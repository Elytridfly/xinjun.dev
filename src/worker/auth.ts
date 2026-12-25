/**
 * Admin sign-in with GitHub. One account, set in ADMIN_GITHUB_ID, is allowed in.
 * The session is a signed cookie, so there are no passwords or sessions to store.
 */
import { Hono, type MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, getSignedCookie, setCookie, setSignedCookie } from 'hono/cookie';
import type { AppEnv, Ctx } from './env.ts';

const SESSION = 'session';
const STATE = 'oauth_state';
const SESSION_SECONDS = 7 * 24 * 3600;

const isLocal = (c: Ctx) => ['localhost', '127.0.0.1'].includes(new URL(c.req.url).hostname);
const devLoginAllowed = (c: Ctx) => c.env.DEV_LOGIN === '1' && isLocal(c);
const cookieOptions = (c: Ctx) =>
  ({ path: '/', httpOnly: true, secure: !isLocal(c), sameSite: 'Lax' }) as const;

export type AdminSetup = 'ready' | 'dev' | 'missing';
export function adminSetup(c: Ctx): AdminSetup {
  const { SESSION_SECRET, ADMIN_GITHUB_ID, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = c.env;
  if (!SESSION_SECRET || !ADMIN_GITHUB_ID) return 'missing';
  if (devLoginAllowed(c)) return 'dev';
  return GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET ? 'ready' : 'missing';
}

async function startSession(c: Ctx) {
  const value = `${c.env.ADMIN_GITHUB_ID}.${Date.now() + SESSION_SECONDS * 1000}`;
  await setSignedCookie(c, SESSION, value, c.env.SESSION_SECRET!, {
    ...cookieOptions(c),
    maxAge: SESSION_SECONDS,
  });
}

export async function isAdmin(c: Ctx): Promise<boolean> {
  if (!c.env.SESSION_SECRET || !c.env.ADMIN_GITHUB_ID) return false;
  const value = await getSignedCookie(c, c.env.SESSION_SECRET, SESSION);
  if (!value) return false;
  const [id, expires] = value.split('.');
  return id === c.env.ADMIN_GITHUB_ID && Number(expires) > Date.now();
}

/** Guards every admin route. Changes must also come from this site's own pages. */
export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!(await isAdmin(c))) {
    return c.req.method === 'GET' && !c.req.path.startsWith('/admin/api/')
      ? c.redirect('/admin/login')
      : c.json({ error: 'You are signed out. Sign in again and retry.' }, 401);
  }
  if (c.req.method !== 'GET' && c.req.header('Origin') !== new URL(c.req.url).origin) {
    return c.json({ error: 'This request came from another site, so it was blocked.' }, 403);
  }
  await next();
};

export const authRoutes = new Hono<AppEnv>();

authRoutes.get('/start', async (c) => {
  const setup = adminSetup(c);
  if (setup === 'missing') return c.redirect('/admin/login');
  if (setup === 'dev') {
    await startSession(c);
    return c.redirect('/admin');
  }
  const state = crypto.randomUUID();
  setCookie(c, STATE, state, { ...cookieOptions(c), maxAge: 600 });
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', c.env.GITHUB_CLIENT_ID!);
  url.searchParams.set('redirect_uri', new URL('/admin/auth/callback', c.req.url).href);
  url.searchParams.set('state', state);
  return c.redirect(url.href);
});

authRoutes.get('/callback', async (c) => {
  const { code, state } = c.req.query();
  const expected = getCookie(c, STATE);
  deleteCookie(c, STATE, cookieOptions(c));
  if (adminSetup(c) !== 'ready' || !code || !state || state !== expected) {
    return c.redirect('/admin/login?problem=retry');
  }

  const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: c.env.GITHUB_CLIENT_ID,
      client_secret: c.env.GITHUB_CLIENT_SECRET,
      code,
    }),
  });
  const { access_token: token } = await tokenResponse.json<{ access_token?: string }>();
  if (!token) return c.redirect('/admin/login?problem=retry');

  const userResponse = await fetch('https://api.github.com/user', {
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'portfolio-admin' },
  });
  const user = userResponse.ok ? await userResponse.json<{ id?: number }>() : {};
  if (String(user.id) !== c.env.ADMIN_GITHUB_ID) return c.redirect('/admin/login?problem=account');

  await startSession(c);
  return c.redirect('/admin');
});

authRoutes.post('/logout', requireAdmin, (c) => {
  deleteCookie(c, SESSION, cookieOptions(c));
  return c.redirect('/');
});
