import MarkdownIt, { type Env } from 'markdown-it'
import { statSync } from 'node:fs'
import { join } from 'node:path'

import { root } from '#scripts/blog/metadata.ts'

export interface ArticleEnv extends Env {
  file: string
  slug: string
  images: Map<string, { path: string; type: string }>
  figure?: { src: string; caption: string | null }
}
export const markdown = new MarkdownIt()
const escape = markdown.utils.escapeHtml
const imageTypes = new Map([
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['png', 'image/png'],
  ['webp', 'image/webp'],
  ['avif', 'image/avif'],
  ['gif', 'image/gif'],
])

const fence = markdown.renderer.rules.fence!
markdown.renderer.rules.fence = (tokens, index, ...args) => {
  const token = tokens[index]!
  if (token.info.trim() !== 'model') return fence(tokens, index, ...args)
  if (token.content.trim() !== 'leo')
    throw new Error('Unknown model: ' + token.content)
  const button =
    'shrink-0 cursor-pointer rounded border border-white/15 px-2 py-1 text-xs text-slate-300 hover:bg-white/5 aria-pressed:border-blue-400/50 aria-pressed:bg-blue-500/15 aria-pressed:text-blue-200'
  return `<div data-model-viewer>
    <div class="leo-poses flex flex-wrap gap-2" role="group" aria-label="雷歐的姿勢" hidden>
      <button class="${button}" data-pose="Standing" aria-pressed="true">站立</button>
      <button class="${button}" data-pose="Walking" aria-pressed="false">走路</button>
      <button class="${button}" data-pose="Stretching" aria-pressed="false">伸懶腰</button>
      <button class="${button} ml-auto" data-play aria-pressed="false">播放動作</button>
    </div>
    <div class="relative mt-3 h-[clamp(17rem,54vw,30rem)] overflow-hidden rounded border border-white/10 bg-[#181c24]" data-model="models/leo.glbz" data-leo data-background="#181c24" data-label="雷歐的 3D 模型" data-fallback="目前無法顯示 3D 預覽。可下載 Blender 檔查看模型。">
      <img class="absolute inset-0 size-full object-contain" src="/blog/leo/images/leo-model.webp" alt="雷歐站姿模型的斜前方渲染" width="560" height="560">
      <div data-model-status role="status" class="absolute inset-x-0 bottom-0 bg-slate-900/95 px-3 text-sm" hidden>載入雷歐的 3D 模型…</div>
      <noscript>啟用 JavaScript 後可操作 3D 模型。</noscript>
    </div>
    <div class="model-controls flex items-center justify-between gap-2 text-xs text-slate-400" hidden>
      <p id="model-help">拖曳旋轉，滾輪或雙指縮放。鍵盤可用方向鍵和 +／−。</p>
      <button class="${button}">重設視角</button>
    </div>
  </div>`
}

markdown.core.ruler.after(
  'inline',
  'article_figures',
  ({ tokens, env: context, Token }) => {
    const env = context as ArticleEnv
    for (const [index, token] of tokens.entries()) {
      const children = token.children ?? []
      for (const image of children) {
        if (
          image.type === 'link_open' &&
          image.attrGet('href') === '/models/leo.blend'
        )
          image.attrSet('download', '')
        if (image.type !== 'image') continue
        const source = String(image.attrGet('src'))
        if (
          source.startsWith('https://') ||
          /^\/(?:models\/[\w-]+|blog\/[\w-]+\/images)\/[\w-]+\.(?:webp|png|jpg)$/.test(
            source,
          )
        )
          continue
        const match = /^images\/([\w.-]+\.([a-z]+))$/i.exec(source)
        const type = match && imageTypes.get(match[2]!.toLowerCase())
        if (!type)
          throw new Error(
            `${env.file}: use a raster image in images/ or an HTTPS URL`,
          )
        const path = join(root, env.slug, source)
        if (!statSync(path, { throwIfNoEntry: false })?.isFile())
          throw new Error(`${env.file}: missing ${source}`)
        const url = `/blog/${env.slug}/${source}`
        env.images.set(url, {
          path,
          type,
        })
        image.attrSet('src', url)
      }
      const pair = children.filter(
        (child) => child.type !== 'text' || child.content.trim(),
      )
      if (
        pair.length === 2 &&
        pair.every(
          (child) => child.type === 'image' && child.attrGet('title'),
        ) &&
        tokens[index - 1]?.type === 'paragraph_open'
      ) {
        const open = tokens[index - 1]!
        open.tag = tokens[index + 1]!.tag = 'div'
        open.attrSet('class', 'my-5 grid grid-cols-2 gap-3')
        token.children = pair.map((child) => {
          const figure = new Token('html_inline', '', 0)
          figure.content = `<figure class="my-0!"><img loading="lazy" class="aspect-square object-contain" src="${escape(String(child.attrGet('src')))}" alt="${escape(child.content)}"><figcaption>${escape(String(child.attrGet('title')))}</figcaption></figure>`
          return figure
        })
        continue
      }
      const image = children.length === 1 ? children[0] : undefined
      const open = tokens[index - 1]
      const close = tokens[index + 1]
      if (
        image?.type !== 'image' ||
        open?.type !== 'paragraph_open' ||
        close?.type !== 'paragraph_close'
      )
        continue
      const caption = image.attrGet('title')?.toString() ?? null
      env.figure ??= { src: String(image.attrGet('src')), caption }
      open.tag = close.tag = 'figure'
      open.hidden = close.hidden = false
      if (caption) {
        image.attrs = image.attrs!.filter(([name]) => name !== 'title')
        const captionToken = new Token('html_inline', '', 0)
        captionToken.content = `<figcaption>${escape(caption)}</figcaption>`
        children.push(captionToken)
      }
    }
  },
)
