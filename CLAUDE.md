# Game Night Scorekeeper — Project Guide for Claude

## What This Is

A mobile-first Progressive Web App for tracking board game scores across weekly game nights. Fully static (no server), deployed to GitHub Pages. Primary device is a phone held in one hand.

Live: https://taylorjason.github.io/Scorekeeper/

---

## Tech Stack

| Layer | Choice |
|---|---|
| Language | TypeScript |
| Build | Vite 8 |
| Storage | Dexie.js → IndexedDB (primary) |
| Real-time sync | Firebase Firestore (hardcoded project config) |
| Backup sync | GitHub / Gitea REST API |
| Charts | Chart.js |
| QR codes | qrcode |
| AI comments | @anthropic-ai/sdk, called from the browser with the user's own key |
| PWA | vite-plugin-pwa (Service Worker + manifest) |
| CSS | Custom hand-written CSS (~2200 lines), no framework |
| Tests | Vitest, happy-dom, fake-indexeddb, a fake Firestore; Firestore emulator for the rules |
| Routing | Hash-based SPA (`#/route/param`) |

No React, no Vue, no Tailwind. Views are plain TypeScript classes with `render() → string` + `afterRender()`.

---

## File Structure

```
src/
├── main.ts           # App shell, view table and navigation, Firebase init, sidebar toggle
├── router.ts         # parseRoute / navigate / onRouteChange (hash-based, 9 routes)
├── types.ts          # Data interfaces
├── constants.ts      # Player colours
├── ids.ts            # newId(): record IDs that are unique across devices
├── db.ts             # Dexie schema + CRUD helpers, archive-on-delete, export/import
├── storage.ts        # localStorage / database names, kept apart in preview builds
├── validate.ts       # Checks every import, backup and room before it is used
├── utils.ts          # escHtml, safeColor, local dates, round durations
├── ranking.ts        # Who is ahead and who won, in every scoring mode
├── match-actions.ts  # Save round, finish, undo, edit score (transactions)
├── round-entry.ts    # Reads the score inputs; Phase 10 and first-out helpers
├── round-form.ts     # Shared save / finish / undo flow of ActiveMatch and ScoreInput
├── player-order.ts   # Player order + first dealer picker (NewNight, History's Add Match)
├── drag-reorder.ts   # Drag handles for list rows, with mouse or touch (pointer events)
├── stats.ts          # Win-rate, avg-score, trend calculations
├── query-engine.ts   # Stats query builder
├── expression.ts     # Parser for custom field formulas (no eval)
├── custom-stats.ts   # Claude-written custom stats: prompt, sample rows, results
├── sandbox.ts        # Runs custom stats in public/sandbox.html, in a worker
├── firebase-sync.ts  # Firestore room sync; hardcoded Firebase config
├── room-records.ts   # Splits the data into a room's documents and back
├── merge.ts          # Three-way merge of two devices' records
├── sync-store.ts     # Separate database: last agreed room version, automatic backups
├── room-join.ts      # Dialogs for joining, creating and moving rooms, and conflicts
├── tabs.ts           # Tells the app's other tabs about changes
├── github.ts         # GitHub + Gitea REST API backup
├── import-game.ts    # Import of a single game from another app
├── round-comment.ts  # Claude-written snarky scoreboard comment after each round
├── speech.ts         # Reads round comments aloud with the device's own voice
├── demo.ts           # Seeds demo data once (skipped when Firebase active)
├── theme.ts          # getTheme / setTheme
├── dialog.ts         # showChoice (asks, returns the choice), closeOverlays
├── toast.ts          # showToast(message, type) utility
├── vite-env.d.ts     # Build-time globals
├── styles/main.css   # All styles; mobile-first with 900px desktop breakpoint
└── views/
    ├── Dashboard.ts      # Recent nights, quick player stats
    ├── NewNight.ts       # Create game night + add matches
    ├── ActiveMatch.ts    # Live scoring, undo, finish match
    ├── ScoreInput.ts     # Compact score entry
    ├── History.ts        # Browsable past game nights, add match
    ├── Stats.ts          # Charts, win rates, leaderboard, custom stats
    ├── Settings.ts       # Players, games, sync, backups, comments
    ├── Scoreboard.ts     # Full-screen scoreboard (opens new tab)
    └── RoundDisplay.ts   # Full-screen round display for iPhone (opens new tab)
public/sandbox.html       # Locked-down page that custom stats run in
firestore.rules           # Room access rules. Not deployed automatically
tests/                    # npm test; tests/rules needs npm run test:rules
```

---

## Routes

| Hash | View | Notes |
|---|---|---|
| `#/dashboard` | Dashboard | Default route |
| `#/new-night` | NewNight | |
| `#/match/:id` | ActiveMatch | |
| `#/score-input/:id` | ScoreInput | |
| `#/history` | History | |
| `#/stats` | Stats | |
| `#/settings` | Settings | |
| `#/scoreboard/:id` | Scoreboard | Opens in new tab; hides app shell |
| `#/round-display/:id` | RoundDisplay | Opens in new tab; hides app shell |

