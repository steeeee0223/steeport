import type { Env, MarkdownIt } from 'markdown-it'

import type { Outline } from '@/features/blog/types'

export function renderPart(
  markdown: MarkdownIt,
  source: string,
  env: Env,
  chapterId?: string,
) {
  const headings: Outline = []
  const ids = new Set<string>()
  const tokens = markdown.parse(source, env)
  for (const [index, token] of tokens.entries()) {
    if (token.type !== 'heading_open' || token.level !== 0) continue
    const inline = tokens[index + 1]!
    const label = inline
      .children!.filter((child) =>
        ['text', 'code_inline', 'image'].includes(child.type),
      )
      .map((child) => child.content)
      .join('')
      .trim()
    if (!label) continue
    const slug =
      label
        .normalize('NFC')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-')
        .replace(/^-|-$/g, '') || 'heading'
    const base = (chapterId ?? 'article') + '--' + slug
    let id = base
    for (let n = 2; ids.has(id); n++) id = base + '-' + n
    ids.add(id)
    const level = Math.min(
      6,
      Math.max(2, Number(token.tag.slice(1))) + (chapterId ? 1 : 0),
    )
    token.tag = tokens[index + 2]!.tag = 'h' + level
    token.attrSet('id', id)
    headings.push({ id, label, level })
  }
  return {
    html: markdown.renderer.render(tokens, markdown.options, env),
    headings,
  }
}

export function articleOutline(article: {
  headings: Outline
  chapters: { id: string; title?: string; headings: Outline }[]
}) {
  return [
    ...article.headings,
    ...article.chapters.flatMap(({ id, title, headings }) => [
      { id, label: title ?? id, level: 2 },
      ...headings,
    ]),
  ]
}
