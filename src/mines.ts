import { t } from './projects'

export function mines(root: HTMLElement) {
  root.innerHTML = `<aside><select aria-label="${t('Difficulty', '難度')}"><option>${t('Beginner', '初級')}</option><option>${t('Intermediate', '中級')}</option><option>${t('Expert', '高級')}</option></select><button aria-pressed="false">🚩</button><output></output><button>🙂</button><time>000</time></aside><div></div>`
  const select = root.querySelector('select')!,
    board = root.querySelector('div')!,
    count = root.querySelector('output')!,
    clock = root.querySelector('time')!,
    flag = root.querySelector('button')!,
    reset = root.querySelectorAll('button')[1]!
  let timer = 0
  flag.onclick = () => (flag.ariaPressed = String(flag.ariaPressed !== 'true'))
  function start() {
    clearInterval(timer)
    board.replaceChildren()
    const [w, h, n] = (
      [
        [9, 9, 10],
        [16, 16, 40],
        [30, 16, 99],
      ] as const
    )[select.selectedIndex]!
    const bombs = new Set<number>(),
      flags = new Set<number>(),
      seen = new Set<number>()
    let over = false,
      seconds = 0
    clock.textContent = '000'
    flag.ariaPressed = 'false'
    reset.textContent = '🙂'
    count.value = String(n)
    board.style.gridTemplateColumns = `repeat(${w},var(--cell))`
    const cells = Array.from({ length: w * h }, (_, i) => {
      const cell = document.createElement('button')
      cell.ariaLabel = `${(i % w) + 1}, ${Math.floor(i / w) + 1}`
      cell.onmousedown = (event) => {
        if (event.buttons === 3) chord(i)
      }
      cell.onclick = () => {
        if (seen.has(i)) return chord(i)
        if (flag.ariaPressed === 'true') mark(i)
        else reveal(i)
      }
      cell.oncontextmenu = (e) => {
        e.preventDefault()
        mark(i)
      }
      board.append(cell)
      return cell
    })
    function neighbors(i: number) {
      return [
        i - w - 1,
        i - w,
        i - w + 1,
        i - 1,
        i + 1,
        i + w - 1,
        i + w,
        i + w + 1,
      ].filter((j) => cells[j] && Math.abs((j % w) - (i % w)) <= 1)
    }
    function chord(i: number) {
      if (over || !seen.has(i)) return
      const number = Number(cells[i]!.textContent)
      const near = neighbors(i)
      if (number && near.filter((j) => flags.has(j)).length === number)
        near.forEach(reveal)
    }
    function mark(i: number) {
      if (over || seen.has(i)) return
      if (!flags.delete(i)) flags.add(i)
      cells[i]!.textContent = flags.has(i) ? '🚩' : ''
      count.value = String(n - flags.size)
    }
    function reveal(i: number) {
      if (over || seen.has(i) || flags.has(i)) return
      if (!bombs.size) {
        while (bombs.size < n) {
          const b = Math.floor(Math.random() * cells.length)
          if (b !== i) bombs.add(b)
        }
        timer = window.setInterval(
          () =>
            (clock.textContent = String(Math.min(++seconds, 999)).padStart(
              3,
              '0',
            )),
          1000,
        )
      }
      const cell = cells[i]!
      seen.add(i)
      cell.className = 'revealed'
      if (bombs.has(i) || seen.size === w * h - n) {
        over = true
        clearInterval(timer)
        reset.textContent = bombs.has(i) ? '😵' : '😎'
        for (const b of bombs)
          cells[b]!.textContent = bombs.has(i) ? '💣' : '🚩'
        if (bombs.has(i)) return
      }
      const near = neighbors(i)
      const total = near.filter((j) => bombs.has(j)).length
      if (total) {
        cell.title = t(
          'Click or press both mouse buttons to open neighbors when flags match',
          '旗數符合時，點一下或同時按左右鍵即可翻開周圍未插旗的格子',
        )
        cell.textContent = String(total)
        cell.style.color = [
          '',
          'blue',
          'green',
          'red',
          'navy',
          'maroon',
          'teal',
          'black',
          'gray',
        ][total]!
      } else near.forEach(reveal)
    }
  }
  select.onchange = start
  reset.onclick = start
  start()
  return () => clearInterval(timer)
}
