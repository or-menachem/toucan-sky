import * as art from './art'

type Point = readonly [x: number, y: number]

// Where feet can go: limbs, the leaves of the tree tops, the log and the grass.
// Neighbours touch a little at most. Each row of four is shared by up to three
// toucans, so one place is always free to fly to, and the first toucans of the
// week take the first place of each row.
export const PERCHES: readonly (readonly Point[])[] = [
  [[96, 110], [212, 211], [264, 54], [74, 236]],
  [[264, 101], [124, 236], [62, 153], [341, 12]],
  [[152, 211], [96, 56], [256, 147], [336, 236]],
  [[104, 153], [320, 56], [236, 236], [95, 14]],
  [[300, 147], [84, 204], [58, 111], [306, -30]],
  [[286, 236], [40, 56], [226, 100], [57, 14]],
  [[265, 12], [24, 236], [134, 110], [303, 12]],
  [[278, 204], [54, -28], [302, 102], [19, 14]],
]
// At the party the speakers stand in the two corners, and toucans stand on them.
const onSpeakers = (places: readonly Point[]): readonly Point[] =>
  places.map(([x, y]) => [x, y === 236 && (x < 30 || x > 330) ? 191 : y])

/** The room a toucan on a perch takes up; it looks to the middle. */
export const roomOf = ([x, y]: Point) => ({
  left: x > 180 ? x - 28 : x - 15,
  right: x > 180 ? x + 15 : x + 28,
  top: y - 34,
  bottom: y,
})

const use = (id: string, more = '') => `<use href="#${id}"${more}/>`
const at = (x: number, y: number, body: string) =>
  `<g transform="translate(${x} ${y})">${body}</g>`
// A part that moves by the keyframes of class `c`, `late` seconds behind.
const go = (c: string, body: string, late = 0) =>
  `<g class="${c}"${late === 0 ? '' : ` style="animation-delay:calc(var(--d) - ${late}s)"`}>${body}</g>`

// What a toucan gets up to. Each is drawn where its sprite is, feet at (15, 34).
const ACTS: Readonly<Record<string, string>> = {
  juggle:
    go('nod', use('H')) +
    [0, 0.4, 0.8].map((late, i) => go('toss', `<path stroke="${['#ff5d6c', '#ffe04a', '#4ac8ff'][i]}" d="M1 0h3M0 1h5M0 2h5M0 3h5M1 4h3"/>`, late)).join('') +
    at(17, 20, go('tap', art.ARM)),
  laptop:
    use('B') + at(25, 22, art.LAPTOP) + at(16, 21, go('tap', art.ARM)) +
    go('puff', '<path stroke="#7dff9a" d="M34 17h2m2 0h4m-9 2h5"/>'),
  ukulele:
    go('nod', use('H')) + at(10, 18, art.UKULELE) + at(12, 19, go('strum', art.ARM)) +
    go('puff', at(32, 2, art.NOTES[1] ?? '')) + go('puff', at(24, -2, art.NOTES[2] ?? ''), 1.2),
  phones:
    go('turn', go('nod', use('H') + at(11, 0, art.PHONES))) +
    go('puff', at(30, -4, art.NOTES[0] ?? ''), 0.6),
  book:
    use('B') + at(25, 17, art.BOOK) + go('page', '<path stroke="#ffffff" d="M33 18h5m-5 1h5m-5 1h5m-5 1h5m-5 1h5m-5 1h5"/>') +
    at(15, 21, art.ARM),
  bubbles:
    use('H') +
    [0, 0.8, 1.6].map(late => go('drift', '<path stroke="#e8fbff" d="M2 0h3M1 1h1m3 0h1M0 2h1m1 0h1m3 0h1M0 3h1m5 0h1M0 4h1m5 0h1M1 5h1m3 0h1M2 6h3"/>', late)).join(''),
  nap:
    go('doze', use('Z')) +
    [0, 1.1].map(late => go('puff', '<path stroke="#ffffff" d="M30 0h5m-2 1h1m-2 1h1m-2 1h1m-2 1h5"/>', late)).join('') +
    go('snore', '<path stroke="#bfeaff" d="M39 13h3m-4 1h5m-5 1h5m-5 1h5m-4 1h3"/>'),
  flip: go('flip', use('H')),
  coconut:
    go('sip', use('H')) + at(29, 15, art.COCONUT) + at(16, 20, art.ARM) +
    go('puff', '<path stroke="#ff6b8b" d="M30-4h2m1 0h2m-5 1h5m-5 1h5m-4 1h3m-2 1h1"/>'),
  yoyo:
    use('H') + at(16, 18, go('tap', art.ARM)) +
    go('yoyo', '<path stroke="#f4f4f4" d="M30-12h1m-1 1h1m-1 1h1m-1 1h1m-1 1h1m-1 1h1m-1 1h1m-1 1h1m-1 1h1m-1 1h1m-1 1h1m-1 1h1"/><path stroke="#ff5d6c" d="M29 0h3m-4 1h5m-5 1h5m-5 1h5m-4 1h3"/>'),
  dance: go('turn', go('hop', use('H'))),
}
const ALL = Object.keys(ACTS)
const PARTY = ['dance', 'phones', 'ukulele', 'juggle', 'flip', 'coconut', 'dance']

