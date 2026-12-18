import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { Debug, Reading, Week } from '../types'
import {
  MAX_TOUCANS,
  PERCENT_EACH,
  isPartyAt,
  party,
  scene,
  toucansFor,
} from './scene'
import { partySign } from './party'
import { countdown, sign } from './sign'
import { localSeconds } from './sky'

const PANE = 'toucan-sky'
const TITLE = 'Toucan sky'
const SHARED = 'week-1'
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
}
const week = atom({ plugin: 'toucan-sky', key: 'week' } as const, EMPTY, {
  shape: 'week-4',
})
const LIVE: Debug = { isOpen: false, minute: null, percent: null, from: 0 }
const debug = atom({ plugin: 'toucan-sky', key: 'debug' } as const, LIVE, {
  shape: 'debug-1',
})
const LAST_MINUTE = 1435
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

const weeklyOf = (
  limits: readonly SessionRateLimit[],
  at: number,
): Reading | null => {
  const limit = limits.find(one => one.kind === 'seven_day')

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

  const isChange = count !== held.count || isParty !== held.isParty
  const isStale = Math.abs(now - held.drawnAt) >= REDRAW_MS

  if (
    !isStale &&
    latest === held.reading &&
    count === held.count &&
    isParty === held.isParty &&
    minutesLeft === held.minutesLeft
  ) {
    return
  }

  await update($, week, was => ({
    reading: latest,
    count,
    isParty,
    minutesLeft,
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
}

// What any session on this computer heard last.
const catchUp = async ($: EngineInterface) => {
  const shared = await $.store.get(SHARED)
  await show($, isReading(shared) ? shared : null)
}

// The week as the usage slider has it. Nothing of it is stored or shared.
const pretend = (now: Week, { percent, from }: Debug): Week =>
  percent === null
    ? now
    : {
        ...now,
        reading: {
          percent,
          // Without this a week that is over would count as nothing used.
          resetsAt:
            now.minutesLeft === null ? null : (now.reading?.resetsAt ?? null),
          at: now.reading?.at ?? 0,
        },
        count: toucansFor(percent),
        from,
        isParty: isPartyAt(percent),
      }

const flockSize = (n: number) => `${n} toucan${n === 1 ? '' : 's'}`

type Picture = { name: string; source: string; alt: string }

// Kept, since the countdown redraws the panel each minute with the same birds.
// The one before it is kept too: it stays behind a new one that still loads.
let kept: Picture | null = null
let before: Picture | null = null
const pictureOf = (
  { count, from, isParty, drawnAt }: Week,
  minute: number | null,
  now: number,
): Picture => {
  const name = `${isParty}/${count}/${from}/${drawnAt}/${minute}`

  if (kept?.name === name) {
    return kept
  }
  // The flock keeps to its plans, and goes on with them, while a slider moves.
  const seed = localSeconds(drawnAt)
  const elapsed = Math.max(0, (now - drawnAt) / 1000)
  before = kept
  kept = {
    name,
    source: isParty
      ? party(seed, elapsed)
      : minute === null
        ? scene(count, from, seed, seed, elapsed)
        : scene(count, from, minute * 60, seed, elapsed),
    alt: isParty
      ? 'TOUCAN PARTY! The whole flock dances in hats under a disco ball, with fireworks, lasers and one giant toucan'
      : `A pixel-art sky between two trees with ${flockSize(count)}`,
  }

  return kept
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

const captionOf = ({ reading, count, isParty }: Week): string => {
  if (isParty) {
    return '100% of the week used. TOUCAN PARTY!'
  }
  if (reading === null) {
    return 'Waiting for your weekly usage. It comes with the next reply.'
  }
  if (count >= MAX_TOUCANS) {
    return `${flockSize(count)} this week. The whole flock is here! Party at 100%.`
  }

  return `${flockSize(count)} this week · next one at ${(count + 1) * PERCENT_EACH}% of your weekly limit`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'toucans',
      description: 'Show the toucan sky',
    })
    await catchUp($)
    $.clock.every(CHECK_MS, () => catchUp($))
    void $.ui.open({ id: PANE, title: TITLE })

    return next(e)
  })

  on('command.run', { command: 'toucans' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })

    const now = await read($, week)

    return { text: glanceOf(now) + captionOf(now) }
  })

  // Claude reports the weekly limit for the whole account, so nothing is
  // counted here: every session's use is in the figure already.
  on('session.measure', async ($, e, next) => {
    const reading = weeklyOf(e.rateLimits, await $.clock.now())

    if (reading !== null) {
      await $.store.set(SHARED, reading)
      await show($, reading)
    }

    return next(e)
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
    // The slider sends its next value once this is done, and then the latest
    // one. The wait gives each picture the time to load while it is dragged.
    await $.clock.sleep(STEP_MS)

    return {}
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const real = await read($, week)
    const tuned = await read($, debug)
    const now = pretend(real, tuned)
    const caption = captionOf(now)

    if (e.surface === 'terminal') {
      const { Text } = $.ui.resolve(e)

      return <Text>{glanceOf(now) + caption}</Text>
    }

    const { Box, Svg, Text } = $.ui.resolve(e)
    const picture = pictureOf(now, tuned.minute, await $.clock.now())
    const isLive = tuned.minute === null && tuned.percent === null
    const under = isLive ? null : before
    // Images, not `isInteractive` frames: an image keeps the 11:10 of `FRAME` at
    // any pane width, where the desktop gives a frame a fixed default size.
    const sky = (
      <Box position="relative" flexDirection="column">
        {under !== null && <Svg source={under.source} alt={under.alt} />}
        {under === null ? (
          <Svg source={picture.source} alt={picture.alt} />
        ) : (
          <Box position="absolute" top={0} bottom={0} left={0} right={0}>
            <Svg source={picture.source} alt={picture.alt} />
          </Box>
        )}
        <Box position="absolute" top={0} bottom={0} left={0} right={0}>
          <Svg
            source={
              now.isParty
                ? partySign(usedOf(now) ?? 100, secondsLeftOf(now))
                : sign(usedOf(now), secondsLeftOf(now))
            }
            alt={glanceOf(now) || 'Waiting for your weekly usage'}
          />
        </Box>
      </Box>
    )

    if (e.props.placement === 'widget') {
      return <Box flexDirection="column">{sky}</Box>
    }
    // Only the desktop app has the `Client` that the sliders are made of.
    if (e.surface !== 'desktop') {
      return (
        <Box flexDirection="column" gap={1}>
          {sky}
          <Text dimColor>{caption}</Text>
        </Box>
      )
    }

    const { Button } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" gap={1}>
        {sky}
        <Box flexDirection="row" justifyContent="space-between" gap={2}>
          <Text dimColor>{caption}</Text>
          <Button
            key="debug"
            label={tuned.isOpen ? 'Close debug' : 'Debug'}
            dimColor
            onPress={() =>
              update($, debug, was => ({ ...LIVE, isOpen: !was.isOpen }))
            }
          />
        </Box>
      </Box>
    )
  })

  // The sliders are not in the panel with the picture: the desktop app draws
  // nothing new in a panel while the mouse is held down in it, so the picture
  // would wait for the slider to be let go.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const tuned = await read($, debug)

    if (!tuned.isOpen || e.surface !== 'desktop' || e.props.hasSurvey) {
      return next(e)
    }

    const now = pretend(await read($, week), tuned)
    const { Box, Button, Client } = $.ui.resolve(e)
    const isLive = tuned.minute === null && tuned.percent === null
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
