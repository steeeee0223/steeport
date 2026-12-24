import { ArrowLeft, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { strings } from '@/features/desktop/preferences'
import { films as parkourFilms, tvFilms } from '@/features/desktop/projects'
import { type OpenApp } from '@/features/desktop/registry'

const films = [...tvFilms, ...parkourFilms]
export type Film = (typeof films)[number]
const playIcon = <Play size={16} fill="currentColor" />
const actions = {
  cover: { icon: playIcon, label: strings.play },
  end: { icon: <RotateCcw size={16} />, label: strings.replay },
  error: { icon: playIcon, label: strings.retry },
}

export function TV({
  open,
  hidden,
  initialFilm,
}: {
  open: OpenApp
  hidden: boolean
  initialFilm?: Film
}) {
  const [lastFilm, setLastFilm] = useState(initialFilm)
  const [screen, setScreen] = useState<'player' | keyof typeof actions>(
    initialFilm ? 'player' : 'cover',
  )
  const selected = screen === 'player' ? lastFilm : undefined
  const player = useRef<HTMLVideoElement>(null)
  const lastChoice = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    if (hidden) player.current?.pause()
  }, [hidden])
  useEffect(() => {
    if (selected) player.current?.focus()
    else lastChoice.current?.focus()
  }, [screen, selected])

  if (selected) {
    return (
      <section className="flex h-full flex-col bg-black text-[#faf4e5]">
        <button
          className="flex items-center gap-2 self-start px-4 py-3 text-sm hover:text-[#ffce59]"
          onClick={() => {
            player.current?.pause()
            setScreen('cover')
          }}
        >
          <ArrowLeft size={16} />
          {strings.allFilms}
        </button>
        <video
          ref={player}
          aria-label={selected.name}
          className="min-h-0 w-full flex-1"
          src={`./films/${selected.file}.mp4`}
          poster={`./films/${selected.file}.jpg`}
          controls
          autoPlay
          playsInline
          onPlaying={() => {
            if (window !== parent)
              parent.postMessage('desktop-film-playing', location.origin)
          }}
          onEnded={() => {
            setScreen('end')
          }}
          onError={() => {
            setScreen('error')
          }}
        />
      </section>
    )
  }
  return (
    <section className="@container h-full overflow-auto bg-[#1e231f] text-[#faf4e5]">
      <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center gap-5 p-5">
        <h2 className="flex items-center gap-4 text-xs font-semibold tracking-widest text-[#ffce59]">
          STEVE TV <span className="h-px flex-1 bg-white/15" />
        </h2>
        <div className="grid gap-4 @min-[560px]:grid-cols-2">
          {films.map((film, index) => {
            const action =
              actions[
                film === lastFilm && screen !== 'player' ? screen : 'cover'
              ]
            return (
              <article key={film.file} className="flex flex-col">
                <button
                  ref={film === lastFilm ? lastChoice : undefined}
                  onClick={() => {
                    setLastFilm(film)
                    setScreen('player')
                  }}
                  className="group flex flex-1 flex-col overflow-hidden rounded-xl bg-white/5 text-left ring-1 ring-white/10 hover:bg-white/10 hover:ring-[#ffce59] focus-visible:outline-2 focus-visible:outline-[#ffce59]"
                >
                  <span className="relative w-full">
                    <img
                      src={`./films/${film.file}.jpg`}
                      alt=""
                      className="aspect-video w-full object-cover"
                    />
                    <span className="absolute right-2 bottom-2 rounded bg-black/80 px-2 py-1 text-xs text-white">
                      {film.duration}
                    </span>
                  </span>
                  <span className="flex w-full flex-1 flex-col items-start gap-2 p-4">
                    <span className="text-base font-semibold">
                      <span className="mr-2 text-xs text-[#ffce59]">
                        0{index + 1}
                      </span>
                      {film.name}
                    </span>
                    <span className="flex-1 text-xs leading-relaxed text-[#d4d9d4]">
                      {film.description}
                    </span>
                    <span className="mt-2 flex items-center gap-2 rounded-full bg-[#ffce59] px-4 py-2 text-sm font-semibold text-[#1e231f] group-hover:bg-[#ffe39e]">
                      {action.icon}
                      {action.label}
                    </span>
                  </span>
                </button>
              </article>
            )
          })}
        </div>
        {screen === 'error' && (
          <p role="alert" className="text-sm">
            {strings.filmFailed}
          </p>
        )}
        {screen === 'end' && lastFilm?.file === 'making-notion-kit' && (
          <button
            className="self-start text-sm text-[#ffce59] hover:underline"
            onClick={() => open('play')}
          >
            {strings.tryTable} →
          </button>
        )}
      </div>
    </section>
  )
}
