import { type Page, expect, test } from '@playwright/test'

import { journalUrl, openCafe } from '@tests/cafe-fixtures'

test.use({ reducedMotion: 'reduce', timezoneId: 'America/Los_Angeles' })

async function stubTiles(page: Page) {
  const requests: string[] = []
  await page.route('https://tile.openstreetmap.org/**', (route) => {
    requests.push(route.request().url())
    return route.fulfill({
      path: './public/mac/Finder.png',
      headers: { 'Access-Control-Allow-Origin': '*' },
    })
  })
  return requests
}

test('Calendar navigates local dates and opens each full journal entry in a separate tab', async ({
  page,
}, info) => {
  await page.clock.setFixedTime(new Date('2027-01-01T03:00:00Z'))
  await page.goto('/desktop.html')
  await page.getByTitle('Calendar').click()
  const app = page.locator('.calendar')
  const grid = app.getByRole('grid')
  const selected = grid
    .getByRole('gridcell', { selected: true })
    .getByRole('button')
  await expect(selected).toHaveAccessibleName(/December 31, 2026, Today/)
  await expect(grid.getByRole('button')).toHaveCount(31)
  await expect(grid.locator('button[tabindex="0"]')).toHaveCount(1)
  await expect(app.getByText('No journal entries for this day.')).toBeVisible()
  await selected.press('ArrowRight')
  await expect(selected).toHaveAccessibleName(/January 1, 2027/)
  await expect(selected).toBeFocused()
  await selected.press('ArrowLeft')
  await expect(selected).toHaveAccessibleName(/December 31, 2026/)
  await selected.press('Home')
  await expect(selected).toHaveAccessibleName(/December 27, 2026/)
  await expect(selected).toBeFocused()
  await app.getByLabel('Next month').click()
  await expect(grid).toHaveAccessibleName('January 2027')
  await app.getByLabel('Previous month').click()
  await expect(grid).toHaveAccessibleName('December 2026')
  await app.getByRole('button', { name: /Latest entry/ }).click()
  await expect(selected).toHaveAccessibleName(/December 18, 2026/)
  await expect(app.getByRole('link')).toHaveAttribute(
    'href',
    journalUrl + '#13-laptop',
  )
  await app.getByLabel('Previous month').click()
  await app
    .getByRole('button', { name: /November 8, 2026, 4 entries/ })
    .press('Enter')
  const links = app.getByRole('link')
  await expect(links).toHaveCount(4)
  await app.screenshot({ path: info.outputPath('calendar.png') })
  const popup = page.waitForEvent('popup')
  await app.getByRole('link', { name: '同一間店，兩種看法' }).click()
  const chapter = await popup
  await expect(chapter.locator('section:target')).toHaveId('02-two-views')
  await chapter.close()
  await expect(selected).toHaveAccessibleName(/November 8, 2026/)
  await selected.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(links).toHaveCount(1)
  await expect(links).toHaveAttribute('href', journalUrl + '#05-compression')
  await app.getByRole('button', { name: /Latest entry/ }).click()
  await expect(selected).toHaveAccessibleName(/December 18, 2026/)
  await app.getByLabel('Next month').focus()
  await page.keyboard.press('Tab')
  await expect(selected).toBeFocused()
  await expect(selected).toHaveAccessibleName(/December 18, 2026/)
  await app.getByRole('button', { name: 'Today', exact: true }).click()
  await expect(selected).toHaveAccessibleName(/December 31, 2026/)
})

