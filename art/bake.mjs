// Draws the pixel art and writes it to hooks/art.ts as compact SVG paths.
// Run after editing: node art/bake.mjs
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { GEAR, INKS, PATTERNS, RARITIES, TOUCANS } from './species.mjs'
import { drawHolidays } from './holidays.mjs'

let seed = 7
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)

class Px {
  // `top` more rows above row 0.
  constructor(w, h, top = 0) { this.w = w; this.h = h + top; this.top = top; h = this.h; this.d = new Array(w * h).fill(null) }
  get(x, y) { y += this.top; return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x] }
  set(x, y, c) { x = Math.round(x); y = Math.round(y) + this.top; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c }
  fill(test, c) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (test(x + .5, y - this.top + .5)) { const v = typeof c === 'function' ? c(x, y - this.top) : c; if (v !== undefined) this.d[y * this.w + x] = v } }
  oval(cx, cy, rx, ry, c, rot = 0) { const k = Math.cos(rot), s = Math.sin(rot); this.fill((x, y) => { const a = x - cx, b = y - cy; return ((a * k + b * s) / rx) ** 2 + ((b * k - a * s) / ry) ** 2 <= 1 }, c) }
  poly(p, c) { this.fill((x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [q, w] = p[j]; if (b > y !== w > y && x < ((q - a) * (y - b)) / (w - b) + a) r = !r } return r }, c) }
  rows(x, y, list, pal) { list.forEach((r, j) => [...r].forEach((ch, i) => pal[ch] && this.set(x + i, y + j, pal[ch]))) }
  // One path a color, commonest first. A run may cross pixels that a later
  // color paints over, and each move is relative, which keeps the text short.
  // With `classes`, colors are named by class: shorter where a sprite repeats.
  svg(classes) {
    const n = {}; for (const c of this.d) if (c) n[c] = (n[c] ?? 0) + 1
    const colors = Object.keys(n).sort((a, b) => n[b] - n[a])
    const rank = this.d.map(c => (c ? colors.indexOf(c) : -1))
    return colors.map((c, i) => {
      let p = '', px = 0, py = this.top
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        if (rank[y * this.w + x] !== i) continue
        const x0 = x; let end = x
        while (x < this.w && rank[y * this.w + x] >= i) { if (rank[y * this.w + x] === i) end = x; x++ }
        x = end
        const dx = x0 - px, dy = y - py
        p += (p ? 'm' : 'M') + dx + (dy < 0 ? '' : ' ') + dy + 'h' + (end + 1 - x0)
        px = end + 1; py = y
      }
      return classes?.[c] ? `<path class="${classes[c]}" d="${p}"/>` : `<path stroke="${c}" d="${p}"/>`
    }).join('')
  }
}