const HAT = `<g style="opacity:var(--hat,0)">${at(13, -5, art.HAT)}</g>`
const SHADES = `<g style="opacity:var(--cool,0)">${at(17, 7, art.SHADES)}</g>`

/** Every drawing once; each toucan only points at them. */
export const FLOCK_DEFS = `<defs><g id="B">${art.PERCHED}${SHADES}${HAT}</g><g id="H">${art.HAPPY}${SHADES}${HAT}</g><g id="Z">${art.ASLEEP}${HAT}</g><g id="F">${art.FLYING}<g class="a">${art.WING_UP}</g><g class="b">${art.WING_DOWN}</g>${at(7, 5, SHADES + HAT)}</g>${ALL.map(name => `<g id="${name}">${ACTS[name]}</g>`).join('')}</defs>`

export const FLOCK_CSS = `
.a,.b{animation:flap .28s step-end infinite}
.b{animation-delay:-.14s;opacity:0}
@keyframes flap{0%{opacity:1}50%{opacity:0}}
.m,.f,.v{animation:none var(--l) step-end var(--e,0s) infinite}
.m{animation-timing-function:linear}
.nod,.tap,.strum,.turn,.hop,.flip,.sip,.yoyo,.doze,.snore,.page,.toss,.puff,.drift{animation:nod .8s step-end var(--d) infinite}
@keyframes nod{50%{transform:translateY(1px)}}
.tap{animation-name:tap;animation-duration:.32s}
@keyframes tap{50%{transform:translateY(-2px)}}
.strum{animation-name:strum;animation-duration:.5s}
@keyframes strum{50%{transform:translate(1px,3px)}}
.turn{animation-name:turn;animation-duration:2.8s;transform-origin:16px 34px}
@keyframes turn{50%{transform:scaleX(-1)}}
.hop{animation:hop .7s ease-out var(--d) infinite}
@keyframes hop{50%{transform:translateY(-6px)}}
.flip{animation:flip 2.6s ease-in-out var(--d) infinite;transform-origin:17px 20px}
@keyframes flip{0%,45%{transform:none}52%{transform:translateY(2px)}72%{transform:translateY(-20px) rotate(-190deg)}92%,to{transform:rotate(-360deg)}}
.sip{animation-name:sip;animation-duration:2.2s}
@keyframes sip{40%{transform:translate(1px,1px)}80%{transform:none}}
.yoyo{animation:yoyo 1.3s ease-in-out var(--d) infinite alternate}
@keyframes yoyo{from{transform:translateY(20px)}to{transform:translateY(31px)}}
.doze{animation:doze 3.4s ease-in-out var(--d) infinite alternate;transform-origin:15px 34px}
@keyframes doze{to{transform:scaleY(.94)}}
.snore{animation:snore 3.4s ease-in-out var(--d) infinite alternate;transform-origin:38px 13px}
@keyframes snore{from{transform:scale(.2)}to{transform:scale(1.5)}}
.page{animation:page 2.4s ease-in var(--d) infinite;transform-origin:33px 20px}
@keyframes page{0%,55%{transform:none}80%,to{transform:scaleX(-1)}}
.toss{animation:toss 1.2s linear var(--d) infinite}
@keyframes toss{0%{transform:translate(27px,17px)}20%{transform:translate(30px,-5px)}40%{transform:translate(34px,-13px)}60%{transform:translate(38px,-5px)}80%{transform:translate(40px,17px)}to{transform:translate(27px,17px)}}
.puff{animation:puff 2.4s linear var(--d) infinite}
@keyframes puff{0%{transform:translateY(5px);opacity:0}20%{opacity:1}70%{opacity:1}to{transform:translateY(-12px);opacity:0}}
.drift{animation:bubble 2.4s linear var(--d) infinite}
@keyframes bubble{0%{transform:translate(42px,8px) scale(.2)}25%{transform:translate(45px,4px)}90%{opacity:1}to{transform:translate(54px,-22px);opacity:0}}
.in{animation:fromWest 2.6s ease-out both}
.in.east{animation-name:fromEast}
@keyframes fromWest{0%{transform:translate(-340px,-70px)}60%{transform:translate(-70px,-34px)}to{transform:none}}
@keyframes fromEast{0%{transform:translate(340px,-70px)}60%{transform:translate(70px,-34px)}to{transform:none}}
.late{animation:late 2.6s step-end both}
@keyframes late{0%{opacity:0}to{opacity:1}}
.early{opacity:0;animation:early 2.6s step-end both}
@keyframes early{0%{opacity:1}to{opacity:0}}`

