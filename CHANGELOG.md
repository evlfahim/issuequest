# Changelog

## 0.1.0

Initial release.

- Issue-state board: open / in-progress / blocked / resolved issues mapped to rooms and corridors
- Ignition mechanic: unresolved issues heat nearby tiles; blocked issues seal their tile
- Rerouting: BFS path to the nearest unresolved issue recomputed on issue-state change
- Turn-based movement: keyboard (arrows/WASD), on-screen buttons, click/tap-to-move
- Deterministic seeded runs with replayable event log
- Score: 100 per resolved issue + efficiency bonus (5/turn under par) − 10 per reroute
- Save/load via localStorage and restart
- High-contrast theme, focus states, screen-reader labels
- Pure TypeScript core (`src/core`) with no DOM dependency; plugin-ready exports
