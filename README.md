# Co-op card game on Cloudflare: setup tutorial

This repository holds the card game demo as a website hosted on Cloudflare's free plan. It runs the same game as the claude.ai version, with the same table list, seats and invite links. The difference is who can join: **anyone you send the link to can play, with no account and no sharing settings.**

**GitHub deploys it for you.** Every change to the default branch is put online automatically by the workflow in `.github/workflows/deploy.yml`. You'll end up with an address like `https://coop-card-game.your-name.workers.dev`.

The one-time setup takes about 10 minutes, all in your web browser.

---

## 1. Create a free Cloudflare account and choose your address

1. Sign up at <https://dash.cloudflare.com/sign-up>. It's free, and no card is needed.
2. In the dashboard's left menu, open **Compute (Workers)**, then **Workers & Pages**. On some accounts it's just called **Workers & Pages**. The first time you open it, Cloudflare asks you to choose a **workers.dev subdomain**, such as your nickname. That name becomes part of your address (`coop-card-game.<name>.workers.dev`) and can't easily be changed later. The automatic deploy can't choose this name for you, so do this step first.
3. Copy your **Account ID**. It's shown on the right-hand side of the Workers & Pages page, or under **Account home**, then the **⋯** menu next to your account, then **Copy account ID**. Keep it for step 2.

## 2. Give GitHub permission to deploy

**Make an API token in Cloudflare:**

1. Click your profile icon (top right), then **My Profile**, then **API Tokens**, then **Create Token**.
2. Next to **Edit Cloudflare Workers**, choose **Use template**.
3. Under **Account Resources**, choose your account. Under **Zone Resources**, choose **All zones**.
4. Choose **Continue to summary**, then **Create Token**, and **copy the token**. Cloudflare only shows it once.

**Add both values to this repository on GitHub:**

1. Open the repository's **Settings**, then **Secrets and variables**, then **Actions**, then **New repository secret**.
2. Add two secrets:

   | Name | Value |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | the token you just copied |
   | `CLOUDFLARE_ACCOUNT_ID` | your Account ID from step 1 |

Keep the token private. Don't paste it into issues, chat or any file in the repository: the secret is the only place it belongs.

## 3. Run the first deploy

1. Open the repository's **Actions** tab. If GitHub asks, choose **I understand my workflows, go ahead and enable them**.
2. Choose **Deploy to Cloudflare** in the list, then **Run workflow**, then **Run workflow** again. (An earlier run may show a red cross: it ran before the secrets were added, so ignore it.)
3. Wait about two minutes for a green tick, then open the run. Its summary says:

   > **Your game is live:** https://coop-card-game.<name>.workers.dev/

From now on, every change to the default branch deploys by itself, and each run's summary shows the address.

If a run fails, open it and read the red message at the top. The common ones are in **Troubleshooting** below.

> **No GitHub?** You can also deploy from your own computer. Unzip the repository, then double-click **`Deploy (Windows).cmd`** or **`Deploy (Mac).command`**. On Linux, run `bash scripts/deploy.sh`. The script installs what it needs, opens a browser to sign in to Cloudflare, uploads the game and checks it works.

## 4. Play

1. Open your address and type your name.
2. Choose **Host a table**.
3. Click an **open seat** to copy an invite link, and send it to a friend. Choose **+ Add a seat** first if there's no open seat.
4. Your friend opens the link and sits in that seat. Anyone who opens the plain address sees your table at the top of the page and can join from there.
5. Choose the mode, then **Start**.

The host's browser runs the game, so **the host keeps the page open** for the whole game. If the host's page closes, everyone waits. The host opens the address again and chooses **Reopen your last table**, and the game carries on. The game's **Rules and help** button explains the rest.

## 5. Change something and update the site

The game is the files in **`public/`**:

| File | What it holds |
|---|---|
| `index.html` | The page, its styles and the help text. |
| `cards.js` | The cards, factions, rulers and encounters. |
| `engine.js` | The rules. |
| `ui.js` | The screens and buttons. |
| `net.js` | The online sync between the host and the players. |
| `room.js` | The connection to the game server. |

