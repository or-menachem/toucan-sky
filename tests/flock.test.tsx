import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { MAX_TOUCANS, backdrop, partyBackdrop, portrait, toucans, toucansFor } from '../hooks/scene'
import { PERCHES, TRICKS, flights, flock, plan, roomOf, toucanAt, whereIs } from '../hooks/flock'
import type { Flock } from '../hooks/flock'
import { register } from '../hooks/register'
import { NO_FLOCKS, comes, grow, isFlocks, tally } from '../hooks/album'
import { HOLIDAYS, holidaysAt } from '../hooks/holiday'
import { forecast, isLastCall } from '../hooks/pace'
import { TOUCANS } from '../hooks/species'
import { SAPLINGS } from '../hooks/sapling'
import { CARRY_S, growthAt, noteAt, spotsAt, topAt } from '../hooks/tree'
import { partySign } from '../hooks/party'
import { countdown, sign } from '../hooks/sign'
import { FRAME } from '../hooks/frame'
import { bandAt, darkAt, localSeconds, sunAt } from '../hooks/sky'

const NOW = Date.parse('2026-12-18T12:00:00Z')
const DAY = 86_400_000
const SOON = 600_000
const PANE = {
  plugin: 'toucan-sky',
  component: 'Pane',
  requestId: 'toucan-sky',
  props: {
    title: 'Toucan sky',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

/** A flock of toucans `0`, `1`, and so on, all of them landed. */
const look = (count: number, more: Partial<Flock> = {}): Flock => ({
  birds: Array.from({ length: count }, (_, i) => i),
  firstNew: count,
  seed: 43_200,
  elapsed: 0,
  isParty: false,
  today: [],
  tree: null,
  mood: 'calm',
  trick: null,
  ...more,
})

/** The picture of it, at noon. */
const drawn = (one: Flock, words: string | null = null) => toucans(one, 43_200, words)

const world = (
  on: On,
  shared?: unknown,
  hasStore = true,
  onToast: () => void = () => {},
  onSound: (clip: string) => void = () => {},
  hasDebug = true,
) => {
  const clock = mock.clock(on, { now: NOW })
  if (hasStore) {
    mock.store(on, shared === undefined ? {} : { 'week-1': shared })
  }
  on('fs.exists', (_, e) => ({ value: hasDebug && /[\\/]\.debug$/.test(e.path) }))
  on('command.register', () => ({ value: { command: 'toucans' } }))
  on('ui.toast', () => {
    onToast()

    return { value: undefined }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('audio.play', (_, e) => {
    onSound(JSON.stringify(e))

    return { value: undefined }
  })

  return clock
}

const start = ($: Engine) =>
  $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

const measure = ($: Engine, percentUsed: number, left = 2 * DAY) =>
  $.session.measure({
    context: { window: 200000 },
    rateLimits: [
      { kind: 'five_hour', percentUsed: 90 },
      {
        kind: 'seven_day',
        percentUsed,
        resetsAt: new Date(NOW + left).toISOString(),
      },
    ],
    changed: ['rateLimits'],
  })

const reading = (percent: number, at = NOW, left = 2 * DAY) => ({
  percent,
  resetsAt: NOW + left,
  at,
})

test('the flock follows the weekly limit, not the five-hour one', async ($, on) => {
  world(on)
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Waiting/ })).toBeDefined()

  await measure($, 13.5)
  expect((await ui.find({ type: 'Text' }))?.text).toBe(
    '3 toucans this week · next one at 16% of your weekly limit',
  )
  await ui.unmount()
})

test('a new session opens with the flock the others have', async ($, on) => {
  world(on, reading(40))
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /^10 toucans/ })).toBeDefined()
  await ui.unmount()
})

test('use in another session shows here, and a new week empties the sky', async ($, on) => {
  // Stands for the store every session shares, written by another of them.
  let shared: unknown = reading(40, NOW, SOON)
  on('store.get', (_, e) => ({ value: e.key === 'week-1' ? shared : undefined }))
  on('store.set', () => ({ value: undefined }))
  const clock = world(on, undefined, false)
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: /^10 toucans/ })).toBeDefined()

  shared = reading(48, NOW + 1000, SOON)
  await clock.advance(31_000)
  expect(await ui.find({ type: 'Text', text: /^12 toucans/ })).toBeDefined()

  // An older reading never takes toucans away.
  shared = reading(20, NOW - DAY, SOON)
  await clock.advance(31_000)
  expect(await ui.find({ type: 'Text', text: /^12 toucans/ })).toBeDefined()

  await clock.set(NOW + SOON - 10_000)
  await clock.advance(31_000)
  expect(await ui.find({ type: 'Text', text: /^0 toucans/ })).toBeDefined()
  await ui.unmount()
})

test('the sign counts down to the reset', async ($, on) => {
  const clock = world(on, reading(40))
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /40% used, resets in 2d 0h 0m/ })).toBeDefined()

  await clock.advance(90_000)
  expect(await ui.find({ type: 'Text', text: /resets in 1d 23h 59m/ })).toBeDefined()

  await measure($, 41, SOON)
  expect(await ui.find({ type: 'Text', text: /41% used, resets in 9m/ })).toBeDefined()
  await clock.set(NOW + SOON - 10_000)
  await clock.advance(31_000)
  expect(await ui.find({ type: 'Text', text: /^0% used\. 0 toucans/ })).toBeDefined()
  await ui.unmount()
})

