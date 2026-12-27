import { Suspense, lazy, useState } from 'react'
import { itineraries } from 'virtual:books'

const TravelMap = lazy(() =>
  import('@/features/desktop/apps/maps').then(({ TravelMap }) => ({
    default: TravelMap,
  })),
)

export function Travel({ destination }: { destination?: string }) {
  const [day, setDay] = useState(0)
  if (!destination) return null
  const trip = itineraries[destination]
  if (!trip) return null
  const days = trip.chapters
  const chapter = days[day]
  if (!chapter) return null
  return (
    <article
      lang={trip.language}
      className="mx-auto max-w-4xl px-[clamp(16px,4%,40px)] py-5"
    >
      <header>
        <p className="text-[10px] font-semibold tracking-[.18em] text-[#993f26]">
          {days[0]?.date} — {days.at(-1)?.date}
        </p>
        <h1 className="mt-1 font-serif text-2xl font-bold">{trip.title}</h1>
      </header>
      <nav
        aria-label="選擇日期"
        className="my-5 grid grid-cols-[repeat(auto-fit,minmax(46px,1fr))] border-y border-stone-200 py-2"
      >
        {days.map(({ date, id }, i) => (
          <button
            className="rounded-md py-2 text-xs text-stone-600 tabular-nums hover:bg-stone-100 aria-pressed:bg-[#f8e8dd] aria-pressed:font-bold aria-pressed:text-[#923e23]"
            key={id}
            aria-label={date}
            aria-pressed={i === day}
            onClick={() => setDay(i)}
          >
            {date?.slice(5).replace('-', '/')}
          </button>
        ))}
      </nav>
      <h2 className="text-lg font-semibold">{chapter.title}</h2>
      {chapter.date && (
        <Suspense
          fallback={<div className="my-4 h-72 animate-pulse bg-stone-100" />}
        >
          <TravelMap key={chapter.date} date={chapter.date} />
        </Suspense>
      )}
      {/* Markdown-it generates the article elements at build time without React slots. */}
      <div
        key={chapter.id}
        className="text-base leading-7 text-stone-700 [&_a]:underline [&_figcaption]:mt-2 [&_figcaption]:text-center [&_figcaption]:text-xs [&_figcaption]:text-stone-500 [&_figure]:my-4 peer-has-[canvas]:[&_figure]:hidden [&_img]:mx-auto [&_img]:max-h-[48vh] [&_img]:rounded-lg [&_li]:marker:text-[#993f26] [&_p]:my-3 [&_ul_ul]:mt-1 [&_ul_ul]:list-disc [&_ul_ul]:pl-6 [&_ul_ul_ul]:list-[circle] [&_ul_ul_ul]:text-sm [&_ul_ul_ul]:text-stone-600 [&>ul]:my-4 [&>ul]:space-y-4"
        dangerouslySetInnerHTML={{ __html: chapter.html }}
      />
    </article>
  )
}
