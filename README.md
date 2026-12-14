# The Dragon Tower on Cloudflare: setup tutorial

This repository holds The Dragon Tower, a co-op card game set in Dragontierra, as a website hosted on Cloudflare's free plan. It runs the same game as the claude.ai version, with the same table list, seats and invite links. The difference is who can join: **anyone you send the link to can play, with no account and no sharing settings.**

**Cloudflare deploys it for you.** The Worker `cameron-project-1` is connected to this repository through Cloudflare's GitHub integration (Workers Builds). Every change to the default branch is built and put online automatically. The address looks like `https://cameron-project-1.<your-name>.workers.dev`.

---

## 1. One-time setup (already done)

1. Create a free Cloudflare account and choose a **workers.dev subdomain** under **Workers & Pages**.
2. In **Workers & Pages**, choose **Create**, then **Import a repository**, then pick this GitHub repository.
3. Keep the settings Cloudflare suggests:

   | Setting | Value |
   |---|---|
   | Project name | `cameron-project-1`. It must match `"name"` in `wrangler.jsonc`. |
   | Build command | leave empty |
   | Deploy command | `npx wrangler deploy` |
   | Root directory | `/` |

Cloudflare creates an API token called **cameron-project-1 build token** for itself. You don't need to do anything with it, and you shouldn't paste it anywhere.

## 2. Deploy

Cloudflare deploys by itself whenever the repository's default branch changes. To deploy by hand:

1. Open **Workers & Pages**, then **cameron-project-1**, then **Deployments**.
2. Choose **Deploy** for the latest commit, or **Retry build** on a failed one.

A build takes about a minute. When it's done, the Worker's page shows the address under **Domains & Routes**, or as **Visit**.

To check it works, open the address in two browsers, host a table in one and join it from the other. Or run `node scripts/check.js <your address>` on a computer with Node.js 22.

## 3. Updating

Change any file on the default branch, on github.com or by pushing, and Cloudflare deploys it within about a minute. Each build is listed under **Deployments**, with its log.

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
| `index.html` | The page and the help text. |
| `cards.js`, `cardkit.js`, `fac/` | The cards, factions, rulers and encounters. |
| `engine.js` | The rules. |
| `bot.js` | The AI teammates. |
| `3d/ui.js` | The screens and buttons. |
| `3d/world.js` | The 3D table. |
| `style.css`, `3d/style.css` | The look. |
| `net.js` | The online sync between the host and the players. |
| `room.js` | The connection to the game server. |

To update the site, change any of these files on the default branch: edit them on github.com (open the file, then the pencil icon, then **Commit changes**), or push from your computer. Cloudflare deploys the change within about a minute. Players get the new version the next time they load the page. A game that's already running keeps going, but **don't deploy in the middle of a game**: the host's page runs the old code until it reloads.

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

1. In the Cloudflare dashboard, go to **Workers & Pages**, then **cameron-project-1**, then **Settings**, then **Domains & Routes**.
2. Choose **Add**, then **Custom domain**, and type something like `cards.example.com`.

Invite links follow whichever address the host is using, so nothing else needs changing.

## 8. Cost and limits

A small group of friends fits comfortably in Cloudflare's **free plan**. The server only passes messages along, so it does very little work, and the free plan can't charge you. If a daily limit is ever reached, online play stops working until the next day. Cloudflare's pricing page has the current limits: <https://developers.cloudflare.com/workers/platform/pricing/>.

**Everyone online shares one lobby.** Anyone who finds your address can see open tables and join them, just like anyone you send an invite link to. Table codes aren't secret. That's fine for a demo among friends, but there are no accounts or passwords.

## 9. Troubleshooting

| What you see | What to do |
|---|---|
| A build fails with a message about the Worker's **name** | The Worker's name in Cloudflare must match `"name"` in `wrangler.jsonc` (`cameron-project-1`). Change one so they match, then choose **Retry build**. |
| A build fails at **Deploy** with "workers.dev subdomain" | Open **Workers & Pages** in the dashboard once and choose a subdomain, then retry the build. |
| A build fails any other way | Open the failed build under **Deployments** and read the last red lines of its log. |
| A new address doesn't load straight after the first deploy | Wait a few minutes: new workers.dev addresses take a moment to start working. |
| The page says "Couldn't reach the game server" | Press **Try again**. If it keeps happening, open **Workers & Pages**, then **cameron-project-1**, then **Logs** in the Cloudflare dashboard while you reload the page: it shows the server's errors. |
| A player shows as "reconnecting…" | Their connection dropped. They get their seat back by themselves when it returns. After 20 seconds the seat goes back to the host until they return; if they reopen the page with the same name, they sit back down. |
| You want to take the site down | In the Cloudflare dashboard, go to **Workers & Pages**, then **cameron-project-1**, then **Settings**, then **Delete**. |

## How it works

- **`src/worker.js`** is the whole server. It serves the files in `public/` and runs one shared "lobby", a Cloudflare *Durable Object*. Each open page connects to the lobby over a WebSocket. The lobby tells every page who else is online (each page's name and the table it's at) and passes game messages between them. It never runs the game and stores nothing: if it restarts, the pages reconnect and carry on.
- **`public/room.js`** connects the page to the lobby. It reconnects by itself after a dropped connection, keeping the same identity, so nobody loses their seat.
- **The host's page runs the game.** It sends every change to the other players, and their moves come back to the host to check and apply. That's the same design as the claude.ai version.
- **`wrangler.jsonc`** tells Cloudflare all of this: the files to serve, the lobby, and the free-plan storage type.

## 4. Playtesting the cards

`scripts/sim.js` plays the real rules engine and cards with a simple bot and reports win rates per ruler and per encounter, plus how much each card helps when played. It needs Node.js 22 and nothing else.

```bash
node scripts/sim.js --games 40 --cards
```

Options: `--deck random` gives each player a random legal deck from their faction's whole pool instead of the starter deck, `--players 2` plays with more players, `--ruler r_aldric,r_wren` limits it to some rulers, and `--mode battle` plays single battles against every encounter instead of full runs.