test('a minute passing changes the sign and leaves the birds alone', async ($, on) => {
  const clock = world(on, reading(40))
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const before = JSON.stringify(await ui.drawn())
  await clock.advance(90_000)
  const after = JSON.stringify(await ui.drawn())

  const flockIn = (drawn: string) => /--e:-0\.0s.*?<\/svg>/.exec(drawn)?.[0]
  expect(flockIn(before)).toBeDefined()
  expect(flockIn(after)).toBe(flockIn(before))
  expect(after === before).toBe(false)
  await ui.unmount()
})

test('times read well, and every sign draws', () => {
  expect(countdown(9 * 60 + 5)).toBe('9H 5M')
  expect(countdown(1)).toBe('1M')
  for (const [used, left] of [[null, null], [0, null], [100, 604799]] as const) {
    expect(/NaN|undefined/.test(sign(used, left))).toBe(false)
  }
})

test('the sky follows the clock, with the sun up by day and the moon by night', () => {
  const [, morning] = sunAt(7)
  const [x, noon] = sunAt(12)
  const [, midnight] = sunAt(0)
  expect(x).toBe(180)
  expect(noon < morning).toBe(true)
  // Behind the land, whose top is above this.
  expect(midnight > 240).toBe(true)
  expect([darkAt(0), darkAt(12), darkAt(23.9)]).toEqual([1, 0, 1])
  expect(bandAt(0, 12)).toBe('#2f9df0')
  expect(bandAt(0, 0)).toBe('#10174a')
  // No jump anywhere, midnight included.
  for (let minute = 0; minute < 1440; minute += 5) {
    const step = Math.abs(darkAt(minute / 60) - darkAt(((minute + 5) % 1440) / 60))
    expect(step < 0.05).toBe(true)
  }
})

test('the sky is set by the clock again, with no toucan flying in twice', async ($, on) => {
  const clock = world(on)
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await measure($, 8)
  await measure($, 16.5)
  expect(JSON.stringify(await ui.drawn()).includes('class=\\"early')).toBe(true)
  await clock.advance(920_000)
  expect(JSON.stringify(await ui.drawn()).includes('class=\\"early')).toBe(false)
  await ui.unmount()
})

test('the party starts at 100% and ends with the week', async ($, on) => {
  const clock = world(on)
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  await measure($, 98, SOON)
  expect(await ui.find({ type: 'Text', text: /PARTY/ })).toBeUndefined()
  await measure($, 100, SOON)
  expect(await ui.find({ type: 'Text', text: /PARTY/ })).toBeDefined()
  expect(await ui.find({ type: 'Svg' })).toBeDefined()

  await clock.set(NOW + SOON - 10_000)
  await clock.advance(31_000)
  expect(await ui.find({ type: 'Text', text: /^0 toucans/ })).toBeDefined()
  await ui.unmount()
})

test('it draws on every surface', async ($, on) => {
  world(on, reading(8))
  await start($)
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /2 toucans/ })).toBeDefined()
    await ui.unmount()
  }
})

test('a full flock is 96% of the week, and stays the most', () => {
  expect(toucansFor(3.9)).toBe(0)
  expect(toucansFor(4)).toBe(1)
  expect(toucansFor(96)).toBe(MAX_TOUCANS)
  expect(toucansFor(100)).toBe(MAX_TOUCANS)
})

test('toucans take turns, only land where it is free, and end where they began', () => {
  const places = [[0, 100], [100, 100], [200, 50], [300, 200]] as const
  for (let birds = 1; birds <= 3; birds++) {
    for (let seed = 1; seed < 40; seed++) {
      let n = seed
      const { moves, length } = plan(places, birds, () => (n = (n * 16807) % 2147483647) / 2147483647)
      const where = Array.from({ length: birds }, (_, i) => i)
      let before = -1
      for (const move of moves) {
        expect(where[move.bird]).toBe(move.from)
        expect(where.includes(move.to)).toBe(false)
        // Never two at the same moment.
        expect(move.at - before > 1).toBe(true)
        before = move.at
        where[move.bird] = move.to
      }
      expect(where).toEqual(Array.from({ length: birds }, (_, i) => i))
      expect(length > before + 3).toBe(true)
      for (let bird = 0; bird < birds; bird++) {
        const own = moves.filter(move => move.bird === bird)
        expect(own.length >= 4).toBe(true)
        // In the air no longer than it is busy somewhere.
        own.slice(1).forEach((move, k) => {
          const last = own[k] as (typeof own)[number]
          expect(move.at - (last.at + last.lasts) > 3).toBe(true)
        })
      }
    }
  }
})

test('no toucan sits on top of another, nor out of the picture', () => {
  const rooms = PERCHES.flat().map(roomOf)
  expect(rooms.length).toBe(MAX_TOUCANS + PERCHES.length)
  rooms.forEach((a, i) => {
    expect(a.left >= 4 && a.right <= 356 && a.top >= -80 && a.bottom <= 238).toBe(true)
    for (const b of rooms.slice(i + 1)) {
      const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left)
      const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
      // A tail may touch the next beak. In the grass the near ones may cover the feet of those behind them.
      expect(wide <= 6 || high <= 10).toBe(true)
    }
  })
})

