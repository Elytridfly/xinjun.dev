import type { Child } from 'hono/jsx';
import type { Data } from '../../content/schema.ts';
import { DOCUMENTS } from '../../resume/documents.ts';

export const PAGES = [
  { path: '/about', name: 'About' },
  { path: '/roadmap', name: 'Roadmap' },
  { path: '/projects', name: 'Projects' },
  { path: '/experience', name: 'Experience' },
  { path: '/skills', name: 'Skills' },
  { path: '/sidequests', name: 'Sidequests' },
] as const;

const SITE = 'https://xinjun.dev';

interface HeadProps {
  title: string;
  description?: string;
  path?: string;
  noindex?: boolean;
}

export const Head = ({ title, description, path, noindex }: HeadProps) => (
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    {description && <meta name="description" content={description} />}
    {noindex && <meta name="robots" content="noindex" />}
    {path && (
      <>
        <link rel="canonical" href={SITE + path} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={SITE + path} />
        <meta property="og:image" content={`${SITE}/og.jpg`} />
        <meta name="twitter:card" content="summary_large_image" />
      </>
    )}
    <link rel="icon" href="/icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/site.css" />
    <script src="/assets/theme.js"></script>
  </head>
);

const ThemeToggle = () => (
  <button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch between day and night">
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path
        class="sun"
        d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM3.5 4.9l1.4-1.4 2.8 2.8-1.4 1.4zM16.3 17.7l1.4-1.4 2.8 2.8-1.4 1.4zM3.5 19.1l2.8-2.8 1.4 1.4-2.8 2.8zM16.3 6.3l2.8-2.8 1.4 1.4-2.8 2.8z"
      />
      <path class="moon" d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
    </svg>
  </button>
);

interface LayoutProps extends HeadProps {
  path: string;
  profile?: Data<'profile'>;
  children: Child;
}

export const Layout = ({ children, profile, path, ...head }: LayoutProps) => (
  <html lang="en">
    <Head {...head} path={path} />
    <body>
      <a class="skip" href="#main">
        Skip to content
      </a>
      <header class="site-header">
        <a class="wordmark" href="/">
          xinjun<span>.dev</span>
        </a>
        <details class="menu" data-menu>
          <summary>Menu</summary>
          <nav aria-label="Main">
            {PAGES.map((page) => (
              <a href={page.path} aria-current={page.path === path ? 'page' : undefined}>
                {page.name}
              </a>
            ))}
          </nav>
        </details>
        <ThemeToggle />
        <a class="button small" href={DOCUMENTS.resume.path} download={DOCUMENTS.resume.download}>
          Résumé
        </a>
        <a class="button small" href={DOCUMENTS.cv.path} download={DOCUMENTS.cv.download}>
          CV
        </a>
      </header>
      <main id="main">{children}</main>
      <footer class="site-footer">
        <div>
          <a href="/homelab">Home server</a>
          <a href="/guestbook">Guestbook</a>
        </div>
        <div>
          {profile?.email && <a href={`mailto:${profile.email}`}>{profile.email}</a>}
          {profile?.github && <a href={profile.github}>GitHub</a>}
          {profile?.linkedin && <a href={profile.linkedin}>LinkedIn</a>}
        </div>
      </footer>
      <script type="module" src="/assets/site.js"></script>
    </body>
  </html>
);

/** The sea at the top of every page except home. */
export const Shore = ({ title, children }: { title: string; children?: Child }) => (
  <div class="shore">
    <div class="wrap">
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
    <svg class="surf" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 34C180 6 330 58 560 36S960 4 1160 28s210 22 280 6V60H0Z" />
    </svg>
  </div>
);

/** Paragraphs and "- " bullets. Text is always escaped, so it can't inject markup. */
export const Prose = ({ text }: { text: string }) => {
  const blocks: { bullets: boolean; lines: string[] }[] = [];
  for (const chunk of text.split(/\n{2,}/)) {
    for (const line of chunk.split('\n').filter((l) => l.trim())) {
      const bullets = line.startsWith('- ');
      const last = blocks.at(-1);
      if (bullets && last?.bullets) last.lines.push(line.slice(2));
      else blocks.push({ bullets, lines: [bullets ? line.slice(2) : line] });
    }
  }
  return (
    <div class="prose">
      {blocks.map(({ bullets, lines }) =>
        bullets ? (
          <ul>
            {lines.map((line) => (
              <li>{line}</li>
            ))}
          </ul>
        ) : (
          <p>{lines[0]}</p>
        ),
      )}
    </div>
  );
};
