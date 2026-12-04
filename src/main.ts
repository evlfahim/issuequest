import './style.css'
import { createGame } from './core/game'
import { applyAction, move } from './core/actions'
import { reroute, nearestUnresolvedIssue } from './core/path'
import { recordEvent, eventsFromAction } from './core/score'
import type { GameState } from './core/types'
import type { GameEvent } from './core/score'
import { renderGame, renderHud } from './ui/render'

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <main class="iq-app">
    <div class="iq-board-wrap">
      <canvas id="iq-canvas" role="img" aria-label="IssueQuest board"></canvas>
    </div>
    <div id="iq-hud" class="iq-hud"></div>
    <div class="iq-controls" role="group" aria-label="Controls">
      <button id="iq-up" type="button" aria-label="Move up">↑</button>
      <button id="iq-left" type="button" aria-label="Move left">←</button>
      <button id="iq-resolve" type="button" aria-label="Resolve issue">Resolve</button>
      <button id="iq-right" type="button" aria-label="Move right">→</button>
      <button id="iq-down" type="button" aria-label="Move down">↓</button>
      <button id="iq-wait" type="button" aria-label="Wait">Wait</button>
      <button id="iq-restart" type="button" aria-label="Restart run">Restart</button>
    </div>
  </main>
`

const canvas = document.querySelector<HTMLCanvasElement>('#iq-canvas')!
const hud = document.querySelector<HTMLDivElement>('#iq-hud')!

let state: GameState = createGame({ seed: 42 })
let log: GameEvent[] = []
let prevPath: { x: number; y: number }[] | undefined

function rerouteIfNeeded(s: GameState): GameEvent[] {
  const target = nearestUnresolvedIssue(s)
  if (!target) return []
  const r = reroute(s, target, prevPath)
  prevPath = r.path
  if (r.rerouted && r.reason !== 'initial') {
    return [{ turn: s.turn, type: 'reroute', detail: `to ${target.x},${target.y}` }]
  }
  return []
}

function render(): void {
  renderGame(canvas, state, { path: prevPath })
  renderHud(hud, state, log)
}

function act(action: Parameters<typeof applyAction>[1]): void {
  const result = applyAction(state, action)
  if (!result.changed) { render(); return }
  state = result.state
  log = eventsFromAction(state.turn, result.events).reduce((l, e) => recordEvent(l, e.turn, e.type, e.detail), log)
  const reroutes = rerouteIfNeeded(state)
  for (const e of reroutes) log = recordEvent(log, e.turn, e.type, e.detail)
  render()
}

function restart(): void {
  const seed = Math.floor(Math.random() * 1e9)
  state = createGame({ seed })
  log = []
  prevPath = undefined
  rerouteIfNeeded(state)
  render()
}

document.querySelector<HTMLButtonElement>('#iq-up')!.addEventListener('click', () => act(move(0, -1)))
document.querySelector<HTMLButtonElement>('#iq-down')!.addEventListener('click', () => act(move(0, 1)))
document.querySelector<HTMLButtonElement>('#iq-left')!.addEventListener('click', () => act(move(-1, 0)))
document.querySelector<HTMLButtonElement>('#iq-right')!.addEventListener('click', () => act(move(1, 0)))
document.querySelector<HTMLButtonElement>('#iq-resolve')!.addEventListener('click', () => act({ type: 'resolve' }))
document.querySelector<HTMLButtonElement>('#iq-wait')!.addEventListener('click', () => act({ type: 'wait' }))
document.querySelector<HTMLButtonElement>('#iq-restart')!.addEventListener('click', restart)

document.addEventListener('keydown', (e) => {
  const k = e.key
  if (k === 'ArrowUp' || k === 'w') { e.preventDefault(); act(move(0, -1)) }
  else if (k === 'ArrowDown' || k === 's') { e.preventDefault(); act(move(0, 1)) }
  else if (k === 'ArrowLeft' || k === 'a') { e.preventDefault(); act(move(-1, 0)) }
  else if (k === 'ArrowRight' || k === 'd') { e.preventDefault(); act(move(1, 0)) }
  else if (k === 'Enter' || k === 'r') { e.preventDefault(); act({ type: 'resolve' }) }
  else if (k === ' ') { e.preventDefault(); act({ type: 'wait' }) }
})

// initial path computation
prevPath = undefined
rerouteIfNeeded(state)
render()
