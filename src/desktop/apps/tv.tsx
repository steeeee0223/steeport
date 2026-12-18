import { Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { t } from '../preferences'
import { type OpenApp } from '../registry'

const title = 'Making Notion Kit'
const poster = './films/making-notion-kit.jpg'
const playIcon = <Play size={16} fill="currentColor" />
const actions = {
  cover: { icon: playIcon, label: t('Play', '播放') },
  end: { icon: <RotateCcw size={16} />, label: t('Replay', '重播') },
  error: { icon: playIcon, label: t('Retry', '重試') },
}

export function TV({ open, hidden }: { open: OpenApp; hidden: boolean }) {
  const [screen, setScreen] = useState<keyof typeof actions | 'player'>('cover')
  const player = useRef<HTMLVideoElement>(null)
  const play = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (hidden) player.current?.pause()
  }, [hidden])
  useEffect(() => {
    if (screen === 'player') player.current?.focus()
    else if (screen !== 'cover') play.current?.focus()
  }, [screen])

  if (screen === 'player') {
    return (
      <video
        ref={player}
        aria-label={title}
        className="size-full bg-black"
        src="./films/making-notion-kit.mp4"
        poster={poster}
        controls
        autoPlay
        playsInline
        onPlaying={() => {
          if (window !== parent)
            parent.postMessage('desktop-film-playing', location.origin)
        }}
        onEnded={() => setScreen('end')}
        onError={() => setScreen('error')}
      />
    )
  }

  const action = actions[screen]
  return (
    <article className="flex h-full min-h-[265px] flex-col bg-[#1e231f] text-[#faf4e5]">
      <button
        ref={play}
        onClick={() => setScreen('player')}
        className="group flex min-h-0 flex-1 flex-col text-left focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#ffce59]"
      >
        <img
          src={poster}
          alt=""
          className="h-0 w-full flex-1 bg-[#faf4e5] object-contain"
        />
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <span className="text-[11px] tracking-widest text-[#ffce59]">
              STEVE TV　/　01　·　0:53
            </span>
            <span className="block text-lg font-semibold">{title}</span>
            <span className="text-xs text-[#d4d9d4]">
              {t(
                'From a single button to a working table view.',
                '從一顆按鈕，到能排序、搜尋的資料庫表格。',
              )}
            </span>
          </div>
          <span className="flex items-center gap-2 rounded-full bg-[#ffce59] px-5 py-2 text-sm font-semibold text-[#1e231f] group-hover:bg-[#ffe39e]">
            {action.icon}
            {action.label}
          </span>
        </div>
      </button>
      {screen === 'error' && (
        <p role="alert" className="px-5 pb-4 text-sm">
          {t('The film couldn’t load.', '影片載入失敗。')}
        </p>
      )}
      {screen === 'end' && (
        <button
          className="self-start px-5 pb-4 text-sm text-[#ffce59] hover:underline"
          onClick={() => open('play')}
        >
          {t('Try table view', '試用表格')} →
        </button>
      )}
    </article>
  )
}
