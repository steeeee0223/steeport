import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

import { blogPlugin } from '#scripts/blog/plugin.ts'

const reactFeatures = /\/src\/features\/(desktop|settings|blog)\/.*\.tsx?$/
export default defineConfig({
  appType: 'mpa',
  resolve: { tsconfigPaths: true },
  plugins: [
    blogPlugin(),
    react({ include: reactFeatures }),
    babel({ include: reactFeatures, presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  build: {
    rolldownOptions: {
      input: [
        fileURLToPath(
          new URL('./src/features/blog/reading.tsx', import.meta.url),
        ),
        fileURLToPath(
          new URL('./src/features/blog/reading.css', import.meta.url),
        ),
        fileURLToPath(new URL('./blog/index.html', import.meta.url)),
        fileURLToPath(new URL('./desktop.html', import.meta.url)),
        fileURLToPath(new URL('./map.html', import.meta.url)),
        fileURLToPath(new URL('./monitor.html', import.meta.url)),
        fileURLToPath(new URL('./table.html', import.meta.url)),
        fileURLToPath(new URL('./index.html', import.meta.url)),
      ],
    },
  },
})
