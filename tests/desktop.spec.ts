import { expect, test } from '@playwright/test'

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

test('desktop apps', async ({ page }, info) => {
  await page.goto('/desktop.html')
  await page.screenshot({ path: info.outputPath('welcome.png') })
  await page.getByText('Explore →').click({ timeout: 5000 })
  await page.getByText('Parkour Videos').click()
  await expect(page.locator('video')).toHaveCount(0)
  await page.getByRole('button', { name: /Tokyo 2026/ }).click()
  await expect(page.locator('.tv video')).toHaveAttribute(
    'src',
    './films/tokyo-2026.mp4',
  )
  await page.locator('.tv .wb-min').click()
  await expect(page.locator('.tv video')).toHaveJSProperty('paused', true)
  await page.getByLabel('List view').click()
  await page.getByRole('button', { name: /0523/ }).click()
  await expect(page.locator('.tv video')).toHaveAttribute(
    'src',
    './films/film-0523.mp4',
  )
  await page.locator('.tv .wb-close').click()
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
  await page.getByRole('menubar').getByLabel('語言').tap()
  await page.getByRole('menuitemradio', { name: 'English' }).tap()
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
  await expect(targets).toHaveCount(11)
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
  await expect(finder.getByText('Notion Kit', { exact: true })).toHaveCount(0)
  await finder.getByLabel('List view').click()
  await finder.getByText('Parkour Videos').click()
  await finder.getByLabel('Back to projects').click()
  await expect(finder.getByLabel('List view')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(finder.getByText('Notion Kit', { exact: true })).toHaveCount(0)
  await finder.getByRole('button', { name: 'All projects' }).click()
  await expect(finder.getByText('Notion Kit', { exact: true })).toBeVisible()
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
    await expect(cells.nth(index)).toContainClass('revealed')
})

test('System Settings applies wallpaper immediately and shares the menu language preference', async ({
  page,
}, info) => {
  await page.goto('/desktop.html')
  const desktop = page.locator('[data-wallpaper]')
  await expect(desktop).toHaveCSS('background-image', /coffee\.svg/)
  await page.locator('.welcome .wb-close').click()
  await page.screenshot({ path: info.outputPath('coffee.png') })
  await page.getByTitle('System Settings').click()
  const settings = page.locator('.settings')
  await expect(
    settings.getByRole('button', { name: 'Coffee Break' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await settings.getByRole('button', { name: 'Lazy Leo' }).click()
  await expect(desktop).toHaveCSS('background-image', /leo\.svg/)
  await page.mouse.move(0, 0)
  await page.screenshot({ path: info.outputPath('settings.png') })
  await settings.locator('.wb-close').click()
  await page.screenshot({ path: info.outputPath('leo.png') })
  await page.getByTitle('Launchpad').click()
  await page
    .locator('.launch')
    .getByRole('button', { name: 'System Settings' })
    .click()
  await settings.getByRole('button', { name: 'Language' }).click()
  const startup = '**/src/features/desktop/main.tsx*'
  const ready = deferred()
  await page.route(
    startup,
    async (route) => {
      await ready.promise
      await route.continue()
    },
    { times: 1 },
  )
  await settings
    .getByRole('button', { name: '繁體中文' })
    .click({ noWaitAfter: true })
  try {
    const status = page.getByRole('status')
    await expect(status).toHaveText('正在重新啟動 MacBook…')
    await expect(status.locator('#boot-progress')).toBeVisible()
    await expect(status.locator('#boot-message')).toBeVisible()
    await page.screenshot({ path: info.outputPath('restart-zh.png') })
  } finally {
    ready.resolve()
  }
  await expect(page.getByText('開始探索 →')).toBeVisible()
  await expect(desktop).toHaveCSS('background-image', /leo\.svg/)
  await page.getByRole('menubar').getByLabel('語言').click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(page.getByText('Explore →')).toBeVisible()
  await page.getByTitle('System Settings').click()
  await expect(
    settings.getByRole('button', { name: 'Lazy Leo' }),
  ).toHaveAttribute('aria-pressed', 'true')
})

test('Korean and German share the desktop language across settings, menu and apps', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    locale: 'ko-KR',
    viewport: { width: 375, height: 720 },
    hasTouch: true,
  })
  try {
    await page.goto('/desktop.html')
    const html = page.locator('html')
    const settings = page.locator('.settings')
    const menu = page.getByRole('menubar')
    await expect(html).toHaveAttribute('lang', 'ko')
    await page.getByTitle('시스템 설정').tap()
    const search = settings.getByRole('searchbox')
    await search.fill('Deutsch')
    await search.press('Enter')
    const korean = settings.getByRole('button', { name: '한국어' })
    await expect(korean).toHaveAttribute('aria-pressed', 'true')
    await korean.tap()
    await expect(settings).toBeVisible()
    await settings.getByRole('button', { name: 'Deutsch' }).tap()
    await expect(html).toHaveAttribute('lang', 'de')
    await page.reload()
    await page.getByTitle('Systemeinstellungen').tap()
    await settings.getByRole('button', { name: 'Sprache' }).tap()
    await expect(
      settings.getByRole('button', { name: 'Deutsch' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(menu.getByLabel('Sprache')).toBeInViewport()
    await page.screenshot({ path: info.outputPath('de-mobile.png') })
    await menu.getByLabel('Sprache').tap()
    await expect(page.getByRole('menuitemradio', { checked: true })).toHaveText(
      'Deutsch',
    )
    await page.getByRole('menuitemradio', { name: '한국어' }).tap()
    await expect(html).toHaveAttribute('lang', 'ko')
    await page.getByText('둘러보기 →').tap()
    await page.getByText('Steeport', { exact: true }).tap()
    await page.getByText('평면도', { exact: true }).tap()
    await expect(page.getByRole('dialog')).toContainText('카페 가구 배치')
  } finally {
    await page.close()
  }
})

test('German browser locale and Korean preference apply to the Playground frame', async ({
  browser,
}) => {
  const page = await browser.newPage({ locale: 'de-AT' })
  try {
    await page.goto('/desktop.html')
    await page.getByTitle('Systemeinstellungen').click()
    const settings = page.locator('.settings')
    await settings.getByRole('searchbox').fill('한국어')
    await settings.getByRole('button', { name: 'Sprache' }).click()
    await settings.getByRole('button', { name: '한국어' }).click()
    await page.getByTitle('실험실').click()
    const frame = page.frameLocator('iframe')
    await expect(frame.locator('html')).toHaveAttribute('lang', 'ko')
    await expect(
      frame.getByRole('heading', { name: 'Notion Kit 실험실' }),
    ).toBeVisible()
    await expect(frame.getByText('진행 중').first()).toBeVisible()
  } finally {
    await page.close()
  }
})

test('Steeport gallery opens each original image and matching journal chapter', async ({
  page,
  browser,
}, info) => {
  await page.goto('/desktop.html')
  await page.getByText('Explore →').click()
  const finder = page.locator('.finder')
  await finder.getByRole('button', { name: 'Development' }).click()
  await finder.getByText('Steeport', { exact: true }).click()
  const photos = finder.locator('.finder-files button')
  await expect(photos).toHaveCount(7)
  await page.mouse.move(0, 0)
  await expect
    .poll(() =>
      photos.evaluateAll((items) =>
        items.every((item) => item.querySelector('img')!.naturalWidth > 0),
      ),
    )
    .toBe(true)
  await page.screenshot({ path: info.outputPath('gallery.png') })
  await finder.getByLabel('List view').click()
  const journal = await browser.newPage({ javaScriptEnabled: false })
  try {
    for (const photo of await photos.all()) {
      await photo.press('Enter')
      const dialog = page.getByRole('dialog')
      const link = dialog.getByRole('link', { name: /Read journal entry/ })
      const href = await link.evaluate((el: HTMLAnchorElement) => el.href)
      await journal.goto(href)
      const section = journal.locator('section:target')
      await expect(section).toBeInViewport()
      await expect(section.locator('time')).toHaveText(
        (await photo.locator('.file-info span').innerText()).replaceAll(
          '-',
          '.',
        ),
      )
      await expect(dialog.getByRole('img')).toHaveAttribute(
        'src',
        (await section.locator('img').getAttribute('src'))!,
      )
      await expect
        .poll(() =>
          dialog
            .locator('img')
            .evaluate((img: HTMLImageElement) => img.naturalWidth),
        )
        .toBeGreaterThan(0)
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(photo).toBeFocused()
    }
  } finally {
    await journal.close()
  }
  await finder.getByLabel('Back to projects').click()
  await expect(finder.getByLabel('List view')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('mobile settings and gallery support touch and Chinese captions', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 375, height: 720 },
    locale: 'zh-TW',
    reducedMotion: 'reduce',
  })
  try {
    await page.goto('/desktop.html')
    await page.getByTitle('系統設定').tap()
    await page.getByRole('button', { name: '雷歐午睡中' }).tap()
    await page.screenshot({ path: info.outputPath('mobile-settings.png') })
    await page.locator('.settings .wb-close').tap()
    await page.getByText('開始探索 →').tap()
    await page.getByText('Steeport', { exact: true }).tap()
    await page.getByText('雷歐搬進咖啡廳').tap()
    const dialog = page.getByRole('dialog')
    await expect(
      dialog.getByText('雷歐從墊子上起身前會伸一次懶腰。'),
    ).toBeVisible()
    await expect(dialog.getByRole('link')).toHaveAttribute(
      'href',
      '/books/steeport-devlog/#11-leo',
    )
    await page.screenshot({ path: info.outputPath('mobile-leo.png') })
    await page.getByLabel('關閉預覽').tap()
    await expect(dialog).toBeHidden()
  } finally {
    await page.close()
  }
})

test('embedded browser pages show delayed skeletons and recover from slow loads', async ({
  page,
}, info) => {
  await page.clock.install()
  const pending = deferred()
  await page.route('https://notion-ui.vercel.app/**', async (route) => {
    await pending.promise
    await route.fulfill({ body: 'Docs', contentType: 'text/html' })
  })
  const notion = deferred()
  await page.route('https://steeeee.notion.site/**', async (route) => {
    await notion.promise
    await route.fulfill({ body: 'Notion', contentType: 'text/html' })
  })
  await page.goto('/desktop.html')
  await page.getByTitle('Browser').click()
  const skeleton = page.locator('.browser-skeleton')
  await expect(skeleton).toBeVisible()
  await page.screenshot({ path: info.outputPath('skeleton.png') })
  await page.getByRole('combobox').click()
  await page.getByRole('option', { name: /^Notion https/ }).click()
  pending.resolve()
  await expect(
    page.getByRole('status', { name: 'Loading Notion', exact: true }),
  ).toBeVisible()
  await page.setViewportSize({ width: 760, height: 510 })
  await page.clock.fastForward(13000)
  const slow = page.locator('.browser-slow')
  await expect(slow.getByRole('link')).toHaveAttribute(
    'href',
    /notion.site\/Shih-Wen/,
  )
  await slow.getByRole('button').click()
  await expect(skeleton).toBeVisible()
  notion.resolve()
  await expect(page.locator('.browser-loading')).toHaveCount(0)
  await expect(
    page.frameLocator('.browser iframe').getByText('Notion'),
  ).toBeVisible()
  await page.getByTitle('Back', { exact: true }).click()
  await expect(
    page.frameLocator('.browser iframe').getByText('Docs'),
  ).toBeVisible()
  await expect(skeleton).toHaveCount(0)
})

test('settings search and pane selection preserve the selected pane after minimizing', async ({
  page,
}, info) => {
  await page.goto('/desktop.html')
  await page.getByTitle('System Settings').click()
  const app = page.locator('.settings')
  const search = app.getByRole('searchbox')
  await search.fill('English')
  await expect(app.getByRole('button', { name: 'Wallpaper' })).toHaveCount(0)
  await search.press('Enter')
  await expect(search).toHaveValue('')
  await expect(app.getByRole('button', { name: 'English' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.screenshot({ path: info.outputPath('language.png') })
  await expect(
    app.getByRole('button', { name: 'Back', exact: true }),
  ).toHaveCount(0)
  await app.getByRole('button', { name: 'Wallpaper', exact: true }).click()
  await expect(app.getByRole('button', { name: 'Coffee Break' })).toBeVisible()
  await app.getByRole('button', { name: 'Language', exact: true }).click()
  await expect(
    app.getByRole('heading', { name: 'Language', exact: true }),
  ).toBeVisible()
  await search.fill('unknown')
  await expect(app.getByText('No results')).toBeVisible()
  await search.press('Escape')
  await expect(app.getByRole('button', { name: 'Wallpaper' })).toBeVisible()
  await app.locator('.wb-min').click()
  await page
    .getByRole('toolbar', { name: 'Dock' })
    .getByTitle('System Settings')
    .click()
  await expect(
    app.getByRole('heading', { name: 'Language', exact: true }),
  ).toBeVisible()
})

test('Launchpad restores keyboard focus and Finder reuses the open browser for Docs', async ({
  page,
}) => {
  await page.route('https://notion-ui.vercel.app/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'Kit docs' }),
  )
  await page.route('https://steeeee.notion.site/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'Profile' }),
  )
  await page.goto('/desktop.html')
  const launch = page.getByTitle('Launchpad')
  await launch.click()
  await page.getByRole('searchbox').press('Escape')
  await expect(launch).toBeFocused()
  await page.getByText('Explore →').click()
  await page.getByText('Notion Kit', { exact: true }).click()
  const docs = page.getByRole('button', { name: 'Docs', exact: true })
  await docs.click()
  const address = page.getByRole('combobox')
  await address.fill('steeeee.notion.site')
  await address.press('Enter')
  const frame = page.frameLocator('.browser iframe')
  await expect(frame.getByText('Profile')).toBeVisible()
  await page.getByTitle('Projects', { exact: true }).click()
  await docs.click()
  await expect(page.locator('.browser iframe')).toHaveCount(1)
  await expect(frame.getByText('Kit docs')).toBeVisible()
  await page.getByTitle('Back', { exact: true }).click()
  await expect(frame.getByText('Profile')).toBeVisible()
})

test('narrow Settings stays draggable across desktop edges and viewport changes', async ({
  page,
}) => {
  await page.clock.install()
  await page.setViewportSize({ width: 480, height: 640 })
  await page.goto('/desktop.html')
  await page.getByTitle('System Settings').click()
  const app = page.locator('.settings')
  const search = app.getByRole('searchbox')
  await search.fill('English')
  for (const control of [
    page.getByRole('menubar'),
    page.getByRole('toolbar', { name: 'Dock' }),
    app.locator('.wb-header'),
  ]) {
    await expect(control).toHaveCSS('user-select', 'none')
  }
  const header = (await app.locator('.wb-header').boundingBox())!
  await page.mouse.move(header.x + 90, header.y + 14)
  await page.mouse.down()
  await page.mouse.move(20, 150, { steps: 6 })
  expect((await app.boundingBox())!.x).toBeLessThan(0)
  await page.mouse.move(479, 180, { steps: 6 })
  await page.mouse.up()
  const moved = (await app.boundingBox())!
  expect(moved.x + moved.width).toBeGreaterThan(480)
  expect(moved.y).toBeGreaterThan(header.y)
  // WinBox treats two title-bar presses within 300 ms as a double-click.
  await page.clock.fastForward(301)
  await page.mouse.move(470, moved.y + 14)
  await page.mouse.down()
  await page.mouse.move(116, 48, { steps: 6 })
  await page.mouse.up()
  const recovered = (await app.boundingBox())!
  expect(recovered.x).toBeGreaterThanOrEqual(0)
  expect(recovered.x + recovered.width).toBeLessThanOrEqual(480)
  await page.setViewportSize({ width: 1024, height: 800 })
  await expect(app).toHaveCSS('width', '740px')
  await app.locator('.wb-max').click()
  await page.setViewportSize({ width: 400, height: 580 })
  await expect(app).toHaveCSS('width', '400px')
  await expect(app).toHaveCSS('height', '488px')
  await app.locator('.wb-max').click()
  await expect(app).toHaveCSS('width', '388px')
  await app.locator('.wb-min').click()
  await page.setViewportSize({ width: 940, height: 750 })
  await page.getByRole('button', { name: 'System Settings' }).click()
  await expect(app).toHaveCSS('width', '740px')
  await expect(search).toHaveValue('English')
})

test('Settings restores a manually resized window after a smaller viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.goto('/desktop.html')
  await page.getByTitle('System Settings').click()
  const app = page.locator('.settings')
  const initial = (await app.boundingBox())!
  const x = initial.x + initial.width - 7
  const y = initial.y + initial.height - 7
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 140, y - 80, { steps: 6 })
  await page.mouse.up()
  const custom = (await app.boundingBox())!
  expect(custom.width).toBeLessThan(initial.width)
  expect(custom.height).toBeLessThan(initial.height)
  await page.setViewportSize({ width: 420, height: 440 })
  await expect(app).toHaveCSS('width', '408px')
  await expect(app).toHaveCSS('height', '340px')
  await page.setViewportSize({ width: 1024, height: 800 })
  await expect(app).toHaveCSS('width', `${custom.width}px`)
  await expect(app).toHaveCSS('height', `${custom.height}px`)
})