// ---- Toucans. Feet at (15,33) perched; body centre at (20,17) flying.
const K = { ink: '#14141f', body: '#1f2030', sheen: '#39405e', rim: '#5a668c', bib: '#ffe04a', bibHi: '#fff3a0', bibLo: '#f2b52c', red: '#e23b3b', foot: '#5b8fd6', eye: '#8be04e', lime: '#b6e84a', limeHi: '#e0ff8a', org: '#ff9a2e', orgLo: '#e8701c', blue: '#3fb4d8', tip: '#c9283a', line: '#4a2012', pink: '#ff8fa0', pupil: '#14141e' }
function beak(s, x0, y0, len, open) {
  for (let i = 0; i < len; i++) {
    const t = i / (len - 1), top = Math.round(y0 + 6.2 * t ** 2.3), mid = Math.round(y0 + 5 + 3 * t), bot = Math.round(y0 + 9 + 1.2 * Math.sin(t * 2.2) - 1.5 * t ** 3)
    for (let y = top; y <= mid; y++) s.set(x0 + i, y, t > .84 ? K.tip : y === top ? K.limeHi : y <= top + 1 ? K.lime : y === mid ? K.orgLo : K.org)
    const drop = open ? Math.round(1 + 2.4 * t) : 0
    if (t < .93) for (let y = mid + 1; y <= bot; y++) s.set(x0 + i, y + drop, t > .78 ? K.tip : y === mid + 1 && !open ? K.line : K.blue)
    if (open && t < .8) for (let y = mid + 1; y < mid + 1 + drop; y++) s.set(x0 + i, y, t < .5 ? '#d84a5e' : K.line)
    if (i === 0) for (let y = top; y <= bot; y++) s.set(x0, y, K.line)
  }
}
function face(s, x, y, happy) {
  if (happy === 'asleep') { s.oval(x + 1.5, y + 1.5, 3.4, 3, K.eye); s.rows(x - 1, y + 2, ['kkkkk'], { k: K.pupil }); return }
  s.oval(x + 1.5, y + 1.5, 3.4, 3, K.eye)
  if (happy) s.rows(x - 1, y, ['.kk..', 'k..k.', '.....'], { k: K.pupil })
  else s.rows(x, y, ['wkk', 'kkk', 'kkk'], { w: '#fff', k: K.pupil })
}
function perched(happy) {
  const s = new Px(44, 36)
  s.poly([[4, 22], [12, 20], [10, 31], [5, 36], [1, 35]], K.ink); s.poly([[5, 24], [7, 24], [4, 35], [2, 34]], K.sheen)
  s.oval(15, 21.5, 8, 10, K.body, -.25); s.oval(20, 10, 7.6, 7.6, K.body)
  s.oval(12, 30, 3.2, 1.8, K.red)
  s.fill((x, y) => s.get(x | 0, y | 0) === K.body && ((x - 22.5) / 5.6) ** 2 + ((y - 16) / 7) ** 2 <= 1, (x, y) => y > 20 ? K.bibLo : x > 23 && y < 16 ? K.bibHi : K.bib)
  s.fill((x, y) => s.get(x | 0, y | 0) === K.bibLo && y > 21.5, K.red)
  s.oval(11, 21.5, 5, 8.2, K.ink, .12)
  for (const [x, y, n] of [[8, 17, 5], [7, 21, 6], [7, 25, 5]]) for (let i = 0; i < n; i++) s.set(x + i, y + (i > 2 ? 1 : 0), i < 2 ? K.rim : K.sheen)
  s.rows(14, 3, ['..rrrr', '.r....', 'r.....'], { r: K.rim })
  beak(s, 26, 4, 17, happy === true); face(s, 20, 7, happy)
  if (happy) s.rows(20, 13, ['pp', 'pp'], { p: K.pink })
  s.rows(13, 31, ['f...f.', 'f...f.', 'ff..ff', 'ff..ff'], { f: K.foot })
  return s
}
function gliding() {
  const s = new Px(50, 38)
  s.poly([[0, 17], [11, 16], [11, 21], [1, 23]], K.ink); s.poly([[1, 18], [10, 17], [10, 18], [1, 20]], K.sheen)
  s.oval(18, 19, 10.5, 5.6, K.body, -.08); s.oval(27.5, 15, 6.6, 6.4, K.body); s.oval(11.5, 21.5, 3, 1.6, K.red)
  s.fill((x, y) => s.get(x | 0, y | 0) === K.body && ((x - 29) / 6) ** 2 + ((y - 20) / 4.6) ** 2 <= 1, (x, y) => y > 21 ? K.bibLo : K.bib)
  beak(s, 33, 9, 16, true); face(s, 27, 12, true)
  return s
}
function wing(up) {
  const s = new Px(50, 38)
  const shape = up ? [[13, 18], [23, 17], [18, 6], [11, 0], [6, 0], [8, 9]] : [[13, 17], [23, 17], [18, 29], [10, 37], [5, 36], [8, 27]]
  s.poly(shape, K.ink)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) { const x = 9 + i * 3 + j * .35, y = up ? 3 + i * 2 + j : 34 - i * 2 - j; if (s.get(Math.round(x), Math.round(y)) === K.ink) s.set(x, y, j > 7 ? K.rim : K.sheen) }
  return s
}

