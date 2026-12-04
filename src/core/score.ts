import type { GameState } from './types'
import { findPath } from './path'

/** A single deterministic event in the replay log. */
export interface GameEvent {
  turn: number
  type: string
  detail?: string
}

/** Append an event (pure). */
export function recordEvent(log: GameEvent[], turn: number, type: string, detail?: string): GameEvent[] {
  const ev: GameEvent = { turn, type }
  if (detail !== undefined) ev.detail = detail
  return [...log, ev]
}

/** Build events from an ActionResult's event tags. */
export function eventsFromAction(turn: number, tags: string[]): GameEvent[] {
  return tags.map(t => ({ turn, type: t }))
}

export interface ScoreBreakdown {
  /** 100 per resolved issue */
  resolution: number
  /** bonus for finishing under par turns (par = total BFS distance to all issues) */
  efficiency: number
  /** penalty per reroute event */
  reroutePenalty: number
  total: number
  resolved: number
  reroutes: number
}

/** Deterministic score from game state + event log. */
export function scoreGame(state: GameState, log: GameEvent[]): ScoreBreakdown {
  const resolved = state.issues.filter(i => i.status === 'resolved').length
  const totalIssues = state.issues.length
  const resolution = resolved * 100
  const reroutes = log.filter(e => e.type === 'reroute').length
  const reroutePenalty = reroutes * 10
  const par = totalIssues === 0 ? 0 : state.issues.reduce((sum, issue) => {
    const p = findPath(state, state.player, { x: issue.x, y: issue.y })
    return sum + (p ? p.length : 0)
  }, 0)
  const efficiency = Math.max(0, par - state.turn) * 5
  return {
    resolution,
    efficiency,
    reroutePenalty,
    total: resolution + efficiency - reroutePenalty,
    resolved,
    reroutes,
  }
}

export function isComplete(state: GameState): boolean {
  return state.issues.every(i => i.status === 'resolved')
}

/** Serialize/deserialize the log for save/load. */
export function serializeLog(log: GameEvent[]): string {
  return JSON.stringify(log)
}

export function deserializeLog(json: string): GameEvent[] {
  const parsed = JSON.parse(json)
  if (!Array.isArray(parsed)) throw new Error('event log must be an array')
  return parsed.map(e => ({ turn: Number(e.turn), type: String(e.type), ...(e.detail !== undefined ? { detail: String(e.detail) } : {}) }))
}
