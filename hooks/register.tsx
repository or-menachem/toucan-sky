import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { Debug, Feeling, Flocks, Reading, Tree, View, Week } from '../types'
import { NO_FLOCKS, comes, grow, isFlocks, tally } from './album'
import { ALBUM_BUTTON, isOnAlbum } from './button'
import { flights, toucanAt } from './flock'
import { FRAME, TOP } from './frame'
import { HOLIDAYS, HOLIDAY_NAMES, holidaysAt } from './holiday'
import type { Today } from './holiday'
import { forecast, isLastCall } from './pace'
import { partySign } from './party'
import {
  MAX_TOUCANS,
  PERCENT_EACH,
  backdrop,
  isPartyAt,
  partyBackdrop,
  portrait,
  toucans,
  toucansFor,
} from './scene'
import { countdown, sign } from './sign'
import { localSeconds } from './sky'
import { RARITIES, TOUCANS } from './species'
import { CARRY_S, growthAt, noteAt, spotsAt } from './tree'

// Nothing here may ever use up any of the weekly limit: no call to a model or
// an agent, and no word added to what Claude reads. A test holds it to that.

const PANE = 'toucan-sky'
const TITLE = 'Toucan sky'
const SHARED = 'week-1'
const SHARED_FIVE = 'five-1'
const KEPT = 'flocks-1'
const QUIET = 'quiet-1'
const CALLED = 'last-call-1'
const CHECK_MS = 10_000
// The sky runs on by itself. This sets it right again after the computer slept.
const REDRAW_MS = 900_000
const EMPTY: Week = {
  reading: null,
  count: 0,
  from: 0,
  isParty: false,
  minutesLeft: null,
  tickedAt: 0,
  drawnAt: 0,
  birds: [],
}
const week = atom({ plugin: 'toucan-sky', key: 'week' } as const, EMPTY, {
  shape: 'week-5',
})
const NO_TREE: Tree = { reading: null, percent: 0, minutesLeft: null, carry: null }
const tree = atom({ plugin: 'toucan-sky', key: 'tree' } as const, NO_TREE, {
  shape: 'tree-1',
})
const LIVE: Debug = {
  isOpen: false,
  minute: null,
  percent: null,
  from: 0,
  holiday: null,
  isLastCall: false,
  tree: null,
  carry: null,
}
const debug = atom({ plugin: 'toucan-sky', key: 'debug' } as const, LIVE, {
  shape: 'debug-3',
})
// The debug menu is for whoever works on the mod: it is only there if this file
// is in the mod's folder. Git leaves the file out, so nobody gets it with a copy.
const DEBUG_FILE = '.debug'
const workshop = atom({ plugin: 'toucan-sky', key: 'workshop' } as const, false, {
  shape: 'workshop-1',
})
const deaf = atom({ plugin: 'toucan-sky', key: 'deaf' } as const, false, {
  shape: 'deaf-1',
})
const flocks = atom({ plugin: 'toucan-sky', key: 'flocks' } as const, NO_FLOCKS, {
  shape: 'flocks-1',
})
const VIEW: View = {
  isAlbum: false,
  page: 0,
  species: null,
  isQuiet: false,
  clicks: 0,
  trick: null,
}
const view = atom({ plugin: 'toucan-sky', key: 'view' } as const, VIEW, {
  shape: 'view-1',
})
const CALM: Feeling = { mood: 'calm', at: 0 }
const feeling = atom({ plugin: 'toucan-sky', key: 'feeling' } as const, CALM, {
  shape: 'feeling-1',
})
const LAST_MINUTE = 1435
/** How long a trick stays in the picture. */
const TRICK_MS = 2_500
const CHEER_MS = 4_000
const FRIGHT_MS = 3_000
// Tools fail often while Claude works; the flock is not that jumpy.
const FRIGHT_AGAIN_MS = 60_000
const SQUAWKS = 5
const PAGE = 20
const ACROSS = 4
const STEP_MS = 60

const isReading = (value: unknown): value is Reading => {
  const one = value as Partial<Reading> | null | undefined

  return (
    typeof one === 'object' &&
    one !== null &&
    typeof one.percent === 'number' &&
    typeof one.at === 'number' &&
    (one.resetsAt === null || typeof one.resetsAt === 'number')
  )
}

const readingOf = (
  limits: readonly SessionRateLimit[],
  kind: 'seven_day' | 'five_hour',
  at: number,
): Reading | null => {
  const limit = limits.find(one => one.kind === kind)

  if (limit === undefined) {
    return null
  }

  const resets = Date.parse(limit.resetsAt ?? '')

  return {
    percent: limit.percentUsed,
    resetsAt: Number.isNaN(resets) ? null : resets,
    at,
  }
}