// ---- Trees: a trunk and limbs, then leaf clusters lit from the upper left.
const LEAF = ['#123f34', '#1b5a3c', '#2a7a42', '#45a049', '#7cc653', '#b8e667']
const BARK = ['#3b2418', '#553420', '#75492b', '#986339', '#b98250']
function limb(s, x0, y0, x1, y1, w0, w1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0))
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t
    const flat = Math.abs(x1 - x0) > Math.abs(y1 - y0)
    for (let k = 0; k < w; k++) {
      const u = k / w, shade = u < .18 ? 4 : u < .42 ? 3 : u < .7 ? 2 : u < .88 ? 1 : 0
      const grain = ((flat ? x : y) * 7 + k * 13 | 0) % 47 < 2 && shade > 0 ? shade - 1 : shade
      flat ? s.set(x, y + k, BARK[grain]) : s.set(x - w / 2 + k, y, BARK[grain])
    }
  }
}
function canopy(s, blobs) {
  const order = blobs.slice().sort((a, b) => a[1] + a[2] < b[1] + b[2] ? 1 : -1)
  for (const [cx, cy, r] of order) {
    s.oval(cx, cy, r * 1.15, r * .92, LEAF[1])
    for (let i = 0; i < r * 1.75; i++) {
      const a = rnd() * 6.283, q = Math.sqrt(rnd()), x = cx + Math.cos(a) * r * 1.15 * q, y = cy + Math.sin(a) * r * .92 * q
      const lit = .5 - ((x - cx) * .45 + (y - cy) * 1) / (r * 2) + (rnd() - .5) * .16
      const c = LEAF[Math.max(0, Math.min(5, Math.floor(lit * 5.4)))]
      s.rows(Math.round(x) - 2, Math.round(y) - 1, rnd() < .5 ? ['.cccc.', 'cccccc', 'ccccc.', '.cc...'] : ['.ccc..', 'cccccc', '.ccccc', '...cc.'], { c })
    }
  }
}
function trees() {
  const s = new Px(360, 240, 80)
  limb(s, 36, 222, 42, 40, 22, 13); limb(s, 20, 226, 34, 205, 8, 12); limb(s, 60, 227, 42, 204, 6, 12)
  limb(s, 40, 112, 152, 110, 9, 3); limb(s, 40, 154, 122, 152, 8, 3); limb(s, 42, 80, 110, 48, 7, 4)
  limb(s, 326, 222, 320, 40, 23, 13); limb(s, 342, 226, 328, 205, 7, 12); limb(s, 302, 227, 320, 205, 6, 12)
  limb(s, 208, 100, 320, 102, 3, 9); limb(s, 240, 146, 320, 148, 3, 8); limb(s, 320, 80, 256, 44, 7, 4)
  canopy(s, [[12, 58, 20], [60, 62, 20], [92, 50, 18], [116, 38, 14], [34, 44, 24], [74, 30, 24], [8, 26, 24], [44, 14, 24], [96, 18, 20], [16, -8, 24], [58, -14, 24], [88, -8, 18], [30, -34, 20], [62, -40, 14], [155, 110, 7], [124, 151, 6]])
  canopy(s, [[348, 58, 20], [300, 60, 19], [268, 46, 17], [246, 34, 13], [326, 42, 24], [288, 28, 23], [354, 24, 24], [318, 12, 24], [266, 16, 18], [346, -10, 24], [304, -16, 24], [274, -8, 17], [332, -38, 20], [300, -42, 13], [206, 100, 7], [237, 146, 6]])
  return s
}
// ---- The little fruit tree behind the log, from a sprout to full grown. Its foot
// is at the bottom, in the middle. It has the big trees' leaves and bark, so it
// turns blue at night and dresses for the holidays as they do.
const STAGES = 12
function sapling(k) {
  const t = k / (STAGES - 1), high = Math.round(10 + 62 * t ** .85), rx = Math.round(4 + 23 * t ** .9), ry = Math.round(rx * .78)
  const s = new Px(68, 84), x = 34, foot = 84, mid = foot - high + ry
  seed = 91 + k * 13
  if (k === 0) {
    s.rows(x - 5, foot - 10, ['.ll.....ll.', 'lmml...lmml', 'mmdm..lmdm.', '.mdd.lmdd..', '...ddsdd...', '.....s.....', '.....s.....', '.....s.....', '.....s.....', '.....s.....'], { l: LEAF[5], m: LEAF[4], d: LEAF[3], s: LEAF[2] })
    return { s, high, rx, ry }
  }
  const wide = 1.5 + 5.5 * t
  limb(s, x + .5, mid, x + .5, foot, wide, wide + 2.5 * t)
  if (k > 4) { limb(s, x - 1, foot - 2, x - 4 - 2 * t, foot, 2, 2); limb(s, x + 2, foot - 2, x + 5 + 2 * t, foot, 2, 2) }
  const parts = k < 3 ? [[0, 0, .95]] : k < 6 ? [[-.42, .2, .62], [.42, .24, .6], [0, -.28, .68]] : [[-.56, .3, .46], [.56, .34, .46], [0, .34, .5], [-.36, -.2, .52], [.38, -.16, .5], [0, -.48, .5]]
  const blobs = parts.map(([a, b, r]) => [x + a * rx, mid + b * ry, r * rx * .86])
  if (k < 4) {
    // Too small for the big trees' leaves.
    for (const [cx, cy, r] of blobs) s.fill((a, b) => ((a - cx) / (r * 1.15)) ** 2 + ((b - cy) / r) ** 2 <= 1, (a, b) => LEAF[Math.max(1, Math.min(5, Math.floor(3.4 - ((a - x) * .5 + (b - mid)) / ry * 1.5 + (rnd() - .5) * 1.5)))])
  } else canopy(s, blobs)
  return { s, high, rx, ry }
}

