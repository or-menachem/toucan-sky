import * as art from './art'
import { FLOCK_CSS, FLOCK_DEFS } from './flock'
import { FRAME, TOP } from './frame'
import { SIGN_CSS, letters, ticking } from './sign'

// What the party puts over the scene. It is drawn again each minute with the
// countdown, so every loop starts `--p` seconds in: as far as it had come.

const WEEK = 604_800
const COLORS = ['#ff4fa3', '#ffd23f', '#5dff8f', '#4ad8ff', '#b07bff', '#ff8a3d']

const CSS = `
.wave{animation:wave .9s ease-in-out infinite alternate,hue 3.6s linear infinite;animation-delay:var(--w)}
@keyframes wave{from{transform:translateY(3px)}to{transform:translateY(-5px)}}
@keyframes hue{${[...COLORS, COLORS[0]].map((c, i) => `${Math.round((i / 6) * 100)}%{color:${c}}`).join('')}}
.lamp{opacity:.3;animation:lamp 1.5s step-end infinite;animation-delay:var(--w)}
@keyframes lamp{0%{opacity:1}34%{opacity:.3}}
.up{animation:up 11s linear infinite;animation-delay:var(--w)}
@keyframes up{from{transform:translateY(0)}to{transform:translateY(-390px)}}
.rain{animation:rain 6s linear infinite;animation-delay:var(--w)}
@keyframes rain{from{transform:translateY(-340px)}to{transform:translateY(0)}}
.shot{animation:shot 4s cubic-bezier(.1,.7,.4,1) infinite;animation-delay:var(--w)}
@keyframes shot{0%{translate:0 0;opacity:1}50%{translate:var(--x) var(--y);opacity:1}to{translate:calc(var(--x)*1.3) 20px;opacity:0}}
.conga{animation:conga 20s linear infinite;animation-delay:var(--w)}
@keyframes conga{from{transform:translateX(-260px)}45%,to{transform:translateX(370px)}}
.bob{animation:wave .5s ease-in-out infinite alternate;animation-delay:var(--w)}
.giant{animation:giant 20s ease-in-out infinite;animation-delay:var(--w)}
@keyframes giant{0%,4%{transform:translateY(190px)}7%{transform:translateY(-12px)}9%,22%{transform:none}25%,to{transform:translateY(190px)}}
.sway{animation:sway .6s ease-in-out infinite alternate;animation-delay:var(--w)}
@keyframes sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}`

const late = (seconds: number) =>
  `--w:calc(var(--p) - ${Number(seconds.toFixed(2))}s)`

// Words whose letters jump one after another, each through all the colors.
const title = (words: string, y: number, size: number, wait: number) => {
  const left = Math.round(180 - (words.length * 6 * size - size) / 2)

  return [...words]
    .map((letter, i) => {
      const d = letters(letter, y, size, true, left + i * 6 * size)

      return d === ''
        ? ''
        : `<g class="wave" style="${late(wait - i * 0.18 + 4)}"><path fill="#2a0f4a" stroke="#2a0f4a" stroke-width="${size}" d="${d}"/><path transform="translate(0 ${size - 1})" fill="#2a0f4a" stroke="#2a0f4a" stroke-width="${size}" d="${d}"/><path fill="currentColor" d="${d}"/></g>`
    })
    .join('')
}

// Lamps all around the picture that run in a circle.
const lamps = (): string => {
  const spots: [number, number][] = []
  for (let i = 0; i < 33; i++) spots.push([5 + Math.round(i * 10.4), TOP + 1])
  for (let i = 0; i < 30; i++) spots.push([351, TOP + 11 + Math.round(i * 10.4)])
  for (let i = 0; i < 33; i++) spots.push([351 - Math.round(i * 10.4), 235])
  for (let i = 0; i < 30; i++) spots.push([5, 225 - Math.round(i * 10.4)])
  const every = (k: number) =>
    spots
      .filter((_, i) => i % 3 === k)
      .map(([x, y]) => `M${x} ${y}h4v4h-4z`)
      .join('')

  return (
    `<path fill="#2a0f4a" fill-rule="evenodd" d="M4 ${TOP}h352v320h-352zM10 ${TOP + 6}v308h340v-308z"/>` +
    [0, 1, 2]
      .map(
        k =>
          `<path class="lamp" style="${late(1.5 - k * 0.5)}" fill="${['#ffe04a', '#ff6bb5', '#6be4ff'][k]}" d="${every(k)}"/>`,
      )
      .join('')
  )
}

