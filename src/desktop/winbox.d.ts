declare module 'winbox/src/js/winbox.js' {
  export default class WinBox {
    constructor(options: {
      root: HTMLElement
      onfocus: () => void
      title: string
      header: number
      class: string[]
      width: number
      height: number
      top: number
      bottom: number
      x: string
      y: number
      minwidth: number
      minheight: number
      onclose: (force?: boolean) => boolean
      onminimize: (this: WinBox) => void
    })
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
}
