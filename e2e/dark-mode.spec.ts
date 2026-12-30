import { test, expect } from './fixtures'
import { navigate, openRecord } from './helpers'

test.use({ colorScheme: 'dark' })

interface ChartText {
  text: string
  ink: number[]
  background: number[]
}

interface ObservedCanvas extends HTMLCanvasElement {
  drawnText?: ChartText[]
  point?: { x: number; y: number }
}

function observeCanvas() {
  const prototype = CanvasRenderingContext2D.prototype
  const { arc, clearRect, fillText } = prototype
  const sample = new OffscreenCanvas(1, 1).getContext('2d')!
  prototype.clearRect = function (...args) {
    const canvas = this.canvas as ObservedCanvas
    canvas.drawnText = []
    canvas.point = undefined
    return clearRect.call(this, ...args)
  }
  prototype.arc = function (x, y, ...args) {
    const canvas = this.canvas as ObservedCanvas
    canvas.point = { x, y }
    return arc.call(this, x, y, ...args)
  }
  prototype.fillText = function (text, x, y, ...args) {
    const canvas = this.canvas as ObservedCanvas
    const position = this.getTransform().transformPoint({ x: x - 3, y })
    // Sample beside the label before drawing it, inside the tooltip's left padding.
    const background = this.getImageData(position.x, position.y, 1, 1).data
    sample.clearRect(0, 0, 1, 1)
    sample.fillStyle = this.fillStyle
    sample.globalAlpha = this.globalAlpha
    sample.fillRect(0, 0, 1, 1)
    const ink = sample.getImageData(0, 0, 1, 1).data
    canvas.drawnText?.push({ text, ink: Array.from(ink), background: Array.from(background) })
    return fillText.call(this, text, x, y, ...args)
  }
}

function textContrast(ink: number[], background: number[]) {
  const luminance = ([red, green, blue]: number[]) => {
    const linear = [red, green, blue].map((channel) => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  }
  const alpha = ink[3] / 255
  const renderedInk = ink.slice(0, 3).map((channel, index) => alpha * channel + (1 - alpha) * background[index])
  const foreground = luminance(renderedInk)
  const surface = luminance(background)
  return (Math.max(foreground, surface) + 0.05) / (Math.min(foreground, surface) + 0.05)
}

test('starts light, switches with the keyboard and remembers either mode across reloads', async ({ page }) => {
  await page.addInitScript(observeCanvas)
  const toggle = page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Dark mode' })
  const chart = page.getByRole('region', { name: 'Monthly Won sales' })
  const canvas = chart.getByRole('img')
  const month = chart.getByLabel('Won sales month')
  const browserColor = page.locator('meta[name="theme-color"]')
  await page.goto('/')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(chart).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  const selectedMonth = await month.selectOption({ index: 0 })
  const selectedTotal = await chart.getByRole('status', { name: 'Selected month' }).innerText()

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Pipeline' }).focus()
  await page.keyboard.press('Tab')
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Space')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(chart).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await expect(browserColor).toHaveAttribute('content', '#04232e')
  await expect(month).toHaveValue(selectedMonth[0])
  await expect(chart.getByRole('status', { name: 'Selected month' })).toHaveText(selectedTotal, { useInnerText: true })

  const getChartText = () => canvas.evaluate((element: ObservedCanvas) => element.drawnText ?? [])
  const isMonth = (text: string) => /^[A-Z][a-z]{2}(?: \d{4})?$/.test(text)
  await expect.poll(async () => {
    const labels = await getChartText()
    if (!labels.some(({ text }) => text.startsWith('$')) || !labels.some(({ text }) => isMonth(text))) return 0
    return Math.min(...labels.map(({ ink }) => textContrast(ink, [0, 0, 0])))
  }).toBeGreaterThanOrEqual(4.5)

  const point = await canvas.evaluate((element: ObservedCanvas) => element.point!)
  await canvas.hover({ position: point })
  await expect.poll(async () => {
    const labels = await getChartText()
    const valueIndex = labels.findIndex(({ text }) => /\d+ won$/.test(text))
    const title = labels[valueIndex - 1]
    if (!title || !isMonth(title.text) || !title.background[3]) return 0
    const surface = title.background.slice(0, 3).map((channel) => channel * title.background[3] / 255)
    return Math.min(
      textContrast(title.ink, surface),
      textContrast(labels[valueIndex].ink, surface),
    )
  }).toBeGreaterThanOrEqual(4.5)

  const entry = '**/src/main.tsx'
  const gate = Promise.withResolvers<void>()
  const entryRequested = page.waitForRequest(entry)
  await page.route(entry, async (route) => {
    await gate.promise
    await route.continue()
  }, { times: 1 })
  try {
    await page.reload({ waitUntil: 'commit' })
    await entryRequested
    await expect(page.locator('#root')).toBeEmpty()
    await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(4, 35, 46)')
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
    await expect(browserColor).toHaveAttribute('content', '#04232e')
  } finally {
    gate.resolve()
  }
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(chart).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await navigate(page, 'Pipeline')
  await expect(page.locator('.deal-card').first()).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await openRecord(page, 'Organizations', 'Northstar Supply')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/unknown')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await toggle.press('Enter')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(browserColor).toHaveAttribute('content', '#f0f4f5')
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await navigate(page, 'Dashboard')
  await expect(chart).toHaveCSS('background-color', 'rgb(255, 255, 255)')
})
