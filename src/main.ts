import './style.css'
import { createGame } from './core/game'
import { applyAction } from './core/actions'
import { reroute, nearestUnresolvedIssue } from './core/path'
import { recordEvent, eventsFromAction } from './core/score'
import type { GameState } from './core/types'
import type { GameEvent } from './core/score'
import { renderGame, renderHud } from './ui/render'
import { attachInput } from './ui/input'
import { saveToStorage, loadFromStorage } from './core/persistence'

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

const SAVE_KEY = 'issuequest-save'
const saved = loadFromStorage(localStorage, SAVE_KEY)
let state: GameState = saved?.state ?? createGame({ seed: 42 })
let log: GameEvent[] = saved?.log ?? []
let prevPath: { x: number; y: number }[] | undefined = saved?.prevPath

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
  saveToStorage(localStorage, SAVE_KEY, state, log, prevPath)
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
  localStorage.removeItem(SAVE_KEY)
  rerouteIfNeeded(state)
  render()
}

attachInput(app, { onAction: act, onRestart: restart })

// initial path computation
prevPath = undefined
rerouteIfNeeded(state)
render()
