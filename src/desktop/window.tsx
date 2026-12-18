import {
  type ReactNode,
  type RefObject,
  Suspense,
  useEffectEvent,
  useLayoutEffect,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import WinBox from 'winbox/src/js/winbox.js'

import { strings } from './preferences'
import { type WindowId, apps } from './registry'

const sizes: Partial<Record<WindowId, [number, number]>> = {
  browser: [990, 666],
  calendar: [760, 452],
  maps: [800, 480],
  play: [1140, 666],
  settings: [740, 562],
  welcome: [516, 360],
  tv: [720, 544],
}
export type Windows = Map<WindowId, WinBox>

interface Props {
  id: WindowId
  windows: RefObject<Windows>
  host: RefObject<HTMLDivElement | null>
  focus: (id?: WindowId) => void
  close: () => void
  children: ReactNode
}

export function AppWindow({
  id,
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
    const [width, preferredHeight] = sizes[id] ?? [680, 490]
    const stacked = (id === 'calendar' || id === 'maps') && innerWidth < 632
    const height = Math.min(innerHeight - 100, stacked ? 680 : preferredHeight)
    const registry = windows.current
    const box = new WinBox({
      root: host.current,
      title: app.name,
      header: id === 'settings' ? 52 : 29,
      class: ['no-full', id],
      width: Math.min(innerWidth - 12, width),
      height,
      top: 30,
      bottom: 62,
      x: 'center',
      y: Math.max(36, (innerHeight - 32 - height) / 2),
      minwidth: 260,
      minheight: 150,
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
    registry.set(id, box)
    setBody(box.body)
    return () => {
      registry.delete(id)
      box.close(true)
    }
  }, [app, id, host, windows])

  if (!app || !body) return null
  const loading = (
    <p role="status" className="p-4">
      {strings.loading(app.name)}
    </p>
  )
  return createPortal(<Suspense fallback={loading}>{children}</Suspense>, body)
}