const balloons = (): string => {
  let out = ''
  for (let i = 0; i < 11; i++) {
    out += `<g transform="translate(${14 + ((i * 127) % 320)} 250)"><g class="up" style="${late(i * 1.73)};animation-duration:${9 + (i % 4) * 1.5}s"><use href="#q${i % 3}"/></g></g>`
  }

  return out
}

const rain = (): string => {
  let out = ''
  for (let i = 0; i < 70; i++) {
    out += `<g transform="translate(${((i * 139) % 344) + 8} 244)"><path class="rain" style="${late((i * 1.37) % 7)};animation-duration:${5 + (i % 4)}s" stroke="${COLORS[i % 6]}" d="M0 0h${2 + (i % 2)}M0 1h2"/></g>`
  }

  return out
}

// Paper shot out of the two speakers, left and right in turn.
const cannons = (): string => {
  let out = ''
  for (let i = 0; i < 44; i++) {
    const side = i % 2
    const x = (side === 0 ? 1 : -1) * (30 + ((i * 53) % 150))
    out += `<path class="shot" style="--x:${x}px;--y:-${90 + ((i * 37) % 150)}px;${late(side * 2 + 4)}" stroke="${COLORS[i % 6]}" d="M${side === 0 ? 26 : 333} 190h3m-3 1h3"/>`
  }

  return out
}

// Five in a row across the whole sky, one way and then back.
const conga = (): string => {
  let row = ''
  for (let i = 0; i < 5; i++) {
    row += `<g transform="translate(${i * 50} 0)"><g class="bob" style="${late(i * 0.2)};--hat:1;color:${COLORS[i]}"><use href="#F"/></g></g>`
  }

  return (
    `<g transform="translate(0 -68)"><g class="conga" style="${late(0)}">${row}</g></g>` +
    `<g transform="translate(360 112) scale(-1 1)"><g class="conga" style="${late(10)}">${row}</g></g>`
  )
}

// One that is far too big comes up from below to have a look.
const giant = (isLeft: boolean): string => {
  const words = letters('PARTY!', 94, 2, true, isLeft ? 236 : 54)

  return `<g class="giant" style="${late(isLeft ? 6 : 16)}"><g transform="translate(${isLeft ? 6 : 354} 110) scale(${isLeft ? 5 : -5} 5)"><g class="sway" style="${late(0)};transform-origin:15px 34px;--hat:1;--cool:1;color:#ff4fa3"><use href="#H"/></g></g><path fill="#2a0f4a" d="M${isLeft ? 226 : 44} 86h90v28h-90z"/><path fill="#ffffff" d="M${isLeft ? 228 : 46} 88h86v24h-86z"/><path fill="#d1317f" d="${words}"/></g>`
}

/** The sign at 100%: no longer small, and no longer quiet. */
export const partySign = (percent: number, left: number | null): string => {
  const start = left === null ? 0 : (((WEEK - left) % WEEK) + WEEK) % WEEK

  return `<svg xmlns="http://www.w3.org/2000/svg" ${FRAME}><style>${FLOCK_CSS}
${art.BIRD_CSS}${SIGN_CSS}${CSS}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.giant,.conga,.shot{display:none}}</style>${FLOCK_DEFS}<defs>${art.BALLOONS.map((one, i) => `<g id="q${i}">${one}</g>`).join('')}</defs><g style="--p:-${start.toFixed(2)}s;--d:-${start.toFixed(2)}s"><g fill="none" stroke-width="1" transform="translate(0 .5)">${balloons()}${rain()}${conga()}${cannons()}</g><g fill="none">${giant(true)}${giant(false)}</g>${title(`${Math.round(percent)}%`, 0, 5, 0)}${title('TOUCAN PARTY!', 43, 2, 1)}${
    left === null
      ? ''
      : `<path fill="#2a0f4a" opacity=".75" d="M136 62h88v13h-88z"/>${ticking(left, 65)}`
  }${lamps()}</g></svg>`
}
