# Whop Clip Ops Bot (v1)

A lightweight Discord operating system for a 2-person Whop clipping business:
submit clips, auto-track views/earnings, compete on a leaderboard, hit
streaks, and unlock achievements. JSON file storage only — no database to
manage.

## What it does

1. `/setupserver` builds all the categories/channels the bot needs (safe to
   re-run — it never duplicates anything).
2. `/addcampaign` creates a campaign with a CPM rate.
3. `/submit` logs a clip link, tries to auto-detect its view count, and
   calculates earnings.
4. A scheduler re-checks every clip every 6 hours (configurable) so earnings
   grow automatically as clips get more views.
5. Daily and weekly recaps post themselves. XP, levels, streaks, and
   achievements happen automatically in the background.

## ⚠️ Read this before you rely on automatic view tracking

- **YouTube Shorts**: automatic view detection works reliably — the public
  page always exposes a view count.
- **TikTok and Instagram**: both platforms render most content with
  JavaScript and actively block scraping (rate limits, login walls, layout
  changes). The built-in scrapers for these two are **best effort**. They
  will work sometimes and fail other times, and Instagram/TikTok can change
  their page structure at any point and silently break the regex-based
  extraction used here.
- Whenever auto-detection fails, `/submit` tells you and you fall back to:
  ```
  /setviews link:<the url> views:<count>
  ```
  Treat `/setviews` as the *reliable* path for TikTok/Instagram, not a rare
  emergency backup. For clips on those platforms, plan to check and update
  views manually (or automate a proper API/paid scraping service later —
  see "Scaling later" below).

## Project structure

```
whop-clip-bot/
├── data/                    JSON storage (created automatically)
│   ├── users.json
│   ├── clips.json
│   ├── campaigns.json
│   ├── achievements.json
│   ├── config.json
│   ├── activity.json        daily/weekly recap tracking
│   └── backups/              auto-backups made before every write
├── src/
│   ├── index.js              bot entrypoint
│   ├── deploy-commands.js    slash command registration script
│   ├── config.js             env + channel/category layout
│   ├── database/db.js        JSON read/write with backup + corruption recovery
│   ├── commands/              one file per slash command
│   ├── services/               earnings, XP, levels, streaks, achievements,
│   │                            view retrieval, refresh, activity log
│   ├── schedulers/            cron jobs: refresh, daily recap, weekly recap
│   ├── events/                 discord.js event handlers
│   └── utils/                  embeds, permissions, channel lookup, etc.
├── package.json
└── .env.example
```

## Commands

| Command | Who | Description |
|---|---|---|
| `/setupserver` | Admin | Create all categories/channels |
| `/addcampaign name cpm` | Admin | Create a campaign |
| `/campaigns` | Anyone | List campaigns |
| `/editcampaign name [cpm] [active]` | Admin | Edit a campaign |
| `/deletecampaign name` | Admin | Delete a campaign |
| `/submit link campaign` | Anyone | Submit a clip |
| `/setviews link views` | Anyone | Manually set a clip's views |
| `/refreshviews` | Admin | Force-recheck every clip now |
| `/profile [user]` | Anyone | View a profile |
| `/leaderboard` | Anyone | View the leaderboard |
| `/goal amount` | Anyone | Set today's clip goal |

## Local setup

Requires **Node.js 18+**.

```bash
git clone <your-repo-or-unzip-the-files>
cd whop-clip-bot
npm install
cp .env.example .env
```

Fill in `.env`:

1. Go to https://discord.com/developers/applications → **New Application**.
2. Under **Bot**, click **Reset Token** and copy it into `DISCORD_TOKEN`.
3. Under **OAuth2 → General**, copy the **Client ID** into `CLIENT_ID`.
4. Under **Bot**, make sure **Message Content Intent** is OFF (not needed —
   this bot is slash-command only). No privileged intents are required.

Register the slash commands, then start the bot:

```bash
npm run deploy   # registers slash commands
npm start        # starts the bot
```

### Invite the bot to your server

Build an invite URL (replace `YOUR_CLIENT_ID`):

```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=277083737664&scope=bot%20applications.commands
```

That permission integer grants: Manage Channels, Send Messages, Embed Links,
Read Message History, Use Slash Commands — everything `/setupserver` and the
rest of the bot need. Adjust in Discord's
[permissions calculator](https://discordapi.com/permissions.html) if you
want to trim it down.

Once invited, run `/setupserver` in the server. Then run `/addcampaign` to
create your first campaign and you're live.

## Deploying on Railway

1. Push this project to a GitHub repo (or use Railway's "empty project" and
   the Railway CLI to deploy the folder directly).
2. In Railway: **New Project → Deploy from GitHub repo**, select the repo.
3. Under **Variables**, add `DISCORD_TOKEN`, `CLIENT_ID`, and optionally
   `GUILD_ID`, `ADMIN_USER_IDS`, and the cron overrides from `.env.example`.
4. Railway auto-detects Node.js and runs `npm install`. Set the **Start
   Command** to `npm start`.
5. Because `data/` is on Railway's ephemeral local disk by default, add a
   **Volume** mounted at `/app/data` (Railway → your service → **Volumes**)
   so campaign/clip/earnings data survives redeploys.
6. Before the first real deploy, run `npm run deploy` once (locally, with
   the same `.env` values) to register slash commands — or add it as a
   one-off Railway **Deploy → Run Command**.

## Deploying on Replit

1. Create a new Replit → **Import from GitHub** (or upload the project
   files).
2. Open the **Secrets** tab (padlock icon) and add `DISCORD_TOKEN`,
   `CLIENT_ID`, and any optional variables from `.env.example`. Do **not**
   put these in `.env` on Replit — Secrets is the private equivalent.
3. Set the Run command to:
   ```
   npm install && npm run deploy && npm start
   ```
4. Click **Run**. Replit's free tier sleeps when inactive — for a bot that
   needs to run 24/7 (for the scheduled refresh/recaps to fire on time),
   use Replit's **Reserved VM / Always On** deployment, or move to Railway.
5. Replit's filesystem persists between runs on the same Repl, so
   `data/*.json` will survive restarts as long as you don't delete the Repl.

## Scaling later

This v1 is intentionally simple: JSON files, in-process cron, best-effort
scraping. When you outgrow it:

- Swap `src/database/db.js` for a real database (Postgres/SQLite) — every
  other module only talks to `db.js`'s functions, so this is a contained
  change.
- Replace the TikTok/Instagram handlers in
  `src/services/viewRetrieval.js` with a paid scraping API or the
  platforms' official APIs for reliable view counts at scale.
- Open `/submit` up to more users by adding role checks instead of treating
  it as a 2-person tool.

## Troubleshooting

- **Slash commands not showing up**: run `npm run deploy` again. Guild-scoped
  registration (when `GUILD_ID` is set, or after `/setupserver` has run
  once) is near-instant; global registration can take up to an hour.
- **"Missing Access" errors from `/setupserver`**: the bot's role needs
  **Manage Channels** in the server.
- **A JSON file looks corrupted**: `db.js` automatically attempts to
  restore from `data/backups/` on the next read and logs what it did to the
  console.
