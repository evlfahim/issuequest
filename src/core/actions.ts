import type { GameState } from './types'
import { isTileBlocked } from './issues'
import { issueAt } from './game'

export type Action =
  | { type: 'move'; dx: number; dy: number }
  | { type: 'resolve' }
  | { type: 'wait' }

export interface ActionResult {
  state: GameState
  /** true if the action changed the game (state differs) */
  changed: boolean
  /** machine-readable event tags for the event log */
  events: string[]
}

function isWall(state: GameState, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) return true
  return state.tiles[y][x].type === 'wall'
}

/** Apply one turn-based action. Pure: returns a new state. */
export function applyAction(state: GameState, action: Action): ActionResult {
  switch (action.type) {
    case 'move': {
      const nx = state.player.x + action.dx
      const ny = state.player.y + action.dy
      if (isWall(state, nx, ny) || isTileBlocked(state, nx, ny)) {
        return { state: { ...state, turn: state.turn + 1 }, changed: true, events: ['move-blocked'] }
      }
      return {
        state: { ...state, player: { x: nx, y: ny }, turn: state.turn + 1 },
        changed: true,
        events: ['move'],
      }
    }
    case 'resolve': {
      const issue = issueAt(state, state.player.x, state.player.y)
      if (!issue || issue.status === 'resolved') {
        return { state, changed: false, events: ['resolve-noop'] }
      }
      const issues = state.issues.map(i => (i.id === issue.id ? { ...i, status: 'resolved' as const } : i))
      return {
        state: { ...state, issues, turn: state.turn + 1 },
        changed: true,
        events: [`resolve:${issue.id}`],
      }
    }
    case 'wait': {
      return { state: { ...state, turn: state.turn + 1 }, changed: true, events: ['wait'] }
    }
  }
}

/** Convenience: move in one of four cardinal directions. */
export function move(dx: number, dy: number): Action {
  return { type: 'move', dx, dy }
}