// Once its week is over a reading says nothing about the new one.
const percentAt = (reading: Reading | null, now: number): number =>
  reading === null || (reading.resetsAt !== null && reading.resetsAt <= now)
    ? 0
    : reading.percent

const show = async ($: EngineInterface, reading: Reading | null) => {
  const now = await $.clock.now()
  const held = await read($, week)
  const latest =
    reading !== null && reading.at >= (held.reading?.at ?? 0)
      ? reading
      : held.reading
  const percent = percentAt(latest, now)
  const count = toucansFor(percent)
  const isParty = isPartyAt(percent)
  const resetsAt = latest?.resetsAt ?? 0
  const minutesLeft =
    resetsAt > now ? Math.ceil((resetsAt - now) / 60_000) : null

  const today = holidaysAt(now)
  // Every session reads the same list of who came, and adds to it the same way.
  const stored = await $.store.get(KEPT)
  const before = isFlocks(stored) ? stored : NO_FLOCKS
  const grown =
    resetsAt > now
      ? grow(before, resetsAt, count, today)
      : { flocks: before, birds: [] }
  const birds = birdsFor(grown.birds, count, resetsAt, today)
  if (grown.flocks !== before) {
    await $.store.set(KEPT, grown.flocks)
  }
  if (JSON.stringify(grown.flocks) !== JSON.stringify(await read($, flocks))) {
    await update($, flocks, () => grown.flocks)
  }

  const isChange = count !== held.count || isParty !== held.isParty
  const isStale = Math.abs(now - held.drawnAt) >= REDRAW_MS

  if (
    !isStale &&
    latest === held.reading &&
    count === held.count &&
    isParty === held.isParty &&
    minutesLeft === held.minutesLeft &&
    birds.join() === held.birds.join()
  ) {
    return
  }

  await update($, week, was => ({
    reading: latest,
    count,
    isParty,
    minutesLeft,
    birds,
    tickedAt: now,
    drawnAt: isChange || isStale ? now : was.drawnAt,
    // Toucans that came before this session are already on their branches.
    from:
      was.reading === null || count < was.count
        ? count
        : count > was.count
          ? was.count
          : isStale
            ? count
            : was.from,
  }))

  // Nobody can work on now, so the party may ask to be seen. Not in a session
  // that opens in the middle of it: that one shows the panel anyway.
  if (isParty && !held.isParty && held.reading !== null) {
    $.ui.toast('100% of the week used. TOUCAN PARTY!')
    void $.ui.open({ id: PANE, title: TITLE })
  }
  if (grown.flocks !== before && held.reading !== null) {
    const star = birds
      .slice(held.count)
      .map(bird => TOUCANS[bird])
      .find(one => (one?.rarity ?? 0) >= 3)
    if (star !== undefined) {
      $.ui.toast(`${isAn(RARITIES[star.rarity])} toucan came: ${star.name}!`)
    }
  }
  // Said once a week, by whichever session is the first to see it.
  if (isLastCall(latest, now) && latest !== null) {
    const ends = Math.round(resetsAt / 3_600_000)
    const told = await $.store.get(CALLED)
    if (typeof told !== 'number' || Math.abs(told - ends) > 12) {
      await $.store.set(CALLED, ends)
      $.ui.toast(`Last call! ${leftOf(latest.percent)}% of the week is left, for ${countdown(minutesLeft ?? 0).toLowerCase()}`)
    }
  }
}

// An hour or so later than before is the same five hours, told a little differently.
const SAME_MS = 3_600_000

// The little tree. It grows with the five-hour limit; when that starts over,
// the tree that had grown is carried away.
const showTree = async ($: EngineInterface, reading: Reading | null) => {
  const now = await $.clock.now()
  const held = await read($, tree)
  const latest =
    reading !== null && reading.at >= (held.reading?.at ?? 0) ? reading : held.reading
  if (latest === null) {
    return
  }
  const percent = percentAt(latest, now)
  const resetsAt = latest.resetsAt ?? 0
  const minutesLeft = resetsAt > now ? Math.ceil((resetsAt - now) / 60_000) : null
  const was = held.reading?.resetsAt ?? null
  const isOver =
    was === null || latest.resetsAt === null
      ? percent < held.percent - 5
      : was <= now || latest.resetsAt - was > SAME_MS
  const isReset =
    held.reading !== null && isOver && percent < held.percent && growthAt(held.percent).stage > 0

  if (latest === held.reading && percent === held.percent && minutesLeft === held.minutesLeft) {
    return
  }
  await update($, tree, one => ({
    reading: latest,
    percent,
    minutesLeft,
    carry: isReset ? { percent: held.percent, at: now } : one.carry,
  }))
  if (isReset) {
    $.clock.after(CARRY_S * 1000, () =>
      update($, tree, one => (one.carry?.at === now ? { ...one, carry: null } : one)),
    )
  }
}

