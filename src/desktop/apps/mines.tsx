import { useEffect, useState } from 'react'

import { cn } from '../cupertino/utils'
import { t } from '../preferences'

const levels = [
  { name: t('Beginner', '初級'), width: 9, height: 9, count: 10 },
  { name: t('Intermediate', '中級'), width: 16, height: 16, count: 40 },
  { name: t('Expert', '高級'), width: 30, height: 16, count: 99 },
] as const
type Level = (typeof levels)[number]
const colors = [
  '',
  'text-[blue]',
  'text-[green]',
  'text-[red]',
  'text-[navy]',
  'text-[maroon]',
  'text-[teal]',
  'text-[black]',
  'text-[gray]',
]

function Clock({ running }: { running: boolean }) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!running) return
    const timer = setInterval(
      () => setSeconds((value) => Math.min(value + 1, 999)),
      1000,
    )
    return () => clearInterval(timer)
  }, [running])
  return <time>{String(seconds).padStart(3, '0')}</time>
}

function placeMines(size: number, count: number, first: number) {
  const mines = new Set<number>()
  while (mines.size < count) {
    const cell = Math.floor(Math.random() * size)
    if (cell !== first) mines.add(cell)
  }
  return mines
}

function Round({
  level,
  change,
  reset,
}: {
  level: Level
  change: (level: Level) => void
  reset: () => void
}) {
  const { width, height, count } = level
  const size = width * height
  const [flagging, setFlagging] = useState(false)
  const [flags, setFlags] = useState(new Set<number>())
  const [bombs, setBombs] = useState(new Set<number>())
  const [seen, setSeen] = useState(new Set<number>())
  const lost = [...bombs].some((b) => seen.has(b))
  const won = !lost && seen.size === size - count
  const over = lost || won

  function neighbors(i: number) {
    return [
      i - width - 1,
      i - width,
      i - width + 1,
      i - 1,
      i + 1,
      i + width - 1,
      i + width,
      i + width + 1,
    ].filter(
      (j) => j >= 0 && j < size && Math.abs((j % width) - (i % width)) <= 1,
    )
  }
  function mark(i: number) {
    if (over || seen.has(i)) return
    const next = new Set(flags)
    if (!next.delete(i)) next.add(i)
    setFlags(next)
  }
  function chordTargets(i: number) {
    const near = neighbors(i)
    const mines = near.filter((cell) => bombs.has(cell)).length
    if (!mines || near.filter((cell) => flags.has(cell)).length !== mines)
      return []
    return near
  }
  function reveal(i: number) {
    if (over || flags.has(i)) return
    const queue = seen.has(i) ? chordTargets(i) : [i]
    if (!queue.length) return

    let mines = bombs
    if (!mines.size) {
      mines = placeMines(size, count, i)
      setBombs(mines)
    }
    const next = new Set(seen)
    for (const cell of queue) {
      if (next.has(cell) || flags.has(cell)) continue
      next.add(cell)
      if (mines.has(cell) || next.size === size - count) break
      const near = neighbors(cell)
      if (!near.some((j) => mines.has(j))) queue.push(...near)
    }
    if (next.size !== seen.size) setSeen(next)
  }

  return (
    <>
      <aside className="flex flex-wrap items-center justify-center gap-3 px-3.5 py-2 text-xs [&_button]:border-3 [&_button]:[border-style:outset] [&_button]:border-[#eee] [&_button[aria-pressed=true]]:[border-style:inset] [&_output]:bg-black [&_output]:px-2 [&_output]:text-lg [&_output]:text-red-600 [&_time]:bg-black [&_time]:px-2 [&_time]:text-lg [&_time]:text-red-600">
        <select
          aria-label={t('Difficulty', '難度')}
          value={level.name}
          onChange={(e) => {
            const next = levels[e.target.selectedIndex]
            if (next) change(next)
          }}
        >
          {levels.map((l) => (
            <option key={l.name}>{l.name}</option>
          ))}
        </select>
        <button aria-pressed={flagging} onClick={() => setFlagging(!flagging)}>
          🚩
        </button>
        <output>{count - flags.size}</output>
        <button onClick={reset}>{lost ? '😵' : won ? '😎' : '🙂'}</button>
        <Clock running={bombs.size > 0 && !over} />
      </aside>
      <div
        className="mx-auto grid w-max border-4 [border-style:inset] border-[#eee]"
        style={{ gridTemplateColumns: 'repeat(' + width + ',var(--cell))' }}
      >
        {Array.from({ length: size }, (_, i) => {
          const shown = seen.has(i)
          const total = shown
            ? neighbors(i).filter((j) => bombs.has(j)).length
            : 0
          let content: string | number = total || ''
          if (lost && bombs.has(i)) content = '💣'
          else if (flags.has(i) || (won && bombs.has(i))) content = '🚩'
          return (
            <button
              key={i}
              aria-label={(i % width) + 1 + ', ' + (Math.floor(i / width) + 1)}
              className={cn(
                'h-(--cell) font-bold',
                shown
                  ? 'revealed border border-solid border-[#aaa]'
                  : 'border-3 [border-style:outset] border-[#eee]',
                colors[total],
              )}
              title={
                total
                  ? t(
                      'Click or press both mouse buttons to open neighbors when flags match',
                      '旗數符合時，點一下或同時按左右鍵即可翻開周圍未插旗的格子',
                    )
                  : undefined
              }
              onMouseDown={(e) => {
                if (e.buttons === 3 && shown) reveal(i)
              }}
              onClick={() => (flagging && !shown ? mark(i) : reveal(i))}
              onContextMenu={(e) => {
                e.preventDefault()
                mark(i)
              }}
            >
              {content}
            </button>
          )
        })}
      </div>
    </>
  )
}

export function Mines() {
  const [level, setLevel] = useState<Level>(levels[0])
  const [round, setRound] = useState(0)
  return (
    <Round
      key={level.name + round}
      level={level}
      change={setLevel}
      reset={() => setRound(round + 1)}
    />
  )
}
