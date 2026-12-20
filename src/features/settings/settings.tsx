import { Menu } from '@base-ui/react/menu'
import {
  Grid2x2,
  Hammer,
  Keyboard,
  type LucideIcon,
  Music,
  Settings,
} from 'lucide-react'
import { createRef } from 'react'
import { createRoot } from 'react-dom/client'

import type { MusicState } from '@/features/cafe/cafe-music'

interface Actions {
  toggleSound: () => void
  toggleView: () => void
  showControls: () => void
  toggleBuild: () => HTMLElement | undefined
}

interface State {
  watching: boolean
  building: boolean
  pixel: boolean
  sound: MusicState
}

const itemClass =
  'group grid min-h-[44px] cursor-pointer grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-[10px] rounded-[5px] border-0 bg-transparent px-[10px] py-0 text-start text-[13px] font-semibold whitespace-nowrap text-[#fff3de] outline-none data-highlighted:bg-[#473a2d]! active:bg-[#554437] aria-checked:bg-[#f0c68b1c] aria-checked:text-[#ffe0af]'

function ItemContent({
  icon: Icon,
  label,
  shortcut,
}: {
  icon: LucideIcon
  label: string
  shortcut?: string
}) {
  return (
    <>
      <Icon
        aria-hidden
        size={16}
        className="text-[#d9bd98] group-aria-checked:text-[#ffcd88]"
      />
      <span>{label}</span>
      {shortcut && (
        <kbd
          aria-hidden
          className="col-start-3 inline-grid h-[22px] min-w-[22px] place-items-center rounded-[4px] border border-b-2 border-solid border-[#fff2df52] border-b-[#fff2df60] bg-[#fff7e51c] px-1 font-(family-name:--mono) text-[11px] leading-none font-semibold text-[#e0c9ab] group-aria-busy:opacity-50"
        >
          {shortcut}
        </kbd>
      )}
    </>
  )
}

export function mountSettings(container: HTMLElement, actions: Actions) {
  const root = createRoot(container)
  const trigger = createRef<HTMLButtonElement>()
  const menu = createRef<Menu.Root.Actions>()
  let menuOpen = false
  let focusAfterClose: HTMLElement | undefined
  let state: State = {
    watching: false,
    building: false,
    pixel: false,
    sound: 'off',
  }
  function focus() {
    trigger.current?.focus({ preventScroll: true })
  }
  function update(change: Partial<State>) {
    if (
      !Object.keys(change).some(
        (key) => change[key as keyof State] !== state[key as keyof State],
      )
    )
      return
    state = { ...state, ...change }
    render()
  }
  function render() {
    const { watching, building, pixel, sound } = state
    const playing = sound !== 'off'
    const title = watching
      ? playing
        ? 'Mute'
        : 'Unmute'
      : playing
        ? 'Mute lo-fi music'
        : 'Play lo-fi music'
    root.render(
      <Menu.Root
        actionsRef={menu}
        modal={false}
        onOpenChange={(open) => {
          menuOpen = open
          if (open) focusAfterClose = undefined
        }}
      >
        <Menu.Trigger
          id="settings-toggle"
          ref={trigger}
          aria-label="Settings"
          className="grid size-[44px] cursor-pointer place-items-center rounded-[7px] border border-solid border-[#fff1da4d] bg-[#29241de8] p-0 text-[#fff3de] focus-visible:outline-2! focus-visible:-outline-offset-3! focus-visible:outline-[#ffc77b]! focus-visible:outline-solid! enabled:hover:bg-[#473a2d] enabled:active:bg-[#554437] aria-expanded:bg-[#3d3025] aria-expanded:text-[#ffda99]"
        >
          <Settings size={20} aria-hidden />
        </Menu.Trigger>

        <Menu.Portal keepMounted container={container}>
          <Menu.Positioner align="end" sideOffset={8} className="z-10">
            <Menu.Popup
              id="settings-menu"
              finalFocus={() =>
                focusAfterClose ??
                (document.activeElement === document.body ||
                  container.contains(document.activeElement))
              }
              aria-label="Café settings"
              className="grid min-w-[218px] gap-[2px] rounded-[7px] border border-solid border-[#fff1da4d] bg-[#27221bfa] p-[5px] shadow-[0_8px_24px_#1b130b42] outline-none"
            >
              <Menu.CheckboxItem
                id="music"
                checked={playing}
                closeOnClick
                onCheckedChange={actions.toggleSound}
                aria-busy={sound === 'loading' ? true : undefined}
                title={title + ' (M)'}
                aria-keyshortcuts="M"
                className={itemClass}
              >
                <ItemContent
                  icon={Music}
                  label={watching ? 'Television sound' : 'Lo-fi music'}
                  shortcut="M"
                />
              </Menu.CheckboxItem>
              {!building && (
                <Menu.CheckboxItem
                  id="view-switch"
                  checked={pixel}
                  closeOnClick
                  onCheckedChange={actions.toggleView}
                  aria-keyshortcuts="V"
                  className={itemClass}
                >
                  <ItemContent icon={Grid2x2} label="Pixel view" shortcut="V" />
                </Menu.CheckboxItem>
              )}
              <Menu.Item
                id="show-controls"
                aria-haspopup="dialog"
                onClick={actions.showControls}
                className={itemClass}
              >
                <ItemContent icon={Keyboard} label="Controls" />
              </Menu.Item>
              <Menu.CheckboxItem
                id="build-mode"
                checked={building}
                closeOnClick
                onCheckedChange={() => {
                  focusAfterClose = actions.toggleBuild()
                }}
                className={itemClass}
              >
                <ItemContent icon={Hammer} label="Build mode" />
              </Menu.CheckboxItem>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>,
    )
  }
  render()
  return {
    update,
    isOpen: () => menuOpen,
    close: () => menu.current?.close(),
    focus,
  }
}
