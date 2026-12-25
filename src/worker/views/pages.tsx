import { KINDS, type Content, type Data, type Entry } from '../../content/schema.ts';
import { DOCUMENTS } from '../../resume/documents.ts';
import { isOnline, type HomelabDay } from '../homelab-store.ts';
import type { Message } from '../guestbook-store.ts';
import { Layout, Prose, Shore } from './layout.tsx';
import { SidequestArt } from './art.tsx';

interface PageProps {
  content: Content;
}

export const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const profileOf = (content: Content) => content.profile[0]?.data;
const fileUrl = (id: string) => `/files/${id}`;

/** Places on the island. Each is an ordinary link that the 3D scene moves into position. */
const PLACES = [
  { spot: 'house', href: '/about', name: 'About me' },
  { spot: 'lighthouse', href: '/roadmap', name: 'Roadmap' },
  { spot: 'workshop', href: '/projects', name: 'Projects' },
  { spot: 'school', href: '/experience', name: 'Experience' },
  { spot: 'windmill', href: '/skills', name: 'Skills' },
  { spot: 'ramp', href: '/sidequests', name: 'Sidequests' },
  { spot: 'server', href: '/homelab', name: 'Home server' },
  { spot: 'noticeboard', href: '/guestbook', name: 'Guestbook' },
];

export const HomePage = ({ content }: PageProps) => {
  const profile = profileOf(content);
  const projects = content.project.filter((project) => project.data.featured);
  const awards = content.award.filter((award) => award.data.featured);
  return (
    <Layout
      title={`${profile?.name ?? 'Xin Jun'}, computer engineer`}
      description={profile?.intro}
      path="/"
      profile={profile}
    >
      <section class="stage" data-island>
        <canvas aria-label="An island to skate around with the arrow keys. Every place on it is also a link on this page."></canvas>
        <div class="intro">
          <h1>{profile?.name}</h1>
          <p>{profile?.headline}</p>
          {profile?.status && <p class="status">{profile.status}</p>}
          <div class="actions">
            <a class="button" href="/projects">
              See my projects
            </a>
            <a class="button quiet" href={DOCUMENTS.resume.path} download={DOCUMENTS.resume.download}>
              Short résumé
            </a>
            <a class="button quiet" href={DOCUMENTS.cv.path} download={DOCUMENTS.cv.download}>
              Full CV
            </a>
          </div>
        </div>
        <nav class="places" aria-label="Places on the island">
          {PLACES.map((place) => (
            <a href={place.href} data-spot={place.spot}>
              {place.name}
            </a>
          ))}
        </nav>
        <a class="button prompt" data-prompt hidden></a>
        <p class="controls" data-controls hidden>
          <span data-hint></span>
          <span data-found role="status"></span>
        </p>
      </section>

      <section class="wrap block">
        <h2>Main quests</h2>
        <div class="quests">
          {projects.map(({ data }) => (
            <a class="quest" href={`/projects#${slug(data.title)}`}>
              {data.image && <img src={fileUrl(data.image)} alt="" loading="lazy" />}
              <span class="kind">{data.category}</span>
              <h3>{data.title}</h3>
              <p>{data.tagline}</p>
            </a>
          ))}
        </div>
      </section>

      {awards.length > 0 && (
        <section class="wrap block">
          <h2>Won along the way</h2>
          <AwardList awards={awards} />
          <p>
            <a href="/experience#awards">All awards</a>
          </p>
        </section>
      )}
    </Layout>
  );
};

