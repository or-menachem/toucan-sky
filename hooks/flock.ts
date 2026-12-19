import * as art from './art'
import { dice, pick } from './dice'
import type { Holiday } from './holiday'
import type { Today } from './holiday'
import { GEAR, PATTERNS, TOUCANS } from './species'
import { CARRY_S, frames, put, spotsAt, tree, tripOf } from './tree'
import type { Meals, Spot, Stop } from './tree'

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
// What all of them do for a moment when Claude is done, or when something went wrong.
const MOODS: Readonly<Record<string, string>> = {
  cheer:
    go('hop', use('H')) +
    [0, 0.5, 1].map((late, i) => go('puff', `<path stroke="${['#ffe04a', '#ff9ed2', '#7fe6ff'][i]}" d="M${[2, 18, 34][i]}-4h1m-2 1h3m-2 1h1"/>`, late)).join(''),
  fright:
    go('shake', use('B')) +
    '<path stroke="#ff5d6c" d="M18-13h4m-4 1h4m-4 1h4m-4 1h4m-3 1h2m-2 1h2m-2 2h2m-2 1h2"/><path stroke="#7fe6ff" d="M5 4h1m-2 1h3m-3 1h3m4-7h1m-2 1h3m-3 1h3"/>',
}
const ALL = Object.keys(ACTS)
const PARTY = ['dance', 'phones', 'ukulele', 'juggle', 'flip', 'coconut', 'dance']

const HAT = `<g style="opacity:var(--hat,0)">${at(13, -5, art.HAT)}</g>`
const SHADES = `<g style="opacity:var(--cool,0)">${at(17, 7, art.SHADES)}</g>`

// What a toucan wears is in every drawing of it, and shows on those that have it.
const shown = (name: string, body: string) =>
  `<g style="display:var(--${name},none)">${body}</g>`

/** Every drawing once; each toucan only points at them. With what is worn in this picture. */
export const defsFor = (
  gear: readonly string[] = [],
  patterns: readonly string[] = [],
): string => {
  const worn = (isUnder: boolean) =>
    gear
      .filter(name => (GEAR[name]?.isUnder === true) === isUnder)
      .map(name => shown(`g-${name}`, use(`g-${name}`)))
      .join('')
  const feathers = (which: 0 | 1) =>
    patterns.map(name => shown(`p-${name}`, use(`p-${name}${which}`))).join('')
  const [under, over] = [worn(true), worn(false)]

  return `<defs>${gear.map(name => `<g id="g-${name}">${GEAR[name]?.body ?? ''}</g>`).join('')}${patterns.map(name => `<g id="p-${name}0">${PATTERNS[name]?.[0] ?? ''}</g><g id="p-${name}1">${PATTERNS[name]?.[1] ?? ''}</g>`).join('')}<g id="B">${under}${art.PERCHED}${feathers(0)}${SHADES}${HAT}${over}</g><g id="H">${under}${art.HAPPY}${feathers(0)}${SHADES}${HAT}${over}</g><g id="Z">${under}${art.ASLEEP}${feathers(0)}${HAT}${over}</g><g id="F">${at(7, 5, under)}${art.FLYING}${feathers(1)}<g class="a">${art.WING_UP}</g><g class="b">${art.WING_DOWN}</g>${at(7, 5, SHADES + HAT + over)}</g>${[...Object.entries(ACTS), ...Object.entries(MOODS)].map(([name, body]) => `<g id="${name}">${body}</g>`).join('')}</defs>`
}

// What they wear on a holiday, if they have no hat of their own.
const COSTUMES: Readonly<Record<Holiday, readonly string[]>> = {
  'rosh-hashanah': ['honey', 'kippah'],
  hanukkah: ['candle', 'kippah'],
  purim: ['crown', 'pirate', 'wizard', 'cowboy', 'mask'],
  passover: ['kippah', 'matzah'],
  'yom-haatzmaut': ['flag', 'kippah'],
  'lag-baomer': ['marshmallow', 'headband'],
  shavuot: ['daisies', 'cheesecake'],
  christmas: ['santa'],
  halloween: ['witch', 'cape', 'zombie'],
  thanksgiving: ['turkey'],
  'st-patricks': ['leprechaun'],
  'july-4': ['unclesam'],
}

