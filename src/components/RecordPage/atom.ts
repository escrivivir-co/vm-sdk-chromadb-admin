import { atom } from 'jotai'

import type { QueryMode } from '@/lib/types'

export const queryAtom = atom('')
export const queryModeAtom = atom<QueryMode>('vector')
export const currentPageAtom = atom(1)
