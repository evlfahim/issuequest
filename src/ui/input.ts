import type { Action } from '../core/actions'
import { move } from '../core/actions'
import { TILE } from './render'

/** Map a keyboard key to a game action (or null if unrelated). Pure. */
export function keyToAction(key: string): Action | null {
  switch (key) {
    case 'ArrowUp': case 'w': case 'W': return move(0, -1)
    case 'ArrowDown': case 's': case 'S': return move(0, 1)
    case 'ArrowLeft': case 'a': case 'A': return move(-1, 0)
    case 'ArrowRight': case 'd': case 'D': return move(1, 0)
    case 'Enter': case 'r': case 'R': case ' ': case 'Spacebar': return { type: 'resolve' }
    case 'n': case 'N': return { type: 'wait' }
    default: return null
  }
}

export interface InputCallbacks {
  onAction: (action: Action) => void
  onRestart: () => void
  /** Called when the canvas is clicked/tapped; args are tile coords. */
  onCanvasTile?: (x: number, y: number) => void
}

export interface InputController {
  /** Attach listeners; returns a cleanup function. */
  destroy: () => void
}

/** Convert a pointer event on the canvas to tile coordinates, or null if outside. */
export function canvasTileFromEvent(canvas: HTMLCanvasElement, e: MouseEvent): { x: number; y: number } | null {
  const rect = canvas.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return null
  const tilesX = Math.round(rect.width / TILE)
  const tilesY = Math.round(rect.height / TILE)
  if (tilesX <= 0 || tilesY <= 0) return null
  const tileX = Math.floor((e.clientX - rect.left) / (rect.width / tilesX))
  const tileY = Math.floor((e.clientY - rect.top) / (rect.height / tilesY))
  if (tileX < 0 || tileY < 0 || tileX >= tilesX || tileY >= tilesY) return null
  return { x: tileX, y: tileY }
}

/**
 * Wire keyboard + click controls with focus handling.
 * - Arrow/WASD keys move (preventDefault to avoid scroll)
 * - Enter/R/Space resolves, N waits, Escape restarts
 * - Buttons are real <button>s so they are focusable and keyboard-activatable
 * - Canvas is focusable (tabindex=0) so arrow keys work after clicking it
 * - Clicking/tapping the canvas focuses it and reports the tile hit (path-follow handled by caller)
 */
export function attachInput(root: HTMLElement, callbacks: InputCallbacks): InputController {
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')
  if (canvas && !canvas.hasAttribute('tabindex')) canvas.setAttribute('tabindex', '0')

  const buttonMap: Record<string, Action | 'restart'> = {
    'iq-up': move(0, -1),
    'iq-down': move(0, 1),
    'iq-left': move(-1, 0),
    'iq-right': move(1, 0),
    'iq-resolve': { type: 'resolve' },
    'iq-wait': { type: 'wait' },
    'iq-restart': 'restart',
  }

  const buttonCleanups: Array<() => void> = []
  for (const [id, action] of Object.entries(buttonMap)) {
    const btn = root.querySelector<HTMLButtonElement>(`#${id}`)
    if (!btn) continue
    const onClick = () => {
      if (action === 'restart') callbacks.onRestart()
      else callbacks.onAction(action)
    }
    btn.addEventListener('click', onClick)
    buttonCleanups.push(() => btn.removeEventListener('click', onClick))
  }

  const onKey = (e: KeyboardEvent) => {
    // Ignore keys while typing in a text field (defensive)
    const target = e.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
    if (e.key === 'Escape') {
      e.preventDefault()
      callbacks.onRestart()
      return
    }
    const action = keyToAction(e.key)
    if (action) {
      e.preventDefault()
      callbacks.onAction(action)
    }
  }
  document.addEventListener('keydown', onKey)

  // Clicking the canvas focuses it so keyboard controls keep working,
  // and reports the clicked tile so the caller can path-follow / step.
  const onCanvasClick = (e: MouseEvent) => {
    canvas?.focus()
    if (!canvas || !callbacks.onCanvasTile) return
    const tile = canvasTileFromEvent(canvas, e)
    if (tile) callbacks.onCanvasTile(tile.x, tile.y)
  }
  canvas?.addEventListener('click', onCanvasClick)

  return {
    destroy() {
      document.removeEventListener('keydown', onKey)
      canvas?.removeEventListener('click', onCanvasClick)
      for (const c of buttonCleanups) c()
    },
  }
}
