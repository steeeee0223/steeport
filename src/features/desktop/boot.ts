import { isTablet } from '@/features/desktop/device'
import {
  consumeRestart,
  restartDesktop,
  strings,
} from '@/features/desktop/preferences'
import { watchLanguage } from '@/shared/language'

watchLanguage(restartDesktop)
const restarting = consumeRestart()
document.getElementById('boot-message')!.textContent = restarting
  ? strings.restarting.replace('{device}', isTablet() ? 'iPad' : 'MacBook')
  : strings.starting

const desktop = import('@/features/desktop/main')
const progress = document.getElementById('boot-progress')!
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
const animation = progress.animate(
  [{ transform: 'scaleX(0.04)' }, { transform: 'scaleX(0.88)' }],
  { duration: reducedMotion ? 0 : 900, easing: 'ease-out', fill: 'forwards' },
)

if (restarting) await animation.finished
const { startDesktop } = await desktop
animation.cancel()
startDesktop()
