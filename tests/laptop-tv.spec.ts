import { expect, test } from '@playwright/test'

import { openCafe } from '@tests/cafe-fixtures'

test('TV loads on demand, pauses when hidden and opens the table after the credits', async ({
  page,
}, info) => {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('.mp4')) requests.push(request.url())
  })
  await page.goto('/desktop.html')
  const tv = page.getByRole('button', { name: 'TV', exact: true })
  await tv.click()
  const episode = page.getByRole('button', { name: /Making Notion Kit.*Play/ })
  await expect(episode).toBeVisible()
  await page.screenshot({ path: info.outputPath('cover.png') })
  expect(requests).toHaveLength(0)
  await episode.press('Enter')
  const movie = page.locator('.tv video')
  await expect(movie).toHaveJSProperty('paused', false)
  await expect(movie).toHaveJSProperty('videoWidth', 1280)
  expect(
    await movie.evaluate((v) => (v as HTMLVideoElement).duration),
  ).toBeCloseTo(52.5, 1)
  await page.locator('.tv .wb-min').click()
  await expect(movie).toHaveJSProperty('paused', true)
  await tv.click()
  await movie.press('Space')
  await expect(movie).toHaveJSProperty('paused', false)
  await movie.evaluate((v) => {
    const player = v as HTMLVideoElement
    player.currentTime = player.duration - 0.35
  })
  await expect(page.getByRole('button', { name: /Replay/ })).toBeFocused()
  await page.screenshot({ path: info.outputPath('end.png') })
  await page.getByRole('button', { name: /Try table view/ }).click()
  await expect(
    page.frameLocator('.play iframe').getByText('Parkour Videos').first(),
  ).toBeVisible({ timeout: 15000 })
  await tv.click()
  await page.getByRole('button', { name: /Replay/ }).click()
  await expect(movie).toHaveJSProperty('paused', false)
  await page.locator('.tv .wb-close').click()
  await expect(movie).toHaveCount(0)
})

test('leaving the laptop pauses the episode and its soundtrack', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openCafe(page)
  await page.keyboard.press('m')
  await expect(page.locator('#music')).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Open laptop' }).click()
  await page.getByRole('button', { name: 'Look at laptop' }).click()
  const desktop = page.frameLocator('#desktop')
  await desktop.getByRole('button', { name: 'TV', exact: true }).click()
  await page.screenshot({ path: info.outputPath('laptop.png') })
  await desktop.getByRole('button', { name: /Making Notion Kit.*Play/ }).click()
  const player = desktop.locator('.tv video')
  await expect(player).toHaveJSProperty('paused', false)
  await expect(page.locator('#music')).toHaveAttribute('aria-checked', 'false')
  await desktop.getByText('Back to café').click()
  await expect(player).toHaveJSProperty('paused', true)
})

test('TV can retry a failed download on a narrow touch screen', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    viewport: { width: 375, height: 720 },
    hasTouch: true,
    locale: 'zh-TW',
  })
  await page.route('**/making-notion-kit.mp4', (route) => route.abort(), {
    times: 1,
  })
  await page.goto('/desktop.html')
  await page.getByRole('button', { name: 'TV', exact: true }).tap()
  await page.screenshot({ path: info.outputPath('touch.png') })
  await page.getByRole('button', { name: /Making Notion Kit.*播放/ }).tap()
  await expect(page.getByRole('alert')).toHaveText('影片載入失敗。')
  await page.getByRole('button', { name: /重試/ }).tap()
  await expect(page.locator('.tv video')).toHaveJSProperty('paused', false)
  await page.getByTitle('Launchpad').tap()
  await expect(page.locator('.tv video')).toHaveJSProperty('paused', true)
  await page.close()
})

test('TV switches films and offers replay for Tron Future', async ({
  page,
}) => {
  await page.goto('/desktop.html')
  await page.getByRole('button', { name: 'TV', exact: true }).click()
  const tron = page.getByRole('button', { name: /Tron Future.*Play/ })
  await tron.click()
  const movie = page.locator('.tv video')
  await expect(movie).toHaveJSProperty('paused', false)
  await expect(movie).toHaveJSProperty('videoWidth', 1280)
  await expect(movie).toHaveJSProperty('duration', 66)
  await page.getByRole('button', { name: 'All films' }).click()
  await expect(tron).toBeFocused()
  await page.getByRole('button', { name: /Making Notion Kit.*Play/ }).click()
  await expect(movie).toHaveAttribute('src', /making-notion-kit.mp4/)
  await page.getByRole('button', { name: 'All films' }).click()
  await tron.click()
  await expect(movie).toHaveJSProperty('videoWidth', 1280)
  await movie.evaluate((v) => {
    ;(v as HTMLVideoElement).currentTime = 65.7
  })
  const replay = page.getByRole('button', { name: /Tron Future.*Replay/ })
  await expect(replay).toBeFocused()
  await expect(
    page.getByRole('button', { name: /Try table view/ }),
  ).toHaveCount(0)
  await replay.click()
  await expect(movie).toHaveJSProperty('paused', false)
})

test('Projects lists TV films separately and TV also plays the parkour films', async ({
  page,
}) => {
  await page.goto('/desktop.html')
  await page.getByText('Explore →').click()
  await page.getByText('Steeport TV', { exact: true }).click()
  for (const [title, file] of [
    ['Making Notion Kit', 'making-notion-kit'],
    ['Working at Tron Future', 'tron-future'],
    ['Working at Lionic', 'lionic'],
  ] as const) {
    await page.getByRole('button', { name: new RegExp(title) }).click()
    const video = page.locator('.tv video')
    await expect(video).toHaveAttribute('src', `./films/${file}.mp4`)
    await expect(video).toHaveJSProperty('paused', false)
    await page.locator('.tv .wb-close').click()
    await expect(video).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'TV', exact: true }).click()
  for (const [title, file] of [
    ['Tokyo 2026', 'tokyo-2026'],
    ['0523', 'film-0523'],
  ] as const) {
    await page
      .locator('.tv')
      .getByRole('button', { name: new RegExp(title) })
      .click()
    const video = page.locator('.tv video')
    await expect(video).toHaveAttribute('aria-label', title)
    await expect(video).toHaveAttribute('src', `./films/${file}.mp4`)
    await expect(video).toHaveJSProperty('paused', false)
    await page.getByRole('button', { name: 'All films' }).click()
  }
})

for (const entry of ['TV', 'Projects']) {
  test(`Lionic supports replay and return from ${entry}`, async ({ page }) => {
    await page.goto('/desktop.html')
    const tv = page.locator('.tv')
    const play = tv.getByRole('button', { name: /Lionic.*Play/ })
    if (entry === 'Projects') {
      await page.getByText('Explore →').click()
      await page.getByText('Steeport TV', { exact: true }).click()
      await page.getByRole('button', { name: /Working at Lionic/ }).click()
    } else {
      await page.getByRole('button', { name: 'TV', exact: true }).click()
      await play.click()
    }

    const video = tv.locator('video')
    await expect(video).toHaveJSProperty('duration', 47)
    await expect(video).toHaveJSProperty('paused', false)
    await video.evaluate((v) => {
      const player = v as HTMLVideoElement
      player.currentTime = player.duration - 0.3
    })
    const replay = tv.getByRole('button', { name: /Lionic.*Replay/ })
    await expect(replay).toBeFocused()
    await replay.click()
    await expect(video).toHaveJSProperty('paused', false)
    await tv.getByRole('button', { name: 'All films' }).click()
    await expect(play).toBeFocused()
  })
}
