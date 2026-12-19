// What stands in the grass and hangs in the trees on a holiday.
// `main` is a picture 60 wide and 30 high, in front of the log in the middle.
// `bits` are small things that fall, float or hang, and `leaves` other colors for the trees.

export const drawHolidays = (Px, sprite, INKS) => {
  const stage = () => new Px(60, 30)
  const art = (rows, w) => sprite(w ?? Math.max(...rows.map(r => r.length)), rows, INKS)
  const put = (s, x, y, rows, pal = INKS) => s.rows(x, y, rows, pal)
  const box = (s, x, y, w, h, c) => s.fill((a, b) => a > x && a < x + w && b > y && b < y + h, c)

  // ---- Rosh Hashanah: a jar of honey, apples and a shofar.
  const honey = stage()
  honey.oval(30, 20, 11, 9.5, '#c97a12'); honey.oval(29, 19, 9.8, 8.3, '#f5a623'); honey.oval(25, 15, 3, 4, '#ffd98a')
  box(honey, 22, 8, 16, 4, '#8a5a34'); box(honey, 20, 5, 20, 4, '#e0bb84'); box(honey, 23, 17, 13, 6, '#fff3d0')
  put(honey, 25, 18, ['y.y.y.y.y', '.y.y.y.y.', 'y.y.y.y.y'])
  for (const x of [9, 51]) { honey.oval(x, 23, 6, 5.8, '#9c1f33'); honey.oval(x - .6, 22.2, 5.2, 5, '#e23b3b'); honey.oval(x - 2.4, 20, 1.4, 1.6, '#ffc0c6'); put(honey, x - 1, 14, ['.NGG', '.NGGG', '.N']) }
  const bee = art(['..cc.cc...', '...ccc....', '.kyykyyk..', 'kyykyykyyk', '.kyykyyk..'])

  // ---- Hanukkah: two dreidels and a plate of doughnuts. The menorah is lit by the night.
  const dreidels = stage()
  const dreidel = (x, c, lo, hi) => { box(dreidels, x + 4, 8, 2, 5, '#e0bb84'); box(dreidels, x, 13, 10, 9, c); box(dreidels, x + 7, 13, 3, 9, lo); dreidels.poly([[x, 22], [x + 10, 22], [x + 5, 29]], lo); put(dreidels, x + 2, 15, ['www.', '..w.', '..w.', 'www.'].map(r => r), { w: hi }) }
  dreidel(2, '#4a8ff0', '#233a8a', '#ffffff'); dreidel(48, '#ffd84a', '#d1901c', '#8a5a34')

  // ---- Purim: a basket, hamantaschen and a noisemaker.
  const purim = stage()
  box(purim, 18, 16, 26, 13, '#8a5a34'); for (let y = 17; y < 29; y += 2) for (let x = 18 + (y % 4 ? 0 : 2); x < 44; x += 4) box(purim, x, y, 2, 1, '#e0bb84')
  box(purim, 17, 14, 28, 3, '#4a2c18')
  for (const [x, y, c] of [[20, 5, '#e23b3b'], [31, 3, '#43257a'], [37, 7, '#d1901c']]) { purim.poly([[x, y + 10], [x + 11, y + 10], [x + 5.5, y]], '#e0bb84'); purim.poly([[x + 3.4, y + 8], [x + 7.8, y + 8], [x + 5.6, y + 3.6]], c) }
  put(purim, 1, 12, ['mmmmmmmm.', 'mPmPmPmm.', 'mmmmmmmm.', 'mPmPmPmm.', 'mmmmmmmmk', '...y.....', '...y.....', '...y.....', '...y.....', '...y.....', '...y.....', '...y.....', '...y.....', '...y.....', '...y.....', '...y.....', '...y.....'])
  put(purim, 47, 18, ['....yyy....', '..yyyyyyy..', '.ykkyyykky.', 'yykkyyykkyy', 'yyyyyyyyyyy', 'ykyyyyyyyky', 'yykyyyyykyy', '.yykkkkkyy.', '..yyyyyyy..', '....yyy....'])

  // ---- Passover: a stack of matzah and a cup, and a frog.
  const seder = stage()
  for (let i = 0; i < 4; i++) { box(seder, 14 + (i % 2), 24 - i * 4, 28, 4, '#e0bb84'); box(seder, 14 + (i % 2), 27 - i * 4, 28, 1, '#8a5a34'); for (let x = 16; x < 41; x += 3) seder.set(x + (i % 2), 25 - i * 4, '#8a5a34') }
  seder.poly([[14, 12], [42, 12], [38, 4], [18, 4]], '#e0bb84'); for (let x = 19; x < 39; x += 3) for (let y = 5; y < 12; y += 3) seder.set(x + (y % 2), y, '#8a5a34')
  put(seder, 46, 8, ['yyyyyyyyyy', 'yPPPPPPPPy', 'yvPPPPPPvy', 'yyyyyyyyyy', 'yyeyyyyyYy', '.yeyyyyYy.', '..yyyyyy..', '...yyYy...', '....yy....', '....yy....', '....yy....', '....yy....', '....yy....', '....yY....', '...yyyY...', '..yyyyyY..', '.yyyyyyyY.', '.YYYYYYYY.', '..........', '..........', '..........'].slice(0, 21))
  const frog = art(['..gg....gg..', '.gwkg..gwkg.', '.gwkgggggkg.', '.gggggggggg.', 'ggggggggggg.', 'gkgggggggkgg', 'ggkkkkkkkggg', '.geeeeeeegg.', 'gggeeeeeggGg', 'gGg.gggg.gGg', 'gg.gg..gg.gg'])

  // ---- Israel's Independence Day: a barbecue.
  const grill = stage()
  grill.oval(30, 14, 15, 9, '#14141f'); grill.fill((x, y) => y < 12, null); box(grill, 14, 10, 32, 2, '#7d86a5')
  for (const x of [17, 25, 33]) { put(grill, x, 5, ['.nnnnn.', 'nnpnnnn', 'NnnnnnN', '.NNNNN.']) }
  put(grill, 40, 6, ['rr', 'rr', 'nn', 'rr'])
  for (const [a, b] of [[22, 15], [38, 45]]) for (let y = 21; y < 30; y++) { const t = (y - 21) / 9; box(grill, Math.round(a + (b - a) * t), y, 2, 1, '#7d86a5') }
  put(grill, 18, 13, ['o.yo..oy.o.yo..oy.o.yo..'])
  const smoke = art(['..ss..', '.ssss.', 'ssssss', '.ssss.'])

  // ---- Lag BaOmer: the bonfire's wood; its flames move.
  const logs = stage()
  for (const [x0, x1, c, lo] of [[8, 50, '#8a5a34', '#4a2c18'], [52, 10, '#75492b', '#4a2c18']]) for (let i = 0; i <= 44; i++) { const t = i / 44, x = x0 + (x1 - x0) * t, y = 27 - 8 * t; box(logs, Math.round(x), Math.round(y), 3, 2, c); box(logs, Math.round(x), Math.round(y) + 2, 3, 2, lo) }
  for (const x of [4, 12, 22, 34, 45, 53]) { logs.oval(x + 2, 28, 3.6, 2.4, '#7d86a5'); logs.oval(x + 1.4, 27.4, 2.4, 1.4, '#cdd4e8') }
  const flame = lean => { const s = new Px(40, 34); for (const [c, w, h] of [['#d9601a', 17, 32], ['#ff9a2e', 12.5, 24], ['#ffd84a', 8, 16], ['#fff3d0', 4, 8]]) s.fill((x, y) => { const t = (34 - y) / h; if (t < 0 || t > 1) return false; const mid = 20 + lean * Math.sin(t * 5) * 3, half = w * (1 - t) ** .8 * (.8 + .25 * Math.sin(t * 9 + lean * 2)); return Math.abs(x - mid) < half }, c); return s }

  // ---- Shavuot: a cheesecake between sheaves of wheat.
  const harvest = stage()
  box(harvest, 16, 12, 28, 14, '#fff3d0'); harvest.oval(30, 12, 14, 4, '#ffe9a8'); box(harvest, 16, 23, 28, 4, '#8a5a34'); box(harvest, 12, 27, 36, 2, '#cdd4e8')
  for (const [x, y] of [[20, 10], [27, 8], [34, 9], [39, 11], [24, 12], [31, 12]]) { harvest.oval(x, y, 2.2, 2.2, '#e23b3b'); harvest.set(x - 1, y - 1, '#ffc0c6') }
  for (const x of [1, 49]) { for (const dx of [0, 3, 6, 8]) { for (let y = 10; y < 29; y++) harvest.set(x + dx + (y < 19 ? (dx - 4) * .12 * (19 - y) / 3 : 0), y, '#d1901c'); put(harvest, x + dx - 1 + Math.round((dx - 4) * .4), 3, ['.y.', 'yYy', 'yYy', 'yYy', 'yYy', '.Y.', '.Y.']) } box(harvest, x - 1, 20, 11, 2, '#e23b3b') }

  // ---- Christmas: presents and a snowman.
  const gifts = stage()
  const gift = (x, y, w, h, c, r) => { box(gifts, x, y, w, h, c); box(gifts, x + w / 2 - 1, y, 2, h, r); box(gifts, x, y + Math.floor(h / 2) - 1, w, 2, r); put(gifts, x + Math.floor(w / 2) - 3, y - 3, ['cc...cc', 'c.ccc.c', '.cc.cc.'], { c: r }) }
  gift(1, 15, 17, 14, '#e23b3b', '#ffd84a'); gift(15, 19, 13, 10, '#4a8ff0', '#ffffff'); gift(6, 6, 12, 9, '#4fbf5f', '#ffffff')
  gifts.oval(45, 23, 8.5, 6.8, '#cdd4e8'); gifts.oval(44.4, 22.4, 7.8, 6.2, '#ffffff'); gifts.oval(45, 12, 5.8, 5.6, '#cdd4e8'); gifts.oval(44.5, 11.5, 5.2, 5, '#ffffff')
  put(gifts, 40, 1, ['..kkkkkk..', '..kkkkkk..', '..rrrrrr..', '..kkkkkk..', 'kkkkkkkkkk']); put(gifts, 42, 9, ['k..k', 'k..k', '.ooo.', '...oo']); put(gifts, 40, 16, ['rrrrrrrrrr', 'rrrrrrrrrr', '.rr.......', '.rr.......']); put(gifts, 44, 20, ['k', '.', '.', 'k'])
  const flake = art(['.w.', 'www', '.w.'])
  const bauble = c => sprite(5, ['..y..', '.ccc.', 'cwccc', 'ccccc', '.ccc.'], { y: '#d1901c', c, w: '#ffffff' })

  // ---- Halloween: pumpkins, a bat and a ghost.
  const pumpkins = stage()
  const pumpkin = (x, y, r, grin) => { pumpkins.oval(x, y, r * 1.25, r, '#d9601a'); for (const d of [-.7, 0, .7]) pumpkins.oval(x + d * r, y - .4, r * .42, r * .93, '#ff9a2e'); box(pumpkins, Math.round(x) - 1, Math.round(y - r) - 3, 3, 4, '#1f6b3a'); put(pumpkins, Math.round(x - grin[0].length / 2), Math.round(y - r * .45), grin, { y: '#ffe98a' }) }
  pumpkin(30, 18, 11, ['..y.......y..', '.yyy.....yyy.', 'yyyyy...yyyyy', '.............', 'y.y.y.y.y.y.y', 'yyyyyyyyyyyyy', '.yyy.yyy.yyy.']); pumpkin(9, 23, 6.6, ['y...y', 'yy.yy', '.....', 'yyyyy', '.y.y.']); pumpkin(51, 23, 6.6, ['yy.yy', 'y...y', '.....', '.yyy.', 'yy.yy'])
  const bat = art(['v....v.v....v', 'vv...vvv...vv', 'vvvvvrvrvvvvv', '.vvvvvvvvvvv.', '.vv.vvvvv.vv.', '.v...vvv...v.', '......v......'])
  const ghost = art(['....wwwww....', '..wwwwwwwww..', '.wwwwwwwwwww.', '.wwkkwwwkkww.', 'wwwkkwwwkkwww', 'wwwwwwwwwwwww', 'wwwwwkkkwwwww', 'wwwwwkkkwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', 'ww.www.www.ww', 'w...w...w...w'])

  // ---- Thanksgiving: a pie, a pumpkin and corn.
  const feast = stage()
  box(feast, 14, 20, 32, 5, '#8a5a34'); feast.oval(30, 18, 18, 5.4, '#b87830'); feast.oval(30, 17.4, 15.6, 4, '#d9601a'); for (let x = 15; x < 46; x += 4) feast.oval(x, 19 + (Math.abs(x - 30) < 10 ? 2 : 0), 2, 1.6, '#e0bb84'); feast.poly([[15, 24], [45, 24], [41, 29], [19, 29]], '#7d86a5')
  feast.oval(30, 13.6, 4.4, 2.6, '#ffffff'); feast.oval(30, 12, 2.4, 2, '#ffffff')
  feast.oval(8, 22, 7.6, 6.8, '#d9601a'); for (const d of [-4, 0, 4]) feast.oval(8 + d, 21.6, 2.6, 6.2, '#ff9a2e'); box(feast, 7, 12, 2, 4, '#1f6b3a')
  for (const x of [49, 54]) { feast.oval(x + 1, 18, 2.8, 8.5, '#ffd84a'); for (let y = 11; y < 26; y += 2) { feast.set(x, y, '#d1901c'); feast.set(x + 2, y + 1, '#d1901c') } feast.poly([[x - 3, 18], [x + 1, 29], [x - 1, 29]], '#4fbf5f'); feast.poly([[x + 5, 18], [x + 1, 29], [x + 3, 29]], '#1f6b3a') }
  const leaf = c => sprite(7, ['...c...', '.c.c.c.', '.ccccc.', 'ccccccc', '.ccccc.', '...c...', '...c...'], { c })

  // ---- St. Patrick's Day: a pot of gold.
  const gold = stage()
  gold.oval(30, 19, 14, 10, '#14141f'); gold.oval(26, 18, 5, 6, '#2c2c3a'); box(gold, 15, 9, 30, 4, '#2c2c3a'); box(gold, 20, 27, 4, 3, '#14141f'); box(gold, 36, 27, 4, 3, '#14141f')
  for (const [x, y] of [[20, 8], [27, 8], [34, 8], [40, 8], [23, 5], [30, 4], [37, 5], [30, 8], [6, 27], [12, 27], [49, 27], [55, 26]]) { gold.oval(x, y, 3.4, 2.8, '#d1901c'); gold.oval(x - .4, y - .4, 2.6, 2, '#ffd84a'); gold.set(x - 1, y - 1, '#fff3d0') }
  const clover = art(['..g.g..', '.ggggg.', 'gggggggg', 'gggGgggg', '.gg.gg.', '...G...', '..G....'])

  // ---- The 4th of July: a cooler, a hot dog and a watermelon.
  const picnic = stage()
  box(picnic, 2, 14, 24, 15, '#e23b3b'); box(picnic, 2, 10, 24, 5, '#ffffff'); box(picnic, 2, 14, 24, 1, '#9c1f33'); box(picnic, 9, 18, 10, 5, '#ffffff'); put(picnic, 6, 5, ['.bb...gg...b', '.bb...gg..bb', 'bbbb.gggg.bb', 'bbbb.gggg.bb', 'bbbb.gggg.bb'])
  put(picnic, 29, 20, ['..rrrrrrrrrrrrr.', '.nyrryyrryyrryyn', 'nnnnnnnnnnnnnnnn', 'ttttttttttttttttt', '.tttttttttttttt.', 'ssssssssssssssss', '.ssssssssssssss.'])
  picnic.poly([[42, 4], [58, 4], [50, 19]], '#e23b3b'); box(picnic, 41, 2, 18, 2, '#1f6b3a'); box(picnic, 41, 4, 18, 1, '#e8f8d0'); for (const [x, y] of [[47, 7], [52, 7], [50, 11], [49, 14]]) picnic.set(x, y, '#14141f')

  const AUTUMN = ['#4a1c14', '#7a2c18', '#b04a1c', '#e0782a', '#f5a83a', '#ffd86a']
  const SNOWY = ['#123f34', '#1b5a3c', '#3a7a5c', '#8ab8ac', '#dcecf4', '#ffffff']

  return {
    'rosh-hashanah': { main: honey, bits: [bee, sprite(7, ['...NG..', '..rrr..', '.rwrrr.', '.rrrrR.', '.rrrRR.', '..rrR..'], INKS)] },
    hanukkah: { main: dreidels, bits: [] },
    purim: { main: purim, bits: [] },
    passover: { main: seder, bits: [frog] },
    'yom-haatzmaut': { main: grill, bits: [smoke] },
    'lag-baomer': { main: logs, bits: [flame(1), flame(-1)] },
    shavuot: { main: harvest, bits: [sprite(4, ['.pp.', 'pppp', 'ppw.', '.p..'], INKS), sprite(4, ['.ww.', 'wwww', 'wwy.', '.w..'], INKS)] },
    christmas: { main: gifts, bits: [flake, ...['#e23b3b', '#ffd84a', '#4a8ff0'].map(bauble)], leaves: SNOWY },
    halloween: { main: pumpkins, bits: [bat, ghost], leaves: AUTUMN },
    thanksgiving: { main: feast, bits: ['#d9601a', '#e23b3b', '#ffd84a'].map(leaf), leaves: AUTUMN },
    'st-patricks': { main: gold, bits: [clover] },
    'july-4': { main: picnic, bits: [] },
  }
}
