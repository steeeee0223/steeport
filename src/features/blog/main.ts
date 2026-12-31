import { language, strings } from '@/features/desktop/preferences'
import { blog } from '@/i18n/resources/blog'

const { categories, all, searchLabel, noResults, previousVideos, nextVideos } =
  blog[language.id]
const labels = new Map(
  Object.entries({
    ...categories,
    Projects: strings.projects,
    Travel: strings.travel,
  }),
)
for (const heading of document.querySelectorAll<HTMLElement>(
  '[data-category]',
)) {
  const name = heading.dataset.category!
  heading.textContent = labels.get(name) ?? name
}
const desktop = matchMedia('(min-width: 48rem)')
const panel = document.querySelector('aside')!
const links = document.querySelectorAll<HTMLAnchorElement>('a[data-city]')
const search = document.querySelector<HTMLInputElement>('#search input')!
const filters = document.querySelector<HTMLElement>('#filters')!
const empty = document.querySelector<HTMLElement>('#empty')!
const sections = document.querySelectorAll<HTMLElement>('main section')
const lists = document.querySelectorAll<HTMLElement>('[data-list]')
const index = document.querySelector<HTMLElement>('#index')!
for (const row of document.querySelectorAll<HTMLElement>('[data-carousel]')) {
  const controls = row.closest('section')!.querySelector('[data-controls]')!
  function addButton(label: string, arrow: string, direction: number) {
    const button = document.createElement('button')
    button.className =
      'size-9 cursor-pointer rounded border border-white/10 text-lg hover:bg-white/10 disabled:cursor-default disabled:opacity-30'
    button.setAttribute('aria-label', label)
    button.textContent = arrow
    button.onclick = () => row.scrollBy({ left: direction * row.clientWidth })
    controls.append(button)
    return button
  }
  const previous = addButton(previousVideos, '←', -1)
  const next = addButton(nextVideos, '→', 1)
  function update() {
    const { scrollLeft, clientWidth, scrollWidth } = row
    const atStart = scrollLeft <= 1
    const atEnd = scrollLeft + clientWidth >= scrollWidth - 1
    if (previous.disabled !== atStart) previous.disabled = atStart
    if (next.disabled !== atEnd) next.disabled = atEnd
  }
  row.addEventListener('scroll', update)
  const observer = new ResizeObserver(update)
  observer.observe(row)
  for (const card of row.children) observer.observe(card)
  update()
}

let category = ''
function filter() {
  const query = search.value.trim().toLowerCase()
  for (const link of links) {
    link.hidden = ![
      link.textContent,
      link.dataset.city,
      link.closest('section')?.querySelector('h2 [data-category]')?.textContent,
    ]
      .join(' ')
      .toLowerCase()
      .includes(query)
  }
  for (const section of sections) {
    const count = section.querySelector('[data-count]')
    if (count)
      count.textContent = String(
        section.querySelectorAll('a:not([hidden])').length,
      )
    section.hidden =
      (!!category &&
        !!section.dataset.list &&
        section.dataset.list !== category) ||
      !section.querySelector('a:not([hidden])')
  }
  for (const button of filters.querySelectorAll('button'))
    button.setAttribute('aria-pressed', String(category === button.value))
  index.hidden = ![...lists].some((section) =>
    section.querySelector('a:not([hidden])'),
  )
  empty.hidden = [...sections].some((section) => !section.hidden)
}
for (const key of [
  '',
  ...Array.from(lists, (section) => section.dataset.list!),
]) {
  const button = document.createElement('button')
  button.value = key
  button.textContent = key ? (labels.get(key) ?? key) : all
  button.className =
    'cursor-pointer border-l-2 border-transparent px-3 py-1.5 text-left text-xs text-slate-400 hover:text-slate-100 aria-pressed:border-blue-400 aria-pressed:bg-blue-500/15 aria-pressed:text-blue-300'
  button.addEventListener('click', () => {
    category = key
    filter()
  })
  filters.append(button)
}
filters.hidden = false
empty.textContent = noResults
search.placeholder = searchLabel
search.setAttribute('aria-label', searchLabel)
search.closest('label')!.hidden = false
search.addEventListener('input', () => {
  category = ''
  filter()
})
document.addEventListener('keydown', (event) => {
  if (
    event.key === '/' &&
    document.activeElement !== search &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey
  ) {
    event.preventDefault()
    search.focus()
  }
})
filter()
let target: HTMLElement = panel
let earth: ReturnType<typeof import('@/features/blog/globe').globe> | undefined
const caption = document.querySelector('#city')!
function select(link: HTMLElement, initial = false) {
  target = link
  if (!earth) return
  earth.visit(link, initial)
  caption.textContent = link.dataset.city!
  const lat = Number(link.dataset.lat),
    lng = Number(link.dataset.lng)
  document.querySelector('#coordinates')!.textContent =
    `${Math.abs(lat).toFixed(4)}° ${lat < 0 ? 'S' : 'N'}   ${Math.abs(lng).toFixed(4)}° ${lng < 0 ? 'W' : 'E'}`
}
for (const link of links) {
  link.addEventListener('pointerenter', () => select(link))
  link.addEventListener('focus', () => select(link))
}
async function mount() {
  if (!desktop.matches) {
    earth?.dispose()
    earth = undefined
    panel.hidden = true
    return
  }
  try {
    const { globe } = await import('@/features/blog/globe')
    if (!desktop.matches || earth) return
    panel.hidden = false
    earth = globe(document.querySelector('#earth')!)
    if (target !== panel) earth.visit(panel, true)
    select(target, target === panel)
  } catch {
    panel.hidden = true
  }
}
desktop.addEventListener('change', () => void mount())
void mount()
