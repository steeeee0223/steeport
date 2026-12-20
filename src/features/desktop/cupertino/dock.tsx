/* Cupertino UI · https://www.cupertino-ui.com/r/dock.json */
'use client'

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'
import * as React from 'react'

import { cn } from '@/features/desktop/cupertino/utils'

const DockContext = React.createContext<{
  lift: number
  register: React.RefCallback<HTMLDivElement>
} | null>(null)

// The macOS Dock: a Liquid Glass shelf of app icons along the bottom of the
// screen. `size` is the size of a tile, as set in Desktop & Dock settings;
// the icon artwork fills 80.5% of it, like Apple's icon grid.
// `magnification` grows tiles near the pointer, and `autoHide` slides the
// Dock away until the pointer reaches the bottom edge of its container.
// Position it yourself, e.g. `absolute bottom-2 left-1/2 -translate-x-1/2`.
function Dock({
  className,
  style,
  ref,
  size = 51,
  magnification,
  autoHide = false,
  revealed = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  size?: number
  magnification?: number
  autoHide?: boolean
  revealed?: boolean
}) {
  const element = React.useRef<HTMLDivElement | null>(null)
  const items = React.useRef(new Map<HTMLDivElement, number | null>())
  const register = React.useCallback((item: HTMLDivElement | null) => {
    if (!item) return
    const tiles = items.current
    tiles.set(item, null)
    return () => {
      tiles.delete(item)
    }
  }, [])
  const [nearEdge, setNearEdge] = React.useState(false)
  const lift = Math.max(0, (magnification ?? size) - size)
  const shown = !autoHide || revealed || nearEdge

  // Auto-hide: show the Dock when the pointer touches the bottom edge of the
  // Dock's container, hide it again when the pointer moves well above it.
  React.useEffect(() => {
    if (!autoHide) return
    function onMove(event: PointerEvent) {
      const node = element.current
      if (!node) return
      const area = (
        node.offsetParent ?? document.documentElement
      ).getBoundingClientRect()
      const dock = node.getBoundingClientRect()
      const insideX = event.clientX >= area.left && event.clientX <= area.right
      if (
        insideX &&
        event.clientY >= area.bottom - 6 &&
        event.clientY <= area.bottom
      ) {
        setNearEdge(true)
      } else if (event.clientY < area.bottom - dock.height - 48 || !insideX) {
        setNearEdge(false)
      }
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [autoHide])

  React.useEffect(() => {
    const node = element.current
    if (!node || !magnification || magnification <= size) return
    const tiles = items.current
    let frame = 0
    let pointer = 0
    const extra = magnification - size
    const growth = extra / size

    function paint() {
      frame = 0
      // Read centers before writing transforms. Pointer motion stays outside React state.
      for (const [tile, center] of tiles) {
        if (center !== null) continue
        const rect = tile.getBoundingClientRect()
        tiles.set(tile, rect.left + rect.width / 2)
      }
      for (const [tile, center] of tiles) {
        if (center === null) continue
        const distance = (center - pointer) / size
        const angle = Math.max(-1, Math.min(1, distance / 2.25)) * Math.PI
        const amount = (1 + Math.cos(angle)) / 2
        const offset = Math.sin(angle) * extra * 0.32
        tile.style.setProperty(
          '--dock-transform',
          `translateX(${offset}px) scale(${1 + growth * amount})`,
        )
      }
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      pointer = event.clientX
      if (!frame) frame = requestAnimationFrame(paint)
    }
    function reset() {
      cancelAnimationFrame(frame)
      frame = 0
      for (const tile of tiles.keys()) {
        tiles.set(tile, null)
        tile.style.removeProperty('--dock-transform')
      }
    }
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerleave', reset)
    node.addEventListener('pointercancel', reset)
    window.addEventListener('resize', reset)
    return () => {
      reset()
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerleave', reset)
      node.removeEventListener('pointercancel', reset)
      window.removeEventListener('resize', reset)
    }
  }, [size, magnification])

  return (
    <TooltipPrimitive.Provider delay={0}>
      <div
        ref={(node) => {
          element.current = node
          if (typeof ref === 'function') return ref(node)
          if (ref) ref.current = node
        }}
        data-slot="dock"
        data-state={shown ? 'visible' : 'hidden'}
        role="toolbar"
        aria-label="Dock"
        className={cn(
          'flex h-[calc(var(--dock-size)+9px)] w-fit items-end gap-0.5 rounded-[17px] mac-material-dock px-[7px] pt-[3px] pb-[6px] text-mac-label shadow-mac-dock transition-[translate,opacity] duration-300 ease-out data-[state=hidden]:pointer-events-none data-[state=hidden]:translate-y-[calc(100%+24px)] data-[state=hidden]:opacity-0',
          className,
        )}
        style={
          {
            '--dock-size': `${size}px`,
            '--dock-lift': `${lift}px`,
            ...style,
          } as React.CSSProperties
        }
        {...props}
      >
        <DockContext value={{ lift, register }}>{children}</DockContext>
      </div>
    </TooltipPrimitive.Provider>
  )
}

// One tile in the Dock. `label` is shown above it on hover, `running` adds
// the dot below it and `badge` a red count. Pass a ref to use the item as
// the target that a
// window minimizes into. The button is laid over the icon rather than
// wrapped around it, so an item can show live content, such as a
// miniature of a minimized window, that has buttons of its own.
function DockItem({
  className,
  style,
  label,
  running = false,
  badge,
  children,
  ...props
}: React.ComponentProps<'button'> & {
  label?: React.ReactNode
  running?: boolean
  badge?: React.ReactNode
}) {
  const dock = React.useContext(DockContext)
  const button = (
    <button
      type="button"
      aria-label={typeof label === 'string' ? label : undefined}
      className="absolute inset-0 cursor-default rounded-[22%] outline-none hover:before:absolute hover:before:inset-x-0 hover:before:bottom-full hover:before:h-(--dock-lift) focus-visible:mac-focus-ring"
      {...props}
    />
  )

  return (
    <div
      ref={dock?.register}
      data-slot="dock-item"
      data-running={running || undefined}
      className={cn(
        // A size container, so the badge scales with the tile.
        '@container relative flex size-[var(--dock-size)] shrink-0 items-center justify-center has-[>button:active]:brightness-75 [&>img]:size-full [&>svg]:size-[80.5%]',
        // The running indicator below the tile.
        'after:absolute after:-bottom-[3px] after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-black/50 after:opacity-0 data-[running]:after:opacity-100 dark:after:bg-white/55',
        className,
      )}
      style={style}
    >
      {children}
      {badge != null && badge !== false ? (
        <span
          data-slot="dock-badge"
          className="pointer-events-none absolute top-[2cqw] right-[1cqw] flex h-[37cqw] min-w-[37cqw] items-center justify-center rounded-full bg-[#ec3830] px-[4cqw] text-[19.6cqw] leading-none font-medium text-white tabular-nums shadow-[0_0.5px_1.5px_rgb(0_0_0/0.3)]"
        >
          {badge}
        </span>
      ) : null}
      {label ? (
        <TooltipPrimitive.Root disableHoverablePopup>
          <TooltipPrimitive.Trigger render={button} />
          <TooltipPrimitive.Portal>
            <TooltipPrimitive.Positioner
              side="top"
              sideOffset={8 + (dock?.lift ?? 0)}
              className="z-50"
            >
              <TooltipPrimitive.Popup
                role="tooltip"
                className="flex h-[26px] items-center rounded-full mac-material-dock-label px-3.5 text-[14px] text-mac-label shadow-mac-dock-label dark:text-white/90"
              >
                {label}
                <TooltipPrimitive.Arrow className="top-full block h-1.5 w-4 mac-material-dock-label [clip-path:polygon(0_0,100%_0,59%_100%,41%_100%)]" />
              </TooltipPrimitive.Popup>
            </TooltipPrimitive.Positioner>
          </TooltipPrimitive.Portal>
        </TooltipPrimitive.Root>
      ) : (
        button
      )}
    </div>
  )
}

// A squircle app icon on the icon grid. Give it a background and put a
// symbol or image inside.
function DockIcon({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="dock-icon"
      className={cn(
        'flex size-[80.5%] items-center justify-center overflow-hidden rounded-[22.5%] shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.1),0_1px_2px_rgb(0_0_0/0.2)] [&>svg]:size-[62%]',
        className,
      )}
      {...props}
    />
  )
}

// The divider between apps and minimized windows, folders and the Trash.
function DockSeparator({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dock-separator"
      role="separator"
      aria-orientation="vertical"
      className={cn(
        'mx-[11px] h-(--dock-size) w-px shrink-0 self-center bg-black/15 dark:bg-white/30',
        className,
      )}
      {...props}
    />
  )
}

export { Dock, DockIcon, DockItem, DockSeparator }
