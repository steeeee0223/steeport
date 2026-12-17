declare module 'winbox/src/js/winbox.js' {
  export default class WinBox {
    constructor(options: {
      root: HTMLElement
      onfocus: () => void
      title: string
      header: number
      html: string
      class: string[]
      width: number
      height: number
      top: number
      bottom: number
      x: string
      y: number
      minwidth: number
      minheight: number
      onclose: () => void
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
    close(): void
  }
}
