/** The same seed gives the same numbers, from 0 to 1. */
export const dice = (seed: number): (() => number) => {
  let state = (Math.imul(Math.floor(seed) | 0, 2654435761 | 0) + 12345) >>> 0

  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const pick = <T,>(from: readonly T[], roll: () => number): T =>
  from[Math.floor(roll() * from.length)] as T
