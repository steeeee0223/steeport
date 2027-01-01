import de from '@/i18n/resources/de/desktop.json' with { type: 'json' }
import en from '@/i18n/resources/en/desktop.json' with { type: 'json' }
import ko from '@/i18n/resources/ko/desktop.json' with { type: 'json' }
import zh from '@/i18n/resources/zh/desktop.json' with { type: 'json' }
import type { Language } from '@/shared/language'

function messages(data: typeof en) {
  function countLabel(forms: typeof data.entryCount) {
    return (count: number) =>
      (count === 1 ? forms.one : forms.other).replace('{count}', String(count))
  }
  return {
    ...data,
    entryCount: countLabel(data.entryCount),
    itemCount: countLabel(data.itemCount),
    loading: (name: string) => data.loading.replace('{name}', () => name),
    closeApp: (name: string) => data.closeApp.replace('{name}', () => name),
  }
}
export const desktop = {
  en: messages(en),
  zh: messages(zh),
  ko: messages(ko),
  de: messages(de),
} satisfies Record<Language['id'], ReturnType<typeof messages>>
