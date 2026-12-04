import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { keyToAction, attachInput } from './input'

describe('keyToAction', () => {
  it('maps arrows and WASD to moves', () => {
    expect(keyToAction('ArrowUp')).toEqual({ type: 'move', dx: 0, dy: -1 })
    expect(keyToAction('w')).toEqual({ type: 'move', dx: 0, dy: -1 })
    expect(keyToAction('ArrowDown')).toEqual({ type: 'move', dx: 0, dy: 1 })
    expect(keyToAction('a')).toEqual({ type: 'move', dx: -1, dy: 0 })
    expect(keyToAction('d')).toEqual({ type: 'move', dx: 1, dy: 0 })
  })
  it('maps Enter/R/Space to resolve and N to wait', () => {
    expect(keyToAction('Enter')).toEqual({ type: 'resolve' })
    expect(keyToAction('r')).toEqual({ type: 'resolve' })
    expect(keyToAction(' ')).toEqual({ type: 'resolve' })
    expect(keyToAction('n')).toEqual({ type: 'wait' })
    expect(keyToAction('N')).toEqual({ type: 'wait' })
  })
  it('returns null for unrelated keys', () => {
    expect(keyToAction('x')).toBeNull()
    expect(keyToAction('Escape')).toBeNull()
  })
})

describe('attachInput', () => {
  let root: HTMLElement
  let actions: string[]
  let restarts: number
  let cleanup: (() => void) | undefined

  beforeEach(() => {
    actions = []
    restarts = 0
    root = document.createElement('div')
    root.innerHTML = `
      <canvas id="iq-canvas"></canvas>
      <button id="iq-up">↑</button>
      <button id="iq-resolve">Resolve</button>
      <button id="iq-restart">Restart</button>
    `
    document.body.appendChild(root)
  })

  afterEach(() => {
    cleanup?.()
    root.remove()
  })

  function setup() {
    cleanup = attachInput(root, {
      onAction: a => actions.push(a.type === 'move' ? `move:${a.dx},${a.dy}` : a.type),
      onRestart: () => { restarts++ },
    }).destroy
  }

  it('dispatches actions from buttons', () => {
    setup()
    root.querySelector<HTMLButtonElement>('#iq-up')!.click()
    root.querySelector<HTMLButtonElement>('#iq-resolve')!.click()
    expect(actions).toEqual(['move:0,-1', 'resolve'])
  })

  it('dispatches restart from restart button', () => {
    setup()
    root.querySelector<HTMLButtonElement>('#iq-restart')!.click()
    expect(restarts).toBe(1)
  })

  it('dispatches actions from keyboard events', () => {
    setup()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(actions).toEqual(['move:1,0', 'resolve'])
  })

  it('waits on n key', () => {
    setup()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', bubbles: true }))
    expect(actions).toEqual(['wait'])
  })

  it('restarts on Escape key', () => {
    setup()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(restarts).toBe(1)
  })

  it('makes canvas focusable and focuses it on click', () => {
    setup()
    const canvas = root.querySelector<HTMLCanvasElement>('canvas')!
    expect(canvas.getAttribute('tabindex')).toBe('0')
    canvas.click()
    expect(document.activeElement).toBe(canvas)
  })
})
