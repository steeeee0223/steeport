declare module 'virtual:books' {
  interface Chapter {
    id: string
    title?: string
    date?: string
    html: string
    text: string
  }

  interface BookContent {
    title: string
    label: string
    language: string
    url: string
    chapters: Chapter[]
  }

  export const itineraries: Record<string, BookContent>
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
    Record<import('@/features/cafe/props').Book, BookContent>
  >
  export default catalog
}
