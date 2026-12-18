/** The weekly limit as a session last heard it, kept for every session to read. */
export type Reading = { percent: number; resetsAt: number | null; at: number }

/** What the sky draws: `from` is how many toucans were here before the last arrivals. */
export type Week = {
  reading: Reading | null
  count: number
  from: number
  isParty: boolean
  /** Whole minutes until the weekly limit starts over; null when not known. */
  minutesLeft: number | null
  /** When `minutesLeft` was worked out: the sign's clock runs on from there. */
  tickedAt: number
  /** When the picture was last set to the local time. */
  drawnAt: number
}

/** What the debug sliders ask for, in this session alone; null follows the real thing. */
export type Debug = {
  isOpen: boolean
  /** Minutes after midnight. */
  minute: number | null
  percent: number | null
  /** As `Week.from`, for the flock that `percent` gives. */
  from: number
}

export type SliderProps = {
  label: string
  unit: 'time' | 'percent'
  value: number
  max: number
  step: number
  isLive: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'toucan-sky': { week: Shaped<Week>; debug: Shaped<Debug> }
  }
}
