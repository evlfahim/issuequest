import type { GameState, Vec } from './types'
import { isTileBlocked } from './issues'

export interface RerouteResult {
  path: Vec[]
  /** true when the path differs from the previously known path (or no previous path) */
  rerouted: boolean
  /** why the path changed, for the event log */
  reason: 'initial' | 'blocked' | 'unchanged'
}

export function isWalkable(state: GameState, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) return false
  const t = state.tiles[y][x]
  if (!t || t.type === 'wall') return false
  if (isTileBlocked(state, x, y)) return false
  return true
}

/** BFS shortest path from `from` to `to`. Returns steps excluding `from`, including `to`; [] if already there; null if unreachable. */
export function findPath(state: GameState, from: Vec, to: Vec): Vec[] | null {
  if (from.x === to.x && from.y === to.y) return []
  const key = (x: number, y: number) => `${x},${y}`
  const prev = new Map<string, string | null>()
  const queue: Vec[] = [from]
  prev.set(key(from.x, from.y), null)
  while (queue.length) {
    const cur = queue.shift()!
    if (cur.x === to.x && cur.y === to.y) {
      const path: Vec[] = []
      let k: string | null = key(to.x, to.y)
      while (k && k !== key(from.x, from.y)) {
        const [x, y] = k.split(',').map(Number)
        path.unshift({ x, y })
        k = prev.get(k) ?? null
      }
      return path
    }
    for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
      const nx = cur.x + d.x, ny = cur.y + d.y
      const k = key(nx, ny)
      if (prev.has(k)) continue
      if (!isWalkable(state, nx, ny) && !(nx === to.x && ny === to.y)) continue
      // target tile may be blocked (e.g. issue tile) — allow it as destination
      prev.set(k, key(cur.x, cur.y))
      queue.push({ x: nx, y: ny })
    }
  }
  return null
}

export function pathKey(path: Vec[]): string {
  return path.map(p => `${p.x},${p.y}`).join('|')
}

/** Recompute the path from the player to `target` and report whether it changed. */
export function reroute(state: GameState, target: Vec, prevPath?: Vec[]): RerouteResult {
  const path = findPath(state, state.player, target) ?? []
  const changed = prevPath === undefined || pathKey(path) !== pathKey(prevPath)
  return {
    path,
    rerouted: changed,
    reason: prevPath === undefined ? 'initial' : changed ? 'blocked' : 'unchanged',
  }
}

/** Nearest unresolved issue (by BFS distance), or null if none remain. */
export function nearestUnresolvedIssue(state: GameState): Vec | null {
  const open = state.issues.filter(i => i.status !== 'resolved')
  if (!open.length) return null
  let best: Vec | null = null
  let bestLen = Infinity
  for (const issue of open) {
    const p = findPath(state, state.player, { x: issue.x, y: issue.y })
    if (p && p.length < bestLen) { bestLen = p.length; best = { x: issue.x, y: issue.y } }
  }
  return best
}
