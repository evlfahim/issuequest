import { describe, it, expect } from 'vitest'
import { createGame } from './game'
import { recordEvent, eventsFromAction, scoreGame, isComplete, serializeLog, deserializeLog } from './score'

describe('score', () => {
  it('records events deterministically', () => {
    let log: ReturnType<typeof recordEvent> = []
    log = recordEvent(log, 1, 'move')
    log = recordEvent(log, 2, 'reroute', 'blocked')
    expect(log).toEqual([
      { turn: 1, type: 'move' },
      { turn: 2, type: 'reroute', detail: 'blocked' },
    ])
  })

  it('builds events from action tags', () => {
    expect(eventsFromAction(3, ['move', 'reroute'])).toEqual([
      { turn: 3, type: 'move' },
      { turn: 3, type: 'reroute' },
    ])
  })

  it('scores resolution and efficiency', () => {
    const state = createGame({ seed: 7 })
    const resolved = { ...state, issues: state.issues.map(i => ({ ...i, status: 'resolved' as const })), turn: 5 }
    const s = scoreGame(resolved, [])
    expect(s.resolution).toBe(resolved.issues.length * 100)
    expect(s.resolved).toBe(resolved.issues.length)
    expect(s.total).toBe(s.resolution + s.efficiency - s.reroutePenalty)
  })

  it('penalizes reroutes', () => {
    const state = createGame({ seed: 7 })
    const log = [{ turn: 1, type: 'reroute' }, { turn: 2, type: 'reroute' }]
    const s = scoreGame(state, log)
    expect(s.reroutes).toBe(2)
    expect(s.reroutePenalty).toBe(20)
  })

  it('detects completion', () => {
    const state = createGame({ seed: 7 })
    expect(isComplete(state)).toBe(false)
    const done = { ...state, issues: state.issues.map(i => ({ ...i, status: 'resolved' as const })) }
    expect(isComplete(done)).toBe(true)
  })

  it('round-trips the log', () => {
    const log = [{ turn: 1, type: 'move' }, { turn: 2, type: 'reroute', detail: 'blocked' }]
    expect(deserializeLog(serializeLog(log))).toEqual(log)
  })
})
