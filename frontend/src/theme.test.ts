/// <reference types="vite/client" />
// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import html from '../index.html?raw'
import { saveTheme } from './theme'

const head = new DOMParser().parseFromString(html, 'text/html').head
const bootstrap = head.querySelector('script')!.textContent!

function initialTheme() {
  window.eval(bootstrap)
  return document.documentElement.dataset.theme
}

beforeEach(() => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  })
  document.head.append(head.querySelector('meta[name="theme-color"]')!.cloneNode())
})

afterEach(() => {
  document.head.querySelector('meta[name="theme-color"]')?.remove()
  delete document.documentElement.dataset.theme
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('defaults to light when the preference is missing', () => {
  expect(initialTheme()).toBe('light')
})

it.each(['light', 'dark'] as const)('saves and restores %s mode', (mode) => {
  saveTheme(mode)
  expect(localStorage.getItem('accountable-theme')).toBe(mode)
  expect(initialTheme()).toBe(mode)
})

it('defaults to light when the saved preference is invalid', () => {
  localStorage.setItem('accountable-theme', 'system')
  expect(initialTheme()).toBe('light')
})

it('handles denied storage reads and writes', () => {
  const deny = () => {
    throw new DOMException('Storage blocked', 'SecurityError')
  }
  vi.stubGlobal('localStorage', { getItem: deny, setItem: deny })
  expect(initialTheme()).toBe('light')
  expect(() => saveTheme('dark')).not.toThrow()
})
