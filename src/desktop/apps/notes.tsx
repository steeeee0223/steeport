import { setSkipWelcome, shouldSkipWelcome, t } from '../preferences'
import { type OpenApp } from '../registry'

const article =
  'min-h-full p-[clamp(15px,4vw,36px)] [&_h1]:my-3 [&_h1]:text-[clamp(21px,3.5vw,29px)] [&_h1]:leading-[1.22] [&_h1]:font-bold [&_h1]:tracking-[-1px] [&_button]:rounded-[7px] [&_button]:bg-[#315947] [&_button]:px-3 [&_button]:py-2 [&_button]:text-white'

export function Welcome({ explore }: { explore: () => void }) {
  return (
    <article className={article}>
      <small className="tracking-[2px] text-[#887454]">STEVE YU　/　01</small>
      <h1>
        {t('Hey, welcome to my little corner.', '嗨，歡迎來到我的小角落。')}
      </h1>
      <p>
        {t(
          'This is where I keep my projects, experiments and a game for coffee breaks. Make yourself at home.',
          '這裡有我做的專案、正在嘗試的點子，還有休息時玩的小遊戲。隨意看看吧。',
        )}
      </p>
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <label>
          <input
            type="checkbox"
            onChange={(e) => setSkipWelcome(e.target.checked)}
            defaultChecked={shouldSkipWelcome()}
          />{' '}
          {t('Don’t show this again', '不再提示')}
        </label>
        <button onClick={explore}>{t('Explore →', '開始探索 →')}</button>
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
      <h1>{t('Ongoing projects', '進行中的計畫')}</h1>
      <h3>Notion Kit</h3>
      {t(
        'Rebuilding the database table view so I can use it in my own apps.',
        '重現資料庫的表格檢視，讓我能在自己的應用裡使用。',
      )}
      <h3>Parkour Videos</h3>
      {t('On the café TV', '咖啡廳電視播放中')} — Tokyo 2026 / 0523
      <hr className="my-4" />
      <button onClick={() => open('welcome')}>
        {t('Welcome note', '歡迎筆記')}
      </button>
    </article>
  )
}

export function TV() {
  return (
    <article
      className={
        article +
        ' bg-[#153b32] bg-[radial-gradient(circle_at_80%_80%,#e5bb67_12%,transparent_12.3%)] text-[#fff6d8]'
      }
    >
      <small className="tracking-[2px] text-[#eccf92]">STEVE TV　/　01</small>
      <h1>Making Notion Kit</h1>
      <p className="my-4">
        {t(
          'From individual components to a database table view.',
          '從一個個元件，到完整的資料庫表格。',
        )}
      </p>
      <strong>{t('In production', '製作中')}</strong>
    </article>
  )
}
