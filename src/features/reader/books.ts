import catalog from 'virtual:blog'

import { type Book } from '@/features/cafe/props'

export const books = catalog

export function isBookSlot(id: string): id is Book {
  return id === 'notebook' || id === 'shelf' || id === 'journal'
}
