// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { dollarInput, money } from '../features/deals/api'

const companies = [
  { id: 1, name: 'Cedar Works', industry: 'Manufacturing', website: null, notes: null },
  { id: 2, name: 'Atlas Health', industry: 'Healthcare', website: null, notes: null },
]
const contacts = [
  { id: 1, name: 'Maya', status: 'Customer', organization_id: 1, organization_name: 'Cedar Works' },
  { id: 2, name: 'Amira', status: 'Lead', organization_id: 2, organization_name: 'Atlas Health' },
  {
    id: 3,
    name: 'Theo',
    status: 'Qualified',
    organization_id: 1,
    organization_name: 'Cedar Works',
  },
]
const deal = {
  id: 12,
  name: 'Example deal',
  organization_id: 1,
  organization_name: 'Cedar Works',
  main_contact_id: 1,
  main_contact_name: 'Maya',
  value_cents: 100_00,
  probability_bps: 5000,
  stage: 'Proposal',
  expected_close_date: '2025-03-01',
  actual_close_date: null,
  position: 0,
}

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open')
    }
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit) => {
      if (init.method === 'POST')
        return Response.json(
          {
            detail: {
              message: 'Check the form.',
              fields: { value: 'Enter a nonnegative USD value.' },
            },
          },
          { status: 422 },
        )
      const url = new URL(input, 'http://local')
      if (url.pathname.endsWith('/next-follow-up')) return Response.json(null)
      if (url.pathname === '/api/organizations/1') return Response.json(companies[0])
      if (url.pathname === '/api/organizations') return Response.json(companies)
      if (url.pathname === '/api/contacts')
        return Response.json(
          contacts.filter(
            (contact) =>
              !url.searchParams.has('organization_id') ||
              String(contact.organization_id) === url.searchParams.get('organization_id'),
          ),
        )
      if (url.pathname === '/api/deals/12') return Response.json(deal)
      if (url.pathname === '/api/deals') return Response.json([deal])
      return Response.json([])
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('customer record tables', () => {
  it('searches visible related names within the linked list and shows an empty state', async () => {
    const user = open('/organizations/1')
    const search = await screen.findByRole('searchbox', { name: 'Search contacts' })
    await user.type(search, 'cEdAR woRKS')
    expect(
      within(screen.getByRole('table', { name: 'contacts' })).getAllByRole('row'),
    ).toHaveLength(3)
    await user.clear(search)
    await user.type(search, 'atlas')
    expect(screen.queryByRole('table', { name: 'contacts' })).toBeNull()
    expect(screen.getByText(/No matches/)).toBeTruthy()
  })

  it('sorts in both directions and filters all contact statuses', async () => {
    const user = open('/contacts')
    const table = await screen.findByRole('table', { name: 'contacts' })
    const names = () =>
      within(table)
        .getAllByRole('link')
        .map((link) => link.textContent)
    const sort = within(table).getByRole('button', { name: 'Name' })
    await user.click(sort)
    expect(names()).toEqual(['Amira', 'Maya', 'Theo'])
    await user.click(sort)
    expect(names()).toEqual(['Theo', 'Maya', 'Amira'])
    const status = screen.getByRole('combobox', { name: 'Contact status' })
    for (const [choice, name] of [
      ['Lead', 'Amira'],
      ['Qualified', 'Theo'],
      ['Customer', 'Maya'],
    ]) {
      await user.selectOptions(status, choice)
      expect(names()).toEqual([name])
    }
    await user.selectOptions(status, '')
    expect(names()).toHaveLength(3)
  })
})

it('preselects the parent, filters eligible main contacts, and preserves entries on save failure', async () => {
  const user = open('/organizations/1')
  await user.click(await screen.findByRole('button', { name: 'Add deal' }))
  const dialog = await screen.findByRole('dialog', { name: 'Add deal' })
  const form = within(dialog)
  const organization = (await form.findByLabelText('Organization')) as HTMLSelectElement
  const main = form.getByLabelText('Main contact') as HTMLSelectElement
  expect(organization.value).toBe('1')
  expect([...main.options].map(({ text }) => text)).toEqual(['No main contact', 'Maya', 'Theo'])
  await user.selectOptions(main, '1')
  await user.selectOptions(organization, '2')
  expect(main.value).toBe('')
  expect([...main.options].map(({ text }) => text)).toEqual(['No main contact', 'Amira'])
  await user.type(form.getByLabelText('Name'), 'Keep this')
  await user.type(form.getByLabelText('Value (USD)'), '-8')
  await user.click(form.getByRole('button', { name: 'Save' }))
  expect(await form.findByText('Enter a nonnegative USD value.')).toBeTruthy()
  expect(form.getByDisplayValue('Keep this')).toBeTruthy()
  expect(form.getByDisplayValue('-8')).toBeTruthy()
  expect(organization.value).toBe('2')
})

it('labels expected and actual close dates in forms and shows the destination probability', async () => {
  const user = open('/deals/12')
  await user.click(await screen.findByRole('button', { name: 'Edit Example deal' }))
  const form = within(await screen.findByRole('dialog'))
  expect(await form.findByLabelText('Expected close date')).toBeTruthy()
  await user.selectOptions(form.getByLabelText('Stage'), 'Won')
  expect(form.getByLabelText('Actual close date')).toBeTruthy()
  expect((form.getByLabelText('Probability (%)') as HTMLInputElement).value).toBe('100')
})

it('keeps both cents at the maximum supported deal value', () => {
  expect(dollarInput(Number.MAX_SAFE_INTEGER)).toBe('90071992547409.91')
  expect(money(Number.MAX_SAFE_INTEGER)).toBe('$90,071,992,547,409.91 USD')
})

it('saves organization fields and reloads the listing', async () => {
  const user = open('/organizations')
  await user.click(await screen.findByRole('button', { name: 'Add organization' }))
  const form = within(screen.getByRole('dialog'))
  const company = {
    name: 'Field',
    website: 'https://field.test',
    industry: 'Services',
    notes: 'Follow up',
  }
  await user.type(form.getByLabelText('Name'), company.name)
  await user.type(form.getByLabelText('Website'), company.website)
  await user.type(form.getByLabelText('Industry'), company.industry)
  await user.type(form.getByLabelText('Notes'), company.notes)
  const saved = { ...company, id: 3 }
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(saved))
    .mockResolvedValueOnce(Response.json([...companies, saved]))
  await user.click(form.getByText('Save'))
  expect(fetch).toHaveBeenCalledWith(
    '/api/organizations',
    expect.objectContaining({ method: 'POST', body: JSON.stringify(company) }),
  )
  expect((await screen.findByRole('link', { name: 'Field' })).getAttribute('href')).toBe(
    '/organizations/3',
  )
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('edits a contact and displays the refreshed email and phone links', async () => {
  const updated = {
    ...contacts[0],
    email: 'm@example.org',
    phone: '555',
    job_title: 'Manager',
    status: 'Qualified',
  }
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(contacts[0]))
  const user = open('/contacts/1')
  await user.click(await screen.findByRole('button', { name: 'Edit Maya' }))
  const form = within(await screen.findByRole('dialog'))
  await user.selectOptions(await form.findByLabelText('Status'), updated.status)
  await user.type(form.getByLabelText('Job title'), updated.job_title)
  await user.type(form.getByLabelText('Email'), updated.email)
  await user.type(form.getByLabelText('Phone'), updated.phone)
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(updated))
    .mockResolvedValueOnce(Response.json(updated))
  await user.click(form.getByText('Save'))
  expect(fetch).toHaveBeenCalledWith(
    '/api/contacts/1',
    expect.objectContaining({
      method: 'PUT',
      body: expect.stringContaining('"status":"Qualified"'),
    }),
  )
  expect((await screen.findByRole('link', { name: updated.email })).getAttribute('href')).toBe(
    'mailto:' + updated.email,
  )
  expect(screen.getByRole('link', { name: updated.phone }).getAttribute('href')).toBe(
    'tel:' + updated.phone,
  )
  expect(screen.getByText('Manager')).toBeTruthy()
})

