// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { applyTheme, readTheme } from './theme'

afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.theme
  vi.unstubAllGlobals()
})

it('announces and changes the theme from the shared navigation on an unknown route', async () => {
  const user = userEvent.setup()
  vi.stubGlobal('localStorage', undefined)
  const theme = readTheme()
  applyTheme(theme)
  render(
    <MemoryRouter initialEntries={['/unknown']}>
      <App initialTheme={theme} />
    </MemoryRouter>,
  )

  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy()
  const nav = within(screen.getByRole('navigation', { name: 'Main' }))
  const toggle = nav.getByRole('button', { name: 'Dark mode', pressed: false })
  toggle.focus()
  await user.keyboard('[Space]')
  expect(nav.getByRole('button', { name: 'Dark mode', pressed: true })).toBe(toggle)
  expect(document.documentElement.dataset.theme).toBe('dark')
})
