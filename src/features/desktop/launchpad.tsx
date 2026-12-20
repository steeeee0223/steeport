import { type MouseEvent, useState } from 'react'

import { SearchField } from '@/features/desktop/cupertino/search-field'
import { strings } from '@/features/desktop/preferences'
import { type OpenApp, apps } from '@/features/desktop/registry'

export function Launchpad({
  open,
  close,
}: {
  open: OpenApp
  close: () => void
}) {
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const matches = apps.filter(
    (app) => app.id !== 'launch' && app.name.toLowerCase().includes(term),
  )
  function closeOnBackground(event: MouseEvent) {
    if (event.target === event.currentTarget) close()
  }
  return (
    <div
      className="launch fixed inset-0 z-20 flex flex-col items-center overflow-auto bg-[#10263555] px-[5vw] pt-[6vh] pb-[70px] text-white backdrop-blur-[26px] backdrop-saturate-[135%] select-none"
      onClick={closeOnBackground}
    >
      <SearchField
        autoFocus
        variant="glass"
        size="xl"
        className="w-60 max-w-[80vw]"
        placeholder={strings.search}
        aria-label={strings.search}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && matches[0]) {
            e.preventDefault()
            open(matches[0].id)
          }
        }}
      />
      <div
        className="mt-[7vh] grid w-full grid-cols-3 gap-y-[5vh] motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-110 min-[541px]:grid-cols-5 min-[801px]:grid-cols-7"
        onClick={closeOnBackground}
      >
        {matches.map((app) => (
          <button
            className="group flex flex-col items-center gap-2 text-[clamp(11px,1.2vw,15px)] text-shadow-[0_1px_4px_#0009]"
            key={app.id}
            onClick={() => open(app.id)}
          >
            <img
              className="aspect-square w-[clamp(52px,9vw,112px)] group-hover:scale-108 max-[540px]:w-[62px]"
              alt=""
              draggable={false}
              src={app.icon}
            />
            {app.name}
          </button>
        ))}
      </div>
      {!matches.length && <output>{strings.noResults}</output>}
    </div>
  )
}
