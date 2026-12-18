import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFile, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createServer } from 'vite'

const fps = 24
const duration = 52.5
const directory = await mkdtemp(join(tmpdir(), 'making-notion-kit-'))
const score = join(directory, 'score.wav')
const movie = join(directory, 'making-notion-kit.mp4')

function run(command, args) {
  const process = spawn(command, args, {
    stdio: ['pipe', 'inherit', 'inherit'],
  })
  const done = once(process, 'close').then(([code]) => {
    if (code !== 0) throw new Error(command + ' failed with code ' + code)
  })
  return { input: process.stdin, done }
}

async function capturePlayground(browser) {
  const server = await createServer({
    server: { host: '127.0.0.1', port: 0, open: false },
  })
  const page = await browser.newPage({
    viewport: { width: 960, height: 550 },
    deviceScaleFactor: 2,
    locale: 'en-US',
    reducedMotion: 'reduce',
  })
  const stills = []
  async function capture() {
    await page.mouse.move(14, 14)
    await page.waitForTimeout(350)
    stills.push(
      (await page.screenshot({ animations: 'disabled' })).toString('base64'),
    )
  }
  try {
    await server.listen()
    await page.goto(new URL('table.html', server.resolvedUrls.local[0]).href)
    await page.getByText('Parkour Videos').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    await capture()
    await page.getByRole('button', { name: 'Sort', exact: true }).click()
    await capture()
    await page.getByText('Add sort', { exact: true }).click()
    await capture()
    await page.getByText('Name', { exact: true }).last().click()
    await capture()
    await page.keyboard.press('Escape')
    await capture()
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await capture()
    for (const letter of 'Kit') {
      await page.keyboard.type(letter)
      await capture()
    }
    await page.getByRole('button', { name: 'Clear input' }).click()
    await capture()
    return stills
  } finally {
    await page.close()
    await server.close()
  }
}

let browser
let keepPreviews = false
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const stills = await capturePlayground(browser)
  const page = await browser.newPage()
  await page.setContent('<canvas width="1280" height="720"></canvas>')
  await page.addScriptTag({ path: 'scripts/film/notion-kit.js' })
  await page.evaluate(async (frames) => {
    window.stills = await Promise.all(
      frames.map(async (data) => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + data
        await image.decode()
        return image
      }),
    )
  }, stills)
  const frame = async (seconds, quality = 0.96) =>
    Buffer.from(
      await page.evaluate(
        ([time, q]) => {
          window.draw(time)
          return document
            .querySelector('canvas')
            .toDataURL('image/jpeg', q)
            .split(',')[1]
        },
        [seconds, quality],
      ),
      'base64',
    )
  if (process.argv.length > 2) {
    for (const second of process.argv.slice(2).map(Number)) {
      if (!(second >= 0 && second < duration))
        throw new Error('Invalid preview time')
      await writeFile(join(directory, second + '.jpg'), await frame(second))
    }
    keepPreviews = true
    console.log(directory)
  } else {
    await run('python3', ['scripts/score_notion_kit.py', score]).done
    const encoder = run(process.env.FFMPEG ?? 'ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-i',
      '-',
      '-i',
      score,
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '21',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-c:a',
      'aac',
      '-b:a',
      '112k',
      movie,
    ])
    async function* frames() {
      for (let i = 0; i < duration * fps; i++) yield await frame(i / fps)
    }
    await Promise.all([pipeline(frames(), encoder.input), encoder.done])
    await copyFile(movie, 'public/films/making-notion-kit.mp4')
    await writeFile('public/films/making-notion-kit.jpg', await frame(3, 0.89))
  }
} finally {
  await Promise.all([
    browser?.close(),
    keepPreviews ? undefined : rm(directory, { recursive: true }),
  ])
}