function land() {
  const s = new Px(360, 240)
  const far = x => 172 + 9 * Math.sin(x / 38) + 5 * Math.sin(x / 15 + 1), near = x => 190 + 6 * Math.sin(x / 50 + 2) + 2 * Math.sin(x / 13)
  s.fill((x, y) => y > far(x), '#6fb59a'); s.fill((x, y) => y > far(x) && y < far(x) + 2, '#93d0ae')
  for (let x = 0; x < 360; x += 7) { const y = far(x) + 1, r = 4 + rnd() * 4; s.oval(x, y, r, r, '#4f9a86'); s.oval(x - 1, y - 2, r * .6, r * .5, '#6fb59a') }
  s.fill((x, y) => y > near(x), '#58b04c'); s.fill((x, y) => y > near(x) && y < near(x) + 3, '#8ad65c'); s.fill((x, y) => y > near(x) + 26 + 3 * Math.sin(x / 20), '#3f9445')
  for (let i = 0; i < 120; i++) { const x = rnd() * 360 | 0, y = 196 + rnd() * 43 | 0; s.rows(x, y - 2, rnd() < .5 ? ['g..', 'g.g', '.g.'] : ['..g', 'g.g', '.g.'], { g: y > 218 ? (rnd() < .5 ? '#58b04c' : '#2c7a3f') : rnd() < .6 ? '#8ad65c' : '#3f9445' }) }
  limb(s, 142, 211, 226, 211, 12, 12); s.oval(226, 217, 3.5, 6, BARK[4]); s.oval(226, 217, 2, 3.8, BARK[2]); s.oval(226, 217, 1, 1.8, BARK[4])
  for (const [x, n] of [[146, 9], [172, 12], [204, 7]]) for (let i = 0; i < n; i++) { s.set(x + i, 211, '#8ad65c'); if (i % 3) s.set(x + i, 212, '#58b04c') }
  return s
}
function sun(happy) {
  const s = new Px(60, 60)
  s.fill((x, y) => { const a = Math.atan2(y - 30, x - 30), r = Math.hypot(x - 30, y - 30); return r < 29 && r > 20 && Math.abs(Math.sin(a * 6)) > .55 + (r - 20) / 22 }, '#ffd23f')
  s.oval(30, 30, 18, 18, '#ffb52e'); s.oval(29, 29, 16.5, 16.5, '#ffd84a'); s.oval(25, 24, 8, 7, '#ffe98a')
  if (happy) s.rows(21, 25, ['.kkk......kkk.', 'k...k....k...k', '..............', 'pp..........pp', 'pp.kkkkkkkk.pp', '...krrrrrrk...', '....krrrrk....', '.....kkkk.....'], { k: '#8a4a12', r: '#e8505b', p: '#ff9d5c' })
  return s
}
function cloud(w, b) { const s = new Px(w, 26); for (const [x, y, r] of b) s.oval(x, y + 1.5, r, r, '#bcdcf0'); for (const [x, y, r] of b) s.oval(x - .5, y - .5, r - .5, r - 1, '#ffffff'); s.fill((x, y) => y > 21, null); return s }
function rainbow() {
  const s = new Px(260, 120), c = ['#ff5d5d', '#ffc53f', '#63d067', '#5fb4f0']
  c.forEach((v, i) => s.fill((x, y) => { const r = Math.hypot(x - 130, (y - 124) * 1.08); return r <= 126 - i * 6 && r > 120 - i * 6 }, v)); return s
}
const sprite = (w, rows, pal) => { const s = new Px(w, rows.length); s.rows(0, 0, rows, pal); return s }
const flower = c => sprite(7, ['..cc...', '.cccc..', 'ccyycc.', 'ccyycc.', '.cccc..', '..cgc..', '...g...', '.g.g.g.', '..ggg..', '...g...'], { c, y: '#ffd84a', g: '#2c7a3f' })
const balloon = (c, lo, hi) => { const s = new Px(17, 40); s.oval(8.5, 10, 8, 9.6, lo); s.oval(7.8, 9.2, 7.2, 8.7, c); s.oval(5.5, 5.5, 2, 2.6, hi); s.rows(7, 19, ['.l.', 'lll'], { l: lo }); for (let y = 21; y < 40; y++) s.set(8 + Math.round(1.4 * Math.sin(y / 3)), y, '#f4f4f4'); return s }
const note = c => sprite(9, ['...cccccc', '...cccccc', '...c....c', '...c....c', '...c....c', '.ccc..ccc', 'cccc.cccc', '.cc...cc.'], { c })
const hat = (c, d) => sprite(11, ['....yy.....', '....yy.....', '....cc.....', '...ccd.....', '...ddc.....', '..cccdd....', '..cddcc....', '.ddcccdd...', '.ccccddcc..'], { y: '#fff3a0', c, d })

