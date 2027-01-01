import { useEffect, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'

import { Home } from '@/features/blog/home'
import type { Catalog } from '@/features/blog/types'
import { language, strings } from '@/features/desktop/preferences'
import { blog } from '@/i18n/resources/blog'
import { desktop as translations } from '@/i18n/resources/desktop'

const catalog = JSON.parse(
  document.getElementById('catalog')!.textContent,
) as Catalog
function App() {
  const [localized, setLocalized] = useState(false)
  useEffect(() => {
    if (language.id !== 'en') setLocalized(true)
    desktop.addEventListener('change', mountGlobe)
    mountGlobe()
    return () => {
      desktop.removeEventListener('change', mountGlobe)
      earth?.dispose()
      earth = undefined
    }
  }, [])
  const { projects, travel } = localized ? strings : translations.en
  return (
    <Home
      catalog={catalog}
      labels={{ ...blog[localized ? language.id : 'en'], projects, travel }}
      visit={select}
    />
  )
}
function mountGlobe() {
  void mount()
}
const desktop = matchMedia('(min-width: 48rem)')
const panel = document.querySelector('aside')!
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
hydrateRoot(document.getElementById('root')!, <App />)
