import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import 'winbox/dist/css/winbox.min.css'
import WinBox from 'winbox/src/js/winbox.js'

import { mountBrowser } from './browser'
import { SearchField } from './cupertino/search-field'
import './desktop.css'
import { Finder } from './finder'
import { mines } from './mines'
import { t } from './projects'
import { Shell, apps } from './shell'
import './shell.css'

const shell = createRoot(document.querySelector('#shell')!)
const windows = new Map<string, WinBox>()
function exit() {
  if (parent === window) location.assign('./')
  else parent.postMessage('leave-desktop', location.origin)
}
function renderShell() {
  const current = [...windows].find(([, box]) => box.focused && !box.min)
  const box = current?.[1]
  shell.render(
    <Shell
      running={[...windows.keys()]}
      active={current?.[0]}
      launch={!launch.hidden}
      open={(id) => (id === 'launch' ? showLaunchpad(true) : openApp(id))}
      exit={exit}
      close={() => box?.close()}
      minimize={() => box?.minimize()}
      zoom={() => (box?.max ? box.restore() : box?.maximize())}
    />,
  )
}
const launch = document.createElement('div')
launch.className = 'launch'
launch.hidden = true
document.body.append(launch)
const placeholder = t('Search', '搜尋')
const launcher = createRoot(launch)
flushSync(() =>
  launcher.render(
    <>
      <SearchField
        variant="glass"
        size="xl"
        className="w-60 max-w-[80vw]"
        placeholder={placeholder}
        aria-label={placeholder}
      />
      <div className="apps">
        {apps
          .filter((a) => a.id !== 'launch')
          .map(({ id, name, icon }) => (
            <button key={id} data-app={id}>
              <img
                className="tile"
                alt=""
                draggable={false}
                src={'./mac/' + icon + '.png'}
              />
              {name}
            </button>
          ))}
      </div>
      <output />
    </>,
  ),
)
const search = launch.querySelector('input')!
const grid = launch.querySelector<HTMLElement>('.apps')!
function filterApps() {
  const query = search.value.trim().toLowerCase()
  for (const icon of grid.querySelectorAll('button'))
    icon.hidden = !icon.textContent.toLowerCase().includes(query)
  launch.querySelector('output')!.textContent = grid.querySelector(
    'button:not([hidden])',
  )
    ? ''
    : t('No results', '找不到結果')
}
function showLaunchpad(open: boolean) {
  launch.hidden = !open
  for (const box of windows.values()) box.dom.inert = open
  renderShell()
  if (open) {
    search.value = ''
    filterApps()
    search.focus()
  } else
    document
      .querySelector<HTMLButtonElement>('button[data-app=launch]')!
      .focus()
}
search.oninput = filterApps
search.onkeydown = (e) => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault()
    grid.querySelector<HTMLButtonElement>('button:not([hidden])')?.click()
  }
}
launch.onclick = (e) => {
  if (e.target === launch || e.target === grid) showLaunchpad(false)
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !launch.hidden) {
    event.preventDefault()
    showLaunchpad(false)
    return
  }
  if (event.key === 'Escape' && !event.defaultPrevented && window !== parent) {
    event.preventDefault()
    exit()
  }
})
const contents: Record<string, string> = {
  welcome: `<article><small>STEVE YU   /   01</small><h1>${t('Hey, welcome to my little corner.', '嗨，歡迎來到我的小角落。')}</h1><p>${t('This is where I keep my projects, experiments and a game for coffee breaks. Make yourself at home.', '這裡有我做的專案、正在嘗試的點子，還有休息時玩的小遊戲。隨意看看吧。')}</p><footer><label><input type="checkbox" ${localStorage.getItem('mac.skip') ? 'checked' : ''}> ${t('Don’t show this again', '不再提示')}</label><button data-app="projects">${t('Explore →', '開始探索 →')}</button></footer></article>`,
  notes: `<article class="paper"><h1>${t('Ongoing projects', '進行中的計畫')}</h1><h3>Notion Kit</h3>${t('Rebuilding the database table view so I can use it in my own apps.', '重現資料庫的表格檢視，讓我能在自己的應用裡使用。')}<h3>Parkour Videos</h3>${t('On the café TV', '咖啡廳電視播放中')} — Tokyo 2026 / 0523<hr><button data-app="welcome">${t('Welcome note', '歡迎筆記')}</button></article>`,
  play: '<iframe title="Notion Kit" src="./table.html"></iframe>',
  tv: `<article class="tv"><small>STEVE TV  /  01</small><h1>Making Notion Kit</h1><p>${t('From individual components to a database table view.', '從一個個元件，到完整的資料庫表格。')}</p><strong>${t('In production', '製作中')}</strong></article>`,
}
const windowSizes: Record<string, { width: number; height: number }> = {
  browser: { width: 990, height: 666 },
  play: { width: 1140, height: 666 },
  welcome: { width: 516, height: 360 },
}
let showDocs: (() => void) | undefined
function openApp(id: string) {
  const app = apps.find((a) => a.id === id)
  if (!app) return
  const existing = windows.get(id)
  if (existing) {
    if (existing.min) {
      existing.show()
      existing.restore()
    }
    existing.focus()
    return
  }
  const bottom = 62
  const preferred = windowSizes[id] ?? { width: 680, height: 490 }
  const height = Math.min(innerHeight - 38 - bottom, preferred.height)
  let cleanup: (() => void) | undefined
  const box = new WinBox({
    root: document.querySelector('#windows')!,
    onfocus() {
      queueMicrotask(renderShell)
    },
    title: app.name,
    header: 29,
    html: contents[id] ?? '',
    class: ['no-full', id],
    width: Math.min(innerWidth - 12, preferred.width),
    height,
    top: 34,
    bottom,
    x: 'center',
    y: Math.max(36, (innerHeight - bottom + 34 - height) / 2),
    minwidth: 260,
    minheight: 150,
    onclose() {
      cleanup?.()
      windows.delete(id)
      queueMicrotask(renderShell)
    },
    onminimize() {
      this.hide()
      queueMicrotask(renderShell)
    },
  })
  windows.set(id, box)
  renderShell()

  if (id === 'projects') {
    const root = createRoot(box.body)
    root.render(<Finder />)
    cleanup = () => root.unmount()
  }
  if (id === 'browser') {
    showDocs = mountBrowser(box.body)
    cleanup = () => {
      showDocs = undefined
    }
  }
  if (id === 'mines') cleanup = mines(box.body)
  if (id === 'welcome')
    box.body.querySelector('input')!.onchange = function () {
      if (box.body.querySelector('input')!.checked)
        localStorage.setItem('mac.skip', '1')
      else localStorage.removeItem('mac.skip')
    }
}
document.addEventListener('click', (e) => {
  if (!(e.target instanceof Element)) return
  const button = e.target.closest('button')
  if (!button) return
  const id = button.dataset.app
  if (!id) return
  if (id === 'launch') {
    showLaunchpad(Boolean(launch.hidden))
    return
  }
  if (!launch.hidden) showLaunchpad(false)
  if (button.closest('.welcome')) windows.get('welcome')?.close()
  const existingDocs =
    id === 'browser' && button.closest('.projects') ? showDocs : undefined
  openApp(id)
  existingDocs?.()
})
openApp(localStorage.getItem('mac.skip') ? 'projects' : 'welcome')
