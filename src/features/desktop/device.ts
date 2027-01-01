// The projected iframe has its own logical resolution. Use the café viewport.
export const tabletMode = (window.frameElement ? parent : window).matchMedia(
  '(width < 768px)',
)

export function isTablet() {
  return window.frameElement?.id === 'desktop' && tabletMode.matches
}
