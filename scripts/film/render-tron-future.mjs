import { chromium } from '@playwright/test'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { createServer } from 'vite'

const run = promisify(execFile)
const fps = 24
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, open: false },
})
const temp = await mkdtemp(join(tmpdir(), 'tron-future-'))
const score = join(temp, 'score.wav')
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await page.goto(
    new URL('map.html?film=opening', server.resolvedUrls.local[0]).href,
  )
  await page.getByText('播放', { exact: true }).waitFor({ timeout: 60000 })
  const slider = page.locator('input[type=range]')
  const duration = Number(await slider.getAttribute('max'))
  if (!(duration > 0)) throw new Error('Missing film duration')
  await page.locator('nav').evaluate((el) => {
    el.hidden = true
  })
  for (let i = 0; i < duration * fps; i++) {
    await slider.fill(String(i / fps), { force: true })
    // Let React commit the shot, then let MapLibre draw the new camera.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    await page.screenshot({ path: join(temp, i + '.jpg'), quality: 93 })
  }
  await run('python3', ['scripts/score_tron_future.py', score])
  await mkdir('.local', { recursive: true })
  await run(process.env.FFMPEG ?? 'ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-framerate',
    String(fps),
    '-i',
    join(temp, '%d.jpg'),
    '-i',
    score,
    '-c:v',
    'libx264',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-movflags',
    '+faststart',
    '.local/tron-future.mp4',
  ])
} finally {
  await Promise.all([
    browser?.close(),
    server.close(),
    rm(temp, { recursive: true, force: true }),
  ])
}