`scoreboard-mode` / `round-display-mode` body classes hide the nav, header, and footer when those views are active.

---

## Data Model

`src/types.ts` is the reference. Worth knowing:

- IDs are numbers. New records get one from `newId()` through a Dexie hook in `db.ts`: unique across devices and still sorted by age. Older records keep their small auto-increment IDs, which the sync merge renumbers if two devices used the same one.
- `Player.archived` / `Game.archived`: deleted while matches still used them. Hidden from lists, still shown in history, restorable in Settings. Look names up with `getPlayersById()`.
- `Match.winnerIds` holds every winner of a shared win; `winnerId` is the first, for old app versions. Decide winners only with `ranking.ts`.
- `Match.startedAt` is when it was first opened for scoring; missing on older matches.
- `Match.roundComment` is `{ key, text, createdAt }`.
- Anything from outside (import, backup, room) goes through `validateAppData()`. It repairs or leaves out fields that older versions saved differently (`REPAIRS` in `validate.ts`), and refuses only what it cannot understand. A new required field needs a repair there, because rooms and backups without it exist.

`ScoreEntry.note` carries structured JSON for special modes:
- Phase 10: `{"phase": 3, "completed": true}`
- UNO first-out: `"first_out"` (string, not JSON)

---

## Scoring Modes

| Mode | Win condition | Notes |
|---|---|---|
| `high` | Highest total | Default |
| `low` | Lowest total | Golf, etc. |
| `rounds` | Highest total across rounds | Per-round entry UI |
| `finish-order` | Earliest finisher wins | Position-based |
| `custom` | Same as high | Use rules/notes field |
| `phase10` | Most phases + lowest penalty | Special sort: phase DESC, total ASC |

**Ties:** a tie for first goes to the tied player with the lowest median round score in that match, in every mode. If the medians match too, they share the win.

`Game.roundLabels` provides per-round names (e.g. `["Phase 1", "Phase 2", ...]`). Falls back to `Round N` when absent.

---

## Layout System

### Mobile (< 900px)
- Bottom nav bar with 5 icon+label buttons
- FAB "New Night" button (hidden at ≥ 900px)
- Full-width content

### Desktop (≥ 900px)
- Sidebar nav (220px default, collapses to 64px icon-only)
- Collapse state persisted in `localStorage` (`scorekeeper_sidebar_collapsed`)
- `body.sidebar-collapsed` drives all collapsed styles via `--sidebar-width: 64px`
- `--sidebar-width` CSS custom property shifts header, main content, and version footer
- Smooth 0.22s width transition

### Scoreboard / Round Display
- Body class hides all shell elements
- `margin-left: 0 !important` overrides sidebar shift on `.main-content`
- Scoreboard: dark full-screen grid of player cards, auto-refreshes every 5s. Round and game timers sit beside the round number; `matchTimers()` works them out from `startedAt` and the scores' `createdAt`, so they survive reloads and match on every device
- Round Display: single large centered text, optimized for iPhone safe areas

---

## Firebase Sync

Firebase project credentials are **hardcoded** in `firebase-sync.ts`:

```typescript
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBbZi_h_jLEi3ioJ1IBpGq2x4Uk7XN1mKA',
  projectId: 'scorekeeper-c9b39',
  appId: '1:762963882089:web:68bafeb234d5d05f5d32f8',
};
```

Users only enter a **Room ID** (short string). The room ID namespaces documents in Firestore. Multiple devices sharing the same Room ID stay in sync in real time.

- `rooms2/{roomId}` = `{ rev, updatedAt }`, and `rooms2/{roomId}/records/{kind}-{id}` = one document per player, game, night and match. A match holds its scores. Deleted records leave a `{ deleted: true }` marker.
- Every save is one transaction: it writes the changed records and raises `rev` by one, there and in those records. A device fetches only records with a higher `rev` than it knows. Every save must change a record, because the highest `rev` among them is taken as the room's.
- `exchange()` in `firebase-sync.ts` merges this device, the room and the last version both agreed on (`merge.ts`). Only real conflicts ask the user. A backup is saved before synced data replaces local data.
- Until 2027 a room was one document, `rooms/{roomId}`. `openRoom()` moves it in one transaction when a device first opens it, under the same ID, and marks the old one `moved`. The rules then refuse changes to it.
- A match deleted on one device but changed on another is kept, and both say so.
- `peekRoom()` / `joinRoom()`: nothing is written to a room or replaced here until the user has chosen.
- New rooms need a long ID (`generateRoomId()`), because the ID is the only key. Short rooms keep working and can move.
- `firestore.rules` is tested but not deployed by CI. Room sync does not work without the rules for `rooms2`. Deploying them is the owner's decision.
- `VITE_FIRESTORE_EMULATOR=<port>` builds the app against a local emulator. Never test against live rooms.
- `buildShareableUrl(config)` → `#room=<roomId>` hash link
- `parseRoomFromHash()` reads a Room ID from that hash on page load; the user is asked before joining
- `experimentalAutoDetectLongPolling: true` is set for better mobile/PWA compatibility
- Demo data is skipped when a room is configured (avoids polluting shared room)