test('another moment gives the flock other things to do', () => {
  const at = (seed: number) => drawn(look(6, { seed }))
  expect(at(100)).toBe(at(100))
  expect(at(100) === at(1000)).toBe(false)
})

test('the scene and the sign over it are both 11 wide to 10 high', () => {
  const [, width, height] = /width="(\d+)" height="(\d+)"/.exec(FRAME) ?? []
  const [, w, h] = /viewBox="\S+ \S+ (\d+) (\d+)"/.exec(FRAME) ?? []
  expect(Number(width) / Number(height)).toBe(1.1)
  expect(Number(w) / Number(h)).toBe(1.1)
  for (const picture of [backdrop({ count: 3, seconds: 0, today: [], isLastCall: false }), partyBackdrop(), drawn(look(3)), sign(4, 1000), partySign(100, 1000)]) {
    expect(picture.includes(FRAME)).toBe(true)
  }
})

test('reaching 100% calls for attention once, and a session that opens then does not', async ($, on) => {
  let toasts = 0
  world(on, undefined, true, () => {
    toasts++
  })
  await start($)
  await measure($, 98)
  expect(toasts).toBe(0)
  await measure($, 100)
  await measure($, 100)
  expect(toasts).toBe(1)
})

test('the party goes on where it was when its sign is drawn again', () => {
  const begins = (picture: string) => Number(/--p:-([\d.]+)s/.exec(picture)?.[1])
  expect(begins(partySign(100, 5000)) + 60).toBe(begins(partySign(100, 4940)))
  // It is no flicker: a lamp comes on every 1.5 seconds.
  expect(partySign(100, 5000).includes('lamp 1.5s')).toBe(true)
})

test('every picture fits the size a surface draws', () => {
  const pictures: string[] = [partyBackdrop()]
  const PARTS = [{ id: 'purim', day: 1 }, { id: 'christmas', day: 1 }] as const
  const twoDays = [{ id: 'hanukkah', day: 8 }, { id: 'christmas', day: 1 }] as const
  for (let week = 0; week < 40; week++) {
    const birds = Array.from({ length: MAX_TOUCANS }, (_, i) => comes(week * 168, i, []))
    const mood = week % 2 === 0 ? 'calm' : 'cheer'
    const carry = { percent: 100, elapsed: week / 4 }
    pictures.push(
      drawn(look(0, { birds, seed: week * 991, mood: 'work', today: PARTS, tree: { percent: week * 2.6, carry } }), 'LAST CALL! 100% LEFT'),
      drawn(look(0, { birds, isParty: true, seed: week * 991, tree: { percent: 100, carry } })),
    )
    pictures.push(
      drawn(look(0, { birds, isParty: true, seed: week * 991 })),
      drawn(
        look(0, { birds, seed: week * 991, mood, today: PARTS, trick: { bird: 3, number: week }, tree: { percent: week * 2.6, carry: null } }),
        'LAST CALL! 100% LEFT',
      ),
    )
  }
  pictures.push(drawn(look(0, { birds: Array.from({ length: MAX_TOUCANS }, (_, i) => 76 + i) })))
  for (const id of HOLIDAYS) {
    pictures.push(backdrop({ count: MAX_TOUCANS, seconds: 70_000, today: [{ id, day: 8 }], isLastCall: true }))
  }
  pictures.push(backdrop({ count: MAX_TOUCANS, seconds: 70_000, today: twoDays, isLastCall: true }))
  TOUCANS.forEach((_, i) => pictures.push(portrait(i, true), portrait(i, false), portrait(i, true, true)))
  pictures.push(partySign(100, 6 * 86_400 + 12_345), partySign(100, null))
  for (const picture of pictures) {
    // An image is drawn from this very text; the limit is 131,072 characters.
    expect(picture.length < 130_000).toBe(true)
    expect(/NaN|undefined|\[object/.test(picture)).toBe(false)
  }
})

const BAND = {
  plugin: 'toucan-sky',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 101,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('the picture follows a slider while it is still held, and closing undoes it', async ($, on) => {
  const clock = world(on)
  await start($)
  await measure($, 13.5)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  // From the top: the album's button, the sign, the flock, the sky.
  const source = async () => String((await ui.findAll({ type: 'Svg' })).at(-4)?.props.source)
  const birds = async () => String((await ui.findAll({ type: 'Svg' })).at(-3)?.props.source)
  const caption = async () => (await ui.findAll({ type: 'Text' })).map(one => one.text).join('|')
  const live = await source()
  expect(await band.find({ type: 'Client' })).toBeUndefined()

  await ui.press({ key: 'debug' })
  expect((await band.findAll({ type: 'Client' })).length).toBe(3)
  // In the panel itself nothing would be drawn while the mouse is down: there is
  // only what hears the clicks.
  expect((await ui.findAll({ type: 'Client' })).length).toBe(1)
  expect(await source()).toBe(live)
  await band.resize({ in: 'usage', columns: 101, rows: 2 })
  await band.resize({ in: 'time', columns: 101, rows: 2 })

  type Slide = Parameters<typeof band.pointer>[0]
  const slide = async (event: Slide) => {
    const done = band.pointer(event)
    await clock.advance(100)
    await done
  }
  // Held down all the way: a new picture at each place it comes by.
  await slide({ in: 'usage', type: 'down', button: 'left', x: 13, y: 1 })
  const seen = new Set<string>()
  for (const x of [20, 30, 40, 50]) {
    await slide({ in: 'usage', type: 'move', button: 'left', x, y: 1 })
    expect(await caption()).toMatch(new RegExp(`${toucansFor(x)} toucans this week`))
    seen.add(await source())
  }
  expect(seen.size).toBe(4)
  // The one before stays behind the new one, so nothing blinks.
  const pictures = await ui.findAll({ type: 'Svg' })
  expect(pictures.length).toBe(5)
  expect(seen.has(String(pictures[0]?.props.source))).toBe(true)

  await slide({ in: 'usage', type: 'move', button: 'left', x: 140, y: 5 })
  expect(await caption()).toMatch(/PARTY/)
  await slide({ in: 'usage', type: 'up', button: 'left', x: 140, y: 5 })
  // With no button down it stays where it was left.
  await slide({ in: 'usage', type: 'move', x: 20, y: 1 })
  expect(await caption()).toMatch(/PARTY/)

  // The party is the same at any hour; every other sky follows the time slider.
  await slide({ in: 'usage', type: 'down', button: 'left', x: 50, y: 1 })
  await slide({ in: 'usage', type: 'up', button: 'left', x: 50, y: 1 })
  const before = await birds()
  await slide({ in: 'time', type: 'down', button: 'left', x: 0, y: 1 })
  await slide({ in: 'time', type: 'up', button: 'left', x: 0, y: 1 })
  expect((await source()).includes('--now:-0s')).toBe(true)
  // The time moves the sky; the flock keeps to its plans, and none flies in again.
  const plans = (picture: string) => picture.match(/@keyframes m\d+\{.*?\}\}/g)?.join('')
  expect(plans(await birds())).toBe(plans(before))
  expect((await birds()).includes('class="early"')).toBe(false)

  // A reading from Claude does not take the sliders away from the person.
  await measure($, 17)
  expect(await caption()).toMatch(/12 toucans this week/)

  await ui.press({ key: 'debug' })
  expect(await band.find({ type: 'Client' })).toBeUndefined()
  expect(await caption()).toMatch(/4 toucans this week/)
  expect((await ui.findAll({ type: 'Svg' })).length).toBe(4)
  await band.unmount()
  await ui.unmount()
})

test('the arrow keys move a slider by one step, and live brings it back', async ($, on) => {
  const clock = world(on)
  await start($)
  await measure($, 15)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'debug' })
  const done = band.key({ in: 'usage', key: 'right' })
  await clock.advance(100)
  await done
  expect((await band.find({ in: 'usage', type: 'Text', text: /16%/ })) !== undefined).toBe(true)
  expect((await ui.find({ type: 'Text', text: /4 toucans/ })) !== undefined).toBe(true)
  await band.press({ key: 'live' })
  expect((await band.find({ in: 'usage', type: 'Text', text: /15% live/ })) !== undefined).toBe(true)
  expect(await band.find({ key: 'live' })).toBeUndefined()
  await band.unmount()
  await ui.unmount()
})

