import { expect, test } from '@playwright/test'

test('Blog globe follows articles, keeps its target during manual navigation', async ({
  page,
}) => {
  await page.goto('/blog/')
  const canvas = page.locator('aside canvas')
  await expect(canvas).toBeVisible()
  const controls = page.locator('#city')
  await expect(controls).toContainText('Hsinchu City')
  await page.getByRole('link', { name: 'Tokyo 2026' }).hover()
  await expect(controls).toContainText('Tokyo, Japan')
  await page.mouse.move(0, 0)
  await expect(controls).toContainText('Tokyo, Japan')
  await page.getByRole('link', { name: /西班牙/ }).focus()
  await expect(controls).toContainText('Barcelona')
  await canvas.hover()
  await page.mouse.down()
  await page.mouse.move(180, 240, { steps: 5 })
  await page.mouse.up()
  await page.mouse.wheel(0, 80)
  await expect(page.locator('aside button')).toHaveCount(0)
  await expect(controls).toContainText('Barcelona')
  await page.getByRole('link', { name: 'Tokyo 2026' }).click()
  await expect(page.locator('video')).toHaveAttribute(
    'src',
    '/films/tokyo-2026.mp4',
  )
})

test('narrow Blog uses the saved language without loading globe assets', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem('mac.lang', 'zh'))
  const assets: string[] = []
  page.on('request', (request) => assets.push(request.url()))
  await page.goto('/blog/')
  await expect(page.getByRole('heading', { name: '影片' })).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(assets.filter((url) => /globe\.ts|land\.webp/.test(url))).toEqual([])
})

test('Blog links resolve without the old Books routes', async ({
  page,
  request,
}) => {
  await page.goto('/blog/')
  const articles = page.locator('a[data-city][href^="/blog/"]')
  await expect(articles.first()).toBeVisible()
  const urls = await articles.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('href')!),
  )
  for (const url of urls) {
    expect(url).toMatch(/^\/blog\/[a-z0-9-]+\/$/)
    expect((await request.get(url)).status()).toBe(200)
  }
  for (const url of [
    '/books/',
    '/books/leo/',
    '/blog/notion-kit/',
    '/blog/steeport/',
  ])
    expect((await request.get(url, { maxRedirects: 0 })).status()).toBe(404)
})

test('project rows link directly and video tags are visible', async ({
  page,
}) => {
  await page.goto('/blog/')
  const projects = page
    .locator('#index a')
    .filter({ has: page.locator('[data-category="Projects"]') })
  await expect(projects.locator('img')).toHaveCount(0)
  await expect(projects.filter({ hasText: 'Notion Kit' })).toHaveAttribute(
    'href',
    'https://github.com/steeeee0223/notion-kit',
  )
  await expect(projects.filter({ hasText: 'Steeport' })).toHaveAttribute(
    'href',
    '/',
  )
  await expect(page.locator('h1')).toHaveCSS('font-family', /IBM Plex Mono/)
  await expect(
    page.locator('a[href="/blog/making-notion-kit/"]'),
  ).toContainText('develop')
  const film = page.locator('a[href="/blog/film-0523/"]')
  await expect(film).toContainText('parkour')
  await film.click()
  await expect(page.locator('h1')).toHaveCSS('font-family', /IBM Plex Mono/)
})

test('the city pin tracks the globe and respects reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/blog/')
  const city = page.locator('#city')
  await expect(city).toBeVisible()
  await expect(page.locator('#waves > div')).toHaveCount(0)
  await page.locator('a[href="/blog/kyoto-osaka/"]').focus()
  await expect(city).toHaveText('Kyoto, Japan')
  const canvas = page.locator('aside canvas')
  const bounds = await canvas.boundingBox()
  if (!bounds) throw new Error('Globe missing')
  const x = bounds.x + bounds.width / 2
  const y = bounds.y + bounds.height / 2
  const label = await city.boundingBox()
  if (!label) throw new Error('City missing')
  expect(Math.abs(label.x + label.width / 2 - x)).toBeLessThan(2)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 12, y, { steps: 4 })
  await page.mouse.up()
  await expect
    .poll(async () => Math.abs((await city.boundingBox())!.x - label.x))
    .toBeGreaterThan(5)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('#waves > div')).toHaveCount(3)
})

test('Blog filters the index and searches videos and cities', async ({
  page,
}) => {
  await page.goto('/blog/')
  await expect(page.locator('#coordinates')).toContainText('24.8138')
  await page.locator('#filters button[value="Travel"]').click()
  await expect(page.locator('#index a:visible')).toHaveCount(3)
  await page.keyboard.press('/')
  const search = page.getByRole('searchbox')
  await expect(search).toBeFocused()
  await search.fill('parkour')
  await expect(page.locator('main a:visible')).toHaveCount(2)
  await search.fill('Vienna')
  await expect(page.locator('main a:visible')).toHaveCount(1)
  await search.fill('not-a-matching-title')
  await expect(page.getByRole('status')).toBeVisible()
  await search.clear()
  await expect(page.locator('#index a:visible')).toHaveCount(10)
})

