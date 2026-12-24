import { expect, test } from '@playwright/test'

import { scan, trailPositions } from '@/features/desktop/apps/monitor-tracks'

test('reported speed and heading match the change in LLA', () => {
  const start = scan(0, 1000)
  expect(start.filter((t) => t.kind === 'drone')).toHaveLength(5)
  expect(start.filter((t) => t.kind === 'vehicle')).toHaveLength(4)
  const dt = 0.01
  for (const next of scan(dt, 1000)) {
    const before = start.find((t) => t.id === next.id)!
    const east = (next.longitude - before.longitude) * 100900
    const north = (next.latitude - before.latitude) * 110800
    expect((Math.hypot(east, north) / dt) * 3.6).toBeCloseTo(before.speed, 3)
    const radians = (before.heading * Math.PI) / 180
    expect(east / dt).toBeCloseTo((Math.sin(radians) * before.speed) / 3.6, 1)
    expect(north / dt).toBeCloseTo((Math.cos(radians) * before.speed) / 3.6, 1)
  }
})

test('the plane leaves coverage before restarting its route', () => {
  const planeAt = (seconds: number) =>
    scan(seconds, 1000).find((t) => t.kind === 'plane')
  expect(planeAt(9)?.x).toBeGreaterThan(0)
  expect(planeAt(16)).toBeUndefined()
  expect(planeAt(17)).toBeUndefined()
  const returned = planeAt(24)!
  expect(returned.x).toBeLessThan(0)
  expect(trailPositions(returned, 24, 1000)).toHaveLength(0)
})

test('Monitor radar filters contacts and limits simulated jamming', async ({
  page,
}, info) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  await page.setViewportSize({ width: 820, height: 500 })
  await page.goto('/monitor.html')
  const button = (name: RegExp) => page.getByRole('button', { name })
  await expect(page.locator('canvas').first()).toBeVisible()
  await expect(button(/V04 Vehicle/)).toBeVisible()
  await button(/P03 Plane/).click()
  await expect(button(/Jam target/)).toBeDisabled()
  await button(/D02 Drone/).click()
  await button(/Jam target/).click()
  await expect(page.getByRole('status')).toContainText('D02 · Jammed')
  await expect(button(/^500 m/)).toHaveCount(0)
  await page.getByRole('tab', { name: 'Devices' }).click()
  await button(/^500 m/).click()
  await expect(page.getByText('Standby')).toBeVisible()
  await expect(page.locator('[data-effect="jam"]')).toHaveCount(0)
  await page.clock.resume()
  await expect(button(/^500 m/)).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('tab', { name: 'Targets' }).click()
  await expect(button(/P03/)).toHaveCount(0)
  await expect(page.getByText('Select a target')).toBeVisible()
  await expect(page.locator('svg ellipse')).toHaveCount(0)
  await expect(page.locator('[data-slot="map-loader"]')).toBeHidden()
  await page.screenshot({ path: info.outputPath('radar.png') })
  // Click the moving icon without waiting for its position to settle.
  await page
    .locator('svg g.pointer-events-auto')
    .filter({ hasText: 'D01' })
    .locator(':scope > circle:last-child')
    .click({ force: true })
  await expect(button(/D01 Drone/)).toHaveAttribute('aria-pressed', 'true')
  await button(/Jam target/).click()
  await expect(page.getByRole('status')).toContainText('Jammed')
  await button(/3D/).click()
  await expect(button(/2D/)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('status')).toContainText('Link lost')
  await expect(page.locator('svg ellipse').first()).toBeVisible()
  await expect(page.locator('[data-effect="jam"] polyline')).toHaveCount(3)
  const trail = page.locator('[data-trail="D01"]')
  await expect(trail).toBeVisible()
  await expect
    .poll(() =>
      trail.evaluate((el) => {
        const box = el.getBoundingClientRect()
        return Math.hypot(box.width, box.height)
      }),
    )
    .toBeGreaterThan(20)
  const wave = page.locator('[data-effect="jam"] polyline').first()
  const width = () => wave.evaluate((el) => el.getBoundingClientRect().width)
  const firstWidth = await width()
  await expect
    .poll(async () => Math.abs((await width()) - firstWidth))
    .toBeGreaterThan(2)
  await expect(page.getByText('Latitude')).toBeVisible()
  await expect(page.getByText('115 m', { exact: true })).toBeVisible()
  await expect(page.locator('dd').first()).toHaveText('36.0 km/h')
  await page.getByRole('tab', { name: 'Devices' }).click()
  await expect(page.getByText('Jammer 01')).toBeVisible()
  await expect(page.locator('dd').filter({ hasText: '600 m' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 700 })
  await page.screenshot({ path: info.outputPath('devices.png') })
  await page.setViewportSize({ width: 820, height: 500 })
  await page.getByRole('tab', { name: 'Targets' }).click()
  await page.screenshot({ path: info.outputPath('monitor.png') })
  await button(/Stop jamming/).click()
  await expect(page.getByRole('status')).toContainText('Tracking')
  await button(/2D/).click()
  await expect(page.locator('svg ellipse')).toHaveCount(0)
  await expect(page.locator('[data-effect="jam"]')).toHaveCount(0)
  await button(/Zoom in/).click()
  await button(/Zoom out/).click()
  await expect(page.locator('.maplibregl-ctrl-attrib')).toHaveClass(
    /maplibregl-compact/,
  )
})
test('monitor and table open in separate desktop windows', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 24.8, longitude: 120.97 })
  await page.goto('/desktop.html')
  await page.getByText('Explore →').click()
  await page.getByTitle('Playground').click()
  const table = page.frameLocator('iframe[title="Notion Kit"]')
  await expect(table.getByText('Notion Kit Playground')).toBeVisible()
  await page.getByTitle('Drone Field Monitor').click()
  const monitor = page.frameLocator('iframe[title="Drone Field Monitor"]')
  const tower = monitor.locator('[data-device="radar"]').first()
  await expect(tower).toBeInViewport()
  await monitor.getByRole('button', { name: 'Find my location' }).click()
  await expect(tower).not.toBeInViewport()
  await monitor.getByRole('button', { name: 'Return to radar' }).click()
  await expect(tower).toBeInViewport()
  await expect(table.getByText('Notion Kit Playground')).toBeVisible()
})

test('radar rings follow zoom, pitch and pan', async ({ page }) => {
  await page.goto('/monitor.html')
  await expect(page.locator('[data-slot="map-loader"]')).toBeHidden()
  const ring = page.locator('svg polygon').first()
  const bounds = () =>
    ring.evaluate((el) => {
      const { width, height, x } = el.getBoundingClientRect()
      return { width, height, x }
    })
  await expect(ring).toBeVisible()
  const initial = await bounds()
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect
    .poll(async () => (await bounds()).width / initial.width)
    .toBeCloseTo(2, 1)
  await page.getByRole('button', { name: /3D/ }).click()
  await expect
    .poll(async () => (await bounds()).height / initial.height)
    .toBeLessThan(1.7)
  await page.getByRole('button', { name: 'Return to radar' }).click()
  await expect
    .poll(async () => (await bounds()).width)
    .toBeCloseTo(initial.width, 0)
  await page.mouse.move(200, 200)
  await page.mouse.down()
  await page.mouse.move(300, 200, { steps: 10 })
  await expect
    .poll(async () => (await bounds()).x - initial.x)
    .toBeGreaterThan(80)
  await page.mouse.up()
})
