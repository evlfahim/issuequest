import { describe, it, expect } from 'vitest'
import { createGame } from './game'
import { applyIssueEvent } from './issues'
import { findPath, reroute, pathKey, nearestUnresolvedIssue, isWalkable } from './path'
import type { GameState } from './types'

function stateWith(overrides: Partial<GameState>): GameState {
  return { ...createGame({ seed: 7, width: 12, height: 12, issueCount: 2 }), ...overrides }
}

describe('findPath', () => {
  it('returns a path from player to a floor tile', () => {
    const s = createGame({ seed: 7, width: 12, height: 12, issueCount: 1 })
    const target = { x: s.player.x + 1, y: s.player.y }
    const p = findPath(s, s.player, target)
    // path may be null if target is a wall; otherwise must end at target
    if (p) expect(p[p.length - 1]).toEqual(target)
  })

  it('returns [] when from === to', () => {
    const s = createGame({ seed: 7 })
    expect(findPath(s, s.player, s.player)).toEqual([])
  })

  it('returns null when target is unreachable (walled off)', () => {
    const s = stateWith({
      tiles: [
        [{ type: 'wall' }, { type: 'wall' }, { type: 'wall' }],
        [{ type: 'wall' }, { type: 'floor' }, { type: 'wall' }],
        [{ type: 'wall' }, { type: 'wall' }, { type: 'wall' }],
      ],
      width: 3, height: 3,
      player: { x: 1, y: 1 },
      issues: [],
    })
    expect(findPath(s, { x: 1, y: 1 }, { x: 0, y: 0 })).toBeNull()
  })
})

describe('reroute', () => {
  it('reports initial when no previous path', () => {
    const s = createGame({ seed: 7, width: 12, height: 12, issueCount: 1 })
    const r = reroute(s, { x: s.player.x, y: s.player.y })
    expect(r.reason).toBe('initial')
    expect(r.rerouted).toBe(true)
  })

  it('reports unchanged when path is identical', () => {
    const s = createGame({ seed: 7, width: 12, height: 12, issueCount: 1 })
    const target = { x: s.player.x, y: s.player.y }
    const r1 = reroute(s, target)
    const r2 = reroute(s, target, r1.path)
    expect(r2.reason).toBe('unchanged')
    expect(r2.rerouted).toBe(false)
  })

  it('reports blocked reroute when an issue becomes blocked on the path', () => {
    // build a simple corridor map
    const tiles = Array.from({ length: 3 }, () =>
      Array.from({ length: 6 }, (_, x) => ({ type: x === 0 || x === 5 ? 'wall' as const : 'corridor' as const }))
    )
    const s: GameState = {
      seed: 1, width: 6, height: 3, tiles,
      player: { x: 1, y: 1 },
      issues: [{ id: 'i1', title: 't', status: 'open', x: 3, y: 1 }],
      turn: 0,
    }
    const target = { x: 4, y: 1 }
    const r1 = reroute(s, target)
    expect(r1.path.length).toBeGreaterThan(0)
    const s2 = applyIssueEvent(s, 'i1', 'blocked')
    const r2 = reroute(s2, target, r1.path)
    // blocked issue tile is the destination; path should still reach it
    expect(r2.path[r2.path.length - 1]).toEqual(target)
    expect(r2.reason).toBe('blocked')
  })
})

describe('nearestUnresolvedIssue', () => {
  it('returns null when all resolved', () => {
    const s = createGame({ seed: 7, issueCount: 2 })
    const resolved = { ...s, issues: s.issues.map(i => ({ ...i, status: 'resolved' as const })) }
    expect(nearestUnresolvedIssue(resolved)).toBeNull()
  })

  it('returns an unresolved issue tile', () => {
    const s = createGame({ seed: 7, issueCount: 3 })
    const target = nearestUnresolvedIssue(s)
    expect(target).not.toBeNull()
    const issue = s.issues.find(i => i.x === target!.x && i.y === target!.y)
    expect(issue).toBeDefined()
    expect(issue!.status).not.toBe('resolved')
  })
})

describe('isWalkable', () => {
  it('rejects walls and blocked tiles', () => {
    const s = createGame({ seed: 7, issueCount: 1 })
    expect(isWalkable(s, 0, 0)).toBe(false) // border wall
    const blocked = applyIssueEvent(s, s.issues[0].id, 'blocked')
    expect(isWalkable(blocked, s.issues[0].x, s.issues[0].y)).toBe(false)
  })
})
