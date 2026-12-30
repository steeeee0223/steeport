declare module 'virtual:blog' {
  interface Chapter {
    id: string
    title?: string
    date?: string
    html: string
    text: string
  }

  interface ArticleContent<T extends Chapter = Chapter> {
    title: string
    label: string
    language: string
    url: string
    chapters: T[]
  }

  export const itineraries: Record<
    string,
    ArticleContent<Chapter & { date: string }>
  >
  export const gallery: {
    date: string
    src: string
    url: string
    labels: Record<
      'en' | 'zh' | 'ko' | 'de',
      { title: string; caption: string }
    >
  }[]

  const catalog: Partial<
    Record<import('@/features/cafe/props').Book, ArticleContent>
  >
  export default catalog
}
