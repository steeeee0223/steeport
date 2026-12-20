import { expect, test } from '@playwright/test'

import { openCafe } from '@tests/cafe-fixtures'

test('TV loads on demand, pauses when hidden and opens the table after the credits', async ({
  page,
}, info) => {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('making-notion-kit.mp4'))
      requests.push(request.url())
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
  await page.getByRole('button', { name: /播放/ }).tap()
  await expect(page.getByRole('alert')).toHaveText('影片載入失敗。')
  await page.getByRole('button', { name: /重試/ }).tap()
  await expect(page.locator('.tv video')).toHaveJSProperty('paused', false)
  await page.getByTitle('Launchpad').tap()
  await expect(page.locator('.tv video')).toHaveJSProperty('paused', true)
  await page.close()
})
