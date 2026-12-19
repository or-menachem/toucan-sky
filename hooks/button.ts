import { FRAME, TOP } from './frame'

// The button that opens the album: a book in the top right corner of the
// picture. It is drawn here, and `touch.tsx` hears the press.

const INKS: Readonly<Record<string, string>> = {
  k: '#14141f',
  c: '#3aa99a',
  C: '#1f6b62',
  w: '#fff3d0',
  W: '#ffffff',
  y: '#ffd84a',
  o: '#ff9a2e',
  r: '#e23b3b',
}
const BOOK = [
  '.kkkkkkkkkkkkkkkk',
  'kCcccccccccccccck',
  'kCccckkkkccccccck',
  'kCcckkkkkkoooocck',
  'kCcckkkWkkooooock',
  'kCcckkkkkkcccoock',
  'kCcckkyyykccccrck',
  'kCcckkyyyycccccck',
  'kCcckkkyyccccccck',
  'kCcccccccccccccck',
  'kCkkkkkkkkkkkkkkk',
  'kCwwwwwwwwwwwwwwk',
  'kkwwwwwwwwwwwwwwk',
  '.kkkkkkkkkkkkkkkk',
]
const BOX = { x: 325, y: TOP + 6, width: 25, height: 22 }

const paths = (): string =>
  Object.entries(INKS)
    .map(([ink, color]) => {
      let d = ''
      BOOK.forEach((row, y) => {
        for (const run of row.matchAll(new RegExp(`${ink}+`, 'g'))) {
          d += `M${BOX.x + 4 + run.index} ${BOX.y + 4 + y}h${run[0].length}v1h-${run[0].length}z`
        }
      })

      return `<path fill="${color}" d="${d}"/>`
    })
    .join('')

export const ALBUM_BUTTON: string = (() => {
  const { x, y, width, height } = BOX

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" ${FRAME}>` +
    `<path fill="#ffffff" d="M${x + 1} ${y - 1}h${width - 2}v1h1v1h1v${height - 2}h-1v1h-1v1h-${width - 2}v-1h-1v-1h-1v-${height - 2}h1v-1h1z"/>` +
    `<path fill="#2a3a6a" d="M${x + 1} ${y}h${width - 2}v1h1v${height - 2}h-1v1h-${width - 2}v-1h-1v-${height - 2}h1z"/>${paths()}</svg>`
  )
})()

/** Whether a point of the picture is on the button, or as good as. */
export const isOnAlbum = (x: number, y: number): boolean =>
  x >= BOX.x - 4 && y <= BOX.y + BOX.height + 4
