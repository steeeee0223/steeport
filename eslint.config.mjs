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
    files: [
      '{src,tests}/**/*.{ts,tsx}',
      'vite.config.mjs',
      'scripts/**/*.{mjs,ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { regex: '^\\.', message: 'Use a path alias for project imports.' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/{desktop,settings}/**/*.tsx'],
    plugins: { 'better-tailwindcss': tailwind },
    settings: {
      'better-tailwindcss': { entryPoint: 'src/features/desktop/desktop.css' },
    },
    rules: {
      'better-tailwindcss/no-duplicate-classes': 'error',
      'better-tailwindcss/no-conflicting-classes': 'error',
    },
  },
  {
    files: ['src/features/settings/**/*.tsx'],
    settings: { 'better-tailwindcss': { entryPoint: 'src/app/cafe.css' } },
  },
  {
    files: ['src/features/desktop/apps/playground.tsx'],
    settings: {
      'better-tailwindcss': {
        entryPoint: 'src/features/desktop/apps/playground.css',
      },
    },
  },
)
