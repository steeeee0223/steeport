import { Menu } from '@base-ui/react/menu'
import {
  Check,
  ChevronRight,
  Grid2x2,
  Hammer,
  Keyboard,
  Languages,
  type LucideIcon,
  Music,
  Settings,
} from 'lucide-react'
import { createRef } from 'react'
import { createRoot } from 'react-dom/client'

import type { MusicState } from '@/features/cafe/cafe-music'
import { cafeLanguage, t } from '@/features/cafe/messages'
import { type Language, languages } from '@/shared/language'

interface Actions {
  selectLanguage: (next: Language) => void
  toggleSound: () => void
  toggleView: () => void
  showControls: () => void
  toggleBuild: () => HTMLElement | undefined
}

interface State {
  language: Language
  watching: boolean
  building: boolean
  pixel: boolean
  sound: MusicState
}

const popupClass =
  'grid min-w-[218px] gap-[2px] rounded-xl border border-solid border-[#fff1da4d] bg-[#27221bfa] p-[5px] shadow-[0_8px_24px_#1b130b42] outline-none'

const itemClass =
  'group grid min-h-[44px] cursor-pointer grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-[10px] rounded-md border-0 bg-transparent px-[10px] py-0 text-start text-[13px] font-semibold whitespace-nowrap text-[#fff3de] outline-none data-highlighted:bg-[#473a2d]! active:bg-[#554437] aria-checked:bg-[#f0c68b1c] aria-checked:text-[#ffe0af]'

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
          className="col-start-3 inline-grid h-[22px] min-w-[22px] place-items-center rounded-sm border border-b-2 border-solid border-[#fff2df52] border-b-[#fff2df60] bg-[#fff7e51c] px-1 font-(family-name:--mono) text-[11px] leading-none font-semibold text-[#e0c9ab] group-aria-busy:opacity-50"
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
    language: cafeLanguage,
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
          aria-label={t('Settings')}
          className="grid size-[44px] cursor-pointer place-items-center rounded-sm border border-solid border-[#fff1da4d] bg-[#29241de8] p-0 text-[#fff3de] focus-visible:outline-2! focus-visible:-outline-offset-3! focus-visible:outline-[#ffc77b]! focus-visible:outline-solid! enabled:hover:bg-[#473a2d] enabled:active:bg-[#554437] aria-expanded:bg-[#3d3025] aria-expanded:text-[#ffda99]"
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
              aria-label={t('Café settings')}
              className={popupClass}
            >
              <Menu.CheckboxItem
                id="music"
                checked={playing}
                closeOnClick
                onCheckedChange={actions.toggleSound}
                aria-busy={sound === 'loading' ? true : undefined}
                title={t(title) + ' (M)'}
                aria-keyshortcuts="M"
                className={itemClass}
              >
                <ItemContent
                  icon={Music}
                  label={t(watching ? 'Television sound' : 'Lo-fi music')}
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
                  <ItemContent
                    icon={Grid2x2}
                    label={t('Pixel view')}
                    shortcut="V"
                  />
                </Menu.CheckboxItem>
              )}
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger className={itemClass}>
                  <ItemContent icon={Languages} label={t('Language')} />
                  <span
                    className="flex items-center gap-1 text-[#d9bd98]"
                    aria-hidden
                  >
                    {state.language.name}
                    <ChevronRight size={14} />
                  </span>
                </Menu.SubmenuTrigger>
                <Menu.Portal container={container}>
                  <Menu.Positioner
                    side="left"
                    align="start"
                    sideOffset={4}
                    className="z-20"
                  >
                    <Menu.Popup
                      aria-label={t('Language')}
                      className={popupClass}
                    >
                      <Menu.RadioGroup value={state.language.id}>
                        {languages.map((option) => (
                          <Menu.RadioItem
                            key={option.id}
                            value={option.id}
                            lang={option.lang}
                            className={itemClass}
                            closeOnClick
                            onClick={() => actions.selectLanguage(option)}
                          >
                            <Menu.RadioItemIndicator>
                              <Check size={16} aria-hidden />
                            </Menu.RadioItemIndicator>
                            <span className="col-start-2">{option.name}</span>
                          </Menu.RadioItem>
                        ))}
                      </Menu.RadioGroup>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.SubmenuRoot>
              <Menu.Item
                id="show-controls"
                aria-haspopup="dialog"
                onClick={actions.showControls}
                className={itemClass}
              >
                <ItemContent icon={Keyboard} label={t('Controls')} />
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
                <ItemContent icon={Hammer} label={t('Build mode')} />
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