export const AboutPage = ({ content }: PageProps) => {
  const profile = profileOf(content);
  return (
    <Layout title="About Xin Jun" description={profile?.intro} path="/about" profile={profile}>
      <Shore title="About me">{profile?.headline}</Shore>
      <div class={`wrap block ${profile?.photo ? 'with-photo' : ''}`}>
        {profile?.photo && <img class="portrait" src={fileUrl(profile.photo)} alt={profile.name} />}
        <div>
          <Prose text={profile?.about ?? ''} />
          <h2>Say hello</h2>
          <p>
            {profile?.email && (
              <>
                Email me at <a href={`mailto:${profile.email}`}>{profile.email}</a>, or{' '}
              </>
            )}
            <a href="/guestbook">leave a note in the guestbook</a>.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export const RoadmapPage = ({ content }: PageProps) => {
  const hasFuture = content.milestone.some((milestone) => milestone.data.state === 'Next');
  return (
    <Layout
      title="Roadmap, Xin Jun"
      description="How I got here, and where I am heading next."
      path="/roadmap"
      profile={profileOf(content)}
    >
      <Shore title="Roadmap">How I got here, and where I'm heading.</Shore>
      <div class="wrap block">
        <ol class="trail">
          {content.milestone.map(({ data }) => (
            <li class={`stop ${data.state.toLowerCase()}`}>
              <p class="when">{data.when}</p>
              <h2>{data.title}</h2>
              <Prose text={data.body} />
            </li>
          ))}
          {!hasFuture && (
            <li class="stop next">
              <p class="when">Next</p>
              <h2>Still charting this part</h2>
            </li>
          )}
        </ol>
      </div>
    </Layout>
  );
};

const Project = ({ data }: { data: Data<'project'> }) => (
  <article class="project" id={slug(data.title)}>
    <header>
      <span class="kind">{data.category}</span>
      <h2>{data.title}</h2>
      <p class="tagline">{data.tagline}</p>
    </header>
    <dl>
      {data.when && (
        <div>
          <dt>When</dt>
          <dd>{data.when}</dd>
        </div>
      )}
      {data.role && (
        <div>
          <dt>My part</dt>
          <dd>{data.role}</dd>
        </div>
      )}
      {data.stack.length > 0 && (
        <div>
          <dt>Built with</dt>
          <dd>{data.stack.join(', ')}</dd>
        </div>
      )}
      {(data.live || data.repo) && (
        <div class="links">
          {data.live && (
            <a class="button small" href={data.live}>
              Try it
            </a>
          )}
          {data.repo && (
            <a class="button small quiet" href={data.repo}>
              Read the code
            </a>
          )}
        </div>
      )}
    </dl>
    <div class="story">
      {data.image && <img src={fileUrl(data.image)} alt={`${data.title} in action`} loading="lazy" />}
      <Prose text={data.story} />
    </div>
  </article>
);

export const ProjectsPage = ({ content }: PageProps) => (
  <Layout
    title="Projects, Xin Jun"
    description="Machine learning, embedded systems, web apps and home servers."
    path="/projects"
    profile={profileOf(content)}
  >
    <Shore title="Projects">Circuits, servers, models and web apps. The main quests.</Shore>
    <div class="wrap block">
      {content.project.map(({ data }) => (
        <Project data={data} />
      ))}
    </div>
  </Layout>
);

const AwardList = ({ awards }: { awards: Entry<'award'>[] }) => (
  <ul class="awards">
    {awards.map(({ data }) => (
      <li>
        <h3>{data.title}</h3>
        <p>{data.remarks}</p>
        <p class="when">{data.when}</p>
        {data.certificate && (
          <a href={fileUrl(data.certificate)} aria-label={`Certificate for ${data.title}`}>
            Certificate
          </a>
        )}
      </li>
    ))}
  </ul>
);

export const ExperiencePage = ({ content }: PageProps) => (
  <Layout
    title="Experience, Xin Jun"
    description="Education, internships, leadership and awards."
    path="/experience"
    profile={profileOf(content)}
  >
    <Shore title="Experience">Study, work, leading people, and the awards that came with it.</Shore>
    <div class="wrap block">
      {KINDS.experience.fields.group.options.map((group) => {
        const entries = content.experience.filter((entry) => entry.data.group === group);
        return (
          entries.length > 0 && (
            <section class="ledger">
              <h2>{group}</h2>
              <div>
                {entries.map(({ data }) => (
                  <article>
                    <h3>{data.title}</h3>
                    <p class="when">{[data.place, data.when].filter(Boolean).join(', ')}</p>
                    <Prose text={data.body} />
                  </article>
                ))}
              </div>
            </section>
          )
        );
      })}
      <section class="ledger" id="awards">
        <h2>Awards</h2>
        <AwardList awards={content.award} />
      </section>
    </div>
  </Layout>
);

/** Turns the first project named in the text into a link to that project. */
const LinkedProof = ({ text, projects }: { text: string; projects: Entry<'project'>[] }) => {
  const title = projects.map((project) => project.data.title).find((name) => text.includes(name));
  if (!title) return <>{text}</>;
  const start = text.indexOf(title);
  return (
    <>
      {text.slice(0, start)}
      <a href={`/projects#${slug(title)}`}>{title}</a>
      {text.slice(start + title.length)}
    </>
  );
};

export const SkillsPage = ({ content }: PageProps) => (
  <Layout
    title="Skills, Xin Jun"
    description="What I can do, and where I have done it."
    path="/skills"
    profile={profileOf(content)}
  >
    <Shore title="Skills">No percentage bars. Each skill comes with the place I used it.</Shore>
    <div class="wrap block">
      {KINDS.skill.fields.group.options.map((group) => {
        const entries = content.skill.filter((entry) => entry.data.group === group);
        return (
          entries.length > 0 && (
            <section class="ledger">
              <h2>{group}</h2>
              <dl class="skills">
                {entries.map(({ data }) => (
                  <div>
                    <dt>{data.name}</dt>
                    <dd>
                      <LinkedProof text={data.proof} projects={content.project} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )
        );
      })}
    </div>
  </Layout>
);

export const SidequestsPage = ({ content }: PageProps) => (
  <Layout
    title="Sidequests, Xin Jun"
    description="Skateboarding, scuba diving, games and percussion."
    path="/sidequests"
    profile={profileOf(content)}
  >
    <Shore title="Sidequests">No reward, no deadline. The best part of the map.</Shore>
    <div class="wrap block sidequests">
      {content.sidequest.map(({ data }) => (
        <article>
          <div class="art">
            {data.image ? (
              <img src={fileUrl(data.image)} alt={data.title} loading="lazy" />
            ) : (
              <SidequestArt title={data.title} />
            )}
          </div>
          <h2>{data.title}</h2>
          <p class="tagline">{data.tagline}</p>
          <Prose text={data.body} />
        </article>
      ))}
    </div>
  </Layout>
);

const number = (value: number) => value.toLocaleString('en-SG');
const shortDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-SG', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

const DailyChart = ({ days }: { days: HomelabDay[] }) => {
  const peak = Math.max(...days.map((day) => day.queries), 1);
  return (
    <figure class="chart">
      <figcaption>Requests per day, with the blocked share in orange</figcaption>
      <svg
        viewBox={`0 0 ${days.length * 40} 160`}
        role="img"
        aria-label="The same numbers are in the table below"
      >
        {days.map((day, index) => {
          const total = (day.queries / peak) * 156;
          const blocked = (day.blocked / peak) * 156;
          return (
            <g transform={`translate(${index * 40 + 5} 0)`}>
              <title>{`${shortDay(day.day)}: ${number(day.queries)} requests, ${number(day.blocked)} blocked`}</title>
              <rect class="total" y={160 - total} width="30" height={total} rx="3" />
              <rect class="blocked" y={160 - blocked} width="30" height={blocked} rx="3" />
            </g>
          );
        })}
      </svg>
      <details>
        <summary>Show the numbers</summary>
        <table>
          <tr>
            <th>Day</th>
            <th>Requests</th>
            <th>Blocked</th>
          </tr>
          {days.map((day) => (
            <tr>
              <td>{shortDay(day.day)}</td>
              <td>{number(day.queries)}</td>
              <td>{number(day.blocked)}</td>
            </tr>
          ))}
        </table>
      </details>
    </figure>
  );
};

export const HomelabPage = ({ content, days }: PageProps & { days: HomelabDay[] }) => {
  const latest = days.at(-1);
  return (
    <Layout
      title="Home server, Xin Jun"
      description="Live totals from the Pi-hole on my home network."
      path="/homelab"
      profile={profileOf(content)}
    >
      <Shore title="Home server">
        My old game server now runs Pi-hole, which blocks ads for every device at home.
      </Shore>
      <div class="wrap block">
        {latest ? (
          <>
            <p class={`beacon ${isOnline(latest) ? 'on' : ''}`}>
              {isOnline(latest) ? 'Online now' : `Quiet since ${shortDay(latest.day)}`}
            </p>
            <dl class="readings">
              <div>
                <dt>Requests in 24 hours</dt>
                <dd>{number(latest.queries)}</dd>
              </div>
              <div>
                <dt>Blocked</dt>
                <dd>{latest.queries ? Math.round((latest.blocked / latest.queries) * 100) : 0}%</dd>
              </div>
              <div>
                <dt>Domains on the blocklist</dt>
                <dd>{number(latest.blocklist)}</dd>
              </div>
            </dl>
            {days.length > 1 && <DailyChart days={days} />}
          </>
        ) : (
          <p class="beacon">Waiting for the server's first report</p>
        )}
        <h2>How it gets here</h2>
        <p class="prose">
          A small script on the server sends three totals to this site every five minutes. The server only
          ever calls out, so nothing at home is open to the internet. Which sites get visited, and by whom,
          never leaves the house.
        </p>
      </div>
    </Layout>
  );
};

export const GUESTBOOK_LIMITS = { name: 40, message: 280 };

interface GuestbookProps extends PageProps {
  messages: Message[];
  sent?: boolean;
  error?: string;
  draft?: { name: string; message: string };
}

export const GuestbookPage = ({ content, messages, sent, error, draft }: GuestbookProps) => (
  <Layout
    title="Guestbook, Xin Jun"
    description="Leave a note on the island."
    path="/guestbook"
    profile={profileOf(content)}
  >
    <Shore title="Guestbook">Leave a note on the island. I read each one before it goes up.</Shore>
    <div class="wrap block guestbook">
      {sent ? (
        <p class="notice" role="status">
          Thanks for the note. It will show up here once I've read it.
        </p>
      ) : (
        <form method="post" action="/guestbook">
          {error && (
            <p class="notice bad" role="alert">
              {error}
            </p>
          )}
          <label>
            Your name
            <input
              name="name"
              required
              maxlength={GUESTBOOK_LIMITS.name}
              value={draft?.name}
              autocomplete="name"
            />
          </label>
          <label>
            Your note
            <textarea name="message" required rows={4} maxlength={GUESTBOOK_LIMITS.message}>
              {draft?.message}
            </textarea>
          </label>
          <label class="trap" aria-hidden="true">
            Leave this empty
            <input name="website" tabindex={-1} autocomplete="off" />
          </label>
          <button class="button">Leave note</button>
        </form>
      )}
      <ul class="notes">
        {messages.map((entry) => (
          <li>
            <p>{entry.message}</p>
            <p class="when">
              {entry.name}, {shortDay(entry.created_at.slice(0, 10))}
            </p>
          </li>
        ))}
        {!messages.length && <li class="empty">Nobody has written yet. Be the first.</li>}
      </ul>
    </div>
  </Layout>
);

export const NotFoundPage = ({ content }: PageProps) => (
  <Layout title="Lost at sea" path="/404" profile={profileOf(content)} noindex>
    <Shore title="Lost at sea">There's no page at this address.</Shore>
    <p class="wrap block">
      <a class="button" href="/">
        Back to the island
      </a>
    </p>
  </Layout>
);
