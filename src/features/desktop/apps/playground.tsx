import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import {
  Database,
  type DatabaseState,
  createTableViewState,
} from '@notion-kit/table-view'
import { TooltipProvider } from '@notion-kit/ui/primitives'
import '@notion-kit/ui/style.css'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

import '@/features/desktop/apps/playground.css'
import { strings } from '@/features/desktop/preferences'
import { projects } from '@/features/desktop/projects'

const key = 'mac.table.v1'
const ongoing = strings.ongoing
type DataSource = DatabaseState['dataSources'][number]
const projectTimestamp = Date.parse('2026-12-17T12:00:00+08:00')
const defaultColumns: DataSource['properties'] = [
  { id: 'title', name: strings.name, type: 'title', width: '175' },
  { id: 'kind', name: strings.type, type: 'text', width: '130' },
]
const projectSource: DataSource = {
  id: 'projects',
  name: strings.projects,
  properties: [
    ...defaultColumns,
    {
      id: 'status',
      name: strings.status,
      type: 'select',
      width: '105',
      config: {
        sort: 'manual',
        options: {
          names: [ongoing],
          items: { [ongoing]: { id: 'ongoing', name: ongoing, color: 'blue' } },
        },
      },
    },
    {
      id: 'last-edited-by',
      name: strings.lastEditor,
      type: 'last-edited-by',
      width: '175',
    },
    {
      id: 'last-modified-at',
      name: strings.lastModified,
      type: 'last-edited-time',
      width: '185',
      config: { dateFormat: 'full', timeFormat: 'hidden' },
    },
  ],
  data: projects.map(({ id, name, type }) => ({
    id,
    properties: {
      title: { id: id + '-title', value: name },
      kind: { id: id + '-type', value: type },
      status: { id: id + '-status', value: ongoing },
    },
    createdAt: projectTimestamp,
    lastEditedAt: projectTimestamp,
    lastEditedBy: { id: 'steve', name: 'Steve Yu' },
  })),
}

function withProjects(state: DatabaseState): DatabaseState {
  const first = state.views.find((v) => v.id === 'projects')
  return {
    views: [
      {
        id: 'projects',
        name: projectSource.name,
        dataSourceId: 'projects',
        view: { ...(first?.view ?? createTableViewState()), locked: true },
      },
      ...state.views.filter((v) => v.id !== 'projects'),
    ],
    dataSources: [
      projectSource,
      ...state.dataSources.filter((s) => s.id !== 'projects'),
    ],
  }
}

function forkProjectViews(next: DatabaseState): DatabaseState {
  const dataSources = [...next.dataSources]
  const views = next.views.map((view) => {
    if (view.id === 'projects' || view.dataSourceId !== 'projects') return view
    const dataSourceId = 'copy-' + view.id
    dataSources.push({
      ...structuredClone(projectSource),
      id: dataSourceId,
    })
    return {
      ...view,
      dataSourceId,
      view: { ...view.view, locked: false },
    }
  })
  return withProjects({ dataSources, views })
}

function loadDatabase(): DatabaseState {
  const raw = localStorage.getItem(key)
  const state: DatabaseState = raw
    ? (JSON.parse(raw) as DatabaseState)
    : {
        views: [
          {
            id: 'table',
            name: strings.myTable,
            dataSourceId: 'items',
            view: createTableViewState(),
          },
        ],
        dataSources: [
          {
            id: 'items',
            name: strings.items,
            properties: [...defaultColumns],
            data: [],
          },
        ],
      }
  return withProjects(state)
}

function Playground() {
  const [database, setDatabase] = useState(loadDatabase)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(database))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [database])
  return (
    <TooltipProvider>
      <header className="px-[min(96px,9vw)] pt-[clamp(20px,7vh,52px)] pb-5">
        <h1 className="text-[clamp(22px,3vw,32px)] font-semibold">
          {strings.kitPlayground}
        </h1>
        <p className="mt-1.5 text-sm text-[#686865]">{strings.tableIntro}</p>
      </header>
      {failed && strings.saveFailed}
      <Database
        database={database}
        onDatabaseChange={(update) =>
          setDatabase((old) => {
            const next = update(old)?.next
            return next ? forkProjectViews(next) : old
          })
        }
      />
    </TooltipProvider>
  )
}
createRoot(document.querySelector('main')!).render(<Playground />)
