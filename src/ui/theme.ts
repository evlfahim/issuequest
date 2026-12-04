import type { GameState } from '../core/types'
import { isComplete } from '../core/score'

/** High-contrast theme tokens (WCAG-friendly, AAA-ish contrast on dark bg). */
export const HIGH_CONTRAST = {
  bg: '#000000',
  panel: '#101010',
  panelBorder: '#ffffff',
  text: '#ffffff',
  textDim: '#e0e0e0',
  accent: '#ffe600',
  accent2: '#4dd2ff',
  heat: '#ff8c1a',
  blocked: '#d0a6ff',
  resolved: '#5dff8f',
  open: '#ff6b6b',
  inProgress: '#ffc14d',
} as const

export const DEFAULT_THEME = {
  bg: '#0b0e14',
  panel: '#161a24',
  panelBorder: '#2a3040',
  text: '#e6e9f0',
  textDim: '#9aa3b2',
  accent: '#ffd166',
  accent2: '#60c8ff',
  heat: '#ff7a3c',
  blocked: '#b388ff',
  resolved: '#4ade80',
  open: '#ff5d5d',
  inProgress: '#ffb347',
} as const

export type ThemeName = 'default' | 'high-contrast'

export function themeVars(name: ThemeName): Record<string, string> {
  const t = name === 'high-contrast' ? HIGH_CONTRAST : DEFAULT_THEME
  return {
    '--bg': t.bg,
    '--panel': t.panel,
    '--panel-border': t.panelBorder,
    '--text': t.text,
    '--text-dim': t.textDim,
    '--accent': t.accent,
    '--accent-2': t.accent2,
    '--heat': t.heat,
    '--blocked': t.blocked,
    '--resolved': t.resolved,
    '--open': t.open,
    '--in-progress': t.inProgress,
  }
}

/** Apply a theme by setting CSS custom properties on the root element. */
export function applyTheme(root: HTMLElement, name: ThemeName): void {
  const vars = themeVars(name)
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v)
  root.dataset.theme = name
  root.setAttribute('data-theme', name)
}

export function toggleTheme(root: HTMLElement, current: ThemeName): ThemeName {
  const next: ThemeName = current === 'high-contrast' ? 'default' : 'high-contrast'
  applyTheme(root, next)
  return next
}

/** Build an accessible aria-label describing the board state. */
export function boardAriaLabel(state: GameState): string {
  const resolved = state.issues.filter(i => i.status === 'resolved').length
  const total = state.issues.length
  const complete = isComplete(state)
  return `IssueQuest board. Turn ${state.turn}. Player at ${state.player.x},${state.player.y}. Issues resolved ${resolved} of ${total}.${complete ? ' Run complete.' : ''}`
}

/** Build a screen-reader status announcement for the current state. */
export function statusAnnouncement(state: GameState): string {
  const resolved = state.issues.filter(i => i.status === 'resolved').length
  const total = state.issues.length
  if (isComplete(state)) return `Run complete. All ${total} issues resolved.`
  const open = state.issues.filter(i => i.status !== 'resolved').length
  return `Turn ${state.turn}. ${resolved} of ${total} issues resolved. ${open} remaining.`
}