// ---- The party at 100%.
function disco() {
  const s = new Px(36, 60), tones = ['#5b5f8f', '#8b93c9', '#b9c4f2', '#e6ecff']
  for (let y = 0; y < 26; y++) s.set(18, y, '#d8d8f0')
  s.fill((x, y) => Math.hypot(x - 18, y - 42) <= 17, (x, y) => {
    const dx = x + .5 - 18, dy = y + .5 - 42, wide = Math.sqrt(Math.max(1, 289 - dy * dy))
    const col = Math.floor((Math.asin(Math.max(-1, Math.min(1, dx / wide))) / Math.PI + .5) * 9), row = Math.floor((dy + 17) / 4)
    if ((y - 25) % 4 === 0) return '#3d3f6b'
    const lit = 2.4 - (dx + dy * 1.2) / 15 + ((col * 5 + row * 3) % 4 - 1.5) * .5
    return (col * 7 + row * 5) % 11 === 0 ? '#ff8fd0' : (col * 3 + row * 7) % 13 === 0 ? '#7de8ff' : tones[Math.max(0, Math.min(3, Math.round(lit)))]
  })
  s.rows(8, 30, ['..w..', '..w..', 'wwwww', '..w..', '..w..'], { w: '#ffffff' })
  return s
}
function speaker() {
  const s = new Px(26, 44)
  s.fill(() => true, '#2a2440'); s.fill((x, y) => x < 2 || y < 2, '#4c4470'); s.fill((x, y) => x > 24 || y > 42, '#171326')
  for (const [y, r] of [[12, 6], [30, 10]]) { s.oval(13, y, r, r, '#8f86c4'); s.oval(13, y, r - 1.5, r - 1.5, '#171326'); s.oval(13, y, r - 3.5, r - 3.5, '#3b3358'); s.oval(13, y, r / 3.2, r / 3.2, '#ff5d9e') }
  return s
}
function cake() {
  const s = new Px(44, 30)
  const tier = (x, y, w, h, c, lo) => { s.fill((a, b) => a > x && a < x + w && b > y && b < y + h, c); s.fill((a, b) => a > x && a < x + w && b > y + h - 2 && b < y + h, lo); for (let i = 0; i < w; i++) for (let j = 0; j < 2 + (i * 5 % 7 < 3 ? 2 : 0); j++) s.set(x + i, y + j, '#ffffff') }
  tier(2, 18, 40, 10, '#ff8fc0', '#d9609a'); tier(9, 9, 26, 10, '#ffd84a', '#e0a52a')
  s.fill((x, y) => y > 28, '#d8d8f0')
  for (const [x, c] of [[13, '#4ac8ff'], [21, '#ff5d6c'], [29, '#7dff9a']]) s.rows(x, 1, ['.f', 'ff', 'fy', 'cc', 'ww', 'cc', 'ww', 'cc'], { f: '#ff9f40', y: '#fff3a0', c, w: '#ffffff' })
  for (const x of [6, 14, 22, 30, 37]) s.rows(x, 23, ['rr', 'rr'], { r: '#ff3b5c' })
  return s
}

