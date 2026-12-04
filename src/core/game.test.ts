import { describe, it, expect } from 'vitest'
import { createGame, createRng, tileAt, issueAt } from './game'

describe('createGame', () => {
  it('is deterministic for the same seed', () => {
    const a = createGame({ seed: 42 })
    const b = createGame({ seed: 42 })
    expect(a).toEqual(b)
  })

  it('differs across seeds', () => {
    const a = createGame({ seed: 1 })
    const b = createGame({ seed: 2 })
    expect(a.tiles).not.toEqual(b.tiles)
  })

  it('places player and issues on non-wall tiles', () => {
    const g = createGame({ seed: 7 })
    expect(tileAt(g, g.player.x, g.player.y)!.type).not.toBe('wall')
    for (const issue of g.issues) {
      expect(tileAt(g, issue.x, issue.y)!.type).not.toBe('wall')
      expect(issueAt(g, issue.x, issue.y)?.id).toBe(issue.id)
    }
  })

  it('creates the requested number of issues', () => {
    const g = createGame({ seed: 3, issueCount: 8 })
    expect(g.issues).toHaveLength(8)
  })
})

describe('createRng', () => {
  it('produces values in [0,1)', () => {
    const rng = createRng(99)
    for (let i = 0; i < 100; i++) {
      const v = rng()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})
