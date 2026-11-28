# Putney RPC: bot + website

```
putney-rpc/
  bot/   Discord bot (discord.js + SQLite). Also the website's API and datastore.
  web/   The website: React + Vite, CSS Modules.
```

## How the two connect

The website talks to the bot over `/api/*`. The bot is the **datastore**: it keeps MDT records, staff roles,
the member roster, posts and the CivOps promotions log in its SQLite file (`bot/data/putney-rpc.sqlite`,
table `shared_state`). Back up the `data/` folder. If the bot is unreachable the site falls back to a
local preview mode (data stays in each browser only).

What the bot does for the website:

| Website action | What the bot does |
|---|---|
| Log in with `123456 - username` | DMs the member Yes / No buttons, then issues a session |
| Request MDT account | Posts Accept / Decline buttons (`/setmdtrequests` channel); DMs the result |
| CivOps promote / demote (Administration Team and above) | **Changes the real Discord roles**, writes the promotions log, DMs the member, posts to the log channel |
| Shared data (CADs, crimes, posts, roster...) | Stores it and serves it to everyone, with permission checks |

CivOps roles are changed in the server `1572628143410257980`. CivOps 1/2/3 role IDs are in `bot/src/index.js`.

## 1. Bot setup

1. Copy `bot/src/index.js` over your bot's `src/index.js` (keep your existing `data/`, `images/` and environment).
   Replace `package.json` only if you want to; no new packages are needed.
2. Environment variables: see `bot/.env.example`. New ones: `ACCOUNT_GUILD_ID` (set it to `1572628143410257980`),
   `CIVOPS_LOG_CHANNEL_ID` (optional), `WEB_ORIGIN` (only for IONOS/static hosting), `PORT`/`SERVER_PORT`.
3. In Discord, bot role: put it **above** the CivOps 1/2/3 roles and give it **Manage Roles**.
4. Start the bot, then in your server run:
   - `/setmdtadminrole`: who may accept MDT requests (Administrators and the Owner always can)
   - `/setmdtrequests`: channel for request buttons
   - `/setcivopslog`: channel where website promotions/demotions are logged
5. Make the bot's port reachable over HTTPS (host's domain/port forwarding, or a Cloudflare Tunnel).
   Check `https://YOUR-BOT-ADDRESS/api/ping` returns `{"ok":true,"service":"putney-rpc"}`.

Members need "Allow direct messages from server members" on, or they will not receive the login message.

## 2. Website: run locally

```bash
cd web
npm install
npm run dev                          # http://localhost:5173
# with the bot connected:
BOT_URL=https://YOUR-BOT-ADDRESS npm run dev
```

Production build: `npm run build` creates `web/dist/`.

## 3. Website: deploy

### GitHub
Create a repo and push the whole `putney-rpc` folder (or just `web/`).

### Vercel
1. Import the repo. If you pushed the whole folder, set **Root Directory** to `web`.
2. Framework preset: **Vite** (build `npm run build`, output `dist`).
3. Edit `web/vercel.json`: replace `YOUR-BOT-ADDRESS` with your bot's address. Redeploy.
   (`/api/*` is forwarded to the bot, so no CORS setup is needed.)

### Cloudflare Pages
1. Connect the repo. Root directory `web`, build command `npm run build`, output directory `dist`.
2. Settings -> Variables: add `BOT_URL` = `https://YOUR-BOT-ADDRESS`.
   The function in `web/functions/api/[[path]].js` forwards `/api/*` to it.

### IONOS (or any plain static hosting)
No server code can run there, so the browser calls the bot directly:
1. `npm run build`, then upload **everything inside `web/dist/`** to your webspace root.
2. Edit the uploaded `config.js`: `window.PUTNEY_API = 'https://YOUR-BOT-ADDRESS'`.
3. On the bot set `WEB_ORIGIN=https://your-domain` (exact address, no trailing slash) and restart.
   The bot must be on HTTPS, or browsers will block the calls.

## 4. The MDT

The CAD / crimes / PNC / fleet / training screens are in `web/public/mdt/index.html` (served at `/mdt/`).
They share the same login and the same shared data as the React site. The public site, Our Hub, CivOps Hub,
Staff, login, MDT account request and Book On are React. Porting the MDT screens to React is a separate job.

## Notes
- Roles: Owner is PlayerID `702204`. Staff ranks above Administration are stored in the bot's database and
  enforced by the bot (a player cannot make themselves Owner or promote above their own rank).
- This was tested end to end against the real bot code with a mocked Discord. It has not been run against live Discord.
