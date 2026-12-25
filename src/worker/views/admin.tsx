import type { Child } from 'hono/jsx';
import {
  KINDS,
  KIND_NAMES,
  fieldsOf,
  titleOf,
  type Content,
  type Entry,
  type Kind,
} from '../../content/schema.ts';
import { DOCUMENTS } from '../../resume/documents.ts';
import type { AdminSetup } from '../auth.ts';
import { MAX_FILE_BYTES, type StoredFile } from '../file-store.ts';
import type { Message } from '../guestbook-store.ts';
import { Head } from './layout.tsx';

const AdminLayout = ({ title, here, children }: { title: string; here?: string; children: Child }) => (
  <html lang="en">
    <Head title={`${title}, admin`} noindex />
    <body class="admin">
      <a class="skip" href="#main">
        Skip to content
      </a>
      <aside>
        <a class="wordmark" href="/admin">
          xinjun<span>.dev</span>
        </a>
        <nav aria-label="Admin">
          <a href="/admin" aria-current={here === 'home' ? 'page' : undefined}>
            To do
          </a>
          {KIND_NAMES.map((kind) => (
            <a href={`/admin/${kind}`} aria-current={here === kind ? 'page' : undefined}>
              {KINDS[kind].plural}
            </a>
          ))}
          <a href="/admin/files" aria-current={here === 'files' ? 'page' : undefined}>
            Files
          </a>
          <a href="/admin/guestbook" aria-current={here === 'guestbook' ? 'page' : undefined}>
            Guestbook
          </a>
        </nav>
        <div class="aside-end">
          <a href="/">View site</a>
          <form method="post" action="/admin/auth/logout">
            <button class="link">Sign out</button>
          </form>
        </div>
      </aside>
      <main id="main">
        <p class="pdf-state" data-pdf-state role="status"></p>
        {children}
      </main>
      <script type="module" src="/assets/admin.js"></script>
    </body>
  </html>
);

export const LoginPage = ({ setup, problem }: { setup: AdminSetup; problem?: string }) => (
  <html lang="en">
    <Head title="Sign in" noindex />
    <body class="login">
      <main>
        <h1>Site admin</h1>
        {problem && (
          <p class="notice bad" role="alert">
            {problem === 'account'
              ? "That GitHub account can't open this admin. Sign in to GitHub as the site owner, then try again."
              : "The sign-in didn't finish. Try again."}
          </p>
        )}
        {setup === 'missing' ? (
          <p>Sign-in isn't set up yet. Follow the "Admin sign-in" steps in the README.</p>
        ) : (
          <a class="button" href="/admin/auth/start">
            {setup === 'dev' ? 'Sign in (local development)' : 'Sign in with GitHub'}
          </a>
        )}
        <p>
          <a href="/">Back to the site</a>
        </p>
      </main>
    </body>
  </html>
);

const entryName = (entry: Entry) => titleOf(entry) || 'Untitled';

export const DashboardPage = ({ content, waiting }: { content: Content; waiting: number }) => {
  const open = KIND_NAMES.flatMap((kind) => content[kind] as Entry[]).filter((e) => e.note || !e.published);
  return (
    <AdminLayout title="To do" here="home">
      <h1>To do</h1>
      {waiting > 0 && (
        <p class="notice">
          <a href="/admin/guestbook">
            {waiting} guestbook {waiting === 1 ? 'note is' : 'notes are'} waiting for you
          </a>
        </p>
      )}
      <p>
        Your résumé and CV are made from what is published here, and update after each save. Get the latest{' '}
        <a href={DOCUMENTS.resume.path}>résumé</a> or <a href={DOCUMENTS.cv.path}>CV</a>, or{' '}
        <button class="link" type="button" data-rebuild>
          make both again
        </button>
        .
      </p>
      <p>
        Drafts and reminders. Clear an entry's note once you've dealt with it. Visitors never see this list.
      </p>
      <ul class="rows">
        {open.map((entry) => (
          <li>
            <div>
              <a href={`/admin/${entry.kind}/${entry.id}`}>{entryName(entry)}</a>
              <span class="kind">{KINDS[entry.kind].label}</span>
              {!entry.published && <span class="kind draft">Draft</span>}
              {entry.note && <p>{entry.note}</p>}
            </div>
          </li>
        ))}
        {!open.length && <li>All done.</li>}
      </ul>
    </AdminLayout>
  );
};

