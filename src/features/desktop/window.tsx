import {
  type ReactNode,
  type RefObject,
  Suspense,
  useEffectEvent,
  useLayoutEffect,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import WinBox, { type WinBoxBounds } from 'winbox/src/js/winbox.js'

import { strings } from '@/features/desktop/preferences'
import { type WindowId, apps } from '@/features/desktop/registry'

const sizes: Partial<Record<WindowId, [number, number]>> = {
  browser: [990, 666],
  calendar: [760, 452],
  maps: [800, 480],
  monitor: [1000, 620],
  play: [1140, 666],
  settings: [740, 562],
  welcome: [516, 360],
  tv: [720, 544],
}
const headerHeight = 29
const minVisibleTitleBarWidth = 120
const menuHeight = 30
const dockHeight = 62

export type Windows = Map<WindowId, WinBox>

interface Props {
  id: WindowId
  tabletHidden: boolean
  windows: RefObject<Windows>
  host: RefObject<HTMLDivElement | null>
  focus: (id?: WindowId) => void
  close: () => void
  children: ReactNode
}

export function AppWindow({
  id,
  tabletHidden,
  windows,
  host,
  focus,
  close,
  children,
}: Props) {
  const app = apps.find((a) => a.id === id)
  const [body, setBody] = useState<HTMLElement>()
  const onFocus = useEffectEvent(focus)
  const onClose = useEffectEvent(close)
  useLayoutEffect(() => {
    if (!app || !host.current) return
    const [defaultWidth, defaultHeight] = sizes[id] ?? [680, 490]
    let preferredWidth = defaultWidth
    let preferredHeight: number | undefined
    function size(): WinBoxBounds {
      const stacked = (id === 'calendar' || id === 'maps') && innerWidth < 632
      const maxheight = Math.max(
        headerHeight,
        innerHeight - menuHeight - dockHeight,
      )
      const minwidth = Math.min(260, innerWidth)
      const minheight = Math.min(150, maxheight)
      return {
        minwidth,
        minheight,
        maxwidth: innerWidth,
        maxheight,
        width: Math.max(minwidth, Math.min(innerWidth - 12, preferredWidth)),
        height: Math.max(
          minheight,
          Math.min(
            maxheight - 8,
            preferredHeight ?? (stacked ? 680 : defaultHeight),
          ),
        ),
      }
    }
    let bounds = size()
    const registry = windows.current
    const box = new WinBox({
      root: host.current,
      title: app.name,
      header: headerHeight,
      class: ['no-full', id],
      ...bounds,
      top: menuHeight,
      bottom: dockHeight,
      x: 'center',
      y: menuHeight + (bounds.maxheight - bounds.height) / 2,
      overflow: true,
      onmove(x, y) {
        const maxWindowX = Math.max(
          0,
          bounds.maxwidth - minVisibleTitleBarWidth,
        )
        if (!this.min && x > maxWindowX) this.move(maxWindowX, y)
      },
      onfocus() {
        onFocus(id)
      },
      // Opening a menu blurs WinBox but its commands still target this app.
      onminimize() {
        box.body.querySelector('video')?.pause()
        box.hide()
        if (![...registry.values()].some((other) => other.focused)) onFocus()
      },
      onclose(force) {
        if (force) return false
        onClose()
        return true
      },
    })
    function fitViewport() {
      if (box.width !== bounds.width) preferredWidth = box.width
      if (box.height !== bounds.height) preferredHeight = box.height
      const previous = bounds
      bounds = size()
      const { width, height, maxwidth, maxheight } = bounds
      const x =
        box.x +
        Math.round((maxwidth - width) / 2) -
        Math.round((previous.maxwidth - box.width) / 2)
      const y =
        box.y +
        Math.round((maxheight - height) / 2) -
        Math.round((previous.maxheight - box.height) / 2)
      // WinBox stores the restore rectangle separately from the maximized DOM.
      Object.assign(box, bounds, {
        x: Math.max(0, Math.min(x, maxwidth - width)),
        y: Math.max(menuHeight, Math.min(y, menuHeight + maxheight - height)),
      })
      if (box.min) return
      if (box.max) box.resize(maxwidth, maxheight, true)
      else box.resize().move()
    }
    window.addEventListener('resize', fitViewport)
    registry.set(id, box)
    setBody(box.body)
    return () => {
      window.removeEventListener('resize', fitViewport)
      registry.delete(id)
      box.close(true)
    }
  }, [app, id, host, windows])

  useLayoutEffect(() => {
    const box = windows.current.get(id)
    if (box) box.dom.inert = tabletHidden
  }, [id, windows, tabletHidden])

  if (!app || !body) return null
  const loading = (
    <p role="status" className="p-4">
      {strings.loading(app.name)}
    </p>
  )
  return createPortal(<Suspense fallback={loading}>{children}</Suspense>, body)
}
