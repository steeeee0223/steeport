import tailwind from 'eslint-plugin-better-tailwindcss'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['.local/', 'dist/', 'playwright-report/', 'test-results/'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      tseslint.configs.recommendedTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['src/desktop/**/*.tsx'],
    plugins: { 'better-tailwindcss': tailwind },
    settings: {
      'better-tailwindcss': { entryPoint: 'src/desktop/desktop.css' },
    },
    rules: {
      'better-tailwindcss/no-duplicate-classes': 'error',
      'better-tailwindcss/no-conflicting-classes': 'error',
    },
  },
  {
    files: ['src/desktop/apps/playground.tsx'],
    settings: {
      'better-tailwindcss': { entryPoint: 'src/desktop/apps/playground.css' },
    },
  },
)
