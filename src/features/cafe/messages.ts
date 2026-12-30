import { cafe } from '@/i18n/resources/cafe'
import { type Language, languages } from '@/shared/language'

export let cafeLanguage: Language = languages[0]

export function setCafeLanguage(next: Language) {
  cafeLanguage = next
  document.documentElement.lang = next.lang
}

export function t(source: string, ...args: (string | number)[]) {
  const translations: Record<string, string> = cafe[cafeLanguage.id]
  const value = Object.hasOwn(translations, source)
    ? (translations[source] ?? source)
    : source
  if (!args.length) return value
  let index = 0
  return value.replaceAll('{}', () => String(args[index++]))
}

// Action buttons render their own labels alongside the live keyboard shortcuts.
export function bindCafeLabels() {
  const updates: (() => void)[] = []
  const readerControls = document.querySelectorAll<HTMLElement>(
    '#close-book, .reader-nav, #share-book',
  )
  for (const element of document.querySelectorAll(
    'head title, #blog-tip, .heading .eyebrow, #title, .room-card, .room-card *, #controls-dialog *, #reader *, #workshop-keypad *',
  )) {
    for (const attribute of ['aria-label', 'title', 'alt']) {
      const value = element.getAttribute(attribute)
      if (!value) continue
      const label = value.replace(/ \([,.]\)$/, '')
      if (Object.hasOwn(cafe.en, label))
        updates.push(() =>
          element.setAttribute(attribute, t(label) + value.slice(label.length)),
        )
    }
    if (element.closest('#actions')) continue
    for (const node of element.childNodes) {
      if (!(node instanceof Text)) continue
      const source = node.data.trim()
      if (Object.hasOwn(cafe.en, source))
        updates.push(() => {
          node.data = t(source)
        })
    }
  }
  return () => {
    for (const update of updates) update()
    for (const control of readerControls) control.lang = cafeLanguage.lang
  }
}

export function write(element: HTMLElement, value: string) {
  if (element.textContent !== value) element.textContent = value
}

export function writeLabel(element: HTMLElement, source: string) {
  write(element, t(source))
}
