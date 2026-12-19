/** As the names of `DECOR` in `hooks/decor.ts`. */
export type Holiday =
  | 'rosh-hashanah'
  | 'hanukkah'
  | 'purim'
  | 'passover'
  | 'yom-haatzmaut'
  | 'lag-baomer'
  | 'shavuot'
  | 'christmas'
  | 'halloween'
  | 'thanksgiving'
  | 'st-patricks'
  | 'july-4'

/** The weekly limit as a session last heard it, kept for every session to read. */
export type Reading = { percent: number; resetsAt: number | null; at: number }

/** Who came in which week. `ends` is the hour it ends, counted from 1970; `birds` are places in `TOUCANS`. */
export type Flocks = {
  weeks: readonly { ends: number; birds: readonly number[] }[]
}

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
  /** Which toucans these are: places in `TOUCANS`, in the order they came. */
  birds: readonly number[]
}

/** The little tree: how much of the five-hour limit is used. */
export type Tree = {
  reading: Reading | null
  /** What it shows now: 0 once the five hours of the reading are over. */
  percent: number
  minutesLeft: number | null
  /** The tree that is being carried away: how far it had grown, and since when. */
  carry: { percent: number; at: number } | null
}

/** What the debug sliders ask for, in this session alone; null follows the real thing. */
export type Debug = {
  isOpen: boolean
  /** Minutes after midnight. */
  minute: number | null
  percent: number | null
  /** As `Week.from`, for the flock that `percent` gives. */
  from: number
  holiday: Holiday | null
  isLastCall: boolean
  /** The five-hour limit, for the little tree. */
  tree: number | null
  carry: Tree['carry']
}

/** What the person has open, and the toucan they clicked last. */
export type View = {
  isAlbum: boolean
  page: number
  /** The toucan picked in the album, a place in `TOUCANS`. */
  species: number | null
  isQuiet: boolean
  /** Counts the clicks, so that each does something new. */
  clicks: number
  trick: { bird: number; number: number; at: number } | null
}

/** What this session's Claude makes the flock do. */
export type Feeling = { mood: 'calm' | 'work' | 'cheer' | 'fright'; at: number }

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
    'toucan-sky': {
      week: Shaped<Week>
      tree: Shaped<Tree>
      debug: Shaped<Debug>
      /** Whether this copy has the debug menu at all. */
      workshop: Shaped<boolean>
      /** Whether the app cannot hear clicks on the picture here, as in a cloud session. */
      deaf: Shaped<boolean>
      flocks: Shaped<Flocks>
      view: Shaped<View>
      feeling: Shaped<Feeling>
    }
  }
}
