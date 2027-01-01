import { hydrateRoot } from 'react-dom/client'

import { Contents } from '@/features/blog/contents'
import type { Outline } from '@/features/blog/types'
import { language } from '@/features/desktop/preferences'
import { blog } from '@/i18n/resources/blog'

const aside = document.querySelector<HTMLElement>('aside[data-outline]')
if (aside)
  hydrateRoot(
    aside,
    <Contents
      toc={JSON.parse(aside.dataset.outline!) as Outline}
      heading={blog[language.id].onThisPage}
    />,
  )
if (document.querySelector('[data-model-viewer]'))
  void import('@/features/leo/cat-model')