type Shown = Pick<Tree, 'percent' | 'minutesLeft' | 'carry'>

/** The tree to draw, as the debug slider has it; null when the limit is not known. */
const treeOf = (real: Tree, tuned: Debug): Shown | null =>
  tuned.tree !== null
    ? { percent: tuned.tree, minutesLeft: real.minutesLeft, carry: tuned.carry }
    : real.reading === null
      ? null
      : real

const treeWords = ({ percent, minutesLeft }: Shown) =>
  `${Math.round(percent)}%${minutesLeft === null ? '' : ` ${countdown(minutesLeft)}`}`

const treeLine = (shown: Shown | null) =>
  shown === null
    ? null
    : `Little tree: ${Math.round(shown.percent)}% of the 5-hour limit used${
        shown.minutesLeft === null ? '' : `, resets in ${countdown(shown.minutesLeft).toLowerCase()}`
      }`

const isAn = (word = '') => `${/^[aeiou]/.test(word) ? 'An' : 'A'} ${word}`
const leftOf = (percent: number) => 100 - Math.round(percent)

/** The toucans that came, and who would come next for as many more as are asked for. */
const birdsFor = (
  real: readonly number[],
  count: number,
  resetsAt: number,
  today: readonly Today[],
): readonly number[] => [
  ...real.slice(0, count),
  ...Array.from({ length: Math.max(0, count - real.length) }, (_, i) =>
    comes(Math.round(resetsAt / 3_600_000), real.length + i, today),
  ),
]

// What any session on this computer heard last.
const catchUp = async ($: EngineInterface) => {
  const shared = await $.store.get(SHARED)
  await show($, isReading(shared) ? shared : null)
  const five = await $.store.get(SHARED_FIVE)
  await showTree($, isReading(five) ? five : null)
}

// The week as the usage slider has it. Nothing of it is stored or shared.
const pretend = (now: Week, { percent, from }: Debug): Week => {
  if (percent === null) {
    return now
  }
  const count = toucansFor(percent)

  return {
    ...now,
    reading: {
      percent,
      // Without this a week that is over would count as nothing used.
      resetsAt:
        now.minutesLeft === null ? null : (now.reading?.resetsAt ?? null),
      at: now.reading?.at ?? 0,
    },
    count,
    from,
    isParty: isPartyAt(percent),
    birds: birdsFor(now.birds, count, now.reading?.resetsAt ?? 0, []),
  }
}

/** The holidays in the picture: the real ones, or the one the debug buttons ask for. */
const todayOf = ({ holiday }: Debug, now: number): readonly Today[] =>
  holiday === null
    ? holidaysAt(now)
    : [{ id: holiday, day: holiday === 'hanukkah' ? 8 : 1 }]

// The part of the picture that shows, as `FRAME` has it.
const VIEW_BOX = (/viewBox="(\S+) (\S+) (\S+) (\S+)"/.exec(FRAME) ?? ['', '4', '-80', '352', '320']).map(Number) as [number, number, number, number, number]

const flockSize = (n: number) => `${n} toucan${n === 1 ? '' : 's'}`

type Picture = { name: string; source: string }

// Kept, since the countdown redraws the panel each minute with the same birds.
// The backdrop before it is kept too: it stays behind a new one that still loads.
let kept: Picture | null = null
let before: Picture | null = null
let birds: Picture | null = null

const backdropOf = (
  { count, isParty, drawnAt }: Week,
  minute: number | null,
  today: readonly Today[],
  isLast: boolean,
): Picture => {
  const name = isParty
    ? 'party'
    : JSON.stringify([count, drawnAt, minute, today, isLast])

  if (kept?.name !== name) {
    before = kept
    kept = {
      name,
      source: isParty
        ? partyBackdrop()
        : backdrop({
            count,
            seconds: minute === null ? localSeconds(drawnAt) : minute * 60,
            today,
            isLastCall: isLast,
          }),
    }
  }

  return kept
}

// The flock keeps to its plans, and goes on with them, when it is drawn again.
const elapsedOf = ({ drawnAt }: Week, now: number) =>
  Math.max(0, (now - drawnAt) / 1000)