/** What toucan `species` wears in place `index`, two in three of them dressed for the day. */
export const outfit = (
  species: number,
  index: number,
  days: readonly Holiday[],
): readonly string[] => {
  const own = TOUCANS[species]?.gear ?? []
  const day = days[index % Math.max(1, days.length)]
  const hasHat = own.some(name => GEAR[name]?.isHat === true)
  if (day === undefined || index % 3 === 2 || hasHat) {
    return own
  }
  const all = COSTUMES[day]
  const more = all[Math.floor(index / Math.max(1, days.length)) % all.length] as string

  return own.includes(more) ? own : [...own, more]
}

export const FLOCK_CSS = `
.a,.b{animation:flap .28s step-end infinite}
.b{animation-delay:-.14s;opacity:0}
@keyframes flap{0%{opacity:1}50%{opacity:0}}
.shake{animation:shake .16s step-end var(--d) infinite}
@keyframes shake{0%{transform:translateX(-1px)}50%{transform:translateX(1px)}}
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
@keyframes early{0%{opacity:1}to{opacity:0}}
.k{transform-origin:0 -17px;animation:kflip 1.1s ease-in-out both}
.k.jump{animation-name:kjump}.k.spin{animation-name:kspin}.k.wobble{animation-name:kwobble}.k.puffup{animation-name:kpuff}.k.loop{animation:kloop 1.4s ease-in-out both}
@keyframes kflip{15%{transform:translateY(3px)}55%{transform:translateY(-24px) rotate(-200deg)}to{transform:rotate(-360deg)}}
@keyframes kjump{12%{transform:scale(1.15,.8)}35%{transform:translateY(-30px) scale(.9,1.15)}60%{transform:scale(1.2,.75)}75%{transform:translateY(-10px)}90%,to{transform:none}}
@keyframes kspin{0%,25%,50%,75%,to{transform:scaleX(1)}12%,37%,62%,87%{transform:scaleX(-1)}}
@keyframes kwobble{15%,55%{transform:rotate(22deg)}35%,75%{transform:rotate(-22deg)}90%,to{transform:none}}
@keyframes kpuff{25%,60%{transform:translateY(-8px) scale(1.65)}75%{transform:scale(.85)}to{transform:none}}
@keyframes kloop{25%{transform:translate(20px,-14px) rotate(-90deg)}50%{transform:translate(0,-34px) rotate(-180deg)}75%{transform:translate(-20px,-14px) rotate(-270deg)}to{transform:rotate(-360deg)}}`

/** What a toucan can do when it is clicked. */
export const TRICKS = ['flip', 'jump', 'spin', 'wobble', 'puffup', 'loop'] as const
export type Trick = { bird: number; number: number }
export type Mood = 'calm' | 'work' | 'cheer' | 'fright'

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

// On its perch a toucan looks to the middle; in the air, where it is going.
const face = (isLeft: boolean) => `scale:${isLeft ? -1 : 1} 1`

const COLORS = ['#ff5d9e', '#4ac8ff', '#9a6bff', '#ff9f40', '#3fcf7f']

// Which of a row's flights go by the tree: every other one that has the time
// for it, and never while another of the row is there.
const visitsIn = (
  moves: readonly Move[],
  length: number,
  places: readonly Point[],
  { feet }: Spot,
): ReadonlySet<Move> => {
  const visits = new Set<Move>()
  let free = 0
  moves.forEach((move, i) => {
    const there = move.at + legOf(places[move.from] as Point, feet)
    const leaves = there + STAY_S
    const lands = leaves + legOf(feet, places[move.to] as Point)
    const next = moves.slice(i + 1).find(one => one.bird === move.bird)?.at ?? length
    if (move.at >= free && lands < next - 1 && lands < length - 1) {
      visits.add(move)
      free = leaves + 9
    }
  })

  return visits
}

