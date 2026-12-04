import { describe, it, expect } from 'vitest'
import { themeVars, applyTheme, toggleTheme, boardAriaLabel, statusAnnouncement } from './theme'
import { createGame } from '../core/game'

describe('theme', () => {
  it('produces high-contrast vars', () => {
    const vars = themeVars('high-contrast')
    expect(vars['--bg']).toBe('#000000')
    expect(vars['--text']).toBe('#ffffff')
  })
  it('produces default vars', () => {
    const vars = themeVars('default')
    expect(vars['--bg']).toBe('#0b0e14')
  })
  it('applyTheme sets properties and data-theme', () => {
    const el = document.createElement('div')
    applyTheme(el, 'high-contrast')
    expect(el.style.getPropertyValue('--bg')).toBe('#000000')
    expect(el.dataset.theme).toBe('high-contrast')
  })
  it('toggleTheme flips between themes', () => {
    const el = document.createElement('div')
    expect(toggleTheme(el, 'default')).toBe('high-contrast')
    expect(toggleTheme(el, 'high-contrast')).toBe('default')
  })
  it('boardAriaLabel describes state', () => {
    const s = createGame({ seed: 1 })
    const label = boardAriaLabel(s)
    expect(label).toContain('Turn')
    expect(label).toContain('Issues resolved')
  })
  it('statusAnnouncement reports remaining issues', () => {
    const s = createGame({ seed: 1 })
    expect(statusAnnouncement(s)).toMatch(/remaining/)
  })
})
