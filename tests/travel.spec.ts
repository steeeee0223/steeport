import { type Page, expect, test } from '@playwright/test'

async function checkDays(page: Page, count: number) {
  const days = page.locator('section > ul')
  await expect(days).toHaveCount(count)
  await expect(days.filter({ has: page.locator('li > ul') })).toHaveCount(count)
  await expect(days.filter({ hasText: '🏨 住宿' })).toHaveCount(count - 1)
  await expect(days.last()).not.toContainText('🏨 住宿')
  await expect(days.filter({ hasText: '→' })).toHaveCount(0)
  await expect(days.filter({ hasText: '🍽️' }).first()).toBeVisible()
  await expect(
    days.getByRole('link', { name: /參考/ }).first(),
  ).toHaveAttribute('href', /^https:/)
}

test('Projects pairs each travel entry with its local route map', async ({
  page,
}) => {
  await page.goto('/desktop.html')
  await page.getByText('Explore →').click()
  const finder = page.locator('.finder')
  await finder.getByText('Travel', { exact: true }).click()
  await finder.getByText('京都・大阪', { exact: true }).click()
  await expect(
    finder.getByText('All projects / Travel / 京都・大阪'),
  ).toBeVisible()
  await expect(finder.getByText('Journal', { exact: true })).toHaveCount(0)
  const article = finder.getByRole('article')
  await finder.getByText('Itinerary', { exact: true }).click()
  for (let i = 0; i < 9; i++) {
    const date = '2025-10-' + String(i + 3).padStart(2, '0')
    await article.getByRole('button', { name: date }).click()
    const map = article.getByRole('region', { name: '每日路線圖' })
    await expect(map.locator('canvas')).toBeVisible()
    await expect(map.getByRole('button', { name: 'Show all' })).toBeVisible()
    await expect(map.locator('.maplibregl-ctrl-attrib')).toHaveClass(
      /maplibregl-compact/,
    )
    await expect(map.locator('.maplibregl-ctrl-attrib')).toHaveCSS(
      'border-radius',
      '8px',
    )
    const markers = map.locator('.maplibregl-marker')
    await expect(markers).toHaveCount([2, 2, 2, 2, 2, 2, 4, 3, 2][i] ?? 0)
    const bearing = [38, 20, 172, 204, 47, 328, 332, 328, 4][i]!
    await expect
      .poll(() =>
        markers.evaluateAll((nodes, expected) => {
          const [start, next] = ['1', '2'].map((label) =>
            nodes
              .find((node) => node.textContent === label)
              ?.getBoundingClientRect(),
          )
          if (!start || !next) return Infinity
          const degrees =
            (Math.atan2(next.x - start.x, start.y - next.y) * 180) / Math.PI
          return Math.abs(((degrees - expected + 540) % 360) - 180)
        }, bearing),
      )
      .toBeLessThan(4)
    await expect(article.getByRole('listitem').first()).toBeVisible()
    if (i === 2)
      await expect(article.getByRole('list').first()).toContainText('六角 ace')
    await expect(article).not.toContainText(/\d{2}:\d{2}/)
  }
  for (let i = 0; i < 3; i++)
    await finder.getByLabel('Back to projects').click()
  await expect(finder.getByText('Notion Kit', { exact: true })).toBeVisible()
})

test('Kyoto itinerary has a standalone page', async ({ page }) => {
  await page.goto('/books/kyoto-osaka/itinerary/')
  await expect(page).toHaveURL(/kyoto-osaka\/itinerary\/$/)
  await expect(page.locator('section')).toHaveCount(9)
  await expect(page.locator('img[src*="route-"]')).toHaveCount(9)
  await checkDays(page, 9)
  await expect(page.locator('section').nth(3)).toContainText(
    'Gyukatsu Motomura',
  )
})
test('Maps selects daily routes and returns to saved places', async ({
  page,
}) => {
  await page.goto('/desktop.html')
  await page.getByTitle('Maps').click()
  const maps = page.locator('.maps')
  const trip = maps.getByText('京都・大阪')
  const overall = maps.getByRole('button', { name: 'Overall' })
  await expect(overall).toBeHidden()
  await trip.click()
  await expect(maps.getByRole('button', { name: /Day \d/ })).toHaveCount(9)
  await overall.click()
  await expect(maps.locator('.maplibregl-marker')).toHaveCount(21)
  await expect(maps.getByRole('button', { name: /NYCU/ })).toBeVisible()
  await maps.getByRole('button', { name: /Day 7/ }).click()
  await expect(maps.locator('.maplibregl-marker')).toHaveCount(4)
  await trip.click()
  await expect(overall).toBeHidden()
  await maps.getByRole('button', { name: /NYCU/ }).click()
  await maps.getByRole('button', { name: 'Show all' }).click()
  await expect(
    maps
      .getByRole('group', { name: 'Maps' })
      .getByRole('button', { name: 'Tokyo', exact: true }),
  ).toBeVisible()
})

for (const [title, slug, count, last] of [
  ['西班牙', 'spain', 13, '2025-02-01'],
  ['奧地利・匈牙利', 'austria-hungary', 10, '2026-04-05'],
] as const) {
  test(`${title} has an itinerary only in Projects, Maps and Books`, async ({
    page,
  }) => {
    await page.goto('/desktop.html')
    await page.getByText('Explore →').click()
    const finder = page.locator('.finder')
    await finder.getByText('Travel', { exact: true }).click()
    await finder.getByText(title, { exact: true }).click()
    await expect(finder.getByText('Journal', { exact: true })).toHaveCount(0)
    await finder.getByText('Itinerary', { exact: true }).click()
    const days = finder.locator('article nav button')
    await expect(days).toHaveCount(count)
    for (const day of await days.all()) {
      await day.click()
      await expect(finder.locator('article canvas')).toBeVisible()
    }
    await expect(days.last()).toHaveAttribute('aria-label', last)
    await page.getByTitle('Maps').click()
    const maps = page.locator('.maps')
    await maps.getByText(title, { exact: true }).click()
    await expect(maps.getByRole('button', { name: /Day \d/ })).toHaveCount(
      count,
    )
    await maps.getByRole('button', { name: 'Overall' }).click()
    await expect(maps.locator('.maplibregl-marker').first()).toBeVisible()
    await page.goto(`/books/${slug}/itinerary/`)
    await checkDays(page, count)
    await expect(page.locator('section img')).toHaveCount(count)
    await expect(page.locator('main')).not.toContainText('日誌')
  })
}