const flockOf = (
  week: Week,
  now: number,
  minute: number | null,
  today: readonly Today[],
  mood: Feeling['mood'],
  trick: View['trick'],
  words: string | null,
  shown: Shown | null,
): Picture => {
  const { isParty, drawnAt, from, count } = week
  const isOn =
    trick !== null && trick.bird < count && now - trick.at < TRICK_MS
  const name = JSON.stringify([
    isParty, minute, week.birds, from, drawnAt, today, isParty ? '' : mood,
    isOn ? trick.number : null, words,
    // It is drawn again as it grows, not for each percent.
    shown === null ? null : [growthAt(shown.percent), shown.carry],
  ])

  if (birds?.name !== name) {
    const elapsed = elapsedOf(week, now)
    birds = {
      name,
      source: toucans(
        {
          birds: week.birds,
          // Whoever has landed by now does not come flying in again.
          firstNew: elapsed > 15 ? count : from,
          seed: localSeconds(drawnAt),
          elapsed,
          isParty,
          today,
          tree:
            shown === null
              ? null
              : {
                  percent: shown.percent,
                  carry:
                    shown.carry === null
                      ? null
                      : {
                          percent: shown.carry.percent,
                          elapsed: Math.max(0, (now - shown.carry.at) / 1000),
                        },
                },
          mood,
          trick: isOn ? trick : null,
        },
        // The colors of the hour, as the backdrop has them.
        (minute === null ? localSeconds(drawnAt) : minute * 60) + (minute === null ? elapsed : 0),
        words,
      ),
    }
  }

  return birds
}

const secondsLeftOf = ({ reading, minutesLeft, tickedAt }: Week) =>
  minutesLeft === null || reading === null || reading.resetsAt === null
    ? null
    : (reading.resetsAt - tickedAt) / 1000

// A reading whose week has ended counts as nothing used.
const usedOf = ({ reading, minutesLeft }: Week): number | null =>
  reading === null
    ? null
    : reading.resetsAt !== null && minutesLeft === null
      ? 0
      : reading.percent

const glanceOf = (now: Week): string => {
  const used = usedOf(now)

  return used === null
    ? ''
    : `${Math.round(used)}% used${now.minutesLeft === null ? '' : `, resets in ${countdown(now.minutesLeft).toLowerCase()}`}. `
}

const captionOf = ({ reading, count, isParty }: Week, isLast: boolean): string => {
  if (isParty) {
    return '100% of the week used. TOUCAN PARTY!'
  }
  if (reading === null) {
    return 'Waiting for your weekly usage. It comes with the next reply.'
  }
  if (isLast) {
    return `${flockSize(count)} this week · last call! ${leftOf(reading.percent)}% is left to use before the reset`
  }
  if (count >= MAX_TOUCANS) {
    return `${flockSize(count)} this week. The whole flock is here! Party at 100%.`
  }

  return `${flockSize(count)} this week · next one at ${(count + 1) * PERCENT_EACH}% of your weekly limit`
}

const times = (n: number) =>
  n === 0 ? 'not in your album yet' : n === 1 ? 'came once' : `came ${n} times`

// A toucan picked in the album: it is shown large, and squawks if it ever came.
const choose = async ($: EngineInterface, species: number) => {
  // Counted, so that the row that was clicked is drawn anew: see `fresh`.
  await update($, view, was => ({ ...was, species, clicks: was.clicks + 1 }))
  if ((tally(await read($, flocks))[species] ?? 0) > 0) {
    squawk($, await read($, view), species)
  }
}

const hintOf = (day: string | undefined) =>
  day === undefined
    ? 'Has not come yet. Every 4% of a week brings a toucan.'
    : `Has not come yet. It likes ${HOLIDAY_NAMES[day as keyof typeof HOLIDAY_NAMES]} best.`

const squawk = ($: EngineInterface, { isQuiet }: View, number: number) => {
  if (!isQuiet) {
    // Where there is nothing to play it on, the trick is enough.
    void $.audio
      .play({ asset: `assets/squawk-${(number % SQUAWKS) + 1}.wav` }, { gain: 0.7 })
      .catch(() => {})
  }
}

