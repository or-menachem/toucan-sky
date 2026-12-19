import type { ClientModule } from 'claude-code'

// The desktop app makes this as high as what it draws, up to the room it lies
// in. So it draws something higher than any picture: drawing less would leave
// all but the top line of the picture deaf to clicks.
const TALL = 200

/**
 * Lies over a picture and shows nothing. It posts where a press lands, as two
 * parts of 1 from the left and from the top; who sits there is worked out in
 * `register.tsx`.
 */
const Touch: ClientModule = (_, surface) => {
  const { Box, Text } = surface.elements
  const { columns, rows } = surface

  surface.onPointer(e => {
    if (e.type !== 'down' || e.button !== 'left' || columns <= 0 || rows <= 0) {
      return
    }
    // Both counts leave out the last part of a cell: half of one, on average.
    surface.post({
      x: (e.fine?.x ?? e.x + 0.5) / (columns + 0.5),
      y: (e.fine?.y ?? e.y + 0.5) / (rows + 0.5),
    })
  })

  return (
    <Box width="100%" height={TALL}>
      <Text> </Text>
    </Box>
  )
}

export default Touch