test('article contents follow chapter hashes and collapse on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/blog/steeport-devlog/')
  const nav = page.getByRole('navigation')
  const chapter = nav.locator('[href="#03-window-study"]')
  await expect(nav.getByRole('link')).toHaveCount(
    await page.locator('article section').count(),
  )
  await chapter.click()
  await expect(page).toHaveURL(/#03-window-study$/)
  await expect(chapter).toHaveAttribute('aria-current', 'location')
  await expect(page.locator('[id="03-window-study"] h2')).toBeInViewport()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(nav).toBeHidden()
  await page.locator('summary').click()
  await nav.locator('[href="#05-compression"]').click()
  await expect(nav).toBeHidden()
  await expect(page).toHaveURL(/#05-compression$/)
  await expect(page.locator('[id="05-compression"] h2')).toBeInViewport()
  await page.goto('/blog/tokyo-2026/')
  await expect(page.locator('aside')).toHaveCount(0)
  await expect(page.locator('video')).toBeVisible()
})

test('Models share the Blog reader and Markdown outline', async ({ page }) => {
  await page.goto('/blog/')
  await page.locator('#filters button[value="Models"]').click()
  await expect(page.locator('#index a:visible')).toHaveCount(2)
  await page.getByRole('link', { name: '雷歐的 3D 模型' }).click()
  await expect(page.locator('nav a')).toHaveCount(2)
  await expect(page.locator('[data-model-viewer] canvas')).toBeVisible({
    timeout: 15000,
  })
  await page.getByRole('button', { name: '走路' }).click()
  await expect(page.getByRole('button', { name: '走路' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: '播放動作' }).click()
  await page.getByRole('button', { name: '暫停動作' }).click()
  await page.getByRole('button', { name: '重設視角' }).click()
  await expect(page.locator('a[download]')).toHaveAttribute(
    'href',
    '/models/leo.blend',
  )
  await page.getByRole('link', { name: '模型開發記錄' }).click()
  await expect(page).toHaveURL(/blog\/cat-archives\/$/)
  await expect(page.locator('nav a')).toHaveCount(6)
  await expect(page.locator('figure img')).toHaveCount(6)
  await page.locator('nav a').filter({ hasText: '走路' }).click()
  await expect(page.locator('nav [aria-current]')).toContainText('走路')
  await expect(page.locator('h3').nth(1)).toBeInViewport()
})

for (const film of ['making-notion-kit', 'tron-future', 'lionic']) {
  test(`${film} pairs the original film with a mobile-readable production diary`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/blog/${film}/`)
    const article = page.getByRole('article')
    await expect(article.locator('video')).toHaveAttribute(
      'src',
      `/films/${film}.mp4`,
    )
    await expect(article.locator('blockquote').first()).toBeVisible()
    await expect(article.locator('pre code').first()).toBeVisible()
    const frames = article.locator('img')
    await expect(frames.first()).toBeVisible()
    for (const frame of await frames.all()) {
      await frame.scrollIntoViewIfNeeded()
      await expect
        .poll(() => frame.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0)
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390)
  })
}

for (const width of [390, 1440]) {
  test(`video carousel stays on one line at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/blog/')
    const cards = page.locator('[data-carousel] a')
    await expect(cards.first()).toBeVisible()
    const tops = await cards.evaluateAll((links) =>
      links.map((link) => link.getBoundingClientRect().top),
    )
    expect(new Set(tops).size).toBe(1)
    const buttons = page.locator('[data-controls] button')
    await expect(buttons.first()).toBeDisabled()
    await expect(buttons.last()).toBeEnabled()
    const remaining = () =>
      page
        .locator('[data-carousel]')
        .evaluate((row) => row.scrollWidth - row.clientWidth - row.scrollLeft)
    let distance = await remaining()
    while (distance > 1) {
      await buttons.last().click()
      await expect.poll(remaining).toBeLessThan(distance)
      distance = await remaining()
    }
    await expect(cards.last()).toBeInViewport({ ratio: 0.99 })
    await expect(buttons.last()).toBeDisabled()
    await buttons.first().click()
    await expect(buttons.last()).toBeEnabled()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
  })
}

test('desktop scrolls only article rows and mobile scrolls the document', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 650 })
  await page.goto('/blog/')
  await expect(page.locator('#coordinates')).toContainText('24.8138')
  const fixed = page.locator('header,aside,[data-carousel],#filters button')
  const positions = () =>
    fixed.evaluateAll((nodes) =>
      nodes.map((el) => el.getBoundingClientRect().top),
    )
  const before = await positions()
  const firstArticle = page.locator('#index a').first()
  await firstArticle.hover()
  const articleTop = () =>
    firstArticle.evaluate((el) => el.getBoundingClientRect().top)
  const initialTop = await articleTop()
  await page.mouse.wheel(0, 500)
  await expect.poll(articleTop).toBeLessThan(initialTop)
  expect(await positions()).toEqual(before)
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    650,
  )
  await page.setViewportSize({ width: 390, height: 650 })
  await expect(page.locator('aside')).toBeHidden()
  await page.mouse.move(180, 500)
  await page.mouse.wheel(0, 500)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
})

test('Blog lists articles and videos newest first', async ({ page }) => {
  await page.goto('/blog/')
  for (const selector of ['#index', '[data-carousel]']) {
    const links = page.locator(selector + ' a')
    await expect(links.first()).toBeVisible()
    const dates = await links.locator('time').allTextContents()
    expect(dates).toHaveLength(await links.count())
    for (const date of dates) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(dates).toEqual([...dates].sort().reverse())
  }
  await expect(
    page.locator('a[href="/blog/steeport-devlog/"] time'),
  ).toHaveText('2026-12-18')
  await page.locator('#filters button[value="Travel"]').click()
  await expect(page.locator('#index time')).toHaveText([
    '2026-04-05',
    '2025-10-11',
    '2025-02-01',
  ])
})
