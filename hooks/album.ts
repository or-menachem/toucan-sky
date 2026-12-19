import type { Flocks } from '../types'
import { dice } from './dice'
import type { Today } from './holiday'
import { TOUCANS } from './species'

// Which toucans came, week by week. It is kept in the store that all sessions
// on this computer read, and the album is counted from it.

const HOUR = 3_600_000
/** How often each rarity comes, in a hundred. */
export const CHANCES = [52, 28, 13, 5.5, 1.5] as const
/** On a holiday this share of those who come are its own toucan. */
const GUESTS = 0.2

export const NO_FLOCKS: Flocks = { weeks: [] }

const isWeek = (value: unknown): boolean => {
  const one = value as Partial<Flocks['weeks'][number]> | null

  return (
    typeof one === 'object' &&
    one !== null &&
    typeof one.ends === 'number' &&
    Array.isArray(one.birds) &&
    one.birds.every(bird => Number.isInteger(bird) && bird >= 0 && bird < TOUCANS.length)
  )
}

export const isFlocks = (value: unknown): value is Flocks =>
  typeof value === 'object' &&
  value !== null &&
  Array.isArray((value as Flocks).weeks) &&
  (value as Flocks).weeks.every(isWeek)

/** The toucan that comes in place `index` of the week that ends at hour `ends`: always the same one. */
export const comes = (ends: number, index: number, today: readonly Today[]): number => {
  const roll = dice(ends * 64 + index)
  // The first few numbers of neighbouring seeds are alike.
  roll()
  roll()
  const guest = today[Math.floor(roll() * today.length)]
  if (roll() < GUESTS && guest !== undefined) {
    const own = TOUCANS.findIndex(one => one.day === guest.id)
    if (own >= 0) {
      return own
    }
  }
  let left = roll() * 100
  const rarity = CHANCES.findIndex(chance => (left -= chance) < 0)
  const all = TOUCANS.map((_, i) => i).filter(i => TOUCANS[i]?.rarity === Math.max(0, rarity))

  return all[Math.floor(roll() * all.length)] ?? 0
}

const hourOf = (ms: number) => Math.round(ms / HOUR)

/** The week that ends about then: the hour Claude gives may move a little. */
const weekOf = (flocks: Flocks, ends: number) =>
  flocks.weeks.find(week => Math.abs(week.ends - ends) <= 12)

/** `count` toucans for the week that ends at `resetsAt`, with those there already kept. */
export const grow = (
  flocks: Flocks,
  resetsAt: number,
  count: number,
  today: readonly Today[],
): { flocks: Flocks; birds: readonly number[] } => {
  const ends = hourOf(resetsAt)
  const week = weekOf(flocks, ends) ?? { ends, birds: [] }
  if (week.birds.length >= count) {
    return { flocks, birds: week.birds }
  }
  const birds = [...week.birds]
  while (birds.length < count) {
    birds.push(comes(week.ends, birds.length, today))
  }
  const weeks = [...flocks.weeks.filter(one => one !== week && one.ends !== week.ends), { ends: week.ends, birds }]

  return { flocks: { weeks }, birds }
}

/** How many of each toucan have come, in the order of `TOUCANS`. */
export const tally = (flocks: Flocks): readonly number[] => {
  const all = TOUCANS.map(() => 0)
  for (const week of flocks.weeks) {
    for (const bird of week.birds) {
      all[bird] = (all[bird] ?? 0) + 1
    }
  }

  return all
}
