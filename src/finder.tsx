import {
  ChevronLeft,
  CodeXml,
  Film,
  Folder,
  LayoutGrid,
  List,
  NotebookPen,
  Table2,
} from 'lucide-react'
import { useState } from 'react'
import notion from 'simple-icons/icons/notion.svg'

import { github } from './browser'
import './finder.css'
import { projects, t } from './projects'

function Story({ project }: { project: (typeof projects)[number] }) {
  if (project.id === 'films')
    return (
      <article>
        <h1>{project.name}</h1>
        {['tokyo-2026', 'film-0523'].map((file, i) => (
          <div key={file}>
            <h3>{i ? '0523' : 'Tokyo 2026'}</h3>
            <video
              controls
              playsInline
              preload="none"
              poster={`./films/${file}.jpg`}
              src={`./films/${file}.mp4`}
            />
          </div>
        ))}
      </article>
    )
  return (
    <article>
      <h1>{project.name}</h1>
      <p>
        {t(
          'I love the way Notion feels. I started Notion Kit to find out how its components work, by building them myself.',
          '我喜歡 Notion 的介面，好奇它的元件是怎麼做出來的，於是開始自己動手做 Notion Kit。',
        )}
      </p>
      <p>
        {t(
          'My biggest challenge was recreating the database table view so I could reuse it in my own web apps. I built a plugin registry to make adding new property types easier.',
          '我最想挑戰的是重現資料庫的表格檢視，讓我能在自己的網頁應用裡自由使用。我設計了 plugin registry，方便擴充新的欄位屬性。',
        )}
      </p>
      <footer>
        <button data-app="play">{t('Try table view', '試用表格')}</button>
        <button data-app="browser">{t('Docs', '文件')}</button>
        <a
          href={github + '/notion-kit'}
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub ↗
        </a>
      </footer>
    </article>
  )
}

const categories = [...new Set(projects.map((p) => p.type))]
const all = t('All projects', '所有專案')
export function Finder() {
  const [category, setCategory] = useState(all)
  const [list, setList] = useState(false)
  const [selected, setSelected] = useState('')
  const items = projects.filter((p) => category === all || category === p.type)
  const current = items.find((p) => p.id === selected)
  return (
    <div className="finder">
      <div className="finder-side">
        <strong>{t('Favorites', '喜好項目')}</strong>
        {[all, ...categories].map((name) => (
          <button
            key={name}
            aria-pressed={category === name}
            onClick={() => {
              setCategory(name)
              setSelected('')
            }}
          >
            {name === all ? (
              <Folder />
            ) : name === t('Film', '影片') ? (
              <Film />
            ) : (
              <CodeXml />
            )}
            {name}
          </button>
        ))}
        <strong>{t('Shortcuts', '捷徑')}</strong>
        <button data-app="play">
          <Table2 />
          {t('Playground', '實驗室')}
        </button>
        <button data-app="notes">
          <NotebookPen />
          {t('Notes', '備忘錄')}
        </button>
      </div>
      <div className="finder-main">
        <div className="finder-tools">
          {current && (
            <button
              aria-label={t('Back to projects', '返回專案')}
              onClick={() => setSelected('')}
            >
              <ChevronLeft />
            </button>
          )}
          <strong>
            {current?.name ??
              (category === all ? t('Side projects', '個人專案') : category)}
          </strong>
          {!current && (
            <>
              <button
                aria-label={t('Grid view', '格狀檢視')}
                aria-pressed={!list}
                onClick={() => setList(false)}
              >
                <LayoutGrid />
              </button>
              <button
                aria-label={t('List view', '列表檢視')}
                aria-pressed={list}
                onClick={() => setList(true)}
              >
                <List />
              </button>
            </>
          )}
        </div>
        <div className="finder-scroll" key={selected + category}>
          {current ? (
            <Story project={current} />
          ) : (
            <div className={list ? 'finder-files rows' : 'finder-files'}>
              {items.map((p) => (
                <button key={p.id} onClick={() => setSelected(p.id)}>
                  <span className={'preview ' + p.id}>
                    <img
                      alt=""
                      src={p.id === 'kit' ? notion : './films/tokyo-2026.jpg'}
                    />
                  </span>
                  <span className="file-info">
                    <strong>{p.name}</strong>
                    <span>{p.summary}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="finder-status">
          <Folder />
          {category}
          {current
            ? ' / ' + current.name
            : ' · ' +
              items.length +
              t(items.length === 1 ? ' item' : ' items', ' 個項目')}
        </div>
      </div>
    </div>
  )
}