// What the flock feels for a moment, and goes back from by itself.
const feel = async ($: EngineInterface, mood: Feeling['mood'], lasts = 0, after: Feeling['mood'] = 'calm') => {
  const at = await $.clock.now()
  await update($, feeling, () => ({ mood, at }))
  if (lasts > 0) {
    $.clock.after(lasts, () =>
      update($, feeling, was =>
        was.at === at && was.mood === mood ? { mood: after, at } : was,
      ),
    )
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'toucans',
      description: 'Show the toucan sky',
    })
    const isQuiet = (await $.store.get(QUIET)) === true
    await update($, view, was => ({ ...was, isQuiet }))
    await update($, feeling, () => CALM)
    await update($, deaf, () => false)
    const hasDebug = await $.fs.exists(`${$.plugin.root}/${DEBUG_FILE}`).catch(() => false)
    await update($, workshop, () => hasDebug)
    if (!hasDebug) {
      // It may have been open in a version that had it for everyone.
      await update($, debug, () => LIVE)
    }
    await catchUp($)
    $.clock.every(CHECK_MS, () => catchUp($))
    void $.ui.open({ id: PANE, title: TITLE })

    return next(e)
  })

  on('command.run', { command: 'toucans' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })

    const now = await read($, week)

    const at = await $.clock.now()

    // For the person alone: Claude never reads it, so it takes no usage.
    return {
      text: [
        glanceOf(now) + captionOf(now, isLastCall(now.reading, at)),
        forecast(now.reading, at),
        treeLine(treeOf(await read($, tree), LIVE)),
      ]
        .filter(one => one !== null)
        .join('. '),
      isTextDisplayOnly: true,
    }
  })

  // Claude reports the weekly limit for the whole account, so nothing is
  // counted here: every session's use is in the figure already.
  on('session.measure', async ($, e, next) => {
    const now = await $.clock.now()
    const reading = readingOf(e.rateLimits, 'seven_day', now)
    const five = readingOf(e.rateLimits, 'five_hour', now)

    if (reading !== null) {
      await $.store.set(SHARED, reading)
      await show($, reading)
    }
    if (five !== null) {
      await $.store.set(SHARED_FIVE, five)
      await showTree($, five)
    }

    return next(e)
  })

  // Claude's own work is only watched here: each of these passes on what it got
  // and answers what it was answered.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      await feel($, 'work')
    }

    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      if (e.reason === 'answer') {
        await feel($, 'cheer', CHEER_MS)
      } else if (e.reason === 'error') {
        await feel($, 'fright', FRIGHT_MS)
      } else {
        await feel($, 'calm')
      }
    }

    return next(e)
  })
  let frightenedAt = 0
  on('tool.call', async ($, e, next) => {
    const result = await next(e)

    if (e.agentId === undefined && 'isError' in result && result.isError === true) {
      const now = await $.clock.now()
      if (now - frightenedAt >= FRIGHT_AGAIN_MS && (await read($, feeling)).mood === 'work') {
        frightenedAt = now
        await feel($, 'fright', FRIGHT_MS, 'work')
      }
    }

    return result
  })

  // A cloud session runs no `Client`, and the app writes an error where one is.
  // It asks for a new drawing after this, and that one does without them.
  on('ui.fault', { component: 'Pane' }, async ($, e, next) => {
    await update($, deaf, () => true)

    return next(e)
  })

  // A click on the picture: whoever sits there squawks and does a trick.
  on('ui.message', { component: 'Pane' }, async ($, e) => {
    const spot = e.data as { x?: unknown; y?: unknown } | null

    if (typeof spot?.x !== 'number' || typeof spot.y !== 'number') {
      return {}
    }
    const cards = /^cards-(\d+)(?:-\d+)?$/.exec(e.element)
    if (cards !== null) {
      const along = Math.min(ACROSS - 1, Math.max(0, Math.floor(spot.x * ACROSS)))
      await choose($, Number(cards[1]) + along)

      return {}
    }
    if (e.element !== 'touch') {
      return {}
    }
    const at = await $.clock.now()
    const now = pretend(await read($, week), await read($, debug))
    const [, left, , wide, high] = VIEW_BOX
    const x = left + spot.x * wide
    const y = TOP + spot.y * high
    if (isOnAlbum(x, y)) {
      await update($, view, was => ({ ...was, isAlbum: true, species: null, trick: null }))

      return {}
    }
    const shown = treeOf(await read($, tree), await read($, debug))
    // They have their wings full while they carry the tree.
    if (shown !== null && shown.carry !== null) {
      return {}
    }
    const bird = toucanAt(
      flights(now.birds.length, localSeconds(now.drawnAt), now.isParty, shown === null ? [] : spotsAt(shown.percent)),
      elapsedOf(now, at),
      x,
      y,
    )
    if (bird === null) {
      return {}
    }
    const seen = await read($, view)
    const clicks = seen.clicks + 1
    squawk($, seen, clicks)
    await update($, view, was => ({
      ...was,
      clicks,
      trick: { bird, number: clicks, at },
    }))
    $.clock.after(TRICK_MS, () =>
      update($, view, was =>
        was.trick?.number === clicks ? { ...was, trick: null } : was,
      ),
    )

    return {}
  })

  on('ui.message', { component: 'AbovePrompt' }, async ($, e) => {
    const value = e.data

    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return {}
    }
    if (e.element === 'time') {
      const minute = Math.min(LAST_MINUTE, Math.max(0, Math.round(value)))
      const real = await read($, week)
      // Those that just flew in do not do so again at each step of the clock.
      await update($, debug, was => ({
        ...was,
        minute,
        from: pretend(real, was).count,
      }))
    }
    if (e.element === 'usage') {
      const percent = Math.min(100, Math.max(0, Math.round(value)))
      const real = await read($, week)
      await update($, debug, was => {
        const before = pretend(real, was).count
        const count = toucansFor(percent)

        return {
          ...was,
          percent,
          // More usage flies new toucans in; the same flock is left alone.
          from:
            count === before && was.percent !== null
              ? was.from
              : Math.min(before, count),
        }
      })
    }
    if (e.element === 'tree') {
      const percent = Math.min(100, Math.max(0, Math.round(value)))
      await update($, debug, was => ({ ...was, tree: percent, carry: null }))
    }
    // The slider sends its next value once this is done, and then the latest
    // one. The wait gives each picture the time to load while it is dragged.
    await $.clock.sleep(STEP_MS)

    return {}
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const real = await read($, week)
    const tuned = await read($, debug)
    const now = pretend(real, tuned)
    const at = await $.clock.now()
    const isLast = !now.isParty && (tuned.isLastCall || (tuned.percent === null && isLastCall(now.reading, at)))
    const caption = captionOf(now, isLast)
    const outlook = forecast(now.reading, at)
    const shown = treeOf(await read($, tree), tuned)

    if (e.surface === 'terminal') {
      const { Box, Text } = $.ui.resolve(e)

      return (
        <Box flexDirection="column">
          <Text>{glanceOf(now) + caption}</Text>
          {outlook !== null && <Text dimColor>{outlook}</Text>}
          {shown !== null && <Text dimColor>{treeLine(shown)}</Text>}
        </Box>
      )
    }

    const seen = await read($, view)
    const isWidget = e.props.placement === 'widget'
    const isDeaf = await read($, deaf)

    if (seen.isAlbum && e.surface === 'desktop' && !isWidget) {
      const { Box, Button, Client, Svg, Text } = $.ui.resolve(e)
      const counts = tally(await read($, flocks))
      const found = counts.filter(n => n > 0).length
      const pages = Math.ceil(TOUCANS.length / PAGE)
      const first = seen.page * PAGE
      const chosen = seen.species === null ? undefined : TOUCANS[seen.species]
      const isHere = (counts[seen.species ?? -1] ?? 0) > 0
      const turn = (by: number) =>
        update($, view, was => ({
          ...was,
          page: (was.page + by + pages) % pages,
          species: null,
        }))

      return (
        <Box flexDirection="column" gap={1}>
          <Box flexDirection="row" justifyContent="space-between" gap={2}>
            <Text bold>{`Album · ${found} of ${TOUCANS.length} toucans`}</Text>
            <Button
              key="sky"
              label="Back to the sky"
              onPress={() => update($, view, was => ({ ...was, isAlbum: false, species: null }))}
            />
          </Box>
          {chosen !== undefined && seen.species !== null && (
            <Box flexDirection="row" gap={2} alignItems="center">
              <Box width="36%" flexDirection="column">
                <Svg
                  source={portrait(seen.species, isHere, isHere)}
                  alt={isHere ? chosen.name : 'The shadow of a toucan'}
                />
              </Box>
              <Box flexDirection="column" width="60%">
                <Text bold>{isHere ? chosen.name : '???'}</Text>
                <Text dimColor>{`${RARITIES[chosen.rarity]} · ${times(counts[seen.species] ?? 0)}`}</Text>
                <Text>{isHere ? chosen.words : hintOf(chosen.day)}</Text>
              </Box>
            </Box>
          )}
          {Array.from({ length: PAGE / ACROSS }, (_, row) => {
            // What was clicked keeps the focus, and the app scrolls back to what
            // has it. Under a new name it is a new element, which has none.
            const fresh = (from: number, many: number) =>
              seen.species !== null && seen.species >= from && seen.species < from + many
                ? `-${seen.clicks}`
                : ''
            const four = Array.from({ length: ACROSS }, (_, i) => first + row * ACROSS + i)

            return (
              <Box key={`row-${row}`} flexDirection="column">
                <Box position="relative" flexDirection="row" justifyContent="space-between">
                  {four.map(species => (
                    <Box key={`place-${species}`} width="24%" flexDirection="column">
                      <Svg
                        source={portrait(species, (counts[species] ?? 0) > 0)}
                        alt={(counts[species] ?? 0) > 0 ? (TOUCANS[species]?.name ?? '') : 'The shadow of a toucan'}
                      />
                    </Box>
                  ))}
                  {!isDeaf && (
                    <Box position="absolute" top={0} bottom={0} left={0} right={0}>
                      <Client key={`cards-${first + row * ACROSS}${fresh(first + row * ACROSS, ACROSS)}`} module="./touch.tsx" width="100%" height="100%" />
                    </Box>
                  )}
                </Box>
                <Box flexDirection="row" justifyContent="space-between">
                  {four.map(species => {
                    const kind = TOUCANS[species] ?? (TOUCANS[0] as (typeof TOUCANS)[number])
                    const n = counts[species] ?? 0

                    return (
                      <Box key={`name-${species}`} width="24%" flexDirection="column">
                        <Button
                          key={`card-${species}${fresh(species, 1)}`}
                          label={n > 0 ? kind.name.replace(/ Toucan$/, '') : '???'}
                          plain
                          onPress={() => choose($, species)}
                        />
                        <Text dimColor wrap="truncate-end">
                          {n > 1 ? `${RARITIES[kind.rarity]} ×${n}` : RARITIES[kind.rarity]}
                        </Text>
                      </Box>
                    )
                  })}
                </Box>
              </Box>
            )
          })}
          <Box flexDirection="row" justifyContent="space-between" gap={2}>
            <Button key="back" label="‹ Page before" onPress={() => turn(-1)} />
            <Text dimColor>{`Page ${seen.page + 1} of ${pages}`}</Text>
            <Button key="next" label="Next page ›" onPress={() => turn(1)} />
          </Box>
        </Box>
      )
    }

    const { Box, Svg, Text } = $.ui.resolve(e)
    const today = todayOf(tuned, at)
    const { mood } = await read($, feeling)
    const back = backdropOf(now, tuned.minute, today, isLast)
    const words = isLast ? `LAST CALL! ${leftOf(usedOf(now) ?? 0)}% LEFT` : null
    const flock = flockOf(now, at, tuned.minute, today, mood, seen.trick, words, shown)
    const isLive = tuned.minute === null && tuned.percent === null
    const under = isLive ? null : before
    const over = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } as const
    const day = now.isParty ? [] : today.map(({ id }) => HOLIDAY_NAMES[id])
    const alt = now.isParty
      ? 'TOUCAN PARTY! The whole flock dances in hats under a disco ball, with fireworks, lasers and one giant toucan'
      : `A pixel-art sky between two trees with ${flockSize(now.count)}${day.length > 0 ? `, dressed up for ${day.join(' and ')}` : ''}`
    const Client = e.surface === 'desktop' && !isDeaf ? $.ui.resolve(e).Client : null
    const found = tally(await read($, flocks)).filter(n => n > 0).length
    const touch = Client !== null && !isWidget && (
      <Box {...over}>
        <Client key="touch" module="./touch.tsx" width="100%" height="100%" />
      </Box>
    )
    // Images, not `isInteractive` frames: an image keeps the 11:10 of `FRAME` at
    // any pane width, where the desktop gives a frame a fixed default size.
    const sky = (
      <Box position="relative" flexDirection="column">
        {under !== null && <Svg source={under.source} alt="" />}
        {under === null ? (
          <Svg source={back.source} alt={alt} />
        ) : (
          <Box {...over}>
            <Svg source={back.source} alt={alt} />
          </Box>
        )}
        <Box {...over}>
          <Svg
            source={flock.source}
            alt={[flockSize(now.count), treeLine(shown)].filter(one => one !== null).join('. ')}
          />
        </Box>
        <Box {...over}>
          <Svg
            source={
              now.isParty
                ? partySign(usedOf(now) ?? 100, secondsLeftOf(now))
                : sign(
                    usedOf(now),
                    secondsLeftOf(now),
                    shown === null || shown.carry !== null
                      ? null
                      : { words: treeWords(shown), ...noteAt(shown.percent) },
                  )
            }
            alt={glanceOf(now) || 'Waiting for your weekly usage'}
          />
        </Box>
        {touch !== false && (
          <Box {...over}>
            <Svg source={ALBUM_BUTTON} alt={`Album: ${found} of ${TOUCANS.length} toucans`} />
          </Box>
        )}
        {touch}
      </Box>
    )

    if (isWidget) {
      return <Box flexDirection="column">{sky}</Box>
    }
    const lines = (
      <Box flexDirection="column">
        <Text>{caption}</Text>
        {outlook !== null && <Text dimColor>{outlook}</Text>}
      </Box>
    )
    // Only the desktop app has the `Client` that the sliders are made of.
    if (e.surface !== 'desktop') {
      return (
        <Box flexDirection="column" gap={1}>
          {sky}
          {lines}
        </Box>
      )
    }

    const { Button } = $.ui.resolve(e)
    const hasDebug = await read($, workshop)

    return (
      <Box flexDirection="column" gap={1}>
        {sky}
        {lines}
        <Box flexDirection="row" gap={1} flexWrap="wrap">
          {isDeaf && (
            <Button
              key="album"
              label={`Album · ${found} of ${TOUCANS.length}`}
              onPress={() => update($, view, was => ({ ...was, isAlbum: true, species: null, trick: null }))}
            />
          )}
          <Button
            key="sound"
            label={seen.isQuiet ? 'Sound off' : 'Sound on'}
            dimColor
            onPress={async () => {
              const { isQuiet } = await update($, view, was => ({ ...was, isQuiet: !was.isQuiet }))
              await $.store.set(QUIET, isQuiet)
            }}
          />
          {hasDebug && (
            <Button
              key="debug"
              label={tuned.isOpen ? 'Close debug' : 'Debug'}
              dimColor
              onPress={() =>
                update($, debug, was => ({ ...LIVE, isOpen: !was.isOpen }))
              }
            />
          )}
        </Box>
      </Box>
    )
  })

  // The sliders are not in the panel with the picture: the desktop app draws
  // nothing new in a panel while the mouse is held down in it, so the picture
  // would wait for the slider to be let go.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const tuned = await read($, debug)

    if (!tuned.isOpen || !(await read($, workshop)) || e.surface !== 'desktop' || e.props.hasSurvey) {
      return next(e)
    }

    const now = pretend(await read($, week), tuned)
    const { Box, Button, Client } = $.ui.resolve(e)
    const isLive =
      tuned.minute === null &&
      tuned.percent === null &&
      tuned.tree === null &&
      tuned.holiday === null &&
      !tuned.isLastCall
    const five = treeOf(await read($, tree), tuned)?.percent ?? 0
    const clock = Math.floor(localSeconds(await $.clock.now()) / 60)

    return (
      <Box flexDirection="column" gap={1}>
        <Client
          key="time"
          module="./slider.tsx"
          width="100%"
          height={2}
          props={{
            label: 'Time',
            unit: 'time',
            value: tuned.minute ?? clock,
            max: LAST_MINUTE,
            step: 5,
            isLive: tuned.minute === null,
          }}
        />
        <Client
          key="usage"
          module="./slider.tsx"
          width="100%"
          height={2}
          props={{
            label: 'Usage',
            unit: 'percent',
            value: Math.round(usedOf(now) ?? 0),
            max: 100,
            step: 1,
            isLive: tuned.percent === null,
          }}
        />
        <Client
          key="tree"
          module="./slider.tsx"
          width="100%"
          height={2}
          props={{
            label: 'Tree',
            unit: 'percent',
            value: Math.round(five),
            max: 100,
            step: 1,
            isLive: tuned.tree === null,
          }}
        />
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          {HOLIDAYS.map(id => (
            <Button
              key={id}
              label={`${tuned.holiday === id ? '● ' : ''}${HOLIDAY_NAMES[id]}`}
              dimColor={tuned.holiday !== id}
              onPress={() =>
                update($, debug, was => ({
                  ...was,
                  holiday: was.holiday === id ? null : id,
                }))
              }
            />
          ))}
          <Button
            key="last-call"
            label={`${tuned.isLastCall ? '● ' : ''}Last call`}
            dimColor={!tuned.isLastCall}
            onPress={() =>
              update($, debug, was => ({ ...was, isLastCall: !was.isLastCall }))
            }
          />
          <Button
            key="tree-reset"
            label="Reset the tree"
            dimColor
            onPress={async () => {
              const at = await $.clock.now()
              // A sprout is not worth the trip: then they take a full one.
              const percent = five < 27 ? 100 : five
              await update($, debug, was => ({ ...was, tree: 0, carry: { percent, at } }))
              $.clock.after(CARRY_S * 1000, () =>
                update($, debug, was => (was.carry?.at === at ? { ...was, carry: null } : was)),
              )
            }}
          />
        </Box>
        <Box flexDirection="row" justifyContent="flex-end" gap={1}>
          {!isLive && (
            <Button
              key="live"
              label="Back to live"
              onPress={() => update($, debug, () => ({ ...LIVE, isOpen: true }))}
            />
          )}
          <Button
            key="close"
            label="Close debug"
            onPress={() => update($, debug, () => LIVE)}
          />
        </Box>
      </Box>
    )
  })
}
