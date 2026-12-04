import './style.css'
import { createGame } from './core/game'
import { applyAction, move } from './core/actions'
import { reroute, nearestUnresolvedIssue, findPath } from './core/path'
import { recordEvent, eventsFromAction } from './core/score'
import type { GameState } from './core/types'
import type { GameEvent } from './core/score'
import { renderGame, renderHud } from './ui/render'
import { attachInput } from './ui/input'
import { saveToStorage, loadFromStorage } from './core/persistence'
import { applyTheme, toggleTheme, boardAriaLabel, statusAnnouncement, type ThemeName } from './ui/theme'

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <main class="iq-app">
    <div class="iq-board-wrap">
      <canvas id="iq-canvas" role="img" aria-label="IssueQuest board"></canvas>
    </div>
    <div id="iq-hud" class="iq-hud"></div>
    <div id="iq-status" class="iq-status" role="status" aria-live="polite"></div>
    <div class="iq-controls" role="group" aria-label="Controls">
      <button id="iq-theme" type="button" aria-label="Toggle high-contrast theme">Theme</button>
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
const statusEl = document.querySelector<HTMLDivElement>('#iq-status')!
const themeBtn = document.querySelector<HTMLButtonElement>('#iq-theme')!
const hud = document.querySelector<HTMLDivElement>('#iq-hud')!

const SAVE_KEY = 'issuequest-save'
const saved = loadFromStorage(localStorage, SAVE_KEY)
let state: GameState = saved?.state ?? createGame({ seed: 42 })
let log: GameEvent[] = saved?.log ?? []
let prevPath: { x: number; y: number }[] | undefined = saved?.prevPath
let theme: ThemeName = (localStorage.getItem('issuequest-theme') as ThemeName) || 'default'
applyTheme(document.documentElement, theme)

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
  canvas.setAttribute('aria-label', boardAriaLabel(state))
  statusEl.textContent = statusAnnouncement(state)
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

themeBtn.addEventListener('click', () => {
  theme = toggleTheme(document.documentElement, theme)
  localStorage.setItem('issuequest-theme', theme)
  themeBtn.setAttribute('aria-pressed', String(theme === 'high-contrast'))
})
themeBtn.setAttribute('aria-pressed', String(theme === 'high-contrast'))

function onCanvasTile(x: number, y: number): void {
  // Path-follow: step one tile along the BFS path to the clicked tile
  const path = findPath(state, state.player, { x, y })
  if (path && path.length > 0) {
    const step = path[0]
    act(move(step.x - state.player.x, step.y - state.player.y))
  }
}

attachInput(app, { onAction: act, onRestart: restart, onCanvasTile })

// initial path computation
prevPath = undefined
rerouteIfNeeded(state)
render()
