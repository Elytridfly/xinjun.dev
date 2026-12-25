# xinjun.dev

My portfolio: a 3D island you can skate around, with a normal menu for people in a hurry. It has its own admin
page, a guestbook, a live panel for the Pi-hole at home, and a résumé and CV made from the same content.

## How it works

One Cloudflare Worker serves everything.

| Part            | Where                      | Notes                                                                        |
| --------------- | -------------------------- | ---------------------------------------------------------------------------- |
| Pages           | `src/worker/views`         | HTML made on the server with Hono. They work without JavaScript.             |
| Island          | `src/client/island`        | Three.js, loaded only on the home page. Every shape is built in code.        |
| Content model   | `src/content/schema.ts`    | One definition drives the admin forms, the validation and the types.         |
| Starter content | `src/content/starter.ts`   | Copied into the database the first time `/admin` opens. Edit in admin after. |
| Storage         | `src/worker/*-store.ts`    | D1 (a SQL database) for content, and KV for uploaded files.                  |
| Résumé and CV   | `src/resume/pdf.ts`        | Both rebuilt in your browser after you save in admin, then stored.           |
| Home server     | `scripts/pihole-report.py` | Runs at home and sends three totals. The site can't reach into the network.  |

Pages stay cheap because the free Workers plan allows 10 ms of processing per request. Slow work, such as making the
PDF, happens in the admin's browser.

## Run it on your computer

You need Node.js 22.18 or later.

```sh
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Open http://localhost:8787. Admin is at http://localhost:8787/admin and signs you in without GitHub, on localhost only.

`npm test` runs the tests, and `npm run typecheck` checks the types.

## Put it online

### 1. Deploy

1. In the [Cloudflare dashboard](https://dash.cloudflare.com), open **Workers & Pages**, create an application and
   import this GitHub repository.
2. Name the Worker `xinjun-dev`. Leave the build command empty and set the deploy command to `npm run deploy`.
3. Deploy. The first run creates the database and file store and connects xinjun.dev. If xinjun.dev already has DNS
   records for another site, remove those first.

Every push to `main` now updates the site.

### 2. Admin sign-in

1. In GitHub, open **Settings > Developer settings > OAuth Apps** and create an app.
   - Homepage URL: `https://xinjun.dev`
   - Authorization callback URL: `https://xinjun.dev/admin/auth/callback`
2. In Cloudflare, open the Worker's **Settings > Variables and Secrets** and add these as secrets:
   - `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, from the app you just made
   - `SESSION_SECRET`, a long random string (`openssl rand -hex 32`)
3. Open https://xinjun.dev/admin. Only the GitHub account in `ADMIN_GITHUB_ID` (in `wrangler.jsonc`) gets in.

### 3. Pi-hole panel

Needs Pi-hole v6 or later.

1. Add another secret to the Worker, `HOMELAB_TOKEN`, with a new random string.
2. In Pi-hole, create an app password under **Settings > Web interface / API**.
3. Copy `scripts/pihole-report.py` to the server, and make `/etc/pihole-report.env`, readable only by you:

   ```sh
   HOMELAB_TOKEN=the-same-random-string
   PIHOLE_APP_PASSWORD=your-app-password
   ```

4. Run it every five minutes by adding this to `crontab -e`:

   ```
   */5 * * * * set -a; . /etc/pihole-report.env; python3 /path/to/pihole-report.py
   ```

## Change things

- **Words, projects, awards, pictures:** `/admin`. The **To do** page lists what is still missing.
- **Résumé and CV:** they follow `/admin`. The résumé shows featured entries. The CV shows everything published, plus
  each entry's "Extra detail for the CV". The To do page can rebuild both, which you need after changing `pdf.ts`.
- **A new field:** add a line to `src/content/schema.ts`, then show it in `src/worker/views/pages.tsx`.
- **Colours and type:** the top of `public/site.css`.
- **Places on the island:** `PLANS` in `src/client/island/landmarks.ts`, and `PLACES` in `src/worker/views/pages.tsx`.
