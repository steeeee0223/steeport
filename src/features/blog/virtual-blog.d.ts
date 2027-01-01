declare module 'virtual:blog' {
  import type { Books, Itineraries, Gallery } from '@/features/blog/types'
  export const itineraries: Itineraries
  export const gallery: Gallery
  const catalog: Books
  export default catalog
}