test('Maps syncs pins and bookmarks, keeps the view after TV playback and resets to both locations', async ({
  page,
}, info) => {
  const tiles = await stubTiles(page)
  await page.goto('/desktop.html')
  await page.getByRole('menubar').getByText('Apps').click()
  expect(tiles).toHaveLength(0)
  await page.getByRole('menuitem', { name: 'Maps', exact: true }).click()
  const app = page.locator('.maps')
  const map = app.getByRole('group', { name: 'Maps' })
  const tokyo = map.getByRole('button', { name: 'Tokyo' })
  const hsinchu = map.getByRole('button', { name: 'Hsinchu' })
  const campus = app.getByRole('button', { name: /NYCU/ })
  await expect(map.getByRole('region', { name: 'Maps' })).toBeVisible()
  const attribution = map.locator('.maplibregl-ctrl-attrib')
  await expect(attribution).toHaveClass(/maplibregl-compact/)
  await expect(attribution).toHaveCSS('border-radius', '8px')
  await attribution.locator('summary').click()
  await expect(attribution).toHaveJSProperty('open', false)
  await attribution.locator('summary').click()
  await expect(
    attribution.getByRole('link', { name: 'OpenStreetMap' }),
  ).toBeVisible()
  await attribution.locator('summary').click()
  await expect(tokyo).toBeInViewport()
  await expect(hsinchu).toBeInViewport()
  await tokyo.click()
  await expect(
    app.getByRole('button', { name: /Tokyo Japan/ }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(hsinchu).not.toBeInViewport()
  await campus.click()
  await expect(hsinchu).toHaveAttribute('aria-pressed', 'true')
  await expect(tokyo).not.toBeInViewport()
  await expect.poll(() => tiles.some((url) => url.includes('/15/'))).toBe(true)
  const zoomIn = map.getByRole('button', { name: 'Zoom in' })
  await zoomIn.hover()
  await expect(page.getByText('Zoom in', { exact: true })).toBeVisible()
  await zoomIn.click()
  await expect.poll(() => tiles.some((url) => url.includes('/16/'))).toBe(true)
  await map.getByRole('button', { name: 'Zoom out' }).click()
  const before = await hsinchu.boundingBox()
  const bounds = await map.boundingBox()
  if (!bounds || !before) throw new Error('Map or pin missing')
  await map.hover({ position: { x: 80, y: 135 } })
  await page.mouse.down()
  await page.mouse.move(bounds.x + 145, bounds.y + 135, { steps: 10 })
  await page.mouse.up()
  await expect
    .poll(async () => (await hsinchu.boundingBox())?.x)
    .toBeGreaterThan(before.x + 30)
  const after = await hsinchu.boundingBox()
  await app.screenshot({ path: info.outputPath('map-drag.png') })
  await app.getByRole('button', { name: '0523' }).click()
  await expect(page.locator('.tv video')).toHaveAttribute(
    'src',
    './films/film-0523.mp4',
  )
  await expect(page.locator('.tv video')).toHaveJSProperty('paused', false)
  await page.locator('.tv .wb-close').click()
  await expect(campus).toHaveAttribute('aria-pressed', 'true')
  expect(await hsinchu.boundingBox()).toEqual(after)
  await app.getByRole('button', { name: 'Show all' }).click()
  await expect(tokyo).toBeInViewport()
  await expect(hsinchu).toBeInViewport()
  await expect(campus).toHaveAttribute('aria-pressed', 'false')
  await expect(app.getByRole('button', { name: 'Tokyo 2026' })).toBeVisible()
  await hsinchu.press('Enter')
  await expect(campus).toHaveAttribute('aria-pressed', 'true')
})

test('Mobile Calendar and Maps support touch and keep film controls available when tiles fail', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    locale: 'zh-TW',
    viewport: { width: 375, height: 720 },
    hasTouch: true,
  })
  try {
    await page.route('https://tile.openstreetmap.org/**', (route) =>
      route.abort(),
    )
    await page.goto('/desktop.html')
    await page.getByTitle('Launchpad').tap()
    await page.locator('.launch').getByText('行事曆').tap()
    const calendar = page.locator('.calendar')
    await calendar.getByText(/跳到最新紀錄/).tap()
    await calendar.getByRole('button', { name: '上個月' }).tap()
    await calendar.getByRole('button', { name: /2026年11月8日/ }).tap()
    await expect(calendar.getByRole('link')).toHaveCount(4)
    await page.screenshot({ path: info.outputPath('calendar-touch.png') })
    await page.getByTitle('地圖').tap()
    const app = page.locator('.maps')
    await expect(app.getByRole('status')).toContainText('無法載入地圖')
    await expect(app.getByRole('button', { name: '0523' })).toBeInViewport()
    await page.screenshot({ path: info.outputPath('offline-touch.png') })
    await stubTiles(page)
    await app.getByText('重試').tap()
    await expect(app.getByRole('status')).toBeHidden()
    await app.getByRole('button', { name: '新竹', exact: true }).tap()
    await expect(app.getByRole('button', { name: /光復校區/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  } finally {
    await page.close()
  }
})

test('laptop keeps the Calendar date and Maps selection on returning from the café', async ({
  page,
}) => {
  await stubTiles(page)
  await openCafe(page)
  await page.getByRole('button', { name: 'Open laptop' }).click()
  const focus = page.getByRole('button', { name: 'Look at laptop' })
  await focus.click()
  const desktop = page.frameLocator('#desktop')
  await desktop.getByTitle('Calendar').click()
  await desktop.getByRole('button', { name: /Latest entry/ }).click()
  await desktop.getByTitle('Maps').click()
  await desktop.getByRole('button', { name: /NYCU/ }).click()
  await desktop.getByText('Back to café').click()
  await focus.click()
  await expect(
    desktop.getByRole('button', { name: 'Hsinchu', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await desktop.locator('.maps .wb-close').click()
  await expect(
    desktop.getByRole('link', { name: '在筆電裡翻開這本書' }),
  ).toBeVisible()
})

test('Maps keeps film controls available without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('/desktop.html')
  await page.getByTitle('Maps').click()
  const app = page.locator('.maps')
  await expect(app.getByRole('status')).toContainText('Map unavailable')
  await app.getByRole('button', { name: '0523' }).click()
  await expect(page.locator('.tv video')).toHaveAttribute(
    'src',
    './films/film-0523.mp4',
  )
})

test('Opening credits stay above radar until the engineering wipe', async ({
  page,
}) => {
  await page.goto('/map.html?film=opening')
  const time = page.getByRole('slider', { name: '運鏡時間' })
  await expect(time).toBeEnabled({ timeout: 20000 })
  const overlay = page.locator('main > canvas')
  await overlay.evaluate((canvas) => {
    canvas.style.pointerEvents = 'auto'
  })
  const credits = page.locator('.maplibregl-ctrl-attrib-button')
  await expect(credits).toBeVisible()
  for (const seconds of [23.9, 24]) {
    await time.fill(String(seconds))
    await expect
      .poll(() =>
        credits.evaluate((button) => {
          const { x, y, width, height } = button.getBoundingClientRect()
          const top = document.elementFromPoint(x + width / 2, y + height / 2)
          if (button.contains(top)) return 'credits'
          if (top?.matches('main > canvas')) return 'wipe'
          return top?.tagName
        }),
      )
      .toBe(seconds === 24 ? 'wipe' : 'credits')
  }
})
