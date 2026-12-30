import { Calendar } from '@notion-kit/ui/primitives'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useState } from 'react'
import catalog from 'virtual:blog'

import { language, strings } from '@/features/desktop/preferences'

const monthButton =
  'grid h-8 min-w-8 place-items-center rounded-full hover:bg-black/5'

const journal = catalog.notebook
function indexJournal() {
  const byDay = new Map<string, { title: string; href: string }[]>()
  let latest: Date | undefined
  if (journal) {
    for (const { id, title, date } of journal.chapters) {
      if (!date || !title) continue
      // A date without a time would be parsed as UTC, shifting some entries a day earlier.
      const day = new Date(date + 'T00:00:00')
      const key = day.toDateString()
      const articles = byDay.get(key) ?? []
      articles.push({ title, href: journal.url + '#' + id })
      byDay.set(key, articles)
      if (!latest || day > latest) latest = day
    }
  }

  return { byDay, latest }
}
const { byDay, latest } = indexJournal()
const monthTitle = new Intl.DateTimeFormat(language.locale, {
  month: 'long',
  year: 'numeric',
})
const dayTitle = new Intl.DateTimeFormat(language.locale, {
  month: 'long',
  day: 'numeric',
})
const fullDate = new Intl.DateTimeFormat(language.locale, { dateStyle: 'full' })
const weekday = new Intl.DateTimeFormat(language.locale, {
  weekday: language.id === 'zh' ? 'narrow' : 'short',
})
const weekdayName = new Intl.DateTimeFormat(language.locale, {
  weekday: 'long',
})

function entriesFor(day: Date) {
  return byDay.get(day.toDateString()) ?? []
}

export default function JournalCalendar() {
  const [selected, select] = useState(() => new Date())
  const articles = entriesFor(selected)

  function changeMonth(offset: number) {
    select(new Date(selected.getFullYear(), selected.getMonth() + offset, 1))
  }
  return (
    <div className="grid min-h-full bg-white font-sans text-sm text-mac-label @min-[620px]:grid-cols-[53%_47%]">
      <section className="flex flex-col bg-[#f7faf9] p-3 @min-[620px]:border-r @min-[620px]:border-mac-separator @min-[700px]:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-y-2 px-1">
          <h2
            aria-live="polite"
            className="text-base font-semibold tracking-tight @min-[700px]:text-lg"
          >
            {monthTitle.format(selected)}
          </h2>
          <div className="flex items-center rounded-full bg-white p-0.5 text-xs font-medium shadow-sm ring-1 ring-black/5">
            <button
              className={monthButton}
              aria-label={strings.prevMonth}
              onClick={() => changeMonth(-1)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className={monthButton + ' px-1.5'}
              onClick={() => select(new Date())}
            >
              {strings.today}
            </button>
            <button
              className={monthButton}
              aria-label={strings.nextMonth}
              onClick={() => changeMonth(1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <Calendar
          mode="single"
          required
          hideNavigation
          fixedWeeks={false}
          showOutsideDays={false}
          lang={language.lang}
          weekStartsOn={language.id === 'de' ? 1 : 0}
          month={selected}
          selected={selected}
          onMonthChange={select}
          onDayFocus={select}
          onSelect={select}
          labels={{
            labelGrid: (date) => monthTitle.format(date),
            labelWeekday: (date) => weekdayName.format(date),
            labelDayButton: (date, modifiers) => {
              const count = entriesFor(date).length
              return [
                fullDate.format(date),
                modifiers.today && strings.today,
                count > 0 && strings.entryCount(count),
              ]
                .filter(Boolean)
                .join(', ')
            },
          }}
          formatters={{ formatWeekdayName: (date) => weekday.format(date) }}
          modifiers={{
            focused: selected,
            published: (date) => byDay.has(date.toDateString()),
          }}
          modifiersClassNames={{
            published:
              'after:pointer-events-none after:absolute after:top-[calc(50%+10px)] after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-[#087260] aria-selected:after:bg-white',
          }}
          className="p-0"
          classNames={{
            root: 'w-full',
            months: '',
            month: '',
            month_caption: 'hidden',
            month_grid: 'w-full table-fixed tabular-nums',
            weekdays: '',
            weekday:
              'h-7 text-center text-xs font-medium text-mac-label-secondary',
            week: 'h-10 @min-[700px]:h-12',
            day: 'group/day relative p-0 text-center',
            today: '',
            day_button:
              'mx-auto grid max-w-9 place-items-center rounded-full hover:border-0 hover:bg-black/5 group-data-today/day:inset-ring group-data-today/day:inset-ring-[#087260] data-[selected-single=true]:bg-[#087260] data-[selected-single=true]:font-semibold data-[selected-single=true]:text-white',
          }}
        />
      </section>
      <section className="flex min-w-0 flex-col gap-2 p-3 @min-[620px]:gap-4 @min-[700px]:p-6">
        <div
          className="flex min-h-9 items-center justify-between gap-2"
          aria-live="polite"
        >
          <h2 className="text-base font-semibold tracking-tight">
            {dayTitle.format(selected)}
          </h2>
          <span className="rounded-full bg-[#e2f4ed] px-2.5 py-1 text-xs font-medium text-[#087260]">
            {strings.entryCount(articles.length)}
          </span>
        </div>
        {articles.length ? (
          <ol
            className="divide-y divide-mac-separator"
            lang={journal?.language}
          >
            {articles.map(({ href, title }, index) => (
              <li key={href}>
                <a
                  className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-[#e2f4ed] hover:text-[#056455] focus-visible:bg-[#e2f4ed]"
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span
                    aria-hidden
                    className="font-desktop text-xs text-mac-label-secondary"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {title}
                  <ArrowUpRight
                    aria-hidden
                    className="ml-auto size-4 shrink-0 text-[#087260]"
                  />
                </a>
              </li>
            ))}
          </ol>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-5 text-center text-mac-label-secondary">
            <CalendarDays
              aria-hidden
              className="size-8 text-[#739e92]"
              strokeWidth={1.5}
            />
            <p>{strings.noEntries}</p>
          </div>
        )}
        {latest && (
          <button
            className="mt-auto flex min-h-10 flex-wrap items-center justify-center gap-x-2 rounded-xl bg-[#087260] px-3 py-2 text-sm font-medium text-white hover:bg-[#065f50]"
            onClick={() => select(latest)}
          >
            {strings.latestEntry}
            <span className="text-xs text-white/85">
              {dayTitle.format(latest)}
            </span>
            <ArrowRight aria-hidden size={16} />
          </button>
        )}
      </section>
    </div>
  )
}
