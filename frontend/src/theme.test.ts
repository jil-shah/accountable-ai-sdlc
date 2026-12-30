// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { readTheme, saveTheme } from './theme'

beforeEach(() => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('defaults to light when the preference is missing', () => {
  expect(readTheme()).toBe('light')
})

it.each(['light', 'dark'] as const)('saves and restores %s mode', (mode) => {
  saveTheme(mode)
  expect(localStorage.getItem('accountable-theme')).toBe(mode)
  expect(readTheme()).toBe(mode)
})

it('defaults to light when the saved preference is invalid', () => {
  localStorage.setItem('accountable-theme', 'system')
  expect(readTheme()).toBe('light')
})

it('handles denied storage reads and writes', () => {
  const deny = () => {
    throw new DOMException('Storage blocked', 'SecurityError')
  }
  vi.stubGlobal('localStorage', { getItem: deny, setItem: deny })
  expect(readTheme()).toBe('light')
  expect(() => saveTheme('dark')).not.toThrow()
})
