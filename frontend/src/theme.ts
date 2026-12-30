export type Theme = 'light' | 'dark'

const preferenceKey = 'accountable-theme'

export function readTheme(): Theme {
  try {
    return localStorage.getItem(preferenceKey) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(preferenceKey, theme)
  } catch {
    // The theme still applies when storage is blocked.
  }
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  const background = getComputedStyle(root).getPropertyValue('--background').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
}
