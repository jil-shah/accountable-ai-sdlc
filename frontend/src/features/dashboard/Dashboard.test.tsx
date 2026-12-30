// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ChartProps } from 'react-chartjs-2'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { calendarDate } from '../../dates'
import { applyTheme } from '../../theme'
import type { Activity } from '../activities/api'
import { totalDeals } from '../pipeline/api'
import type { DashboardData } from './api'
import Dashboard from './Dashboard'

// Canvas drawing is exercised by Playwright in Chrome.
const { line } = vi.hoisted(() => ({
  line: vi.fn(({ role, 'aria-label': label }: ChartProps<'line'>) => (
    <canvas role={role} aria-label={label} />
  )),
}))
vi.mock('react-chartjs-2', () => ({ Line: line }))

const today = calendarDate()
const call: Activity = {
  id: 4,
  type: 'Call',
  description: 'Confirm order',
  owner_name: 'Maya',
  contact_id: 1,
  deal_id: null,
  occurred_at: new Date().toISOString(),
  follow_up_date: today,
  completed: false,
}
const note: Activity = {
  ...call,
  id: 5,
  type: 'Note',
  description: 'Send quote',
  owner_name: 'Rollout',
  contact_id: null,
  deal_id: 3,
  occurred_at: '2000-01-01T10:10:00Z',
  follow_up_date: '2000-01-02',
}
const data: DashboardData = {
  today,
  totals: totalDeals([]),
  won_months: [
    { month: '2024-12', count: 1, value_cents: 12000 },
    { month: '2025-01', count: 2, value_cents: 38000 },
  ],
  recent: [call, note],
  overdue: [note],
  upcoming: [call],
}

afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.theme
  line.mockClear()
  vi.unstubAllGlobals()
})

function openDashboard() {
  render(
    <MemoryRouter>
      <Dashboard theme="light" />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

it('shows the latest won month, lets users select an earlier one and links to follow-up owners', async () => {
  vi.stubGlobal('fetch', async () => Response.json(data))
  const user = openDashboard()
  const detail = await screen.findByRole('status', { name: 'Selected month' })
  expect(detail.textContent).toContain('$380.00 USD')
  expect(detail.textContent).toContain('2 deals won')
  await user.selectOptions(screen.getByLabelText('Won sales month'), '2024-12')
  expect(detail.textContent).toContain('$120.00 USD')
  expect(detail.textContent).toContain('1 deal won')
  const overdue = within(screen.getByRole('region', { name: 'Overdue' }))
  const upcoming = within(screen.getByRole('region', { name: 'Upcoming' }))
  expect(overdue.getByRole('link').getAttribute('href')).toBe('/deals/3')
  expect(upcoming.getByText('Today')).toBeTruthy()
  expect(upcoming.getByRole('link').getAttribute('href')).toBe('/contacts/1')
})

it('updates the chart palette in place and keeps the selected month total', async () => {
  vi.stubGlobal('fetch', async () => Response.json(data))
  const style = document.createElement('style')
  style.textContent = `
    :root { --muted: #46636d; --blue-tint: #e1f2f8; --chart-tooltip-ink: #fff; }
    :root[data-theme='dark'] {
      --muted: #a9bcc2; --blue-tint: #0a2631; --chart-tooltip-ink: #cdd8db;
    }
  `
  document.head.append(style)
  try {
    const user = userEvent.setup()
    const { rerender } = render(
      <MemoryRouter>
        <Dashboard theme="light" />
      </MemoryRouter>,
    )
    const month = (await screen.findByLabelText('Won sales month')) as HTMLSelectElement
    await user.selectOptions(month, '2024-12')
    const canvas = screen.getByRole('img', { name: 'Won deal value by actual close month in USD' })
    const detail = screen.getByRole('status', { name: 'Selected month' })
    expect(line.mock.lastCall?.[0]).toMatchObject({
      options: { scales: { x: { ticks: { color: '#46636d' } } } },
    })

    applyTheme('dark')
    rerender(
      <MemoryRouter>
        <Dashboard theme="dark" />
      </MemoryRouter>,
    )

    expect(line.mock.lastCall?.[0]).toMatchObject({
      options: {
        scales: { x: { ticks: { color: '#a9bcc2' } }, y: { ticks: { color: '#a9bcc2' } } },
        plugins: { tooltip: { bodyColor: '#cdd8db' } },
      },
      data: { datasets: [{ backgroundColor: '#0a2631' }] },
    })
    expect(screen.getByRole('img', { name: 'Won deal value by actual close month in USD' })).toBe(
      canvas,
    )
    expect(month.value).toBe('2024-12')
    expect(detail.textContent).toContain('$120.00 USD')
  } finally {
    style.remove()
  }
})

it('allows retrying a failed completion and refreshes the dashboard after success', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(data))
    .mockResolvedValueOnce(Response.json({ detail: 'Unable to save' }, { status: 500 }))
    .mockResolvedValueOnce(Response.json({ ...call, completed: true }))
    .mockResolvedValueOnce(Response.json({ ...data, upcoming: [] }))
  vi.stubGlobal('fetch', fetch)
  const user = openDashboard()
  const upcoming = within(await screen.findByRole('region', { name: 'Upcoming' }))
  const done = upcoming.getByRole('button', { name: 'Mark done' })
  await user.click(done)
  expect((await screen.findByRole('alert')).textContent).toBe('Unable to save')
  await user.click(done)
  expect(fetch).toHaveBeenCalledWith(
    '/api/activities/4/complete',
    expect.objectContaining({ method: 'POST' }),
  )
  expect(await upcoming.findByText('No upcoming follow-ups.')).toBeTruthy()
  expect(screen.getByText('1 open')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('recovers from a dashboard load failure and explains an empty activity list', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(
        Response.json({
          ...data,
          won_months: data.won_months.slice(1),
          recent: [],
          overdue: [],
          upcoming: [],
        }),
      ),
  )
  const user = openDashboard()
  await user.click(await screen.findByRole('button', { name: 'Retry' }))
  expect(await screen.findByText('No recent activities.')).toBeTruthy()
  expect(screen.getByText('No overdue follow-ups.')).toBeTruthy()
})
