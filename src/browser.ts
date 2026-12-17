import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RotateCw,
  createElement,
} from 'lucide'
import githubIcon from 'simple-icons/icons/github.svg'
import linkedinIcon from 'simple-icons/icons/linkedin.svg'

import { t } from './projects'

export const github = 'https://github.com/steeeee0223'
const docs = {
  name: 'Notion Kit Docs',
  url: 'https://notion-ui.vercel.app/docs',
}
interface Site {
  name: string
  url: string
  icon?: string
  embed?: string
}
const sites: Site[] = [
  docs,
  {
    name: 'Notion',
    embed: 'https://steeeee.notion.site/ebd/24535e0f492c8051b5fff2467ec32a37',
    url: 'https://steeeee.notion.site/Shih-Wen-Yu-24535e0f492c8051b5fff2467ec32a37?source=copy_link',
  },
  { name: 'GitHub', url: github, icon: githubIcon },
  {
    name: 'LinkedIn',
    icon: linkedinIcon,
    url: 'https://www.linkedin.com/in/shih-wen-yu-2b0ab1134/',
  },
]

export function mountBrowser(root: HTMLElement) {
  root.innerHTML = `<aside><button></button><button></button>
  <div class="address"><input role="combobox" aria-autocomplete="list" aria-controls="sites" aria-label="${t('Address', '網址')}" autocomplete="off" spellcheck="false"><div id="sites" role="listbox" hidden></div></div>
  <button></button><a target="_blank" rel="noopener noreferrer"></a></aside><div class="page"></div>`
  const input = root.querySelector('input')!
  const list = root.querySelector<HTMLElement>('#sites')!
  const page = root.querySelector<HTMLElement>('.page')!
  const external = root.querySelector('a')!
  const [back, forward, reload] = root.querySelectorAll('button')
  const labels = [
    t('Back', '上一頁'),
    t('Forward', '下一頁'),
    t('Reload', '重新整理'),
    t('Open in new tab', '在新分頁開啟'),
  ]
  ;[back!, forward!, reload!, external].forEach((el, i) => {
    el.ariaLabel = el.title = labels[i]!
    el.append(
      createElement([ChevronLeft, ChevronRight, RotateCw, ExternalLink][i]!),
    )
  })
  const history: Site[] = [docs]
  let index = 0
  let matches = sites
  let active = -1
  const current = () => history[index]!
  function close() {
    input.value = current().url
    input.ariaExpanded = 'false'
    input.removeAttribute('aria-activedescendant')
    list.hidden = true
  }
  function render() {
    close()
    back!.disabled = index === 0
    forward!.disabled = index === history.length - 1
    const site = current()
    external.href = site.url
    if (!site.icon) {
      const frame = document.createElement('iframe')
      frame.title = site.name
      frame.src = site.embed ?? site.url
      page.replaceChildren(frame)
    } else {
      const link = external.cloneNode(false) as HTMLAnchorElement
      const icon = new Image()
      icon.src = site.icon
      icon.alt = ''
      link.append(icon, site.name + ' ↗')
      link.ariaLabel = site.name
      page.replaceChildren(link)
    }
  }
  function visit(site: Site) {
    if (site !== current()) history.splice(++index, Infinity, site)
    render()
    input.blur()
    if (site.icon) external.click()
  }
  back!.onclick = () => {
    index--
    render()
  }
  forward!.onclick = () => {
    index++
    render()
  }
  reload!.onclick = () => visit(current())
  function suggest(query = '') {
    matches = sites.filter((s) =>
      (s.name + ' ' + s.url).toLowerCase().includes(query.trim().toLowerCase()),
    )
    active = -1
    input.removeAttribute('aria-activedescendant')
    list.replaceChildren(
      ...matches.map((site) => {
        const option = document.createElement('button')
        option.role = 'option'
        option.tabIndex = -1
        option.id = 'site-' + sites.indexOf(site)
        option.textContent =
          site.name + (site.icon ? ' ↗' : '') + '   ' + site.url
        option.onmousedown = (e) => e.preventDefault()
        option.onclick = () => visit(site)
        return option
      }),
    )
    if (!matches.length)
      list.textContent = t('No matching bookmarks', '找不到符合的書籤')
    input.ariaExpanded = 'true'
    list.hidden = false
  }
  input.onfocus = () => {
    input.select()
    suggest()
  }
  input.onclick = () => {
    if (list.hidden) suggest()
  }
  input.oninput = () => suggest(input.value)
  input.onblur = close
  input.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Escape') {
      e.stopPropagation()
      input.blur()
    } else if (e.key === 'Enter') {
      const site = matches[Math.max(0, active)]
      if (site) visit(site)
    } else if (['ArrowDown', 'ArrowUp'].includes(e.key) && matches.length) {
      e.preventDefault()
      active =
        (active +
          (e.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) +
          matches.length) %
        matches.length
      Array.from(list.children).forEach(
        (el, i) => (el.ariaSelected = String(i === active)),
      )
      const option = list.children[active]!
      input.setAttribute('aria-activedescendant', option.id)
      option.scrollIntoView({ block: 'nearest' })
    }
  }
  render()
  return () => visit(docs)
}
