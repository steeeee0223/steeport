import { test } from '@playwright/test'
import MarkdownIt from 'markdown-it'
import assert from 'node:assert/strict'

import { articleOutline, renderPart } from '#scripts/article-outline.mjs'

test('Markdown headings and chapters share stable, unique TOC anchors', () => {
  const md = new MarkdownIt()
  const intro = renderPart(
    md,
    '## **安裝** API\n### Repeat\n### Repeat\n> ## Quote\n\n~~~\n## Code\n~~~',
    {},
  )
  const chapter = renderPart(
    md,
    '## 安裝 API\n### [Links](https://example.org)',
    {},
    '01-start',
  )
  const outline = articleOutline({
    headings: intro.headings,
    chapters: [{ id: '01-start', title: 'Start', ...chapter }],
  })
  assert.deepEqual(
    outline.map(({ id, level }) => [id, level]),
    [
      ['article--安裝-api', 2],
      ['article--repeat', 3],
      ['article--repeat-2', 3],
      ['01-start', 2],
      ['01-start--安裝-api', 3],
      ['01-start--links', 4],
    ],
  )
  assert.match(chapter.html, /<h3 id="01-start--安裝-api">安裝 API<\/h3>/)
  assert.equal(outline.at(-1).label, 'Links')
})