---

## Round Comments (Claude)

After a round is saved, `postRoundComment(matchId)` asks Claude for a short comment and stores it on `Match.roundComment`; the Scoreboard shows it above the players.

- Runs on the device that saves the round, with the key from Stats → Custom (`scorekeeper_claude_api_key` in `localStorage`). Never commit or bundle a key: the site is public.
- Snark level (4 steps) and kid safe / adults only are set in Settings → Comments and stored per device in `localStorage`. Defaults: Snarky, kid safe.
- The Scoreboard page reads each new comment aloud (`ScoreboardSpeaker`, on by default, muted from its header). Browsers stay silent until the page gets a click, so it shows a prompt after every load. Comments already there on load, or over 2 minutes old, are not read.
- The page that saves the round can speak instead (Settings → Comments, off by default). iPhone Safari needs `prepareRoundComment()` to run synchronously in the save tap, before any `await`.
- Fire and forget. Scoring must never wait for it or fail because of it.
- `roundComment.key` fingerprints the round's scores, so an undo or edit hides the old comment.

---

## Custom Stats (Claude)

Claude writes a function body from a description plus invented sample rows. It never sees real names or scores. `runSandboxed()` runs it in an iframe with an opaque origin and in a worker, with no storage, no network and a time limit. Never run generated or user-written code in the page itself.

Published builds carry a Content Security Policy (`vite.config.ts`): no inline scripts and no eval. The dev server doesn't, so check such changes in a build.

---

## GitHub / Gitea Sync

Full data export/import via REST API. Supports both GitHub and self-hosted Gitea.

- Data serialized as `AppData` JSON (all players, games, nights, matches, entries)
- User provides: username, repo, PAT, file path, branch
- PAT stored in `localStorage`, never written into the page, only sent to the server it was entered for, over https
- A backup that is newer than the last one this device saw asks before it is overwritten

---

## View Pattern

All views follow the same interface:

```typescript
class MyView {
  async load(/* params */): Promise<void>  // fetch data from DB
  render(): string                          // return full HTML string
  afterRender(): void                       // attach event listeners
  refresh?(): Promise<void>                 // other tab or room changed data: update without losing input
  teardown?(): void                         // clear intervals, listeners
}
```

Views are listed in the `VIEWS` table in `main.ts`, which tears down the old view, closes dialogs and drops a navigation that was overtaken by a newer one. Escape every value in HTML with `escHtml()`, and colours with `safeColor()`.

Events on `window`: `scorekeeper:datachanged` (this tab wrote data), `scorekeeper:remoteupdated` (a room or another tab did), `scorekeeper:syncstatus`.

---

## Tests and Releases

- `npm test`, `npm run typecheck`, `npm run build`, `npm run test:rules` (Java 11+). CI runs them all on pull requests and before each deployment.
- Local builds change `build-number.json`. Use `BUILD_NUMBER=1 npm run build` to avoid that.
- Pushing a `claude/**` branch publishes a preview at `/Scorekeeper/dev-env/`. It shares the live app's origin, so everything it saves must go through `storage.ts` / `scopedName()`.

---

## CSS Conventions

- CSS custom properties: `--primary`, `--surface`, `--bg`, `--border`, `--text`, `--text-muted`, `--danger`, `--radius-sm`
- `[data-theme="dark"]` / `[data-theme="light"]` on `<html>` for theming
- `color-mix(in srgb, var(--pc) N%, #111827)` for player-color card tinting
- `clamp(min, preferred-vw, max)` for fluid scoreboard typography
- Scoreboard player color exposed as `--pc` CSS custom property via inline style

---

## Key Gotchas

- **Scoreboard margin**: `.scoreboard-mode .main-content` needs `margin-left: 0 !important` to override the 900px sidebar shift rule.
- **Phase 10 sort**: Phase DESC (higher phase = better), then total ASC (fewer penalty pts).
- **currentRound in ActiveMatch**: `max(roundNumber) + 1` — the round *being entered*, not the last completed one.
- **currentRound in Scoreboard/RoundDisplay**: `max(roundNumber)` — the last *completed* round.
- **Demo data**: seeded once per browser, never when Firebase is active, and never sent to a room.
- **Main database version**: unchanged by the sync store, which has its own database, so an older app version can still open the data.