type Way = readonly [time: number, x: number, y: number]
/** What one toucan does, and goes on doing: the whole plan runs `length` seconds, round and round. */
export type Flight = {
  index: number
  home: Point
  length: number
  way: readonly Way[]
  look: readonly (readonly [time: number, isLeft: boolean])[]
  air: readonly (readonly [from: number, to: number])[]
  acts: readonly string[]
  late: number
  color: string
  /** When it bites into the fruit of which place at the tree. */
  meals: readonly (readonly [time: number, spot: number])[]
}

const legOf = ([ax, ay]: Point, [bx, by]: Point) => 1.3 + Math.hypot(ax - bx, ay - by) / 130
const STAY_S = 4.2

/**
 * The plans of `count` toucans. The same numbers always give the same plans.
 * With `spots`, those of the first rows drop by at the little tree on some of
 * their flights: each place there belongs to one row, so nobody has to wait.
 */
export const flights = (
  count: number,
  seed: number,
  isParty: boolean,
  spots: readonly Spot[] = [],
): readonly Flight[] => {
  const roll = dice(seed * 31 + count)
  const all: Flight[] = []

  PERCHES.forEach((row, group) => {
    const places = isParty ? onSpeakers(row) : row
    const birds = Math.ceil((count - group) / PERCHES.length)
    if (birds <= 0) {
      return
    }
    const { moves, length } = plan(places, birds, roll, isParty ? 5 : 10)
    const spot = isParty ? undefined : spots[group]
    const visits = spot === undefined ? new Set<Move>() : visitsIn(moves, length, places, spot)

    for (let bird = 0; bird < birds; bird++) {
      const home = places[bird] as Point
      const way: Way[] = [[0, ...home]]
      const look: [number, boolean][] = [[0, home[0] > 180]]
      const air: [number, number][] = []
      const acts: string[] = []
      const meals: [number, number][] = []

      for (const move of moves.filter(one => one.bird === bird)) {
        const a = places[move.from] as Point
        const b = places[move.to] as Point
        const lift = 14 + roll() * 16
        const fly = (from: Point, to: Point, at: number, lasts: number) => {
          way.push([at, ...from])
          for (const s of [0.2, 0.5, 0.8]) {
            way.push([
              at + lasts * s,
              from[0] + (to[0] - from[0]) * s,
              Math.max(-40, from[1] + (to[1] - from[1]) * s - lift * 4 * s * (1 - s)),
            ])
          }
          way.push([at + lasts, ...to])
        }
        let lands = move.at + move.lasts
        if (spot !== undefined && visits.has(move)) {
          const { feet, isLeft } = spot
          const there = move.at + legOf(a, feet)
          const leaves = there + STAY_S
          lands = leaves + legOf(feet, b)
          fly(a, feet, move.at, there - move.at)
          // It pecks: back a little, and in again.
          for (const peck of [0.5, 1.9, 3.3]) {
            way.push([there + peck, feet[0] + (isLeft ? 3 : -3), feet[1] - 1], [there + peck + 0.3, ...feet])
          }
          fly(feet, b, leaves, lands - leaves)
          look.push([move.at, feet[0] < a[0]], [there, isLeft], [leaves, b[0] < feet[0]], [lands, b[0] > 180])
          meals.push([there + 0.8, group])
        } else {
          fly(a, b, move.at, move.lasts)
          look.push([move.at, b[0] < a[0]], [lands, b[0] > 180])
        }
        air.push([move.at, lands])
        // What it does until this flight, from when the one before landed.
        acts.push(pick((isParty ? PARTY : ALL).filter(one => one !== acts.at(-1)), roll))
      }
      way.push([length, ...home])
      all.push({
        index: group + bird * PERCHES.length,
        home, length, way, look, air, acts, meals,
        late: roll() * 9,
        color: pick(COLORS, roll),
      })
    }
  })

  // Those nearer to the front are drawn over the others.
  return all.sort((a, b) => a.home[1] - b.home[1])
}

