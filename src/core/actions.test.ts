import { describe, it, expect } from 'vitest'
import { createGame } from './game'
import { applyAction, move } from './actions'
import type { GameState } from './types'

function stateWith(overrides: Partial<GameState>): GameState {
  const base = createGame({ seed: 7, width: 10, height: 10, issueCount: 1 })
  return { ...base, ...overrides }
}

describe('applyAction move', () => {
  it('moves player onto a walkable tile and increments turn', () => {
    const s = createGame({ seed: 7, width: 10, height: 10, issueCount: 1 })
    // find a walkable neighbor
    const dirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }]
    const d = dirs.find(d => {
      const x = s.player.x + d.dx, y = s.player.y + d.dy
      return x >= 0 && y >= 0 && x < s.width && y < s.height && s.tiles[y][x].type !== 'wall'
    })!
    const r = applyAction(s, move(d.dx, d.dy))
    expect(r.changed).toBe(true)
    expect(r.events).toContain('move')
    expect(r.state.player.x).toBe(s.player.x + d.dx)
    expect(r.state.player.y).toBe(s.player.y + d.dy)
    expect(r.state.turn).toBe(s.turn + 1)
  })

  it('does not move into a wall', () => {
    // player at corner-ish: force a wall by placing player next to border
    const s = stateWith({ player: { x: 0, y: 0 } })
    const r = applyAction(s, move(-1, 0))
    expect(r.state.player).toEqual({ x: 0, y: 0 })
    expect(r.events).toContain('move-blocked')
  })

  it('does not move onto a blocked issue tile', () => {
    const s = createGame({ seed: 7, width: 10, height: 10, issueCount: 1 })
    // place a blocked issue adjacent to player
    const dirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }]
    const d = dirs.find(d => {
      const x = s.player.x + d.dx, y = s.player.y + d.dy
      return x >= 0 && y >= 0 && x < s.width && y < s.height && s.tiles[y][x].type !== 'wall'
    })!
    const nx = s.player.x + d.dx, ny = s.player.y + d.dy
    const s2: GameState = {
      ...s,
      issues: [{ id: 'issue-x', title: 'X', status: 'blocked', x: nx, y: ny }],
    }
    const r = applyAction(s2, move(d.dx, d.dy))
    expect(r.state.player).toEqual({ x: s.player.x, y: s.player.y })
    expect(r.events).toContain('move-blocked')
  })
})

describe('applyAction resolve', () => {
  it('resolves the issue under the player', () => {
    const s = createGame({ seed: 7, width: 10, height: 10, issueCount: 1 })
    const s2: GameState = {
      ...s,
      issues: [{ id: 'issue-1', title: 'T', status: 'open', x: s.player.x, y: s.player.y }],
    }
    const r = applyAction(s2, { type: 'resolve' })
    expect(r.changed).toBe(true)
    expect(r.events).toContain('resolve:issue-1')
    expect(r.state.issues[0].status).toBe('resolved')
    expect(r.state.turn).toBe(s2.turn + 1)
  })

  it('is a no-op when no issue is under the player', () => {
    const s = createGame({ seed: 7, width: 10, height: 10, issueCount: 1 })
    const s2: GameState = { ...s, issues: [] }
    const r = applyAction(s2, { type: 'resolve' })
    expect(r.changed).toBe(false)
    expect(r.events).toContain('resolve-noop')
    expect(r.state.turn).toBe(s2.turn)
  })

  it('is a no-op when the issue is already resolved', () => {
    const s = createGame({ seed: 7, width: 10, height: 10, issueCount: 1 })
    const s2: GameState = {
      ...s,
      issues: [{ id: 'issue-1', title: 'T', status: 'resolved', x: s.player.x, y: s.player.y }],
    }
    const r = applyAction(s2, { type: 'resolve' })
    expect(r.changed).toBe(false)
    expect(r.events).toContain('resolve-noop')
  })
})

describe('applyAction wait', () => {
  it('increments turn without moving', () => {
    const s = createGame({ seed: 7, width: 10, height: 10, issueCount: 1 })
    const r = applyAction(s, { type: 'wait' })
    expect(r.changed).toBe(true)
    expect(r.events).toContain('wait')
    expect(r.state.turn).toBe(s.turn + 1)
    expect(r.state.player).toEqual(s.player)
  })
})