function moon() {
  const s = new Px(48, 48)
  s.oval(24, 24, 20, 20, '#c9cdea'); s.oval(23, 23, 18.5, 18.5, '#f2f0dc'); s.oval(18, 17, 9, 8, '#fffdf0')
  for (const [x, y, r] of [[33, 14, 3.4], [36, 28, 2.6], [14, 33, 3], [26, 38, 2.2]]) { s.oval(x, y, r, r, '#d3d2cf'); s.oval(x + .7, y + .7, r - 1, r - 1, '#e2e0d2') }
  s.rows(15, 20, ['k...k.....k...k', '.kkk.......kkk.', '...............', 'pp...........pp', 'pp..k.....k..pp', '.....kkkkk.....'], { k: '#5a5a8c', p: '#ffb3b8' })
  return s
}

const BIRD = Object.fromEntries([...new Set([...Object.values(K), '#d84a5e', '#fff'])].map((c, i) => [c, 'k' + String.fromCharCode(97 + i)]))
// The land's colors are classes that hooks/sky.ts turns blue at night.
const GROUND = [...new Set([...LEAF, ...BARK, '#6fb59a', '#93d0ae', '#4f9a86', '#58b04c', '#8ad65c', '#3f9445', '#2c7a3f'])]
const SCENERY = Object.fromEntries(GROUND.map((c, i) => [c, 't g' + String.fromCharCode(97 + i)]))
const BIRDS = ['ASLEEP', 'PERCHED', 'HAPPY', 'FLYING', 'WING_UP', 'WING_DOWN']
// ---- What toucans play with.
function arm() { const s = new Px(15, 8); s.poly([[0, 1], [8, 0], [14, 3], [15, 6], [9, 7], [0, 5]], K.ink); s.rows(2, 2, ['ssss', '.rrrrrr', '...ssssss'], { s: K.sheen, r: K.rim }); return s }
function ukulele() {
  const s = new Px(34, 13)
  s.oval(6.5, 7, 6, 5.6, '#8a4a22'); s.oval(6, 6.6, 5.2, 4.8, '#e89a45'); s.oval(13, 6.5, 4.6, 4.4, '#8a4a22'); s.oval(12.6, 6.2, 4, 3.6, '#e89a45'); s.oval(10, 6.5, 2, 2, '#4a2012')
  s.rows(16, 5, ['bbbbbbbbbbbbb', 'bwbbwbbwbbwbb', 'bbbbbbbbbbbbb'], { b: '#5a3018', w: '#ffe9c0' }); s.rows(29, 3, ['bbbb', 'bwbw', 'bbbb', 'bwbw', 'bbbb'], { b: '#3b2418', w: '#ffffff' })
  return s
}
const LAPTOP = ['.gggggggggggg', '.gkkkkkkkkkkg', '.gkcckccckkkg', '.gkkkkkkkkkkg', '.gkooookcckkg', '.gkkkkkkkkkkg', '.gkcccckkkkkg', '.gggggggggggg', 'wwwwwwwwwwwwwww', 'wddwddwddwddwdw', 'wwwwwwwwwwwwwww']
const BOOK = ['.rr.......rr....', 'rwwwww.wwwwwr', 'rwllww.wllwwr', 'rwwwwwswwwwwr', 'rwlllwswlllwr', 'rwwwwwswwwwwr', 'rwllwwswllwwr', 'rwwwwwswwwwwr', '.rrrrrsrrrrr.', '......r......']
const COCONUT = ['........rw', '.......wr.', '......rw..', '..eeewreee.', '.ewwwwwwwwe', 'bbwwwwwwwbb', 'bhbbbbbbbbb', 'bhhbbbbbbbb', 'bbhbbkbkbbb', '.bbbbbbbbb.', '..bbbkbbb..', '...bbbbb...']
const PHONES = ['....kkkkkkkk....', '..kkrrrrrrrrkk..', '.kkrr......rrkk.', '.kr..........rk.', 'kr............r.', 'kr..............', 'rrr.............', 'rrrr............', 'rhrr............', 'rhrr............', 'rrrr............', '.rr.............']

