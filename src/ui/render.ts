import type { GameState, Issue, Vec } from '../core/types'
import { allHeatedTiles, blockedTiles } from '../core/issues'
import { findPath, nearestUnresolvedIssue } from '../core/path'
import { scoreGame, isComplete } from '../core/score'
import type { GameEvent } from '../core/score'

export const TILE = 28

export interface RenderOptions {
  path?: Vec[]
  showPath?: boolean
  log?: GameEvent[]
}

const COLORS = {
  wall: '#1b1f2a',
  floor: '#2a3040',
  corridor: '#232a38',
  heat: '#7a3b1e',
  blocked: '#3d2b4f',
  path: 'rgba(96, 200, 255, 0.35)',
  player: '#ffd166',
  open: '#ff5d5d',
  'in-progress': '#ffb347',
  blockedIssue: '#b388ff',
  resolved: '#4ade80',
}

function issueColor(issue: Issue): string {
  switch (issue.status) {
    case 'open': return COLORS.open
    case 'in-progress': return COLORS['in-progress']
    case 'blocked': return COLORS.blockedIssue
    case 'resolved': return COLORS.resolved
  }
}

/** Draw the full game board to a canvas. */
export function renderGame(canvas: HTMLCanvasElement, state: GameState, opts: RenderOptions = {}): void {
  const dpr = window.devicePixelRatio || 1
  const w = state.width * TILE
  const h = state.height * TILE
  canvas.width = w * dpr
  canvas.height = h * dpr
  canvas.style.width = `${w}px`
  canvas.style.height = `${h}px`
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const heated = allHeatedTiles(state)
  const blocked = blockedTiles(state)
  const path = opts.showPath === false ? [] : (opts.path ?? defaultPath(state))
  const pathSet = new Set(path.map(p => `${p.x},${p.y}`))

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const t = state.tiles[y][x]
      const px = x * TILE, py = y * TILE
      ctx.fillStyle = t.type === 'wall' ? COLORS.wall : t.type === 'corridor' ? COLORS.corridor : COLORS.floor
      ctx.fillRect(px, py, TILE, TILE)
      if (t.type !== 'wall') {
        if (heated.has(`${x},${y}`)) {
          ctx.fillStyle = COLORS.heat
          ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2)
        }
        if (blocked.has(`${x},${y}`)) {
          ctx.fillStyle = COLORS.blocked
          ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2)
        }
        if (pathSet.has(`${x},${y}`)) {
          ctx.fillStyle = COLORS.path
          ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8)
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.04)'
        ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1)
      }
    }
  }

  // issues
  for (const issue of state.issues) {
    const cx = issue.x * TILE + TILE / 2
    const cy = issue.y * TILE + TILE / 2
    ctx.fillStyle = issueColor(issue)
    ctx.beginPath()
    ctx.arc(cx, cy, TILE * 0.32, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'
    ctx.lineWidth = 2
    ctx.stroke()
    if (issue.status === 'resolved') {
      ctx.strokeStyle = '#0b0e14'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cx - 5, cy)
      ctx.lineTo(cx - 1, cy + 5)
      ctx.lineTo(cx + 6, cy - 5)
      ctx.stroke()
    }
  }

  // player
  const px = state.player.x * TILE + TILE / 2
  const py = state.player.y * TILE + TILE / 2
  ctx.fillStyle = COLORS.player
  ctx.beginPath()
  ctx.arc(px, py, TILE * 0.36, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#0b0e14'
  ctx.lineWidth = 2
  ctx.stroke()
}

function defaultPath(state: GameState): Vec[] {
  const target = nearestUnresolvedIssue(state)
  if (!target) return []
  return findPath(state, state.player, target) ?? []
}

/** Render the HUD (score, issues, log) into a container. */
export function renderHud(container: HTMLElement, state: GameState, log: GameEvent[]): void {
  const score = scoreGame(state, log)
  const complete = isComplete(state)
  const issueRows = state.issues.map(i => {
    const cls = `issue issue-${i.status}`
    return `<li class="${cls}"><span class="dot" aria-hidden="true"></span><span class="issue-title">${escapeHtml(i.title)}</span><span class="issue-status">${i.status}</span></li>`
  }).join('')
  const logRows = log.slice(-8).reverse().map(e =>
    `<li><span class="log-turn">t${e.turn}</span> ${escapeHtml(e.type)}${e.detail ? ` <span class="log-detail">${escapeHtml(e.detail)}</span>` : ''}</li>`
  ).join('')
  container.innerHTML = `
    <div class="hud-top">
      <h1 class="hud-title">IssueQuest</h1>
      <div class="hud-stats" role="status" aria-live="polite">
        <span>Turn <strong>${state.turn}</strong></span>
        <span>Score <strong>${score.total}</strong></span>
        <span>Resolved <strong>${score.resolved}/${state.issues.length}</strong></span>
        ${complete ? '<span class="badge-complete">Complete</span>' : ''}
      </div>
    </div>
    <section class="hud-issues" aria-label="Issues">
      <h2>Issues</h2>
      <ul>${issueRows}</ul>
    </section>
    <section class="hud-log" aria-label="Event log">
      <h2>Event log</h2>
      <ol>${logRows || '<li class="log-empty">No events yet</li>'}</ol>
    </section>
  `
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}
