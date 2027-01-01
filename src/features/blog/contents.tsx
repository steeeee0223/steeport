import english from '#i18n/en/blog.json' with { type: 'json' }
import { useEffect, useRef, useState } from 'react'

import type { Outline } from '@/features/blog/types'

export function Contents({ toc, heading }: { toc: Outline; heading?: string }) {
  const indents = ['pl-5', 'pl-8', 'pl-11', 'pl-14', 'pl-16']

  const nav = useRef<HTMLElement>(null)
  const [wide, setWide] = useState(false)
  const [open, setOpen] = useState(true)
  const [active, setActive] = useState<string>()
  const [title, setTitle] = useState(english.onThisPage)
  useEffect(() => {
    setTitle(heading ?? english.onThisPage)
    const media = matchMedia('(min-width: 64rem)')
    function layout() {
      setWide(media.matches)
      setOpen(media.matches)
    }
    layout()
    media.addEventListener('change', layout)
    const targets = toc.map(({ id }) => document.getElementById(id)!)
    function update() {
      const bottom =
        scrollY > 0 &&
        scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      setActive(
        (bottom
          ? targets.at(-1)
          : targets.findLast((el) => el.getBoundingClientRect().top <= 120)
        )?.id,
      )
    }
    for (const event of ['scroll', 'resize', 'load'])
      window.addEventListener(event, update)
    update()
    return () => {
      media.removeEventListener('change', layout)
      for (const event of ['scroll', 'resize', 'load'])
        window.removeEventListener(event, update)
    }
  }, [toc, heading])
  useEffect(() => {
    const el = nav.current!
    const current = el.querySelector<HTMLElement>('[aria-current]')
    if (!current || !open) return
    const top = current.offsetTop - el.offsetTop
    if (
      top < el.scrollTop ||
      top + current.offsetHeight > el.scrollTop + el.clientHeight
    )
      el.scrollTop = top - el.clientHeight / 2
  }, [active, open])
  return (
    <details
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      className="group"
    >
      <summary
        tabIndex={wide ? -1 : 0}
        className="flex cursor-pointer items-center justify-between px-5 py-3 text-xs font-semibold tracking-wide text-slate-300 lg:pointer-events-none lg:px-6"
      >
        <span id="toc-title">{title}</span>
        <span
          aria-hidden="true"
          className="text-blue-300 group-open:rotate-180 lg:hidden"
        >
          ⌄
        </span>
      </summary>
      <nav
        ref={nav}
        aria-labelledby="toc-title"
        className="max-h-[45dvh] overflow-y-auto overscroll-contain pb-3 lg:max-h-[calc(100dvh-8rem)]"
      >
        {toc.map(({ id, label, level }) => (
          <a
            key={id}
            onClick={() => {
              if (!wide) setOpen(false)
            }}
            aria-current={active === id ? 'location' : undefined}
            href={'#' + id}
            className={`block border-l-2 border-transparent py-2 pr-4 text-xs leading-5 text-slate-400 hover:bg-white/5 hover:text-slate-100 aria-[current=location]:border-blue-400 aria-[current=location]:bg-blue-500/10 aria-[current=location]:text-blue-200 ${indents[level - 2]}`}
          >
            {label}
          </a>
        ))}
      </nav>
    </details>
  )
}
