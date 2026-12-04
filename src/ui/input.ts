import type { Action } from '../core/actions'
import { move } from '../core/actions'

/** Map a keyboard key to a game action (or null if unrelated). Pure. */
export function keyToAction(key: string): Action | null {
  switch (key) {
    case 'ArrowUp': case 'w': case 'W': return move(0, -1)
    case 'ArrowDown': case 's': case 'S': return move(0, 1)
    case 'ArrowLeft': case 'a': case 'A': return move(-1, 0)
    case 'ArrowRight': case 'd': case 'D': return move(1, 0)
    case 'Enter': case 'r': case 'R': return { type: 'resolve' }
    case ' ': case 'Spacebar': return { type: 'wait' }
    default: return null
  }
}

export interface InputCallbacks {
  onAction: (action: Action) => void
  onRestart: () => void
}

export interface InputController {
  /** Attach listeners; returns a cleanup function. */
  destroy: () => void
}

/**
 * Wire keyboard + click controls with focus handling.
 * - Arrow/WASD keys move (preventDefault to avoid scroll)
 * - Enter/R resolves, Space waits, N/Escape restarts? (keep: 'n' restart)
 * - Buttons are real <button>s so they are focusable and keyboard-activatable
 * - Canvas is focusable (tabindex=0) so arrow keys work after clicking it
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
    if (e.key === 'n' || e.key === 'N') {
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

  // Clicking the canvas focuses it so keyboard controls keep working
  const onCanvasClick = () => canvas?.focus()
  canvas?.addEventListener('click', onCanvasClick)

  return {
    destroy() {
      document.removeEventListener('keydown', onKey)
      canvas?.removeEventListener('click', onCanvasClick)
      for (const c of buttonCleanups) c()
    },
  }
}
