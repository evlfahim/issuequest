# IssueQuest

A browser roguelike where open issues are living hazards: unresolved issues heat corridors, blocked issues seal tiles, and the player must reroute to resolve them. Triage becomes tactical movement.

![IssueQuest desktop](docs/screenshots/desktop.png)

![IssueQuest mobile](docs/screenshots/mobile.png)

## Why IssueQuest?

| Alternative | Limitation | IssueQuest |
| --- | --- | --- |
| Generic roguelikes | Obstacles are static terrain | Issue state is the mechanic — open/in-progress/blocked issues heat, seal and reroute the board |
| Issue trackers | Status is shown, not felt | Status changes the board: ignition, blocking, and path recalculation |
| Small ASCII demos | No testable core, save/load, or rerouting rules | Pure TypeScript engine, seeded determinism, save/load, replayable event log |

## Features

- Issue-state board: `open` / `in-progress` / `blocked` / `resolved` issues mapped to rooms and corridors
- Ignition mechanic: unresolved issues heat nearby tiles; blocked issues seal their tile
- Rerouting: the path to the nearest unresolved issue is recomputed whenever issue state changes
- Turn-based movement with keyboard, on-screen buttons, and click/tap-to-move
- Deterministic seeded runs with a replayable event log
- Score based on issue resolution, path efficiency, and reroute count
- Save/load (localStorage) and restart
- Accessible UI: high-contrast theme, focus states, screen-reader labels
- Plugin-ready core: `src/core` is pure TypeScript with no DOM dependency

## Install and run

```bash
npm install
npm run dev      # start the dev server (default http://localhost:5173)
```

## Tests

```bash
npm test         # vitest run
npm run build    # type-check + production build
npm run preview  # preview the production build
```

## How to play

- **Move** with arrow keys / WASD, the on-screen buttons, or by clicking/tapping a tile on the canvas — the player steps one tile along the BFS path toward the clicked tile.
- **Resolve** the issue under the player (Enter / Space / R / Resolve button). Resolving on an empty tile (or an already-resolved issue) is a no-op: the turn does not advance and no event is logged.
- **Wait** (N) to pass a turn.
- **Restart** (Escape or Restart button) clears the save and starts a fresh run.
- Issue states: `open` / `in-progress` heat nearby tiles; `blocked` seals its tile; `resolved` is inert.
- The path to the nearest unresolved issue is recomputed whenever issue state changes (rerouting).
- Score = 100 per resolved issue + efficiency bonus (5 per turn under par; par = total BFS distance to all issues from the player) − 10 per reroute.
- Save/load is automatic via localStorage; **Restart** (Escape) clears the save.
- Toggle the high-contrast theme with the Theme button.

## Project layout

```
src/core/    Pure TypeScript engine — no DOM imports.
  types.ts       GameState, Issue, Tile, Vec, GameConfig
  game.ts        Seeded map generation (mulberry32), createGame, tileAt, issueAt
  issues.ts      Ignition rules: heat/block/none, heated/blocked tiles, applyIssueEvent
  path.ts        BFS pathfinding, reroute(), nearestUnresolvedIssue()
  actions.ts     Turn-based actions: move / resolve / wait (pure applyAction)
  score.ts       Deterministic event log + scoreGame (resolution + efficiency − reroute penalty)
  persistence.ts Versioned save/load (serializeRun/deserializeRun, storage helpers)
src/ui/      Thin rendering/input layer.
  render.ts      Canvas board + HUD
  input.ts       Keyboard/button/canvas input (keyToAction, attachInput)
  theme.ts       High-contrast theme tokens, applyTheme/toggleTheme, aria labels
src/main.ts   Wires core + UI together
```

## Becoming a plugin

`src/core` is DOM-free and can be imported by any host UI:

```ts
import { createGame } from 'issuequest/core/game'
import { applyAction, move } from 'issuequest/core/actions'
import { reroute, nearestUnresolvedIssue } from 'issuequest/core/path'
import { scoreGame, eventsFromAction } from 'issuequest/core/score'
import { serializeRun, deserializeRun } from 'issuequest/core/persistence'

let state = createGame({ seed: 42 })
let log: import('issuequest/core/score').GameEvent[] = []

// one turn:
const result = applyAction(state, move(1, 0))
state = result.state
log = [...log, ...eventsFromAction(state.turn, result.events)]

const target = nearestUnresolvedIssue(state)
if (target) {
  const r = reroute(state, target)
  // r.path, r.rerouted, r.reason
}

const score = scoreGame(state, log)
const saved = serializeRun(state, log)
const restored = deserializeRun(saved)
```

A plugin can render `state` however it likes (DOM, canvas, terminal, another game) and call `applyAction` / `applyIssueEvent` / `reroute` to advance the game.

## Determinism

All randomness flows from the seeded PRNG in `game.ts`; runs with the same seed and action sequence produce identical maps, paths, event logs and scores.

## Accessibility

High-contrast theme, focus-visible styles, `role="status"` live region for announcements, canvas `aria-label`, and labelled buttons.
