import type { Reading } from '../types'

// Where the week is going. It is worked out from the same two figures the sign
// shows, on this computer.

const WEEK = 604_800_000
const DAY = 86_400_000
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
// Sooner than this one busy hour would look like a whole busy week.
const TOO_SOON = WEEK * 0.04

/** The last day of the week, with something left to use. */
export const isLastCall = (reading: Reading | null, now: number): boolean =>
  reading !== null &&
  reading.resetsAt !== null &&
  reading.resetsAt > now &&
  reading.resetsAt - now <= DAY &&
  reading.percent < 99.5

const midnight = (ms: number) => {
  const date = new Date(ms)

  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
}

/** `at` as someone says it at `now`: "today around 14:00", "on Thursday around 9:00". */
const when = (at: number, now: number): string => {
  const near = new Date(Math.round(at / 3_600_000) * 3_600_000)
  const days = Math.round((midnight(near.getTime()) - midnight(now)) / DAY)
  const day =
    days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `on ${DAYS[near.getDay()]}`

  return `${day} around ${near.getHours()}:00`
}

/** What the week comes to if it goes on as it did, or null when that cannot be said. */
export const forecast = (reading: Reading | null, now: number): string | null => {
  if (reading === null || reading.resetsAt === null || reading.resetsAt <= now || reading.percent >= 99.5) {
    return null
  }
  const began = reading.resetsAt - WEEK
  const gone = now - began
  if (gone < TOO_SOON || reading.percent < 1) {
    return 'The forecast comes once the week has got going'
  }
  const total = (reading.percent * WEEK) / gone

  return total >= 100
    ? `At this pace you run out ${when(Math.max(now, began + (gone * 100) / reading.percent), now)}`
    : `At this pace you finish the week at ${Math.round(total)}%`
}
