# The Chosen One

A spectator battler for phones and desktop. Press **Quick Fight** to start a local AI duel in the Grassy Grove. No account, server, or second player is needed. Use the bottom controls to restart, pause, or switch between half, normal and double speed. Landscape works best. On iOS, use Safari's Share → Add to Home Screen for standalone play.

The initial repository contained no character reference art. The original roster is Kairo (elastic brawler with Overdrive) and Sora (clone tactician with energy and projectile attacks). The environment is an AI-generated original grove. The indexed sprite layers and pixel lettering are built in code.

## Run locally

Use Node.js 24 and npm. From the repository root:

```sh
npm ci
npm run dev
```

Visit http://localhost:3000. In a second terminal, run `npm run server` to enable multiplayer. Vite proxies WebSocket requests on /rooms to localhost:8787. The standalone frontend builds and runs independently of that process.

## Multiplayer

1. Create a room and share the five-character code. Guests join using **Multiplayer → Join room**. Each room holds up to 16 spectators. The first connected player hosts.
2. The host selects **Start betting**. Everyone gets 20 seconds to pick a fighter and enter one whole-coin stake, or watch for free.
3. The server closes betting, runs the simulation at 60 ticks per second and streams snapshots around 20 times per second. Playback controls are local-only. Joining mid-fight is supported.
4. A winner returns twice the stake including the original stake. Starting balances are 1,000 fictional coins. There is no deposit, purchase, withdrawal, or real-money value. The host can start another round from the result screen.

Guest identity uses a random secret saved in browser storage. Clearing storage creates a new guest. Server balances and multiplayer win records persist in SQLite. Leaving a live round keeps its stake active. Rejoin the room or enter another room to refresh a disconnected wallet. In-flight rounds are held in memory and pending stakes are refunded on server restart.

## Production

- **Cloudflare Pages** — use Node 24, build command `npm run build`, output directory `dist`. Serve at the domain root over HTTPS. Quick Fight runs as a static site. The service worker caches assets for repeat offline visits after an online load.
- **Optional rooms service** — deploy the repository to a long-running Node 24 host supporting WebSocket upgrades. Install with `npm ci --omit=dev`, run `npm run server`, and proxy secure WebSockets on /rooms to its HTTP port. Set PORT (default 8787), DB_PATH (default game.sqlite, use a persistent writable volume), and ALLOWED_ORIGIN (exact Pages origin including scheme, no trailing slash). Use one server process per database. Static Pages hosting alone cannot run this process.
- At frontend build time set VITE_ROOM_URL to the full endpoint such as `wss://game.example.org/rooms`, or provide a same-origin WebSocket reverse proxy. Set the proxy idle timeout above 20 seconds. Set connection limits at the reverse proxy before public deployment. The guest model is designed for casual private rooms and does not prevent creating new guests.

## Tests and development

```sh
npm test
node --import tsx tests/balance.ts
npm run build
```

With both processes running, `node tests/browser.mjs` drives three isolated Chromium sessions through local and synchronized matches, payouts and rematches. `node tests/screen.mjs` captures desktop and phone layouts. Set CHROME to the executable path if Chromium is outside /usr/bin. Test screenshots go to the parent directory. After building, run `npm start` for a combined production preview on port 3000 with a local room server on port 8787. Run `node tests/offline.mjs` to exercise the production cache and `node tests/performance.mjs` against the running app to sample frame rate and memory. Use a disposable database for browser tests as these play real rounds.

- **fighters.ts, abilities.ts** — attributes, roster and move timings.
- **battle.ts, ai.ts, model.ts** — shared fixed-step TypeScript engine, collision, attack resolution, autonomous decisions and state. The first two actors are opponents, remaining actors are minions.
- **art.ts, sprites.ts** — palette and bitmap layers, articulated poses and portraits. Swap art here independently of simulation.
- **arena.ts, camera.ts, effects.ts, sound.ts** — native 640×360 Canvas 2D renderer, camera framing, effect lifetimes and synthesized sound. Canvas uses nearest-neighbor display scaling.
- **network.ts, protocol.ts, server/** — presentation of authoritative snapshots, room lifecycle, bets and SQLite settlement. The server never accepts client damage, balances, or results.
