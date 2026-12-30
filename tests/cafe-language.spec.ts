import { expect, test } from '@playwright/test'

import {
  journalTitle,
  openCafe,
  settingsButton,
  switchView,
} from '@tests/cafe-fixtures'

test('Café switches language in place and shares it with the laptop', async ({
  page,
}) => {
  await openCafe(page)
  await switchView(page, true)
  await settingsButton(page).click()
  await page.getByRole('menuitem', { name: 'Language', exact: true }).click()
  await expect(page.getByRole('menuitemradio', { checked: true })).toHaveText(
    'English',
  )
  await page.getByRole('menuitemradio', { name: '繁體中文' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant')
  await expect(page.locator('#view-label')).toHaveText('02 / 像素視角')
  await page.getByRole('button', { name: '打開筆電' }).click()
  await page.getByRole('button', { name: '看向筆電' }).click()
  const desktop = page.frameLocator('#desktop')
  await desktop.getByLabel('語言', { exact: true }).click()
  await desktop.getByRole('menuitemradio', { name: '한국어' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko')
  await expect(desktop.locator('html')).toHaveAttribute('lang', 'ko')
  await page.getByRole('button', { name: '카페로 돌아가기' }).click()
  await expect(page.getByRole('button', { name: '노트북 닫기' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: '설정' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko')
})

test('German controls and building labels use the saved preference', async ({
  page,
}) => {
  await openCafe(page)
  await settingsButton(page).click()
  await page.getByRole('menuitem', { name: 'Language', exact: true }).click()
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
  const settings = page.getByRole('button', { name: 'Einstellungen' })
  await settings.click()
  await page.getByRole('menuitem', { name: 'Steuerung', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('Springen')
  await page.keyboard.press('Escape')
  await settings.click()
  await page.getByRole('menuitemcheckbox', { name: 'Baumodus' }).click()
  await expect(
    page.getByRole('button', { name: 'Boden', exact: true }),
  ).toBeVisible()
  await expect(page.locator('#build-feedback')).toContainText('Raster')
  await page.getByRole('button', { name: 'Möbel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Bücherregal' })).toBeVisible()
})

test.describe('Café language on a narrow touchscreen', () => {
  test.use({
    viewport: { width: 375, height: 667 },
    isMobile: true,
    hasTouch: true,
  })

  test('fits all four choices and switches by touch', async ({ page }) => {
    await openCafe(page)
    await settingsButton(page).tap()
    await page.getByRole('menuitem', { name: 'Language', exact: true }).tap()
    const choices = page.getByRole('menuitemradio')
    await expect(choices).toHaveText([
      'English',
      '繁體中文',
      '한국어',
      'Deutsch',
    ])
    await expect(choices.first()).toBeInViewport({ ratio: 1 })
    await expect(choices.last()).toBeInViewport({ ratio: 1 })
    await page.getByRole('menuitemradio', { name: 'Deutsch' }).tap()
    await expect(choices).toHaveCount(0)
    await page.getByRole('button', { name: 'Einstellungen' }).tap()
    await page.getByRole('menuitem', { name: 'Sprache', exact: true }).tap()
    await expect(page.getByRole('menuitemradio', { checked: true })).toHaveText(
      'Deutsch',
    )
    await page.getByRole('menuitemradio', { name: 'English' }).tap()
    await expect(settingsButton(page)).toBeVisible()
  })
})

test('Reader keeps the original book language when another tab switches the UI', async ({
  page,
  context,
}) => {
  await openCafe(page)
  await page.getByRole('button', { name: 'Read ' + journalTitle }).click()
  const reader = page.getByRole('dialog', { name: journalTitle })
  const chapter = reader.locator('#book-page')
  await reader.getByRole('button', { name: 'Next page' }).click()
  await expect(chapter).toContainText('掀開筆電後切換視角')
  const original = await chapter.innerText()
  const other = await context.newPage()
  await other.goto('/blog/')
  await other.evaluate(() => localStorage.setItem('mac.lang', 'de'))
  await expect(
    reader.getByRole('button', { name: 'Buch schließen' }),
  ).toHaveAttribute('lang', 'de')
  await expect(reader).toHaveAttribute('lang', 'zh-Hant')
  await expect(chapter).toHaveText(original, { useInnerText: true })
})

test('Café picks up language changes made while the room loads', async ({
  page,
  context,
}) => {
  const other = await context.newPage()
  await other.goto('/blog/')
  await page.route(
    '**/cafe.glbz',
    async (route) => {
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      await other.evaluate(() => localStorage.setItem('mac.lang', 'ko'))
      await route.continue()
    },
    { times: 1 },
  )
  await page.goto('/')
  await expect(page.getByRole('button', { name: '설정' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko')
})
