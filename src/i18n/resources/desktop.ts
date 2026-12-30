import { de } from '@/i18n/resources/de/desktop'
import { en } from '@/i18n/resources/en/desktop'
import { ko } from '@/i18n/resources/ko/desktop'
import { zh } from '@/i18n/resources/zh/desktop'
import type { Language } from '@/shared/language'

export const desktop = { en, zh, ko, de } satisfies Record<
  Language['id'],
  typeof en
>
