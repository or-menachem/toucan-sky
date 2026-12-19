import type { ClientModule } from 'claude-code'

/**
 * Lies over the picture and draws nothing. It posts where a press lands, as two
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
    surface.post({
      x: (e.fine?.x ?? e.x + 0.5) / columns,
      y: (e.fine?.y ?? e.y + 0.5) / rows,
    })
  })

  return (
    <Box width="100%" height="100%">
      <Text> </Text>
    </Box>
  )
}

export default Touch
