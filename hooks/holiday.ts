import { DECOR } from './decor'

// Which holiday it is, from the date alone: nothing is looked up anywhere.

export type Holiday = keyof typeof DECOR
/** `day` is which day of it this is, from 1; before it begins it is 0 or less. */
export type Today = { id: Holiday; day: number }

export const HOLIDAYS = Object.keys(DECOR) as readonly Holiday[]
export const HOLIDAY_NAMES: Readonly<Record<Holiday, string>> = {
  'rosh-hashanah': 'Rosh Hashanah',
  hanukkah: 'Hanukkah',
  purim: 'Purim',
  passover: 'Passover',
  'yom-haatzmaut': 'Yom HaAtzmaut',
  'lag-baomer': 'Lag BaOmer',
  shavuot: 'Shavuot',
  christmas: 'Christmas',
  halloween: 'Halloween',
  thanksgiving: 'Thanksgiving',
  'st-patricks': "St. Patrick's Day",
  'july-4': '4th of July',
}

const DAY = 86_400_000
/** Days since 1 January 1970. */
const dayOf = (year: number, month: number, date: number) =>
  Date.UTC(year, month - 1, date) / DAY
// 1970 began on a Thursday; 0 is Sunday.
const weekdayOf = (day: number) => (((day + 4) % 7) + 7) % 7

// The Hebrew calendar by its own rules: new moons of 29 days 12 hours and 793
// parts, and a new year that may wait a day or two for a better weekday.
const moonsUntil = (year: number): number => {
  const months = Math.floor((235 * year - 234) / 19)
  const parts = 12_084 + 13_753 * months
  const day = months * 29 + Math.floor(parts / 25_920)

  return (3 * (day + 1)) % 7 < 3 ? day + 1 : day
}

/** The first day of the Hebrew year, as days since 1970. */
export const roshHashanah = (year: number): number => {
  const [last, own, next] = [year - 1, year, year + 1].map(moonsUntil) as [
    number,
    number,
    number,
  ]
  const wait = next - own === 356 ? 2 : own - last === 382 ? 1 : 0

  return own + wait - 2_092_590
}

type Span = readonly [id: Holiday, first: number, before: number, days: number]

// `first` is its first day; it shows from `before` days earlier, and for `days`.
const jewish = (year: number): readonly Span[] => {
  // The Hebrew year that begins in the autumn of `year`.
  const hebrew = year + 3761
  const autumn = roshHashanah(hebrew)
  // The end of the year before it is a fixed way from its first day.
  const passover = autumn - 163
  const isLong = (roshHashanah(hebrew + 1) - autumn) % 10 === 5
  // Not on a Friday or a Saturday, nor the day after a Saturday evening.
  const fifth = passover + 20
  const off = [0, 1, 0, 0, 0, -1, -2][weekdayOf(fifth)] as number

  return [
    ['purim', passover - 30, 2, 2],
    ['passover', passover, 2, 8],
    ['yom-haatzmaut', fifth + off, 0, 1],
    ['lag-baomer', passover + 33, 0, 1],
    ['shavuot', passover + 50, 1, 2],
    ['rosh-hashanah', autumn, 3, 2],
    ['hanukkah', autumn + (isLong ? 84 : 83), 0, 8],
  ]
}

const civil = (year: number): readonly Span[] => {
  const november = dayOf(year, 11, 1)
  const thanksgiving = november + ((4 - weekdayOf(november) + 7) % 7) + 21

  return [
    ['st-patricks', dayOf(year, 3, 17), 2, 1],
    ['july-4', dayOf(year, 7, 4), 2, 1],
    ['halloween', dayOf(year, 10, 31), 6, 1],
    ['thanksgiving', thanksgiving, 3, 2],
    ['christmas', dayOf(year, 12, 25), 10, 2],
  ]
}

const within = (spans: readonly Span[], day: number): Today[] =>
  spans
    .filter(([, first, before, days]) => day >= first - before && day < first + days)
    .map(([id, first]) => ({ id, day: day - first + 1 }))

/** The holidays there are where the person is. A Jewish day begins at six in the evening. */
export const holidaysAt = (ms: number): readonly Today[] => {
  const here = new Date(ms)
  const year = here.getFullYear()
  const today = dayOf(year, here.getMonth() + 1, here.getDate())
  const jewishDay = here.getHours() >= 18 ? today + 1 : today
  const all = [
    ...within([...jewish(year - 1), ...jewish(year)], jewishDay),
    ...within(civil(year), today),
  ]

  // Two spans at most: what is there today before what is still to come.
  return all.sort((a, b) => Number(a.day < 1) - Number(b.day < 1)).slice(0, 2)
}
