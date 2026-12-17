import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import {
  Database,
  type DatabaseState,
  createTableViewState,
} from '@notion-kit/table-view'
import { TooltipProvider } from '@notion-kit/ui/primitives'
import '@notion-kit/ui/style.css'
import { createElement as h, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

import { projects, t } from './projects'

document.body.style.fontFamily = '"IBM Plex Mono",monospace'
const key = 'mac.table.v1'
const ongoing = t('Ongoing', '進行中')
const projectSource: DatabaseState['dataSources'][number] = {
  id: 'projects',
  name: t('Projects', '專案'),
  properties: [
    { id: 'title', name: t('Name', '名稱'), type: 'title', width: '175' },
    { id: 'kind', name: t('Type', '類型'), type: 'text', width: '130' },
    {
      id: 'status',
      name: t('Status', '狀態'),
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
      name: t('Last edited by', '最後編輯者'),
      type: 'last-edited-by',
      width: '175',
    },
    {
      id: 'last-modified-at',
      name: t('Last modified at', '最後修改時間'),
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
    createdAt: Date.parse('2026-12-17T12:00:00+08:00'),
    lastEditedAt: Date.parse('2026-12-17T12:00:00+08:00'),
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

function loadDatabase(): DatabaseState {
  const raw = localStorage.getItem(key)
  const state: DatabaseState = raw
    ? (JSON.parse(raw) as DatabaseState)
    : {
        views: [
          {
            id: 'table',
            name: t('My table', '我的表格'),
            dataSourceId: 'items',
            view: createTableViewState(),
          },
        ],
        dataSources: [
          {
            id: 'items',
            name: t('Items', '項目'),
            properties: projectSource.properties.slice(0, 2),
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
  return h(
    TooltipProvider,
    null,
    h(
      'header',
      { style: { padding: 'clamp(20px, 7vh, 52px) min(96px, 9vw) 20px' } },
      h(
        'h1',
        { style: { fontSize: 'clamp(22px, 3vw, 32px)', fontWeight: 600 } },
        t('Notion Kit Playground', 'Notion Kit 實驗室'),
      ),
      h(
        'p',
        { style: { marginTop: 6, fontSize: 14, color: '#686865' } },
        t(
          'Sort and filter my projects, or create a view of your own.',
          '用排序和篩選探索我的專案，或新增自己的檢視。',
        ),
      ),
    ),
    failed && t('Could not save', '無法儲存'),
    h(Database, {
      database,
      onDatabaseChange: (update) =>
        setDatabase((old) => {
          const next = update(old)?.next
          if (!next) return old
          const dataSources = [...next.dataSources]
          const views = next.views.map((view) => {
            if (view.id === 'projects' || view.dataSourceId !== 'projects')
              return view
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
        }),
    }),
  )
}
createRoot(document.querySelector('main')!).render(h(Playground))
