# IssueQuest

> A browser roguelike where open issues are living hazards that ignite corridors and force rerouting, turning triage into tactical movement.

Task: IssueQuest: browser roguelike where open issues ignite paths and force rerouting; better than generic roguelikes by making issue state the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic roguelikes that treat obstacles as static terrain instead of changing state
- Issue trackers that show status without making status affect play
- Small ASCII demos that lack a testable core, save/load, and clear rerouting rules

## Features
- Issue-state board: open/in-progress/blocked/resolved issues mapped to rooms and corridors
- Ignition mechanic: unresolved issues heat tiles, block paths, or spawn hazards
- Rerouting: player pathfinding recalculates when issue state changes
- Turn-based movement with keyboard and click/touch controls
- Deterministic seeded runs with replayable event log
- Score based on issue resolution, path efficiency, and reroute count
- Save/load and restart
- Accessible UI: high-contrast tiles, focus states, screen-reader labels
- Plugin-ready core: pure TypeScript engine with no DOM dependency

## Stack
Plain web: TypeScript + Vite + Vitest; canvas/DOM renderer; no paid services

## Becoming a plugin
Keep src/core pure (state, issue rules, pathfinding, turn logic) and src/ui thin (rendering/input). Expose src/core as a package/module with a small API (createGame, applyIssueEvent, step, renderState); a plugin wrapper can import it and render in any host UI.

## Steps
- [x] 1. Scaffold with npm create vite@latest issuequest -- --template vanilla-ts, add vitest, run npm test
- [x] 2. Add src/core/types.ts and src/core/game.ts with seeded map/player/issue state, add unit test, run npm test
- [x] 3. Implement issue ignition rules in src/core/issues.ts, add tests for open/blocked/resolved effects, run npm test
- [x] 4. Implement pathfinding/rerouting in src/core/path.ts, add tests for blocked corridors and reroute events, run npm test
- [x] 5. Implement turn loop and input actions in src/core/actions.ts, add tests for move/resolve/wait, run npm test
- [x] 6. Add deterministic event log and score in src/core/score.ts, add tests, run npm test
- [x] 7. Build DOM/canvas renderer in src/ui/render.ts and wire to core, verify with npm run dev
- [x] 8. Add keyboard/click controls and focus handling in src/ui/input.ts, add smoke test, run npm test
- [x] 9. Add save/load and restart in src/core/persistence.ts, add tests, run npm test
- [x] 10. Add accessibility labels and high-contrast theme in src/ui/theme.ts, verify with npm run dev
- [x] 11. Add README with run instructions and plugin wrapper example, run npm test and npm run build
- [x] 12. Final check: npm test, npm run build, npm run dev; confirm core imports no DOM
- [x] 13. Fix README/input mismatch: map Space→resolve and N→wait (or update README), and document the no-op resolve on empty tiles
- [x] 14. Implement click/tap-to-move on the canvas (path-follow or adjacent-tile step) and update README
- [ ] 15. Replace the trivial smoke.test.ts with a real end-to-end core test (createGame → applyAction loop → scoreGame → serialize/deserialize)
- [ ] 16. Rebalance score efficiency par (e.g., par = issueCount * 10 or based on actual path length) and add package.json exports/main so the plugin import example resolves