export const ListPage = ({ kind, entries }: { kind: Kind; entries: Entry[] }) => {
  const spec = KINDS[kind];
  return (
    <AdminLayout title={spec.plural} here={kind}>
      <div class="title-row">
        <h1>{spec.plural}</h1>
        <a class="button" href={`/admin/${kind}/new`}>
          Add {spec.label.toLowerCase()}
        </a>
      </div>
      <ul class="rows">
        {entries.map((entry, index) => (
          <li>
            <div>
              <a href={`/admin/${kind}/${entry.id}`}>{entryName(entry)}</a>
              {!entry.published && <span class="kind draft">Draft</span>}
            </div>
            <form method="post" action={`/admin/${kind}/${entry.id}/move`} class="order">
              <button
                name="direction"
                value="up"
                disabled={index === 0}
                aria-label={`Move ${entryName(entry)} up`}
              >
                ↑
              </button>
              <button
                name="direction"
                value="down"
                disabled={index === entries.length - 1}
                aria-label={`Move ${entryName(entry)} down`}
              >
                ↓
              </button>
            </form>
          </li>
        ))}
        {!entries.length && <li>Nothing here yet.</li>}
      </ul>
    </AdminLayout>
  );
};

interface EditProps {
  kind: Kind;
  entry: Entry | null;
  files: StoredFile[];
  errors?: Record<string, string>;
  saved?: boolean;
}

export const EditPage = ({ kind, entry, files, errors = {}, saved }: EditProps) => {
  const spec: (typeof KINDS)[Kind] & { single?: boolean } = KINDS[kind];
  const data = (entry?.data ?? {}) as Record<string, unknown>;
  const existing = Boolean(entry?.id);
  return (
    <AdminLayout title={existing ? entryName(entry!) : `New ${spec.label.toLowerCase()}`} here={kind}>
      <h1>{existing ? entryName(entry!) : `New ${spec.label.toLowerCase()}`}</h1>
      {saved && (
        <p class="notice" role="status">
          Saved.{' '}
          {entry?.published ? (
            <a href={spec.page}>See it on the site</a>
          ) : (
            'It stays hidden until you publish it.'
          )}
        </p>
      )}
      {Object.keys(errors).length > 0 && (
        <p class="notice bad" role="alert">
          Not saved yet. Fix the fields marked below.
        </p>
      )}
      <form class="editor" method="post" action={`/admin/${kind}/${existing ? entry!.id : 'new'}`}>
        {fieldsOf(kind).map(([name, field]) => {
          const error = errors[name];
          const describedBy = [field.help && `${name}-help`, error && `${name}-error`]
            .filter(Boolean)
            .join(' ');
          const common = {
            id: name,
            name,
            required: field.required,
            'aria-describedby': describedBy || undefined,
            'aria-invalid': error ? ('true' as const) : undefined,
          };
          const value = data[name];
          if (field.type === 'boolean') {
            return (
              <label class="check">
                <input type="checkbox" name={name} checked={value === true} /> {field.label}
              </label>
            );
          }
          return (
            <div class="field">
              <label for={name}>{field.label}</label>
              {field.help && (
                <p class="help" id={`${name}-help`}>
                  {field.help}
                </p>
              )}
              {field.type === 'longtext' ? (
                <textarea {...common} rows={8}>
                  {String(value ?? '')}
                </textarea>
              ) : field.type === 'select' ? (
                <select {...common}>
                  {field.options?.map((option) => (
                    <option selected={option === value}>{option}</option>
                  ))}
                </select>
              ) : field.type === 'file' ? (
                <div class="file-field" data-file-field>
                  <select {...common}>
                    <option value="">None</option>
                    {files.map((file) => (
                      <option value={file.id} selected={file.id === value}>
                        {file.name}
                      </option>
                    ))}
                  </select>
                  <label class="button small quiet upload">
                    Upload new
                    <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" />
                  </label>
                  <p data-upload-state role="status"></p>
                </div>
              ) : (
                <input
                  {...common}
                  type={field.type === 'url' ? 'url' : 'text'}
                  value={Array.isArray(value) ? value.join(', ') : String(value ?? '')}
                />
              )}
              {error && (
                <p class="error" id={`${name}-error`}>
                  {error}
                </p>
              )}
            </div>
          );
        })}
        <div class="field private">
          <label for="entry-note">Private note</label>
          <p class="help">Only you see this. Clear it to take the entry off your to-do list.</p>
          <textarea id="entry-note" name="entry-note" rows={2}>
            {entry?.note}
          </textarea>
        </div>
        <label class="check">
          <input type="checkbox" name="entry-published" checked={entry?.published ?? true} /> Published
        </label>
        <button class="button">Save</button>
      </form>
      {existing && !spec.single && (
        <details class="danger">
          <summary>Delete this {spec.label.toLowerCase()}</summary>
          <p>This can't be undone. To hide it instead, untick Published and save.</p>
          <form method="post" action={`/admin/${kind}/${entry!.id}/delete`}>
            <button class="button bad">Delete {entryName(entry!)}</button>
          </form>
        </details>
      )}
    </AdminLayout>
  );
};