/** Where a toucan is `elapsed` seconds into its plan. */
export const whereIs = (flight: Flight, elapsed: number) => {
  const time = elapsed % flight.length
  const next = Math.max(1, flight.way.findIndex(([at]) => at > time))
  const [from, ax, ay] = flight.way[next - 1] as Way
  const [to, bx, by] = flight.way[next] as Way
  const t = to > from ? (time - from) / (to - from) : 0

  return {
    x: ax + (bx - ax) * t,
    y: ay + (by - ay) * t,
    isLeft: flight.look.findLast(([at]) => at <= time)?.[1] ?? false,
    isFlying: flight.air.some(([a, b]) => time >= a && time < b),
  }
}

/** The toucan at a point of the picture, the front one if there are more, or null. */
export const toucanAt = (
  all: readonly Flight[],
  elapsed: number,
  x: number,
  y: number,
): number | null => {
  let best: { index: number; far: number } | null = null
  for (const flight of all) {
    const bird = whereIs(flight, elapsed)
    const across = (x - bird.x) * (bird.isLeft ? -1 : 1)
    const up = bird.y - y
    if (across >= -20 && across <= 32 && up >= -5 && up <= 40) {
      // Two may touch: it is the one whose middle is nearer.
      const far = Math.hypot(across - 5, up - 17)
      if (best === null || far <= best.far) {
        best = { index: flight.index, far }
      }
    }
  }

  return best?.index ?? null
}

/** The tree that is being carried away: how far it had grown, and for how many seconds now. */
export type Carry = { percent: number; elapsed: number }

export type Flock = {
  /** A place in `TOUCANS` for each, in the order they came. */
  birds: readonly number[]
  /** Those from here on are just coming in. */
  firstNew: number
  seed: number
  elapsed: number
  isParty: boolean
  today: readonly Today[]
  /** The little tree, if the five-hour limit is known: how much of that is used. */
  tree: { percent: number; carry: Carry | null } | null
  mood: Mood
  trick: Trick | null
}

const mealsOf = (all: readonly Flight[]): readonly Meals[] => {
  const spots = new Map<number, { length: number; at: number[] }>()
  for (const { length, meals } of all) {
    for (const [time, spot] of meals) {
      const one = spots.get(spot) ?? { length, at: [] }
      one.at.push(time)
      spots.set(spot, one)
    }
  }

  return [...spots].map(([spot, { length, at }]) => ({ spot, length, at: at.sort((a, b) => a - b) }))
}

