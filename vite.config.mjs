import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

import { booksPlugin } from '#scripts/books.mjs'

const reactFeatures = /\/src\/features\/(desktop|settings)\/.*\.tsx?$/
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    booksPlugin(),
    react({ include: reactFeatures }),
    babel({ include: reactFeatures, presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  build: {
    rolldownOptions: {
      input: [
        fileURLToPath(new URL('./desktop.html', import.meta.url)),
        fileURLToPath(new URL('./map.html', import.meta.url)),
        fileURLToPath(new URL('./monitor.html', import.meta.url)),
        fileURLToPath(new URL('./table.html', import.meta.url)),
        fileURLToPath(new URL('./index.html', import.meta.url)),
        fileURLToPath(new URL('./models/leo/index.html', import.meta.url)),
        fileURLToPath(
          new URL('./models/cat-archives/index.html', import.meta.url),
        ),
      ],
    },
  },
})