it('explains blocked deletions without sending a delete request', async () => {
  const user = open('/organizations')
  const remove = await screen.findByRole('button', { name: 'Delete Cedar Works' })
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({ allowed: false, message: 'Reassign linked contacts.' }),
  )
  await user.click(remove)
  expect(await screen.findByText('Reassign linked contacts.')).toBeTruthy()
  await user.click(screen.getByText('Close'))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(fetch).not.toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ method: 'DELETE' }),
  )
})

it('confirms a deal deletion and returns to the list', async () => {
  const user = open('/deals/12')
  const remove = await screen.findByRole('button', { name: 'Delete Example deal' })
  await screen.findByText(/No activities yet/)
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ allowed: true, message: 'Remove the timeline too.' }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(Response.json([]))
  await user.click(remove)
  const dialog = within(await screen.findByRole('dialog'))
  expect(await dialog.findByText('Remove the timeline too.')).toBeTruthy()
  await user.click(dialog.getByRole('button', { name: 'Delete' }))
  expect(fetch).toHaveBeenCalledWith('/api/deals/12', expect.objectContaining({ method: 'DELETE' }))
  expect(await screen.findByText(/No deals yet/)).toBeTruthy()
})

it('sends a probability override and expected date for the current open stage', async () => {
  const user = open('/deals')
  await user.click(await screen.findByRole('button', { name: 'Edit Example deal' }))
  const form = within(await screen.findByRole('dialog'))
  const probability = await form.findByLabelText('Probability (%)')
  await user.clear(probability)
  await user.type(probability, '62')
  fireEvent.change(form.getByLabelText('Expected close date'), { target: { value: '2030-03-04' } })
  await user.click(form.getByText('Save'))
  expect(fetch).toHaveBeenCalledWith(
    '/api/deals/12',
    expect.objectContaining({
      method: 'PUT',
      body: expect.stringContaining('"probability":"62"'),
    }),
  )
  expect(fetch).toHaveBeenCalledWith(
    '/api/deals/12',
    expect.objectContaining({
      body: expect.stringContaining('"expected_close_date":"2030-03-04"'),
    }),
  )
})