const out = {ARM: arm(), UKULELE: ukulele(), LAPTOP: sprite(15, LAPTOP, { g: '#8f96b3', k: '#20243f', c: '#7dff9a', o: '#ffb04a', w: '#cfd4ea', d: '#9aa1c2' }), BOOK: sprite(16, BOOK, { r: '#c9283a', w: '#fffdf0', l: '#8a8fb0', s: '#c9cbe0' }), COCONUT: sprite(11, COCONUT, { r: '#ff5d6c', w: '#ffffff', e: '#d9d2bd', b: '#75492b', h: '#b98250', k: '#3b2418' }), PHONES: sprite(16, PHONES, { k: '#20243f', r: '#ff4f7a', h: '#ffb0c4' }), HAT: hat('currentColor', '#ffffff'), ASLEEP: perched('asleep'), MOON: moon(), DISCO: disco(), SPEAKER: speaker(), CAKE: cake(), SHADES: sprite(10, ['kkkkkkkkkk', '.kwkk.kwkk', '.kkkk.kkkk', '..kk...kk.'], { k: '#0c0c14', w: '#8fd8ff' }),
  LAND: land(), TREES: trees(), PERCHED: perched(false), HAPPY: perched(true), FLYING: gliding(), WING_UP: wing(true), WING_DOWN: wing(false), SUN: sun(false), SUN_HAPPY: sun(true), RAINBOW: rainbow(),
  CLOUD_A: cloud(64, [[14, 16, 9], [28, 11, 11], [43, 13, 10], [54, 17, 7]]), CLOUD_B: cloud(44, [[10, 17, 7], [21, 12, 9], [33, 16, 8]]) }
const lists = { FLOWERS: ['#ff7bac', '#ffffff', '#b48bff', '#ff6b5c'].map(flower), BALLOONS: [balloon('#ff5d6c', '#c9364a', '#ffc0c6'), balloon('#4aa8ff', '#2b78cc', '#c4e4ff'), balloon('#ffcf3f', '#e09a1e', '#fff3b8')], NOTES: ['#ffffff', '#ffe04a', '#ff9ed2'].map(note) }
let ts = '// Written by art/bake.mjs. Edit that file and run it again.\n'
ts += `export const GROUND: readonly string[] = [\n${GROUND.map(c => `  '${c}',\n`).join('')}]\n`
ts += `export const BIRD_CSS =\n  '${Object.entries(BIRD).map(([c, k]) => `.${k}{stroke:var(--${k[1].toUpperCase()},${c})}`).join('')}.ku{stroke:var(--U)}.kv{stroke:var(--V)}${''}'\n`
for (const [k, v] of Object.entries(out)) { const t = v.svg(BIRDS.includes(k) ? BIRD : k === 'LAND' || k === 'TREES' ? SCENERY : undefined); console.log(k, t.length); ts += `export const ${k} =\n  '${t}'\n` }
for (const [k, v] of Object.entries(lists)) ts += `export const ${k}: readonly string[] = [\n${v.map(s => `  '${s.svg()}',\n`).join('')}]\n`
writeFileSync(fileURLToPath(new URL('../hooks/art.ts', import.meta.url)), ts)

