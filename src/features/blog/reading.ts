import { language } from '@/features/desktop/preferences'
import { blog } from '@/i18n/resources/blog'

const contents = document.querySelector<HTMLDetailsElement>('aside details')
if (contents instanceof HTMLDetailsElement) {
  const desktop = matchMedia('(min-width: 64rem)')
  const summary = contents.querySelector('summary')!
  contents.querySelector('#toc-title')!.textContent =
    blog[language.id].onThisPage
  const links = Array.from(
    contents.querySelectorAll<HTMLAnchorElement>('nav a'),
  )
  const targets = links.map((link) =>
    document.getElementById(decodeURIComponent(link.hash.slice(1)))!,
  )
  const nav = contents.querySelector('nav')!
  let current: HTMLAnchorElement | undefined
  function update() {
    const bottom =
      window.scrollY > 0 &&
      window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
    const index = bottom
      ? targets.length - 1
      : targets.findLastIndex(
          (target) => target.getBoundingClientRect().top <= 120,
        )
    const active = links[index]
    if (active === current) return
    current?.removeAttribute('aria-current')
    current = active
    if (!current) return
    current.setAttribute('aria-current', 'location')
    const top = current.offsetTop - nav.offsetTop
    if (
      top < nav.scrollTop ||
      top + current.offsetHeight > nav.scrollTop + nav.clientHeight
    )
      nav.scrollTop = top - nav.clientHeight / 2
  }
  function layout() {
    contents!.open = desktop.matches
    summary.tabIndex = desktop.matches ? -1 : 0
  }
  contents.parentElement!.classList.add('sticky')
  layout()
  desktop.addEventListener('change', layout)
  nav.addEventListener('click', (event) => {
    if (!desktop.matches && event.target instanceof HTMLAnchorElement)
      contents.open = false
  })
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  window.addEventListener('load', update)
  update()
}

if (document.querySelector('[data-model-viewer]'))
  void import('@/features/leo/cat-model')
