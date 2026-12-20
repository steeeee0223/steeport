import {
  setSkipWelcome,
  shouldSkipWelcome,
  strings,
} from '@/features/desktop/preferences'
import { type OpenApp } from '@/features/desktop/registry'

const article =
  'min-h-full p-[clamp(15px,4vw,36px)] [&_h1]:my-3 [&_h1]:text-[clamp(21px,3.5vw,29px)] [&_h1]:leading-[1.22] [&_h1]:font-bold [&_h1]:tracking-[-1px] [&_button]:rounded-[7px] [&_button]:bg-[#315947] [&_button]:px-3 [&_button]:py-2 [&_button]:text-white'

export function Welcome({ explore }: { explore: () => void }) {
  return (
    <article className={article}>
      <small className="tracking-[2px] text-[#887454]">STEVE YU　/　01</small>
      <h1>{strings.greeting}</h1>
      <p>{strings.intro}</p>
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <label>
          <input
            type="checkbox"
            onChange={(e) => setSkipWelcome(e.target.checked)}
            defaultChecked={shouldSkipWelcome()}
          />{' '}
          {strings.skipWelcome}
        </label>
        <button onClick={explore}>{strings.explore}</button>
      </footer>
    </article>
  )
}

export function Notes({ open }: { open: OpenApp }) {
  return (
    <article
      className={
        article +
        ' bg-[repeating-linear-gradient(#fff8d9_0_27px,#eadfb8_28px)] leading-7 [&_h3]:my-4 [&_h3]:font-bold'
      }
    >
      <h1>{strings.ongoingProjects}</h1>
      <h3>Notion Kit</h3>
      {strings.tableNote}
      <h3>Parkour Videos</h3>
      {strings.cafeTV} — Tokyo 2026 / 0523
      <hr className="my-4" />
      <button onClick={() => open('welcome')}>{strings.welcomeNote}</button>
    </article>
  )
}