// ---- The 100 toucans: the same drawings, with other colors and things to wear.
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => { const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16); return Math.round(p + (q - p) * t).toString(16).padStart(2, '0') }).join('')
function colorsOf({ body, ink, bib, beak, eye, red, foot, inks = [] }) {
  const c = {}
  if (body) Object.assign(c, { body, ink: ink ?? mix(body, '#000000', .34), sheen: mix(body, '#ffffff', .2), rim: mix(body, '#ffffff', .4) })
  if (bib) Object.assign(c, { bib, bibHi: mix(bib, '#ffffff', .45), bibLo: mix(bib, '#5a2a30', .16) })
  if (beak) Object.assign(c, { limeHi: mix(beak[0], '#ffffff', .45), lime: beak[0], org: beak[1], orgLo: mix(beak[1], '#000000', .14), blue: beak[2], tip: beak[3], line: mix(beak[2], '#000000', .55) })
  for (const [k, v] of Object.entries({ eye, red, foot })) if (v) c[k] = v
  const vars = Object.entries(c).filter(([k, v]) => v !== K[k]).map(([k, v]) => `--${BIRD[K[k]][1].toUpperCase()}:${v}`)
  inks.forEach((v, i) => vars.push(`--${'UV'[i]}:${v}`))
  return vars.join(';')
}
// A pattern goes on the feathers, and the stone of an avocado on its belly.
function patterned(name, s) {
  const p = new Px(s.w, s.h), on = name === 'pit' ? [K.bib, K.bibHi, K.bibLo] : [K.body, K.ink]
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (on.includes(s.get(x, y))) { const v = PATTERNS[name](x, y); if (v) p.set(x, y, typeof v === 'string' ? v : v === 1 ? '#u' : '#v') }
  return p.svg({ '#u': 'ku', '#v': 'kv' })
}
const worn = ([x, y, rows]) => `<g transform="translate(${x} ${y})">${sprite(Math.max(...rows.map(r => r.length)), rows, INKS).svg()}</g>`
const q = v => `'${String(v).replace(/'/g, "\\'")}'`
let sp = `// Written by art/bake.mjs from art/species.mjs. Edit those and run it again.
export type Toucan = {
  name: string
  /** A place in \`RARITIES\`. */
  rarity: number
  words: string
  /** Its colors, as CSS variables that \`art.BIRD_CSS\` reads. */
  colors: string
  gear: readonly string[]
  pattern?: string
  /** The holiday it belongs to. */
  day?: string
  /** How solid it is, when one can look through it. */
  fade?: number
}
export type Gear = { body: string; isUnder?: true; isHat?: true }
export const RARITIES = [${RARITIES.map(q).join(', ')}] as const
export const GEAR: Readonly<Record<string, Gear>> = {
`
for (const [k, g] of Object.entries(GEAR)) sp += `  ${k}: { body: ${q(worn(g.at))}${g.under ? ', isUnder: true' : ''}${g.head ? ', isHat: true' : ''} },\n`
sp += '}\n/** On a toucan that sits, and on one that flies. */\nexport const PATTERNS: Readonly<Record<string, readonly [string, string]>> = {\n'
for (const k of Object.keys(PATTERNS)) sp += `  ${k}: [${q(patterned(k, perched(true)))}, ${q(patterned(k, gliding()))}],\n`
sp += '}\nexport const TOUCANS: readonly Toucan[] = [\n'
for (const t of TOUCANS) sp += `  { name: ${q(t.name)}, rarity: ${t.rarity}, words: ${q(t.words)}, colors: ${q(colorsOf(t.look))}, gear: [${t.gear.map(q).join(', ')}]${t.look.pattern ? `, pattern: ${q(t.look.pattern)}` : ''}${t.day ? `, day: ${q(t.day)}` : ''}${t.fade ? `, fade: ${t.fade}` : ''} },\n`
sp += ']\n'
writeFileSync(fileURLToPath(new URL('../hooks/species.ts', import.meta.url)), sp)
console.log('species', sp.length)

// ---- The holidays.
let hs = `// Written by art/bake.mjs from art/holidays.mjs. Edit those and run it again.
export type Decor = {
  /** Stands in front of the log, 60 wide and 30 high. */
  main: string
  bits: readonly string[]
  /** The six colors of the trees' leaves, dark to light. */
  leaves?: readonly string[]
}
export const DECOR = {
`
for (const [k, d] of Object.entries(drawHolidays(Px, sprite, INKS))) hs += `  ${q(k)}: {\n    main: ${q(d.main.svg())},\n    bits: [${d.bits.map(b => q(b.svg())).join(', ')}],${d.leaves ? `\n    leaves: [${d.leaves.map(q).join(', ')}],` : ''}\n  },\n`
hs += '} as const satisfies Readonly<Record<string, Decor>>\n'
writeFileSync(fileURLToPath(new URL('../hooks/decor.ts', import.meta.url)), hs)
console.log('holidays', hs.length)

// ---- The little tree.
{
  const FRUIT = ['..g.', '.hb.', 'hbbb', 'bbbd', '.dd.']
  const of = rows => { let out = ''; for (const c of 'hbdg') { let p = ''; rows.forEach((r, y) => { for (const m of r.matchAll(new RegExp(c + '+', 'g'))) p += `M${m.index} ${y}h${m[0].length}` }); out += `<path class="t q${c}" d="${p}"/>` } return out }
  let ts = '// Written by art/bake.mjs. Edit that file and run it again.\n/** From sprout to full grown: how high it is, and half the width and height of its crown. The foot is at (34, 84). */\nexport const SAPLINGS: readonly { high: number; rx: number; ry: number; body: string }[] = [\n'
  for (let k = 0; k < STAGES; k++) { const { s, high, rx, ry } = sapling(k); ts += `  { high: ${high}, rx: ${rx}, ry: ${ry}, body: '${s.svg(SCENERY)}' },\n` }
  ts += `]\nexport const FRUIT =\n  '${of(FRUIT)}'\nexport const BITTEN =\n  '${of(['..g.', '.h..', 'hb..', 'bb..', '.d..'])}'\n`
  writeFileSync(fileURLToPath(new URL('../hooks/sapling.ts', import.meta.url)), ts)
  console.log('little tree', ts.length)
}