const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const FilesPage = ({ files, uses }: { files: StoredFile[]; uses: Map<string, string[]> }) => (
  <AdminLayout title="Files" here="files">
    <h1>Files</h1>
    <p class="notice">
      Anyone with a file's link can open it. Certificates and transcripts often show your NRIC, student ID or
      address, so cover those before you upload.
    </p>
    <label class="drop" data-drop>
      <strong>Drop certificates and pictures here, or choose them</strong>
      <span>
        PDF, PNG, JPG or WebP, up to {MAX_FILE_BYTES / 1024 / 1024} MB each. Several at once is fine.
      </span>
      <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp" />
    </label>
    <ul class="upload-log" data-upload-log aria-live="polite"></ul>
    <ul class="rows">
      {files.map((file) => {
        const usedBy = uses.get(file.id) ?? [];
        return (
          <li>
            <div>
              <a href={`/files/${file.id}`}>{file.name}</a>
              <span class="kind">{fileSize(file.size)}</span>
              <p>{usedBy.length ? `Used by ${usedBy.join(', ')}` : 'Not used yet'}</p>
            </div>
            {!usedBy.length && (
              <form method="post" action={`/admin/files/${file.id}/delete`}>
                <button class="link bad" aria-label={`Delete ${file.name}`}>
                  Delete
                </button>
              </form>
            )}
          </li>
        );
      })}
      {!files.length && <li>No files yet.</li>}
    </ul>
  </AdminLayout>
);

const Notes = ({ messages, waiting }: { messages: Message[]; waiting: boolean }) => (
  <ul class="rows">
    {messages.map((entry) => (
      <li>
        <div>
          <strong>{entry.name}</strong>
          <p>{entry.message}</p>
        </div>
        <form method="post" action={`/admin/guestbook/${entry.id}`} class="order">
          {waiting && (
            <button class="button small" name="action" value="approve">
              Approve
            </button>
          )}
          <button
            class="link bad"
            name="action"
            value="delete"
            aria-label={`Delete the note from ${entry.name}`}
          >
            Delete
          </button>
        </form>
      </li>
    ))}
    {!messages.length && <li>None.</li>}
  </ul>
);

export const ModerationPage = ({ waiting, approved }: { waiting: Message[]; approved: Message[] }) => (
  <AdminLayout title="Guestbook" here="guestbook">
    <h1>Guestbook</h1>
    <h2>Waiting for you</h2>
    <Notes messages={waiting} waiting />
    <h2>On the site</h2>
    <Notes messages={approved} waiting={false} />
  </AdminLayout>
);