test('there are a hundred toucans, and no two are alike', () => {
  expect(TOUCANS.length).toBe(100)
  expect(new Set(TOUCANS.map(one => one.name)).size).toBe(100)
  expect(new Set(TOUCANS.map(one => one.colors + one.gear.join() + (one.pattern ?? ''))).size).toBe(100)
  expect(HOLIDAYS.every(id => TOUCANS.some(one => one.day === id))).toBe(true)
})

test('each toucan is counted once, whoever sees it first and however often', () => {
  const ends = NOW + 2 * DAY
  const first = grow(NO_FLOCKS, ends, 5, [])
  expect(first.birds.length).toBe(5)
  // The same reading again, or a smaller one, adds nothing.
  expect(grow(first.flocks, ends, 5, []).flocks).toBe(first.flocks)
  expect(grow(first.flocks, ends, 2, []).flocks).toBe(first.flocks)
  // Claude may move the end of the week a little.
  const more = grow(first.flocks, ends + 5 * 3_600_000, 9, [])
  expect(more.flocks.weeks.length).toBe(1)
  expect(more.birds.slice(0, 5)).toEqual([...first.birds])
  // Another session that saw nothing of it comes to the same toucans.
  expect([...grow(NO_FLOCKS, ends, 9, []).birds]).toEqual([...more.birds])
  // A new week adds to the album and takes nothing from it.
  const next = grow(more.flocks, ends + 7 * DAY, 24, [])
  expect(next.flocks.weeks.length).toBe(2)
  expect(tally(next.flocks).reduce((sum, n) => sum + n, 0)).toBe(33)
  expect(isFlocks(JSON.parse(JSON.stringify(next.flocks)))).toBe(true)
  for (const broken of [null, {}, { weeks: [{ ends: 1, birds: [100] }] }, { weeks: 3 }]) {
    expect(isFlocks(broken)).toBe(false)
  }
})

