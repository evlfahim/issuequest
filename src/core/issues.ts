import type { GameState, Issue, IssueStatus, Vec } from './types'

export type IgnitionKind = 'heat' | 'block' | 'none'

/** Ignition rule per status: open/in-progress heat nearby tiles, blocked blocks the tile, resolved is inert. */
export function ignitionKind(status: IssueStatus): IgnitionKind {
  switch (status) {
    case 'open':
    case 'in-progress':
      return 'heat'
    case 'blocked':
      return 'block'
    case 'resolved':
      return 'none'
  }
}

/** Tiles heated by an issue (its own tile + 4-neighborhood). */
export function heatedTiles(state: GameState, issue: Issue): Vec[] {
  if (ignitionKind(issue.status) !== 'heat') return []
  const out: Vec[] = []
  const dirs = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]
  for (const d of dirs) {
    const x = issue.x + d.x, y = issue.y + d.y
    if (x >= 0 && y >= 0 && x < state.width && y < state.height) out.push({ x, y })
  }
  return out
}

/** All tiles currently heated by any issue. */
export function allHeatedTiles(state: GameState): Set<string> {
  const set = new Set<string>()
  for (const issue of state.issues) {
    for (const t of heatedTiles(state, issue)) set.add(`${t.x},${t.y}`)
  }
  return set
}

/** Tiles blocked by blocked issues (the issue's own tile). */
export function blockedTiles(state: GameState): Set<string> {
  const set = new Set<string>()
  for (const issue of state.issues) {
    if (ignitionKind(issue.status) === 'block') set.add(`${issue.x},${issue.y}`)
  }
  return set
}

export function isTileBlocked(state: GameState, x: number, y: number): boolean {
  return blockedTiles(state).has(`${x},${y}`)
}

export function isTileHeated(state: GameState, x: number, y: number): boolean {
  return allHeatedTiles(state).has(`${x},${y}`)
}

/** Apply an issue status change; returns a new state (pure). */
export function applyIssueEvent(state: GameState, issueId: string, status: IssueStatus): GameState {
  const issues = state.issues.map(i => (i.id === issueId ? { ...i, status } : i))
  return { ...state, issues }
}
