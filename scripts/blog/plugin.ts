import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

import { compileBlog } from '#scripts/blog/compile.ts'
import { root } from '#scripts/blog/metadata.ts'
import { articlePages, renderHome } from '#scripts/blog/render.tsx'

const id = 'virtual:blog'
const resolved = '\0' + id

export function blogPlugin(): Plugin {
  let compiled:
    | (ReturnType<typeof compileBlog> & {
        pages?: ReturnType<typeof articlePages>
      })
    | undefined
  return {
    name: 'steeport-blog',
    buildStart() {
      compiled = undefined
    },
    resolveId(source) {
      if (source === id) return resolved
    },
    load(source) {
      if (source !== resolved) return
      compiled ??= compileBlog()
      return `export const itineraries = ${JSON.stringify(compiled.itineraries)}; export const gallery = ${JSON.stringify(compiled.gallery)}; export default ${JSON.stringify(compiled.catalog)}`
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!ctx.filename.endsWith('/blog/index.html')) return html
        compiled ??= compileBlog()
        return renderHome(html, compiled.articles)
      },
    },
    configureServer(server) {
      server.watcher.add(root)
      function reload(file: string) {
        if (!file.startsWith(root)) return
        compiled = undefined
        const module = server.moduleGraph.getModuleById(resolved)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', reload).on('change', reload).on('unlink', reload)
      server.middlewares.use((request, response, next) => {
        const url = request.url?.split('?')[0]
        if (
          url === '/blog/' ||
          url === '/blog/index.html' ||
          !url?.startsWith('/blog/')
        )
          return next()
        compiled ??= compileBlog()
        const image = compiled.images.get(url)
        if (image) {
          response.setHeader('Content-Type', image.type)
          response.end(readFileSync(image.path))
          return
        }
        compiled.pages ??= articlePages(compiled.articles)
        const page = compiled.pages.get(url.endsWith('/') ? url : url + '/')
        if (!page) {
          response.statusCode = 404
          response.end('Article not found')
          return
        }
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        void server
          .transformIndexHtml(url, page)
          .then((html) => response.end(html), next)
      })
    },
    generateBundle(_, bundle) {
      const css = Object.values(bundle).find(
        (asset) =>
          asset.type === 'asset' && asset.names.includes('reading.css'),
      )
      const reader = Object.values(bundle).find(
        (asset) =>
          asset.type === 'chunk' &&
          asset.facadeModuleId?.endsWith('/src/features/blog/reading.tsx'),
      )
      if (!css || !reader) throw new Error('Missing Blog reader assets')
      compiled ??= compileBlog()
      for (const [url, page] of articlePages(compiled.articles))
        this.emitFile({
          type: 'asset',
          fileName: url.slice(1) + 'index.html',
          source: page
            .replace('/src/features/blog/reading.css', '/' + css.fileName)
            .replace('/src/features/blog/reading.tsx', '/' + reader.fileName),
        })
      for (const [url, image] of compiled.images)
        this.emitFile({
          type: 'asset',
          fileName: url.slice(1),
          source: readFileSync(image.path),
        })
    },
  }
}