test('rare toucans are rare, the same one can come again, and a holiday brings its own', () => {
  const counts = [0, 0, 0, 0, 0]
  let guests = 0
  let twice = 0
  for (let week = 0; week < 400; week++) {
    const birds = Array.from({ length: 24 }, (_, i) => comes(week * 168, i, []))
    twice += new Set(birds).size < 24 ? 1 : 0
    for (const bird of birds) {
      const rarity = TOUCANS[bird]?.rarity ?? 0
      counts[rarity] = (counts[rarity] ?? 0) + 1
    }
    for (let i = 0; i < 24; i++) {
      guests += TOUCANS[comes(week * 168, i, [{ id: 'purim', day: 1 }])]?.day === 'purim' ? 1 : 0
    }
  }
  counts.slice(1).forEach((n, i) => expect(n < (counts[i] ?? 0)).toBe(true))
  expect((counts[4] ?? 0) > 0).toBe(true)
  expect(twice > 200).toBe(true)
  expect(guests / 9600 > 0.17 && guests / 9600 < 0.24).toBe(true)
})

test('holidays come on their days', () => {
  const on = (date: string, hour = 12) => {
    const [y, m, d] = date.split('-').map(Number) as [number, number, number]

    return holidaysAt(new Date(y, m - 1, d, hour).getTime())
      .filter(({ day }) => day >= 1)
      .map(({ id, day }) => `${id} ${day}`)
  }
  expect(on('2026-09-12')).toEqual(['rosh-hashanah 1'])
  // It begins the evening before.
  expect(on('2026-12-04', 12)).toEqual([])
  expect(on('2026-12-04', 19)).toEqual(['hanukkah 1'])
  expect(on('2026-12-12')).toEqual(['hanukkah 8'])
  expect(on('2027-03-23')).toEqual(['purim 1'])
  expect(on('2027-04-22')).toEqual(['passover 1'])
  expect(on('2027-05-12')).toEqual(['yom-haatzmaut 1'])
  expect(on('2027-05-25')).toEqual(['lag-baomer 1'])
  expect(on('2027-06-11')).toEqual(['shavuot 1'])
  expect(on('2026-12-25')).toEqual(['christmas 1'])
  expect(on('2026-10-31')).toEqual(['halloween 1'])
  expect(on('2026-11-26')).toEqual(['thanksgiving 1'])
  expect(on('2027-03-17')).toEqual(['st-patricks 1'])
  expect(on('2027-07-04')).toEqual(['july-4 1'])
  expect(on('2024-12-25', 19)).toEqual(['hanukkah 1', 'christmas 1'])
  expect(on('2027-01-20')).toEqual([])
})

test('the forecast says where the week is going', () => {
  const at = (percent: number, gone: number) =>
    forecast({ percent, resetsAt: NOW + (7 - gone) * DAY, at: NOW }, NOW)
  expect(at(36, 3.5)).toBe('At this pace you finish the week at 72%')
  expect(at(60, 3)).toMatch(/^At this pace you run out (on \w+day|tomorrow|today) around \d+:00$/)
  // Too early to say, over, or used up.
  expect(at(3, 0.1)).toMatch(/comes once/)
  expect(at(100, 3)).toBe(null)
  expect(forecast(null, NOW)).toBe(null)
  expect(forecast({ percent: 40, resetsAt: NOW - 1, at: NOW }, NOW)).toBe(null)
})

test('last call is the last day, with something left', () => {
  const at = (percent: number, left: number) => isLastCall({ percent, resetsAt: NOW + left, at: NOW }, NOW)
  expect([at(60, DAY), at(60, DAY + 1), at(60, -1), at(100, DAY / 2)]).toEqual([true, false, false, false])
})

test('last call is said once, on the sign and in the caption', async ($, on) => {
  let toasts = 0
  const clock = world(on, reading(60, NOW, DAY / 2), true, () => {
    toasts++
  })
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /last call! 40% is left/ })).toBeDefined()
  expect(JSON.stringify(await ui.drawn()).includes('class=\\"tow\\"')).toBe(true)
  await clock.advance(120_000)
  await start($)
  expect(toasts).toBe(1)
  await ui.unmount()
})

test('a click finds the toucan that is there, wherever it flew', () => {
  const all = flights(12, 43_200, false)
  for (let elapsed = 0; elapsed < 200; elapsed += 3.7) {
    const spots = all.map(one => ({ index: one.index, ...whereIs(one, elapsed) }))
    for (const { index, x, y, isLeft } of spots) {
      const [mx, my] = [x + (isLeft ? -5 : 5), y - 17]
      const isAlone = spots.every(one => one.index === index || Math.hypot(one.x - x, one.y - y) > 60)
      if (isAlone) {
        expect(toucanAt(all, elapsed, mx, my)).toBe(index)
      }
    }
  }
  expect(toucanAt(all, 0, 180, -70)).toBe(null)
})

