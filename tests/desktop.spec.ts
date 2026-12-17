import { expect, test } from '@playwright/test'

test('desktop apps', async ({ page }, info) => {
  await page.goto('/desktop.html')
  await page.screenshot({ path: info.outputPath('welcome.png') })
  await page.getByText('Explore →').click({ timeout: 5000 })
  await page.getByText('Parkour Videos').click()
  await expect(page.locator('video')).toHaveCount(0)
  await page.getByRole('button', { name: /Tokyo 2026/ }).click()
  await expect(page.locator('dialog video')).toHaveAttribute(
    'src',
    './films/tokyo-2026.mp4',
  )
  await page.getByRole('button', { name: 'Close player' }).click()
  await expect(page.locator('video')).toHaveCount(0)
  await page.getByLabel('List view').click()
  await page.getByRole('button', { name: /0523/ }).click()
  await expect(page.locator('dialog video')).toHaveAttribute(
    'src',
    './films/film-0523.mp4',
  )
  await page.keyboard.press('Escape')
  await expect(page.locator('video')).toHaveCount(0)
  await page.getByRole('button', { name: 'Minesweeper' }).click()
  await page.locator('.mines .wb-min').click()
  await expect(page.locator('.mines .wb-body')).toBeHidden()
  await page.getByRole('button', { name: 'Minesweeper' }).click()
  await page.locator('.mines .wb-body>div button').first().click()
  await expect(page.locator('.revealed').first()).toBeVisible()
  await page.getByTitle('Playground').click()
  const frame = page.frameLocator('iframe')
  await expect(
    frame.getByRole('heading', { name: 'Notion Kit Playground' }),
  ).toBeVisible()
  await expect(frame.getByText('Parkour Videos').first()).toBeVisible({
    timeout: 15000,
  })
  await expect(
    frame.getByText('Last modified at', { exact: true }).first(),
  ).toBeVisible()
  await page.screenshot({ path: info.outputPath('play.png') })
  for (const name of ['Sort', 'Filter']) {
    const trigger = frame.getByRole('button', { name, exact: true })
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await frame
      .locator(
        '[data-base-ui-portal] [role=menu], [data-base-ui-portal] [role=dialog]',
      )
      .first()
      .press('Escape', { timeout: 4000 })
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  }
  await frame.getByText('My table').click()
  await expect(frame.getByText('Parkour Videos')).toHaveCount(0)
  await frame.getByText('Projects', { exact: true }).first().click()
  await expect(frame.getByText('Ongoing').first()).toBeVisible()
})

test('mobile desktop language and launchpad', async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 375, height: 720 },
    locale: 'zh-TW',
  })
  await page.goto('/desktop.html')
  await page.getByText('開始探索 →').tap()
  await page.getByTitle('Launchpad').tap()
  await page.locator('.launch').getByRole('button', { name: '備忘錄' }).tap()
  await expect(page.getByText('進行中的計畫')).toBeVisible()
  await page.getByText('English').tap()
  await expect(page.getByText('Explore →')).toBeVisible()
  await page.close()
})