/** The same seed gives the same flock. */
const dice = (seed: number) => {
  let state = (Math.floor(seed) * 2654435761 + 12345) >>> 0

  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Move = { bird: number; from: number; to: number; at: number; lasts: number }

/**
 * Who flies where, and when, for `birds` toucans that share four places. They
 * take turns, each into a place that is free, until all are where they began:
 * then it can run round and round with no jump. `rest` is about how many seconds
 * each stays in a place.
 */
export const plan = (
  places: readonly Point[],
  birds: number,
  roll: () => number,
  rest = 10,
): { moves: Move[]; length: number } => {
  const where = Array.from({ length: birds }, (_, i) => i)
  const free = places.map((_, i) => i).slice(birds)
  const began = `${where}/${free}`
  const moves: Move[] = []
  const pause = () => (rest + roll() * rest * 0.9) / birds
  let time = pause()

  do {
    for (let bird = 0; bird < birds; bird++) {
      const from = where[bird] as number
      const to = free.shift() as number
      const [ax, ay] = places[from] as Point
      const [bx, by] = places[to] as Point
      const lasts = 1.3 + Math.hypot(ax - bx, ay - by) / 130
      moves.push({ bird, from, to, at: time, lasts })
      where[bird] = to
      free.push(from)
      time += pause()
    }
  } while (`${where}/${free}` !== began || moves.length < birds * 4)

  return { moves, length: time + 4 }
}

type Stop = readonly [time: number, css: string]
const frames = (name: string, length: number, stops: readonly Stop[]) => {
  const rules = new Map<string, string[]>()
  for (const [time, css] of stops) {
    const at = `${Number(((time / length) * 100).toFixed(2))}%`
    rules.set(css, [...(rules.get(css) ?? []), at])
  }

  return `@keyframes ${name}{${[...rules].map(([css, at]) => `${at.join()}{${css}}`).join('')}}`
}

const put = ([x, y]: readonly [number, number]) =>
  `translate:${Math.round(x)}px ${Math.round(y)}px`
// On its perch a toucan looks to the middle; in the air, where it is going.
const face = (isLeft: boolean) => `scale:${isLeft ? -1 : 1} 1`
const looks = ([x]: Point) => face(x > 180)

const pick = <T,>(from: readonly T[], roll: () => number): T =>
  from[Math.floor(roll() * from.length)] as T

const COLORS = ['#ff5d9e', '#4ac8ff', '#9a6bff', '#ff9f40', '#3fcf7f']

/** `count` toucans, those from `firstNew` on just coming in, and their keyframes. */
export const flock = (
  count: number,
  firstNew: number,
  seed: number,
  isParty: boolean,
): { css: string; body: string } => {
  const roll = dice(seed * 31 + count)
  let css = ''
  const bodies: { y: number; body: string }[] = []

  PERCHES.forEach((row, group) => {
    const places = isParty ? onSpeakers(row) : row
    const birds = Math.ceil((count - group) / PERCHES.length)
    if (birds <= 0) {
      return
    }
    const { moves, length } = plan(places, birds, roll, isParty ? 5 : 10)

    for (let bird = 0; bird < birds; bird++) {
      const index = group + bird * PERCHES.length
      const own = moves.filter(move => move.bird === bird)
      const home = places[bird] as Point
      const path: Stop[] = [[0, put(home)]]
      const look: Stop[] = [[0, looks(home)]]
      const air: Stop[] = [[0, 'opacity:0']]
      let last = ''
      let poses = ''

      own.forEach((move, k) => {
        const a = places[move.from] as Point
        const b = places[move.to] as Point
        const lift = 14 + roll() * 16
        path.push([move.at, put(a)])
        for (const s of [0.2, 0.5, 0.8]) {
          path.push([
            move.at + move.lasts * s,
            put([
              a[0] + (b[0] - a[0]) * s,
              Math.max(-40, a[1] + (b[1] - a[1]) * s - lift * 4 * s * (1 - s)),
            ]),
          ])
        }
        const lands = move.at + move.lasts
        path.push([lands, put(b)])
        look.push([move.at, face(b[0] < a[0])], [lands, looks(b)])
        air.push([move.at, 'opacity:1'], [lands, 'opacity:0'])

        // What it does until this flight, from when the one before landed.
        const before = own[k - 1]
        const name = `v${index}${'abcdefghijklmnop'[k]}`
        const act = pick((isParty ? PARTY : ALL).filter(one => one !== last), roll)
        last = act
        const since = before === undefined ? 0 : before.at + before.lasts
        const shown: Stop[] =
          k === 0
            ? // The last perch is the first one again, so it goes on there.
              [[0, 'opacity:1'], [move.at, 'opacity:0'], [(own.at(-1) as Move).at + (own.at(-1) as Move).lasts, 'opacity:1']]
            : [[0, 'opacity:0'], [since, 'opacity:1'], [move.at, 'opacity:0']]
        css += frames(name, length, shown)
        poses += `<g class="v" style="animation-name:${name};opacity:${k === 0 ? 1 : 0}">${use(act)}</g>`
      })
      path.push([length, put(home)])
      css += frames(`m${index}`, length, path) + frames(`f${index}`, length, look) + frames(`w${index}`, length, air)

      const hasHat = isParty || (count >= 12 && index % 3 === 0)
      const isCool = index % (isParty ? 3 : 7) === 1
      const isNew = index >= firstNew
      const wait = isNew ? ((index - firstNew) * 0.5).toFixed(1) : ''
      const life = `<g class="m" style="animation-name:m${index};${put(home)}"><g class="f" style="animation-name:f${index};${looks(home)}"><g transform="translate(-15 -34)">${poses}</g><g class="v" style="animation-name:w${index};opacity:0">${use('F', ' x="-20" y="-32"')}</g></g></g>`
      const vars = `--l:${length.toFixed(2)}s;--d:calc(var(--e,0s) - ${(roll() * 9).toFixed(1)}s)${hasHat ? `;--hat:1;color:${pick(COLORS, roll)}` : ''}${isCool ? ';--cool:1' : ''}`
      const isEast = home[0] > 180
      const delay = `style="animation-delay:${wait}s"`

      bodies.push({
        y: home[1],
        body: isNew
          ? `<g style="${vars}"><g class="late" ${delay}>${life}</g><g class="early" ${delay}><g class="in${isEast ? ' east' : ''}" ${delay}><g style="${put(home)}"><g style="${face(isEast)}">${use('F', ' x="-20" y="-32"')}</g></g></g></g></g>`
          : `<g style="${vars}">${life}</g>`,
      })
    }
  })

  return {
    css,
    body: bodies
      .sort((a, b) => a.y - b.y)
      .map(one => one.body)
      .join(''),
  }
}
