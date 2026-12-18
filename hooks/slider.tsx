import type { ClientModule } from 'claude-code'

import type { SliderProps } from '../types'

type Drag = { value: number; isHeld: boolean }

const two = (n: number) => String(n).padStart(2, '0')

const wordsOf = (unit: SliderProps['unit'], value: number) =>
  unit === 'time'
    ? `${two(Math.floor(value / 60))}:${two(value % 60)}`
    : `${value}%`

/** A bar to drag, or to move with the arrow keys after a click. It posts each new value. */
const Slider: ClientModule<SliderProps, Drag> = (props, surface) => {
  const { Box, Text } = surface.elements
  const { label, unit, max, step, isLive } = props
  const { columns } = surface
  const held = surface.state
  // Under the pointer it goes by itself; let go, it shows what the sky shows.
  const value = held?.isHeld === true ? held.value : props.value

  const near = (wanted: number) =>
    Math.min(max, Math.max(0, Math.round(wanted / step) * step))

  surface.onPointer(e => {
    if (e.type === 'up') {
      surface.setState({ value, isHeld: false })

      return
    }
    if (e.button !== 'left' || (e.type === 'move' && held?.isHeld !== true)) {
      return
    }
    const across = (e.fine?.x ?? e.x + 0.5) - 0.5
    const next = near((across / Math.max(1, columns - 1)) * max)
    surface.setState({ value: next, isHeld: true })
    if (e.type === 'down' || next !== value) {
      surface.post(next)
    }
  })
  surface.onKey(e => {
    const way =
      e.key === 'right' || e.key === 'up'
        ? 1
        : e.key === 'left' || e.key === 'down'
          ? -1
          : 0
    if (way !== 0) {
      surface.post(near(value + way * step))
    }
  })

  const thumb = Math.round((value / max) * Math.max(0, columns - 1))

  return (
    <Box flexDirection="column">
      <Text>
        {`${label} `}
        <Text bold>{wordsOf(unit, value)}</Text>
        <Text dimColor>{isLive ? ' live' : ''}</Text>
      </Text>
      <Text wrap="truncate-end">
        <Text color="claude">{`${'━'.repeat(thumb)}●`}</Text>
        <Text dimColor>{'─'.repeat(Math.max(0, columns - 1 - thumb))}</Text>
      </Text>
    </Box>
  )
}

export default Slider