test('a clicked toucan squawks and does a trick once, with no words', async ($, on) => {
  const sounds: string[] = []
  const clock = world(on, reading(40), true, undefined, clip => {
    sounds.push(clip)
  })
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.resize({ in: 'touch', columns: 110, rows: 50 })
  // The app gives a layer the height of what it draws: less than the picture's
  // height here, and most of the picture would not hear a click.
  const layer = await ui.find({ in: 'touch', type: 'Box' })
  expect(Number(layer?.props.height) >= 100).toBe(true)
  const [one] = flights(10, localSeconds(NOW), false)
  const { x, y, isLeft } = whereIs(one as NonNullable<typeof one>, 0)
  const click = (px: number, py: number) =>
    ui.pointer({
      in: 'touch', type: 'down', button: 'left',
      x: Math.floor(((px - 4) / 352) * 110), y: Math.floor(((py + 80) / 320) * 50),
    })
  const tricks = async () => (JSON.stringify(await ui.drawn()).match(/class=\\"k /g) ?? []).length

  const words = async () => JSON.stringify((await ui.findAll({ type: 'Text' })).map(one => one.text))
  const before = await words()

  await click(180, -70)
  expect([sounds.length, await tricks()]).toEqual([0, 0])
  await click(x + (isLeft ? -5 : 5), y - 17)
  expect([sounds.length, await tricks()]).toEqual([1, 1])
  expect(sounds[0]).toMatch(/assets\/squawk-[1-5]\.wav/)
  expect(await words()).toBe(before)

  // Quiet: the trick alone.
  await ui.press({ key: 'sound' })
  await click(x + (isLeft ? -5 : 5), y - 17)
  expect([sounds.length, await tricks()]).toEqual([1, 1])
  // Later it is the picture without the trick.
  await clock.advance(5_000)
  expect(await tricks()).toBe(0)
  expect(await ui.find({ type: 'Text', text: /^10 toucans/ })).toBeDefined()
  await ui.unmount()
})

test('the album holds who came, page by page, and the rest as shadows', async ($, on) => {
  let sounds = 0
  world(on, reading(40), true, undefined, () => {
    sounds++
  })
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const found = new Set(grow(NO_FLOCKS, NOW + 2 * DAY, 10, holidaysAt(NOW)).birds)
  expect((await ui.findAll({ type: 'Svg' })).at(-1)?.props.alt).toBe(`Album: ${found.size} of 100 toucans`)
  await ui.resize({ in: 'touch', columns: 110, rows: 50 })
  // Beside the button nothing opens; on it the album does.
  await ui.pointer({ in: 'touch', type: 'down', button: 'left', x: 90, y: 3 })
  expect((await ui.findAll({ type: 'Svg' })).length).toBe(4)
  await ui.pointer({ in: 'touch', type: 'down', button: 'left', x: 104, y: 2 })
  let shown = 0
  for (let page = 0; page < 5; page++) {
    expect((await ui.findAll({ type: 'Svg' })).length).toBe(20)
    const names = (await ui.findAll({ type: 'Button' })).map(one => one.text)
    shown += 20 - names.filter(text => /^\W*\?\?\?/.test(text ?? '')).length
    await ui.press({ key: 'next' })
  }
  expect(shown).toBe(found.size)
  // After the last page comes the first again.
  expect(await ui.find({ type: 'Text', text: /Page 1 of 5/ })).toBeDefined()

  const mine = [...found][0] as number
  for (let page = 0; page < Math.floor(mine / 20); page++) {
    await ui.press({ key: 'next' })
  }
  const before = await ui.find({ key: `card-${mine}` })
  expect(before).toBeDefined()
  await ui.press({ key: `card-${mine}` })
  expect(await ui.find({ type: 'Text', text: TOUCANS[mine]?.words })).toBeDefined()
  expect(sounds).toBe(1)
  // A press on a picture does what one on its name does.
  // What was clicked is drawn under a new name each time: as it was it would keep
  // the focus, and the app would scroll back to it against the wheel.
  const named = async (start: string) =>
    (/"key":"([^"]+)"/.exec(JSON.stringify(await ui.drawn()).split('"key":"').find(one => one.startsWith(start))?.replace(/^/, '"key":"') ?? '') ?? [])[1] ?? ''
  const first = `cards-${mine - (mine % 4)}`
  const row = await named(first)
  expect(row).toMatch(new RegExp(`^${first}-\\d+$`))
  expect(await ui.find({ key: `card-${mine}` })).toBeUndefined()
  await ui.resize({ in: row, columns: 100, rows: 10 })
  await ui.pointer({ in: row, type: 'down', button: 'left', x: (mine % 4) * 25 + 12, y: 4 })
  expect(sounds).toBe(2)
  expect((await named(first)) === row).toBe(false)
  await ui.press({ key: 'sky' })
  expect(await ui.find({ type: 'Text', text: /^10 toucans/ })).toBeDefined()
  await ui.unmount()
})

test('the flock works, cheers and takes fright with Claude, and changes nothing for it', async ($, on) => {
  const clock = world(on, reading(40))
  const heard: string[] = []
  on('tool.call', (_, e) => {
    heard.push(JSON.stringify(e))

    return { result: { stdout: '' }, text: 'no such file', isError: true } as never
  })
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const has = async (act: string) => JSON.stringify(await ui.drawn()).split(`href=\\"#${act}\\"`).length - 1
  const calm = await has('laptop')

  const started = await $.turn.start({ text: 'hi', turnId: 't1' })
  expect(started).toEqual({ turnId: 't1' })
  expect((await has('laptop')) > calm).toBe(true)

  const failed = await $.tool.call({ tool: 'Bash', command: 'ls nowhere' } as never)
  expect(JSON.stringify(failed)).toMatch(/no such file/)
  expect(heard.length).toBe(1)
  expect((await has('fright')) > 0).toBe(true)
  await clock.advance(4_000)
  expect(await has('fright')).toBe(0)
  expect((await has('laptop')) > calm).toBe(true)
  // It is not that jumpy.
  await $.tool.call({ tool: 'Bash', command: 'ls nowhere' } as never)
  expect(await has('fright')).toBe(0)

  // A subagent's turn is not this one's.
  await $.turn.complete({ turnId: 'a', agentId: 'a1', answer: '', durationMs: 1, isAborted: false, reason: 'answer' })
  expect(await has('cheer')).toBe(0)
  const done = await $.turn.complete({ turnId: 't1', answer: 'hello', durationMs: 1, isAborted: false, reason: 'answer' })
  expect(done.text).toBe('hello')
  expect((await has('cheer')) > 0).toBe(true)
  await clock.advance(5_000)
  expect(await has('cheer')).toBe(0)
  expect(await has('laptop')).toBe(calm)
  await ui.unmount()
})

// tests/no-usage.mjs holds the whole source to this; here it is for what runs.
test('nothing uses up any of the week', async ($, on) => {
  // Nothing beneath answers a call to Claude here, so one would be reported as an
  // error and fail what follows.
  world(on, reading(40))
  await start($)
  const said = await $.command.run({ command: 'toucans', args: '' } as never)
  expect(said.isTextDisplayOnly).toBe(true)
  expect(said.context).toBeUndefined()
  expect(said.text).toMatch(/40% used.*10 toucans.*At this pace/)
  await $.turn.start({ text: 'hi', turnId: 't1' })
  await measure($, 60)
})

test('each holiday and last call can be looked at on any day', async ($, on) => {
  world(on, reading(40))
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'debug' })
  const seen = new Set<string>()
  for (const id of HOLIDAYS) {
    await band.press({ key: id })
    seen.add(String((await ui.findAll({ type: 'Svg' })).at(-4)?.props.source))
  }
  expect(seen.size).toBe(HOLIDAYS.length)
  await band.press({ key: 'last-call' })
  expect(await ui.find({ type: 'Text', text: /last call/ })).toBeDefined()
  await band.press({ key: 'live' })
  expect(await ui.find({ type: 'Text', text: /last call/ })).toBeUndefined()
  await band.unmount()
  await ui.unmount()
})

