import { afterEach, expect, it, vi } from 'vitest'
import { request } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('maps validation failures to the fields the user can correct', async () => {
  const detail = [
    { loc: ['body', 'name'], type: 'missing' },
    { loc: ['body', 'description'], type: 'string_too_short' },
    { loc: ['body', 'email'], type: 'value_error', msg: 'Value error, Invalid email.' },
  ]
  vi.stubGlobal('fetch', async () => Response.json({ detail }, { status: 422 }))
  await expect(request('/contacts', 'POST', {})).rejects.toMatchObject({
    fields: {
      name: 'This field is required.',
      description: 'This field is required.',
      email: 'Invalid email.',
    },
  })
})

it('distinguishes offline, cancelled and unreadable responses', async () => {
  const controller = new AbortController()
  controller.abort()
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockRejectedValueOnce(controller.signal.reason)
      .mockResolvedValueOnce(new Response('Unavailable', { status: 503 })),
  )
  await expect(request('/deals')).rejects.toThrow('Could not reach Accountable')
  await expect(request('/deals', 'GET', undefined, controller.signal)).rejects.toBe(
    controller.signal.reason,
  )
  await expect(request('/deals')).rejects.toThrow('The request could not be completed')
})
