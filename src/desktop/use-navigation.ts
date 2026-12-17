import { useState } from 'react'

export function useNavigation<T>(initial: T) {
  const [state, setState] = useState<{
    back: T[]
    current: T
    forward: T[]
    revision: number
  }>({ back: [], current: initial, forward: [], revision: 0 })
  const { back, current, forward, revision } = state
  const previous = back.at(-1)
  const next = forward[0]
  return {
    current,
    revision,
    visit: (target: T) => {
      if (target === current) setState({ ...state, revision: revision + 1 })
      else
        setState({
          back: [...back, current],
          current: target,
          forward: [],
          revision: revision + 1,
        })
    },
    back:
      previous === undefined
        ? undefined
        : () =>
            setState({
              back: back.slice(0, -1),
              current: previous,
              forward: [current, ...forward],
              revision: revision + 1,
            }),
    forward:
      next === undefined
        ? undefined
        : () =>
            setState({
              back: [...back, current],
              current: next,
              forward: forward.slice(1),
              revision: revision + 1,
            }),
  }
}
