import de from '@/i18n/resources/de/cafe.json' with { type: 'json' }
import en from '@/i18n/resources/en/cafe.json' with { type: 'json' }
import ko from '@/i18n/resources/ko/cafe.json' with { type: 'json' }
import zh from '@/i18n/resources/zh/cafe.json' with { type: 'json' }
import type { Language } from '@/shared/language'

export const cafe = { en, zh, ko, de } satisfies Record<
  Language['id'],
  typeof en
>
