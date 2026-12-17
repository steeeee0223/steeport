import catalog from 'virtual:books'

import { type Book } from './props'

export const books = catalog

export function isBookSlot(id: string): id is Book {
  return id === 'notebook' || id === 'shelf' || id === 'journal'
}
