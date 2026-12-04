import { describe, it, expect } from 'vitest'
import { createGame } from './game'
import { ignitionKind, heatedTiles, blockedTiles, allHeatedTiles, applyIssueEvent } from './issues'

describe('issues ignition', () => {
  it('maps statuses to ignition kinds', () => {
    expect(ignitionKind('open')).toBe('heat')
    expect(ignitionKind('in-progress')).toBe('heat')
    expect(ignitionKind('blocked')).toBe('block')
    expect(ignitionKind('resolved')).toBe('none')
  })

  it('heats own tile and 4-neighborhood for open issues', () => {
    const state = createGame({ seed: 7, issueCount: 1 })
    const issue = state.issues[0]
    const heated = heatedTiles(state, { ...issue, status: 'open' })
    expect(heated.length).toBeGreaterThanOrEqual(1)
    expect(heated.some(t => t.x === issue.x && t.y === issue.y)).toBe(true)
  })

  it('blocked issues block their own tile only', () => {
    const state = createGame({ seed: 7, issueCount: 1 })
    const issue = { ...state.issues[0], status: 'blocked' as const }
    const s = { ...state, issues: [issue] }
    const blocked = blockedTiles(s)
    expect(blocked.has(`${issue.x},${issue.y}`)).toBe(true)
    expect(blocked.size).toBe(1)
  })

  it('resolved issues have no ignition', () => {
    const state = createGame({ seed: 7, issueCount: 1 })
    const issue = { ...state.issues[0], status: 'resolved' as const }
    const s = { ...state, issues: [issue] }
    expect(heatedTiles(s, issue)).toHaveLength(0)
    expect(blockedTiles(s).size).toBe(0)
  })

  it('applyIssueEvent returns new state with updated status', () => {
    const state = createGame({ seed: 7, issueCount: 2 })
    const id = state.issues[0].id
    const next = applyIssueEvent(state, id, 'resolved')
    expect(next).not.toBe(state)
    expect(next.issues.find(i => i.id === id)?.status).toBe('resolved')
    expect(state.issues.find(i => i.id === id)?.status).not.toBe('resolved')
  })

  it('allHeatedTiles aggregates across issues', () => {
    const state = createGame({ seed: 7, issueCount: 3 })
    const s = { ...state, issues: state.issues.map(i => ({ ...i, status: 'open' as const })) }
    const heated = allHeatedTiles(s)
    expect(heated.size).toBeGreaterThan(0)
  })
})