test('every trick moves, and stands still for those who want no motion', () => {
  TRICKS.forEach((trick, number) => {
    const { body } = flock(look(4, { trick: { bird: 2, number } }))
    expect(body.split(`class="k ${trick}"`).length).toBe(2)
  })
  expect(drawn(look(4)).includes('prefers-reduced-motion')).toBe(true)
})

const five = ($: Engine, percentUsed: number, left: number, at = NOW) =>
  $.session.measure({
    context: { window: 200000 },
    rateLimits: [
      { kind: 'five_hour', percentUsed, resetsAt: new Date(at + left).toISOString() },
      { kind: 'seven_day', percentUsed: 40, resetsAt: new Date(NOW + 2 * DAY).toISOString() },
    ],
    changed: ['rateLimits'],
  })
const HOUR = 3_600_000

test('the little tree only ever grows, stays small, and bears fruit from a third on', () => {
  let was = growthAt(0)
  expect(was).toEqual({ stage: 0, fruits: 0, isFeast: false, isFull: false })
  for (let percent = 0; percent <= 100; percent++) {
    const now = growthAt(percent)
    expect(now.stage >= was.stage && now.fruits >= was.fruits).toBe(true)
    // Below the sign, whose lower edge is at 68, and its words with it.
    expect(topAt(percent) > 110 && noteAt(percent).y > 90).toBe(true)
    was = now
  }
  expect(was).toEqual({ stage: SAPLINGS.length - 1, fruits: 9, isFeast: true, isFull: true })
  expect(growthAt(34).fruits).toBe(0)
  expect(drawn(look(5, { tree: { percent: 100, carry: null } })).includes('class="full"')).toBe(true)
  expect(drawn(look(5, { tree: { percent: 99, carry: null } })).includes('class="full"')).toBe(false)
})

test('toucans come to eat, one at a time at each place, and are back for their next move', () => {
  const spots = spotsAt(80)
  expect(spotsAt(20).length).toBe(0)
  let eaten = 0
  for (let seed = 0; seed < 30_000; seed += 997) {
    for (const count of [1, 8, 24]) {
      const all = flights(count, seed, false, spots)
      const meals = all.flatMap(one => one.meals.map(([time, spot]) => ({ one, time, spot })))
      eaten += meals.length
      for (const { one, time, spot } of meals) {
        const { feet } = spots[spot] as (typeof spots)[number]
        const at = whereIs(one, time)
        expect(Math.hypot(at.x - feet[0], at.y - feet[1]) < 5).toBe(true)
        for (const other of meals) {
          expect(other.one === one || other.spot !== spot || Math.abs(other.time - time) > 8).toBe(true)
        }
      }
      for (const { way } of all) {
        way.forEach(([time], i) => expect(time >= (way[i - 1]?.[0] ?? 0)).toBe(true))
      }
    }
  }
  expect(eaten > 50).toBe(true)
  expect(flights(8, 5, true, spots).some(one => one.meals.length > 0)).toBe(false)
})

test('the tree wears the colors of the hour and the holiday, as the land does', () => {
  const at = (seconds: number, today: Flock['today']) =>
    toucans(look(0, { today, tree: { percent: 60, carry: null } }), seconds)
  expect(at(0, []) === at(43_200, [])).toBe(false)
  const colors = new Set(
    ([[], [{ id: 'halloween', day: 1 }], [{ id: 'christmas', day: 1 }], [{ id: 'rosh-hashanah', day: 1 }]] as const).map(today => at(43_200, today)),
  )
  expect(colors.size).toBe(4)
})

