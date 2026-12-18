import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { MAX_TOUCANS, party, scene, toucansFor } from '../hooks/scene'
import { PERCHES, flock, plan, roomOf } from '../hooks/flock'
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

const world = (
  on: On,
  shared?: unknown,
  hasStore = true,
  onToast: () => void = () => {},
) => {
  const clock = mock.clock(on, { now: NOW })
  if (hasStore) {
    mock.store(on, shared === undefined ? {} : { 'week-1': shared })
  }
  on('command.register', () => ({ value: { command: 'toucans' } }))
  on('ui.toast', () => {
    onToast()

    return { value: undefined }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.measure', (_, e) => ({ changed: e.changed }))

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
  on('store.get', () => ({ value: shared }))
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

  const birds = JSON.stringify(scene(10, 10, localSeconds(NOW)))
  expect(before.includes(birds)).toBe(true)
  expect(after.includes(birds)).toBe(true)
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
  expect(flock(6, 6, 100, false).body).toBe(flock(6, 6, 100, false).body)
  expect(flock(6, 6, 100, false).body === flock(6, 6, 1000, false).body).toBe(false)
})

test('the scene and the sign over it are both 11 wide to 10 high', () => {
  const [, width, height] = /width="(\d+)" height="(\d+)"/.exec(FRAME) ?? []
  const [, w, h] = /viewBox="\S+ \S+ (\d+) (\d+)"/.exec(FRAME) ?? []
  expect(Number(width) / Number(height)).toBe(1.1)
  expect(Number(w) / Number(h)).toBe(1.1)
  for (const picture of [scene(3, 3, 0), party(0), sign(4, 1000), partySign(100, 1000)]) {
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
  const pictures = [0, 9000, 33_333].map(party)
  for (let n = 0; n <= MAX_TOUCANS; n++) {
    pictures.push(scene(n, 0, 70_000), scene(n, n, n * 977))
  }
  pictures.push(partySign(100, 6 * 86_400 + 12_345), partySign(100, null))
  for (const picture of pictures) {
    // An image is drawn from this very text; the limit is 131,072 characters.
    expect(picture.length < 130_000).toBe(true)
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
  // The newest picture is the last but one: the sign is over it.
  const source = async () => String((await ui.findAll({ type: 'Svg' })).at(-2)?.props.source)
  const caption = async () => (await ui.findAll({ type: 'Text' })).map(one => one.text).join('|')
  const live = await source()
  expect(await band.find({ type: 'Client' })).toBeUndefined()

  await ui.press({ key: 'debug' })
  expect((await band.findAll({ type: 'Client' })).length).toBe(2)
  // In the panel itself nothing would be drawn while the mouse is down.
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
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
  expect(pictures.length).toBe(3)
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
  const before = await source()
  await slide({ in: 'time', type: 'down', button: 'left', x: 0, y: 1 })
  await slide({ in: 'time', type: 'up', button: 'left', x: 0, y: 1 })
  expect((await source()).includes('--now:-0s')).toBe(true)
  // The time moves the sky; the flock keeps to its plans, and none flies in again.
  const plans = (picture: string) => picture.match(/@keyframes m\d+\{.*?\}\}/g)?.join('')
  expect(plans(await source())).toBe(plans(before))
  expect((await source()).includes('class="early"')).toBe(false)

  // A reading from Claude does not take the sliders away from the person.
  await measure($, 17)
  expect(await caption()).toMatch(/12 toucans this week/)

  await ui.press({ key: 'debug' })
  expect(await band.find({ type: 'Client' })).toBeUndefined()
  expect(await caption()).toMatch(/4 toucans this week/)
  expect((await ui.findAll({ type: 'Svg' })).length).toBe(2)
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
