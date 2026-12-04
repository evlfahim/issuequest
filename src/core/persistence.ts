import type { GameState, Issue, IssueStatus, Tile, Vec } from './types'
import { deserializeLog, serializeLog, type GameEvent } from './score'

export interface SavedRun {
  version: 1
  state: GameState
  log: GameEvent[]
  prevPath?: Vec[]
}

const VALID_STATUSES: IssueStatus[] = ['open', 'in-progress', 'blocked', 'resolved']
const VALID_TILES = ['floor', 'wall', 'corridor']

function isVec(v: unknown): v is Vec {
  return !!v && typeof v === 'object' && typeof (v as Vec).x === 'number' && typeof (v as Vec).y === 'number'
}

function validateIssue(i: unknown): i is Issue {
  if (!i || typeof i !== 'object') return false
  const o = i as Issue
  return typeof o.id === 'string' && typeof o.title === 'string' &&
    VALID_STATUSES.includes(o.status) && isVec({ x: o.x, y: o.y })
}

function validateTile(t: unknown): t is Tile {
  return !!t && typeof t === 'object' && VALID_TILES.includes((t as Tile).type)
}

/** Validate a parsed game state; throws on structural problems. */
export function validateGameState(s: unknown): GameState {
  if (!s || typeof s !== 'object') throw new Error('state must be an object')
  const st = s as GameState
  if (typeof st.seed !== 'number') throw new Error('seed must be a number')
  if (typeof st.width !== 'number' || typeof st.height !== 'number') throw new Error('width/height must be numbers')
  if (!Array.isArray(st.tiles) || st.tiles.length !== st.height) throw new Error('tiles must match height')
  for (const row of st.tiles) {
    if (!Array.isArray(row) || row.length !== st.width) throw new Error('tile row must match width')
    for (const t of row) if (!validateTile(t)) throw new Error('invalid tile')
  }
  if (!isVec(st.player)) throw new Error('player must be a vec')
  if (!Array.isArray(st.issues) || !st.issues.every(validateIssue)) throw new Error('issues invalid')
  if (typeof st.turn !== 'number') throw new Error('turn must be a number')
  return st
}

/** Serialize a full run (state + event log + optional path) to JSON. */
export function serializeRun(state: GameState, log: GameEvent[], prevPath?: Vec[]): string {
  const run: SavedRun = { version: 1, state, log, ...(prevPath ? { prevPath } : {}) }
  return JSON.stringify(run)
}

/** Parse and validate a saved run. Throws on invalid data. */
export function deserializeRun(json: string): SavedRun {
  const parsed = JSON.parse(json)
  if (!parsed || typeof parsed !== 'object') throw new Error('save must be an object')
  if (parsed.version !== 1) throw new Error('unsupported save version')
  const state = validateGameState(parsed.state)
  const log = deserializeLog(serializeLog(Array.isArray(parsed.log) ? parsed.log : []))
  const prevPath = Array.isArray(parsed.prevPath) && parsed.prevPath.every(isVec) ? parsed.prevPath : undefined
  return { version: 1, state, log, ...(prevPath ? { prevPath } : {}) }
}

/** Convenience: save to a storage-like object (e.g. localStorage). */
export function saveToStorage(storage: Pick<Storage, 'setItem'>, key: string, state: GameState, log: GameEvent[], prevPath?: Vec[]): void {
  storage.setItem(key, serializeRun(state, log, prevPath))
}

/** Convenience: load from a storage-like object; returns null if absent. */
export function loadFromStorage(storage: Pick<Storage, 'getItem'>, key: string): SavedRun | null {
  const raw = storage.getItem(key)
  if (raw === null || raw === undefined) return null
  return deserializeRun(raw)
}