test('browser only visits bookmarks and keeps local history', async ({
  page,
  context,
}, info) => {
  let loads = 0
  await context.route('https://notion-ui.vercel.app/**', (route) => {
    loads++
    return route.fulfill({ body: 'Docs ' + loads, contentType: 'text/html' })
  })
  await context.route('https://github.com/**', (route) =>
    route.fulfill({ body: 'GitHub' }),
  )
  await page.goto('/desktop.html')
  await page.getByTitle('Browser').click()
  const address = page.getByRole('combobox')
  const docs = page.frameLocator('.browser iframe')
  await expect(docs.getByText('Docs 1')).toBeVisible()
  await address.click()
  await page.getByRole('option', { name: 'GitHub' }).click({ trial: true })
  await address.press('Escape')
  await page.getByTitle('Reload').click()
  await expect(docs.getByText('Docs 2')).toBeVisible()
  const unexpected: string[] = []
  await context.route('https://example.org/**', (route) => {
    unexpected.push(route.request().url())
    return route.abort()
  })
  const recordPopup = () => {
    unexpected.push('popup')
  }
  page.on('popup', recordPopup)
  await address.fill('https://example.org')
  await address.press('Enter')
  await expect(page.getByRole('option')).toHaveCount(0)
  await expect(docs.getByText('Docs 2')).toBeVisible()
  await address.fill('git')
  page.off('popup', recordPopup)
  expect(unexpected).toEqual([])
  await address.press('ArrowDown')
  const popup = page.waitForEvent('popup')
  await address.press('Enter')
  await expect(await popup).toHaveURL('https://github.com/steeeee0223')
  const icon = page.locator('.browser .page a img')
  await expect
    .poll(() => icon.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
  await page.getByTitle('Back', { exact: true }).click()
  await expect(docs.getByText('Docs 3')).toBeVisible()
  await page.getByTitle('Forward').click()
  await expect(address).toHaveValue('https://github.com/steeeee0223')
  await address.click()
  await expect(page.getByRole('option')).toHaveCount(4)
  await page.screenshot({ path: info.outputPath('browser.png') })
  await page.getByRole('option', { name: /Notion Kit Docs/ }).click()
  await expect(page.getByTitle('Forward')).toBeDisabled()
})

test('Cupertino menus control windows and Dock restores minimized apps', async ({
  page,
}, info) => {
  await page.goto('/desktop.html')
  const menu = page.getByRole('menubar')
  const dock = page.getByRole('toolbar', { name: 'Dock' })
  await menu.getByText('Apps').click()
  await expect(page.getByRole('menuitem', { name: 'Notes' })).toBeVisible()
  await page.screenshot({ path: info.outputPath('menu.png') })
  await page.getByRole('menuitem', { name: 'Notes' }).click()
  await expect(menu.getByText('Notes')).toBeVisible()
  await menu.getByText('Window').click()
  await page.getByRole('menuitem', { name: 'Minimize' }).click()
  await expect(page.locator('.notes .wb-body')).toBeHidden()
  await dock.getByTitle('Notes').click()
  await expect(page.locator('.notes .wb-body')).toBeVisible()
  await menu.getByText('Window').click()
  await page.getByRole('menuitem', { name: 'Zoom' }).click()
  await expect(page.locator('.notes')).toHaveClass(/\bmax\b/)
  await expect
    .poll(async () => (await page.locator('.notes').boundingBox())?.y)
    .toBe(await menu.evaluate((el) => el.getBoundingClientRect().bottom))
  await dock.getByTitle('Launchpad').click()
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.mouse.move(10, 10)
  await page.getByRole('searchbox').fill('mine')
  await page.getByRole('searchbox').press('Enter')
  await expect(page.locator('.mines .wb-body')).toBeVisible()
})

test('Dock magnifies artwork without shifting click targets', async ({
  page,
}, info) => {
  await page.goto('/desktop.html')
  const dock = page.getByRole('toolbar', { name: 'Dock' })
  const icons = dock.locator('img')
  const targets = dock.getByRole('button')
  await expect(targets).toHaveCount(7)
  const bounds = await dock.boundingBox()
  if (!bounds) throw new Error('Dock missing')
  const targetBounds = () =>
    targets.evaluateAll((items) =>
      items.map((item) => {
        const { x, y, width, height } = item.getBoundingClientRect()
        return { x, y, width, height }
      }),
    )
  const initial = await targetBounds()
  const centers = initial.map(({ x, width }) => x + width / 2)
  const y = bounds.y + bounds.height / 2
  const iconWidth = () =>
    icons.nth(3).evaluate((el) => el.getBoundingClientRect().width)
  const rest = await iconWidth()
  expect(rest / bounds.height).toBeGreaterThan(0.8)
  for (const x of [...centers, ...centers.slice(3).reverse()]) {
    await page.mouse.move(x, y, { steps: 4 })
    expect(await dock.boundingBox()).toEqual(bounds)
    expect(await targetBounds()).toEqual(initial)
  }
  await expect.poll(iconWidth).toBeGreaterThan(rest * 1.28)
  expect(await targetBounds()).toEqual(initial)
  await expect(page.getByRole('tooltip')).toHaveText('Playground')
  await page.screenshot({ path: info.outputPath('dock.png') })
  await page.mouse.move(10, 10)
  await expect.poll(iconWidth).toBe(rest)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await targets.nth(3).hover()
  await expect(page.getByRole('tooltip')).toHaveText('Playground')
  expect(await iconWidth()).toBe(rest)
})

test('menu bar reflects network and battery changes', async ({
  page,
  context,
}, info) => {
  await page.addInitScript(() => {
    const battery = Object.assign(new EventTarget(), {
      charging: true,
      level: 0.82,
    })
    Object.defineProperty(navigator, 'getBattery', {
      value: () => Promise.resolve(battery),
    })
    window.addEventListener('unplug', () => {
      battery.charging = false
      battery.dispatchEvent(new Event('chargingchange'))
    })
  })
  await page.goto('/desktop.html')
  const bar = page.getByRole('menubar')
  await expect(bar.getByLabel('Network connected')).toBeVisible()
  await expect(bar.getByLabel('Charging · 82%', { exact: true })).toBeVisible()
  await bar.getByLabel('Charging · 82%').click()
  await expect(page.getByText('Charging · 82%')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.mouse.move(10, 100)
  await page.screenshot({ path: info.outputPath('status.png') })
  await page.evaluate(() => {
    window.dispatchEvent(new Event('unplug'))
  })
  await expect(
    bar.getByLabel('Not charging · 82%', { exact: true }),
  ).toBeVisible()
  await context.setOffline(true)
  await expect(bar.getByLabel('Offline')).toBeVisible()
  await context.setOffline(false)
  await expect(bar.getByLabel('Network connected')).toBeVisible()
  await page.setViewportSize({ width: 375, height: 720 })
  await expect(bar.getByLabel('Network connected')).toBeInViewport({ ratio: 1 })
})

test('Finder preserves category and layout when returning from a project', async ({
  page,
}, info) => {
  await page.goto('/desktop.html')
  await page.getByText('Explore →').click()
  const finder = page.locator('.finder')
  await expect(finder.getByText('Parkour Videos')).toBeVisible()
  await page.mouse.move(0, 0)
  await page.screenshot({ path: info.outputPath('finder.png') })
  await finder.getByRole('button', { name: 'Film', exact: true }).click()
  await expect(finder.getByText('Notion Kit')).toHaveCount(0)
  await finder.getByLabel('List view').click()
  await finder.getByText('Parkour Videos').click()
  await finder.getByLabel('Back to projects').click()
  await expect(finder.getByLabel('List view')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(finder.getByText('Notion Kit')).toHaveCount(0)
  await finder.getByRole('button', { name: 'All projects' }).click()
  await expect(finder.getByText('Notion Kit')).toBeVisible()
  await page.screenshot({ path: info.outputPath('finder-list.png') })
})

test('duplicating Projects keeps edits separate after reload', async ({
  page,
}) => {
  await page.goto('/table.html')
  const tabs = page.getByRole('tab', { name: 'Projects', exact: true })
  const original = page.getByRole('button', { name: 'Notion Kit', exact: true })
  const edited = page.getByRole('button', {
    name: 'My experiment',
    exact: true,
  })
  await tabs.first().click()
  await page.getByRole('menuitem', { name: 'Duplicate view' }).click()
  await expect(tabs).toHaveCount(2)
  await original.click()
  const title = page.getByRole('dialog').getByRole('textbox')
  await title.fill('My experiment')
  await title.press('Enter')
  await expect(edited).toBeVisible()
  await tabs.first().click()
  await expect(original).toBeDisabled()
  await page.reload()
  await expect(original).toBeDisabled()
  await tabs.nth(1).click()
  await expect(edited).toBeEnabled()
})

test('chording a number opens only unflagged neighbors once the count matches', async ({
  page,
}) => {
  await page.goto('/desktop.html')
  await page.getByTitle('Minesweeper').click()
  const cells = page.locator('.mines .wb-body>div button')
  await cells.first().evaluate((cell) => {
    const random = Math.random
    const bombs = [1, 20, 21, 22, 23, 24, 25, 26, 27, 28]
    Math.random = () => (bombs.shift()! + 0.5) / 81
    try {
      ;(cell as HTMLButtonElement).click()
    } finally {
      Math.random = random
    }
  })
  await expect(cells.first()).toHaveText('1')
  async function chord() {
    await cells.first().hover()
    await page.mouse.down({ button: 'left' })
    await page.mouse.down({ button: 'right' })
    await page.mouse.up({ button: 'right' })
    await page.mouse.up({ button: 'left' })
  }
  await chord()
  await expect(page.locator('.mines .revealed')).toHaveCount(1)
  await cells.nth(1).click({ button: 'right' })
  await chord()
  await expect(cells.nth(1)).toHaveText('🚩')
  for (const index of [9, 10])
    await expect(cells.nth(index)).toHaveClass('revealed')
})
