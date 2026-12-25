import type { Context } from 'hono';

/** Everything the site needs from its host. Moving host means providing these. */
export interface Bindings {
  DB: D1Database;
  FILES: KVNamespace;
  ASSETS: { fetch: typeof fetch };
  GUESTBOOK_LIMIT?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  ADMIN_GITHUB_ID?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
  HOMELAB_TOKEN?: string;
  DEV_LOGIN?: string;
}

export type AppEnv = { Bindings: Bindings };
export type Ctx = Context<AppEnv>;