const activity = {
  id: 9,
  deal_id: 12,
  contact_id: null,
  type: 'Call',
  owner_name: deal.name,
  description: 'Confirm shipment',
  occurred_at: '2024-04-01T13:00:00Z',
  follow_up_date: '2024-04-02',
  completed: false,
}

it('validates the activity time, saves a follow-up and shows the overdue entry', async () => {
  const user = open('/deals/12')
  await screen.findByText(/No activities yet/)
  await user.click(screen.getByText('Log activity'))
  const form = within(screen.getByRole('dialog'))
  await user.selectOptions(form.getByLabelText('Type'), 'Call')
  await user.type(form.getByLabelText('Description'), activity.description)
  const time = form.getByLabelText('When it happened')
  fireEvent.change(time, { target: { value: '' } })
  await user.click(form.getByText('Save'))
  expect(await form.findByText('Enter the date and time the activity happened.')).toBeTruthy()
  fireEvent.change(time, { target: { value: '2024-04-01T09:00' } })
  fireEvent.change(form.getByLabelText('Follow-up date'), {
    target: { value: activity.follow_up_date },
  })
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(activity))
    .mockResolvedValueOnce(Response.json([activity]))
  await user.click(form.getByText('Save'))
  expect(fetch).toHaveBeenCalledWith(
    '/api/deals/12/activities',
    expect.objectContaining({
      method: 'POST',
      body: expect.stringContaining('"follow_up_date":"2024-04-02"'),
    }),
  )
  const timeline = within(screen.getByRole('region', { name: 'Activity timeline' }))
  expect(await timeline.findByText(activity.description)).toBeTruthy()
  expect(timeline.getByText('Overdue')).toBeTruthy()
})

it('preserves the original timestamp on edit and allows deleting only manual activities', async () => {
  const history = {
    ...activity,
    id: 8,
    type: 'Stage change',
    description: 'Moved to Proposal',
    follow_up_date: null,
  }
  const updated = { ...activity, description: 'Confirm shipment date', completed: true }
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(deal))
    .mockResolvedValueOnce(Response.json([history, activity]))
  const user = open('/deals/12')
  await user.click(await screen.findByRole('button', { name: 'Edit activity: Confirm shipment' }))
  const form = within(screen.getByRole('dialog'))
  await user.type(form.getByLabelText('Description'), ' date')
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(updated))
    .mockResolvedValueOnce(Response.json([history, updated]))
  await user.click(form.getByText('Save'))
  expect(fetch).toHaveBeenCalledWith(
    '/api/deals/12/activities/9',
    expect.objectContaining({ method: 'PUT', body: expect.stringContaining(activity.occurred_at) }),
  )
  expect(await screen.findByText('Completed')).toBeTruthy()
  expect(screen.getAllByRole('button', { name: /Delete activity:/ })).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'Delete activity: Confirm shipment date' }))
  const dialog = within(screen.getByRole('dialog'))
  expect(dialog.getByText('This deletes the activity and its follow-up.')).toBeTruthy()
  vi.mocked(fetch)
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(Response.json([history]))
  await user.click(dialog.getByText('Delete'))
  expect(fetch).toHaveBeenCalledWith(
    '/api/deals/12/activities/9',
    expect.objectContaining({ method: 'DELETE' }),
  )
  await waitFor(() => expect(screen.queryByText(updated.description)).toBeNull())
  expect(screen.getByText(history.description)).toBeTruthy()
})

it('links to the source deal from the next overdue follow-up', async () => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(companies[0]))
    .mockResolvedValueOnce(Response.json(activity))
  open('/organizations/1')
  expect(await screen.findByText(activity.description)).toBeTruthy()
  await waitFor(() => {
    expect(
      screen.getAllByRole('link', { name: deal.name }).map((link) => link.getAttribute('href')),
    ).toEqual(['/deals/12', '/deals/12'])
  })
})
