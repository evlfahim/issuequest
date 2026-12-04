import { describe, it, expect } from 'vitest'
import { createGame } from './game'
import { applyAction } from './actions'
import { serializeRun, deserializeRun, saveToStorage, loadFromStorage, validateGameState } from './persistence'
import { recordEvent, eventsFromAction } from './score'

function sampleRun() {
  let state = createGame({ seed: 7 })
  let log = eventsFromAction(0, [])
  const r = applyAction(state, { type: 'wait' })
  state = r.state
  log = recordEvent(log, state.turn, 'wait')
  return { state, log }
}

describe('persistence', () => {
  it('round-trips a run', () => {
    const { state, log } = sampleRun()
    const json = serializeRun(state, log, [{ x: 1, y: 1 }])
    const loaded = deserializeRun(json)
    expect(loaded.state).toEqual(state)
    expect(loaded.log).toEqual(log)
    expect(loaded.prevPath).toEqual([{ x: 1, y: 1 }])
  })

  it('round-trips without prevPath', () => {
    const { state, log } = sampleRun()
    const loaded = deserializeRun(serializeRun(state, log))
    expect(loaded.prevPath).toBeUndefined()
  })

  it('rejects invalid state', () => {
    expect(() => validateGameState({ seed: 'x' })).toThrow()
    expect(() => deserializeRun('{"version":2}')).toThrow(/version/)
    expect(() => deserializeRun('not json')).toThrow()
  })

  it('saves/loads via storage-like object', () => {
    const { state, log } = sampleRun()
    const store = new Map<string, string>()
    const storage = { setItem: (k: string, v: string) => void store.set(k, v), getItem: (k: string) => store.get(k) ?? null }
    saveToStorage(storage, 'iq-save', state, log)
    const loaded = loadFromStorage(storage, 'iq-save')
    expect(loaded?.state).toEqual(state)
    expect(loadFromStorage(storage, 'missing')).toBeNull()
  })
})
