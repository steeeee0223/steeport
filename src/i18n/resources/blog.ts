import de from '@/i18n/resources/de/blog.json' with { type: 'json' }
import en from '@/i18n/resources/en/blog.json' with { type: 'json' }
import ko from '@/i18n/resources/ko/blog.json' with { type: 'json' }
import zh from '@/i18n/resources/zh/blog.json' with { type: 'json' }
import type { Language } from '@/shared/language'

export const blog = { en, zh, ko, de } satisfies Record<
  Language['id'],
  typeof en
>
