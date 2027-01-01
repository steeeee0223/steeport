import { expect, test } from '@playwright/test'

import { openCafe } from '@tests/cafe-fixtures'

test.use({ hasTouch: true })

test('iPad keeps apps and charging state across Home and desktop resize', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openCafe(page)
  await page.getByRole('button', { name: 'Plug in charger' }).click()
  await page.screenshot({ path: info.outputPath('stand.png') })
  await page.getByRole('button', { name: 'Wake iPad' }).tap()
  const desktop = page.frameLocator('#desktop')
  await expect(desktop.getByLabel('Charging', { exact: true })).toBeVisible()
  const notes = desktop
    .getByRole('main')
    .getByRole('button', { name: 'Notes', exact: true })
  await expect(notes).toBeVisible()
  await page.screenshot({ path: info.outputPath('home.png') })
  await notes.tap()
  const app = desktop.locator('.winbox.notes')
  await expect(app).toBeVisible()
  await expect(app.locator('.wb-header')).toBeHidden()
  await page.screenshot({ path: info.outputPath('notes.png') })
  await desktop.getByRole('button', { name: 'Home', exact: true }).tap()
  await expect(app).toBeHidden()
  await notes.tap()
  await page.setViewportSize({ width: 768, height: 560 })
  await expect(page.locator('#desktop')).toHaveAttribute('title', 'MacBook')
  await expect(app.locator('.wb-header')).toBeVisible()
  await page.setViewportSize({ width: 767, height: 560 })
  await expect(page.locator('#desktop')).toHaveAttribute('title', 'iPad')
  await expect(app).toBeVisible()
  await expect(app.locator('.wb-header')).toBeHidden()
  await page.screenshot({ path: info.outputPath('landscape.png') })
  const handle = await desktop
    .getByRole('button', { name: 'Home', exact: true })
    .boundingBox()
  if (!handle) throw new Error('Missing iPad Home indicator')
  const x = handle.x + handle.width / 2
  const y = handle.y + handle.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y - 50, { steps: 5 })
  await expect(notes).toBeVisible()
  await page.mouse.up()
  await page.getByRole('button', { name: 'Back to the café' }).click()
  await expect(page.locator('#desktop')).toHaveJSProperty('inert', true)
  await expect(notes).toBeVisible()
  await page.screenshot({ path: info.outputPath('exit.png') })
  await page.getByRole('button', { name: 'Unplug charger' }).click()
  await page.getByRole('button', { name: 'Use iPad' }).click()
  await expect(
    desktop.getByLabel('Not charging', { exact: true }),
  ).toBeVisible()
  await page.screenshot({ path: info.outputPath('landscape-home.png') })
})