test('when the five hours start over the tree is carried off once, and a sprout stands there', async ($, on) => {
  const clock = world(on)
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const flockNow = async () => (await ui.findAll({ type: 'Svg' })).at(-3)?.props
  // Not known, not drawn.
  expect(String((await flockNow())?.alt).includes('tree')).toBe(false)
  await five($, 72, SOON)
  expect(String((await flockNow())?.alt)).toMatch(/Little tree: 72% of the 5-hour limit used, resets in 10m/)
  expect(String((await flockNow())?.source).includes('class="pull"')).toBe(false)

  await clock.advance(SOON + 5_000)
  expect(String((await flockNow())?.source).includes('class="pull"')).toBe(true)
  expect(String((await flockNow())?.alt)).toMatch(/Little tree: 0%/)
  // Clicks wait until they are back.
  await ui.resize({ in: 'touch', columns: 110, rows: 100 })
  const source = (await flockNow())?.source
  for (let y = 30; y < 95; y += 8) {
    await ui.pointer({ in: 'touch', type: 'down', button: 'left', x: 55, y })
  }
  expect((await flockNow())?.source === source).toBe(true)
  await clock.advance(CARRY_S * 1000)
  expect(String((await flockNow())?.source).includes('class="pull"')).toBe(false)

  // The first reading of the new five hours is no second reset.
  await five($, 2, 5 * HOUR, NOW + SOON + 30_000)
  expect(String((await flockNow())?.source).includes('class="pull"')).toBe(false)
  expect(String((await flockNow())?.alt)).toMatch(/Little tree: 2%/)
  await ui.unmount()
})

test('a session that opens after the reset finds a sprout, with nothing to carry', async ($, on) => {
  on('store.get', (_, e) => ({ value: e.key === 'five-1' ? reading(90, NOW - HOUR, -SOON) : undefined }))
  on('store.set', () => ({ value: undefined }))
  world(on, undefined, false)
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const flockNow = (await ui.findAll({ type: 'Svg' })).at(-3)?.props
  expect(String(flockNow?.alt)).toMatch(/Little tree: 0%/)
  expect(String(flockNow?.source).includes('class="pull"')).toBe(false)
  await ui.unmount()
})

test('where the app cannot hear clicks, the album opens from a button instead', async ($, on) => {
  world(on, reading(40))
  // As the app's word that a click layer failed leaves it: see the next test.
  on('state.get', (_, e, next) =>
    e.key === 'deaf' ? { value: { value: { shape: 'deaf-1', value: true }, version: 1 } } : next(e),
  )
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.findAll({ type: 'Client' })).length).toBe(0)
  // Nor is there a picture of a button that does nothing.
  expect((await ui.findAll({ type: 'Svg' })).length).toBe(3)
  await ui.press({ key: 'album' })
  expect((await ui.findAll({ type: 'Svg' })).length).toBe(20)
  expect((await ui.findAll({ type: 'Client' })).length).toBe(0)
  await ui.press({ key: 'card-0' })
  expect((await ui.findAll({ type: 'Svg' })).length).toBe(21)
  await ui.unmount()
})

test('a click layer that fails is remembered, and so left out', async () => {
  type Hook = ($: unknown, e: unknown, next: (e: unknown) => unknown) => Promise<unknown>
  const hooks = new Map<string, Hook>()
  register(((event: string, ...rest: unknown[]) => void hooks.set(event, rest.at(-1) as Hook)) as never, {} as never)
  const sets: string[] = []
  const state = {
    get: async () => ({ value: undefined, version: 0 }),
    set: async (...args: unknown[]) => {
      sets.push(JSON.stringify(args))

      return { isSet: true, version: 1 }
    },
  }
  const heard = await hooks.get('ui.fault')?.({ state }, { element: 'touch', phase: 'load' }, () => 'heard')
  expect(heard).toBe('heard')
  expect(sets.length).toBe(1)
  expect(sets[0]).toMatch(/deaf.*true/)
})

test('a copy without the private file has no debug menu', async ($, on) => {
  world(on, reading(40), true, undefined, undefined, false)
  await start($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ key: 'sound' })).toBeDefined()
  expect(await ui.find({ key: 'debug' })).toBeUndefined()
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await band.findAll({ type: 'Client' })).length).toBe(0)
  await band.unmount()
  await ui.unmount()
})

test('the debug button plays the reset, and then it is over', async ($, on) => {
  const clock = world(on)
  await start($)
  await five($, 72, HOUR)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const isCarried = async () =>
    String((await ui.findAll({ type: 'Svg' })).at(-3)?.props.source).includes('class="pull"')
  await ui.press({ key: 'debug' })
  await band.press({ key: 'tree-reset' })
  expect(await isCarried()).toBe(true)
  await clock.advance(CARRY_S * 1000 + 100)
  expect(await isCarried()).toBe(false)
  await band.press({ key: 'live' })
  expect(String((await ui.findAll({ type: 'Svg' })).at(-3)?.props.alt)).toMatch(/Little tree: 72%/)
  await band.unmount()
  await ui.unmount()
})