To update the site, change any of these files on the default branch: edit them on github.com (open the file, then the pencil icon, then **Commit changes**), or push from your computer. GitHub deploys the change within about two minutes. Players get the new version the next time they load the page. A game that's already running keeps going, but **don't deploy in the middle of a game**: the host's page runs the old code until it reloads.

## 6. Try it on your own computer first (optional)

Open a terminal in this folder and run:

```bash
npm install
```

```bash
npm run dev
```

Then open <http://localhost:8787> in two different browsers (for example Chrome and Firefox, or one in a private window) and play against yourself. Press **Ctrl+C** in the terminal to stop.

## 7. Use your own domain (optional)

If you have a domain on Cloudflare:

1. In the Cloudflare dashboard, go to **Workers & Pages**, then **coop-card-game**, then **Settings**, then **Domains & Routes**.
2. Choose **Add**, then **Custom domain**, and type something like `cards.example.com`.

Invite links follow whichever address the host is using, so nothing else needs changing.

## 8. Cost and limits

A small group of friends fits comfortably in Cloudflare's **free plan**. The server only passes messages along, so it does very little work, and the free plan can't charge you. If a daily limit is ever reached, online play stops working until the next day. Cloudflare's pricing page has the current limits: <https://developers.cloudflare.com/workers/platform/pricing/>.

**Everyone online shares one lobby.** Anyone who finds your address can see open tables and join them, just like anyone you send an invite link to. Table codes aren't secret. That's fine for a demo among friends, but there are no accounts or passwords.

## 9. Troubleshooting

| What you see | What to do |
|---|---|
| Run fails with **Cloudflare secrets missing** | Add both secrets (step 2). Check the names are exactly `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, then choose **Re-run jobs**. |
| Run fails with **Authentication error** or code 10000 | The token is wrong or lacks permission. Make a new one from the **Edit Cloudflare Workers** template (step 2), replace the secret, and re-run. |
| Run says **No workers.dev subdomain yet**, or "You need to register a workers.dev subdomain" | Do step 1.2: open Workers & Pages in the Cloudflare dashboard and choose a subdomain. Then re-run. |
| Deploy succeeded but **Check the game works** failed | A brand-new address can take a few minutes to start working. Re-run the workflow after five minutes. |
| The Actions tab shows no runs | Choose **Run workflow** yourself (step 3). Workflows can be switched off in **Settings**, then **Actions**, then **General**. |
| The page says "Couldn't reach the game server" | Press **Try again**. If it keeps happening, open **Workers & Pages**, then **coop-card-game**, then **Logs** in the Cloudflare dashboard while you reload the page: it shows the server's errors. |
| A player shows as "reconnecting…" | Their connection dropped. They get their seat back by themselves when it returns. After 20 seconds the seat goes back to the host until they return; if they reopen the page with the same name, they sit back down. |
| You want to take the site down | In the Cloudflare dashboard, go to **Workers & Pages**, then **coop-card-game**, then **Settings**, then **Delete**. To stop automatic deploys too, delete `.github/workflows/deploy.yml`. |

## How it works

- **`src/worker.js`** is the whole server. It serves the files in `public/` and runs one shared "lobby", a Cloudflare *Durable Object*. Each open page connects to the lobby over a WebSocket. The lobby tells every page who else is online (each page's name and the table it's at) and passes game messages between them. It never runs the game and stores nothing: if it restarts, the pages reconnect and carry on.
- **`public/room.js`** connects the page to the lobby. It reconnects by itself after a dropped connection, keeping the same identity, so nobody loses their seat.
- **The host's page runs the game.** It sends every change to the other players, and their moves come back to the host to check and apply. That's the same design as the claude.ai version.
- **`wrangler.jsonc`** tells Cloudflare all of this: the files to serve, the lobby, and the free-plan storage type.
