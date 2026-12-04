import { describe, it, expect } from 'vitest'
import { createGame } from './game'
import { applyAction, move } from './actions'
import { reroute, nearestUnresolvedIssue } from './path'
import { scoreGame, eventsFromAction, recordEvent, isComplete, type GameEvent } from './score'
import { serializeRun, deserializeRun } from './persistence'
import type { GameState, Vec } from './types'

/** Play a deterministic scripted run: pathfind to nearest unresolved issue, step along path, resolve on arrival. */
function playRun(seed: number, maxTurns = 200) {
  let state = createGame({ seed, width: 24, height: 18, issueCount: 5 })
  let log: GameEvent[] = []
  let prevPath: Vec[] | undefined
  let turns = 0
  while (!isComplete(state) && turns < maxTurns) {
    const target = nearestUnresolvedIssue(state)
    if (!target) break
    const r = reroute(state, target, prevPath)
    if (r.rerouted) {
      log = recordEvent(log, state.turn, 'reroute', r.reason)
      prevPath = r.path
    }
    const next = r.path[0]
    if (next && (next.x !== state.player.x || next.y !== state.player.y)) {
      const dx = next.x - state.player.x, dy = next.y - state.player.y
      const res = applyAction(state, move(dx, dy))
      state = res.state
      log = [...log, ...eventsFromAction(state.turn - 1, res.events)]
    } else {
      const res = applyAction(state, { type: 'resolve' })
      if (res.changed) {
        state = res.state
        log = [...log, ...eventsFromAction(state.turn - 1, res.events)]
      } else {
        const res2 = applyAction(state, { type: 'wait' })
        state = res2.state
        log = [...log, ...eventsFromAction(state.turn - 1, res2.events)]
      }
    }
    turns++
  }
  return { state, log }
}

describe('end-to-end core run', () => {
  it('createGame → applyAction loop → scoreGame → serialize/deserialize', () => {
    const { state, log } = playRun(42)

    // game progressed and is deterministic
    expect(state.seed).toBe(42)
    expect(state.turn).toBeGreaterThan(0)
    expect(state.issues.length).toBe(5)

    // event log is well-formed and deterministic
    for (const e of log) {
      expect(typeof e.turn).toBe('number')
      expect(typeof e.type).toBe('string')
    }
    expect(log.length).toBeGreaterThan(0)

    // score is computable and consistent
    const score = scoreGame(state, log)
    expect(score.resolved).toBe(state.issues.filter(i => i.status === 'resolved').length)
    expect(score.reroutes).toBe(log.filter(e => e.type === 'reroute').length)
    expect(score.total).toBe(score.resolution + score.efficiency - score.reroutePenalty)

    // save/load round-trip preserves state and log
    const json = serializeRun(state, log)
    const loaded = deserializeRun(json)
    expect(loaded.state).toEqual(state)
    expect(loaded.log).toEqual(log)

    // re-scoring the loaded run yields the same result
    expect(scoreGame(loaded.state, loaded.log)).toEqual(score)

    // a second identical run is identical (determinism)
    const again = playRun(42)
    expect(again.state).toEqual(state)
    expect(again.log).toEqual(log)
  })

  it('resolves issues over a scripted run (at least one resolved)', () => {
    const { state } = playRun(7)
    expect(state.issues.some(i => i.status === 'resolved')).toBe(true)
  })
})
