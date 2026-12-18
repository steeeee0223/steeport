declare module 'winbox/src/js/winbox.js' {
  export interface WinBoxBounds {
    width: number
    height: number
    minwidth: number
    minheight: number
    maxwidth: number
    maxheight: number
  }

  interface WinBoxOptions extends WinBoxBounds {
    root: HTMLElement
    overflow: boolean
    onmove: (this: WinBox, x: number, y: number) => void
    onfocus: () => void
    title: string
    header: number
    class: string[]
    top: number
    bottom: number
    x: string
    y: number
    onclose: (force?: boolean) => boolean
    onminimize: (this: WinBox) => void
  }

  interface WinBox extends WinBoxBounds {
    x: number
    y: number
    resize(width?: number, height?: number, skipUpdate?: boolean): this
    move(x?: number, y?: number): this
    body: HTMLElement
    dom: HTMLElement
    min: boolean
    max: boolean
    focused: boolean
    minimize(): void
    maximize(): void
    restore(): void
    focus(): void
    hide(): void
    show(): void
    close(force?: boolean): void
  }

  const WinBox: new (options: WinBoxOptions) => WinBox
  export default WinBox
}