/** The flock, its keyframes, and the drawings it points at. */
export const flock = (
  look: Flock,
  things: readonly string[] = [],
): { css: string; body: string; defs: string; tree: string } => {
  const { birds, firstNew, seed, elapsed, isParty, today, mood, trick } = look
  const days = isParty ? [] : today.map(({ id }) => id)
  const all = flights(birds.length, seed, isParty, look.tree === null ? [] : spotsAt(look.tree.percent))
  const carry = look.tree?.carry ?? null
  const began = carry === null ? 0 : Math.max(0, elapsed - carry.elapsed)
  const gear = new Set<string>()
  const patterns = new Set<string>()
  let css = ''
  let body = ''

  // While the tree is carried off its toucans are drawn at that, not at what they were doing.
  const helping = (flight: Flight, index: number): string => {
    const { leaves, returns, way, look: turns } = tripOf(index, birds.length, carry?.percent ?? 0, seconds => whereIs(flight, began + seconds))
    css +=
      frames(`c${index}`, CARRY_S, [[0, put([way[0]?.[1] ?? 0, way[0]?.[2] ?? 0])], ...way.map(([time, x, y]): Stop => [time, put([x, y])]), [CARRY_S, put([way.at(-1)?.[1] ?? 0, way.at(-1)?.[2] ?? 0])]]) +
      frames(`t${index}`, CARRY_S, turns.map(([time, isLeft]) => [time, face(isLeft)])) +
      frames(`o${index}`, CARRY_S, [[0, 'opacity:1'], [leaves, 'opacity:0'], [returns, 'opacity:1'], [CARRY_S, 'opacity:1']]) +
      frames(`u${index}`, CARRY_S, [[0, 'opacity:0'], [leaves, 'opacity:1'], [returns, 'opacity:0'], [CARRY_S, 'opacity:0']])

    return `<g class="gone1" style="animation-name:u${index}"><g class="trip" style="animation-name:c${index}"><g class="turns" style="animation-name:t${index}">${use('F', ' x="-20" y="-32"')}</g></g></g>`
  }

  for (const flight of all) {
    const { index, home, length, acts, air } = flight
    const kind = TOUCANS[birds[index] ?? 0] ?? TOUCANS[0]
    const worn = outfit(birds[index] ?? 0, index, days)
    worn.forEach(name => gear.add(name))
    if (kind?.pattern !== undefined) {
      patterns.add(kind.pattern)
    }

    const act = (name: string) =>
      isParty || mood === 'calm'
        ? name
        : mood === 'work'
          ? index % 2 === 0
            ? 'laptop'
            : name
          : mood
    let poses = ''
    air.forEach(([start], k) => {
      const name = `v${index}${'abcdefghijklmnop'[k]}`
      const stops: Stop[] =
        k === 0
          ? // The last perch is the first one again, so it goes on there.
            [[0, 'opacity:1'], [start, 'opacity:0'], [air.at(-1)?.[1] ?? length, 'opacity:1']]
          : [[0, 'opacity:0'], [air[k - 1]?.[1] ?? 0, 'opacity:1'], [start, 'opacity:0']]
      css += frames(name, length, stops)
      poses += `<g class="v" style="animation-name:${name};opacity:${k === 0 ? 1 : 0}">${use(act(acts[k] as string))}</g>`
    })
    css +=
      frames(`m${index}`, length, flight.way.map(([time, x, y]) => [time, put([x, y])])) +
      frames(`f${index}`, length, flight.look.map(([time, isLeft]) => [time, face(isLeft)])) +
      frames(`w${index}`, length, [[0, 'opacity:0'], ...air.flatMap(([from, to]): Stop[] => [[from, 'opacity:1'], [to, 'opacity:0']])])

    const isClicked = trick?.bird === index
    const own = `<g transform="translate(-15 -34)">${poses}</g><g class="v" style="animation-name:w${index};opacity:0">${use('F', ' x="-20" y="-32"')}</g>`
    const life = `<g class="m" style="animation-name:m${index};${put(home)}"><g class="f" style="animation-name:f${index};${face(home[0] > 180)}">${isClicked ? `<g class="k ${TRICKS[(trick?.number ?? 0) % TRICKS.length]}">${own}</g>` : own}</g></g>`
    const hasHat = isParty && !worn.some(name => GEAR[name]?.isHat === true)
    const vars = [
      `--l:${length.toFixed(2)}s`,
      `--d:calc(var(--e,0s) - ${flight.late.toFixed(1)}s)`,
      kind?.colors ?? '',
      ...worn.map(name => `--g-${name}:inline`),
      kind?.pattern === undefined ? '' : `--p-${kind.pattern}:inline`,
      kind?.fade === undefined ? '' : `opacity:${kind.fade}`,
      hasHat ? `--hat:1;color:${flight.color}` : '',
      isParty && index % 3 === 1 ? '--cool:1' : '',
    ]
      .filter(one => one !== '')
      .join(';')
    const isEast = home[0] > 180
    const delay = `style="animation-delay:${((index - firstNew) * 0.5).toFixed(1)}s"`

    body +=
      index >= firstNew
        ? `<g style="${vars}"><g class="late" ${delay}>${life}</g><g class="early" ${delay}><g class="in${isEast ? ' east' : ''}" ${delay}><g style="${put(home)}"><g style="${face(isEast)}">${use('F', ' x="-20" y="-32"')}</g></g></g></g></g>`
        : `<g style="${vars}">${carry === null ? life : `<g class="gone0" style="animation-name:o${index}">${life}</g>${helping(flight, index)}`}</g>`
  }

  const grown =
    look.tree === null
      ? { css: '', body: '' }
      : tree(look.tree.percent, mealsOf(all), things, carry?.percent ?? null, birds.length)

  return { css: css + grown.css, body, defs: defsFor([...gear], [...patterns]), tree: grown.body }
}
