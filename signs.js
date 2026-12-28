'use strict';
/* 手形和位置的選項。分類參考台灣手語線上辭典，圖是自己畫的（右手、掌心朝看的人；左手欄會左右翻轉） */
window.SIGNS = (() => {
  const L = '#5A3B2C', W = '#FFFBF4', M = '#E9BFA2', X = '#EF7F5F', C = '#FCDFCB';
  const p = (d, c, w, f = 'none') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const limb = (d, w = 5.4) => p(d, L, w + 2.6) + p(d, W, w);
  const svg = (s, v = '0 0 48 48') => `<svg viewBox="${v}" aria-hidden="true">${s}</svg>`;
  /* 正面的手：f 是五根手指（拇、食、中、無名、小），u 伸直 b 彎曲 d 收起 x 不畫 */
  const BASE = [[30.8, 26.5], [24.7, 25.5], [18.8, 26.5], [13.6, 28.5]], LEN = [17, 19, 17, 13], OPEN = [15, 3, -9, -21], SHUT = [2, 0, -1, -3];
  const PALM = 'M11 28.500C11 36 13.500 39.500 16.600 42V50H29V42C32.300 39.500 33.500 35 33.500 27Q22 22.500 11 28.500Z';
  function hand(f, open = true, over = '') {
    const [th, ...r] = f, up = [], bent = [], down = []; let line = '';
    r.forEach((s, i) => {
      const [x, y] = BASE[i], a = ((open ? OPEN : SHUT)[i] * Math.PI) / 180, to = (n) => [x + Math.sin(a) * n, y - Math.cos(a) * n].map((v) => v.toFixed(1)).join(' ');
      if (s === 'u') { up.push(`M${x} ${y}L${to(LEN[i])}`); line += p(`M${to(LEN[i] * 0.52)}h.01`, M, 1.6); }
      if (s === 'b') { up.push(`M${x} ${y}L${to(LEN[i] * 0.62)}`); bent.push(`M${to(LEN[i] * 0.62)}L${to(LEN[i] * 0.3)}`); }
      if (s === 'd') down.push(`M${x} ${y + 1}V${y + 5.4}`);
    });
    const allUp = r.every((s) => s !== 'd' && s !== 'x');
    let s = up.map((d) => p(d, L, 8)).join('') + p(PALM, L, 2.6, W) + up.map((d) => p(d, W, 5.4)).join('') + p(PALM, W, 0, W) + line;
    if (allUp || th === 'u') s += p('M15.500 33.500Q21 31.500 27 34', M, 1.2);
    if (!open) s += up.slice(1).map((d, i) => { const k = BASE[i + 1]; return p(`M${k[0] + 3} ${k[1] - 1}V${k[1] - LEN[i + 1] + 3}`, L, 1.3); }).join('');
    s += bent.map((d) => limb(d, 5)).join('') + down.map((d) => limb(d, 4.6)).join('');
    if (th === 'u') s += p('M30 38.500 41 27.500', L, 8) + p('M28.500 39 41 27.500', W, 5.4);
    if (th === 'b') s += p('M30 38.500 38.500 31', L, 8) + p('M28.500 39 38.500 31', W, 5.4) + limb('M38.500 31 36.500 27', 4.8);
    if (th === 'd') s += limb('M31 37.500Q26.500 39.500 19 36.800', 4.8);
    if (th === 'i') s += limb('M31.500 38.500Q27 36.500 21 34', 4.6);
    return svg(s + over);
  }
  /* 側面的手：n 根手指在上、拇指在下 */
  const SIDE = { c: ['M31 21C24 8 10 9 9 18', 'M31 34C24 42 13 41 10 33'], o: ['M31 21C23 9 9 12 10 25', 'M31 34C24 40 13 37 10.500 28'], pinch: ['M31 21C22 17 14 21 6 26.500', 'M31 34C23 35 14 32 7 28.500'], bend: ['M30 18H6', 'M31 34C24 33 18 29 13 28'], gap: ['M31 21C22 13 13 13 6 15', 'M31 34C24 39 14 38 7 36'] };
  function side(kind, n) {
    const [fg, th] = SIDE[kind];
    let s = p('M34 28 47 47', L, 17) + p('M31 27h3', L, 21), rest = '';
    if (n < 4) rest = [0, 1].map((i) => limb(`M${27 + i * 3} ${27 + i * 3.4}H${21 + i * 3}`, 4.6)).join('');
    let f = ''; for (let i = n - 1; i >= 0; i--) f += `<g transform="translate(${i * 1.6} ${-i * 2.3})">${limb(fg, 5)}</g>`;
    s = f + s + p('M34 28 47 47', W, 14.4) + p('M31 27h3', W, 18.4) + rest + p(fg, W, 5) + limb(th, 5.2) + p('M31 30 33 33', W, 7);
    return svg(s);
  }
  const fist = (thumb) => svg(p('M33 32 47 46', L, 17) + p('M20 22h14v18H20z', L, 6, L) + p('M33 32 47 46', W, 14.4) + limb(thumb, 6) + p('M20 22h14v18H20z', W, 3.4, W) + [21.5, 27, 32.5, 38].map((y) => limb(`M26 ${y}H15.500`, 3.6)).join(''));
  const SHAPE = [
    ['一隻手指', [['伸食指', () => hand('duddd')], ['食指彎曲', () => hand('dbddd')], ['伸大拇指', () => fist('M30 24V7')], ['大拇指彎曲', () => fist('M31 24 28 13 22 10')], ['伸中指', () => hand('ddudd')], ['伸無名指', () => hand('dddud')], ['伸小指', () => hand('ddddu')], ['小指彎曲', () => hand('ddddb')]]],
    ['兩隻手指', [['伸拇指和食指', () => hand('uuddd', false)], ['拇指食指成半圓', () => side('c', 1)], ['拇指食指圈起', () => side('o', 1)], ['拇指食指捏合', () => side('pinch', 1)], ['食指中指張開', () => hand('duudd')], ['食指中指併攏', () => hand('duudd', false)], ['食指中指彎曲', () => hand('dbbdd')], ['食指中指交叉', () => hand('dxxdd', true, limb('M30 27 23.500 9') + limb('M24.500 26.500 30.500 8') + p('M30 28 29 25M24.800 28 25.200 25', W, 5.4))], ['伸食指和小指', () => hand('duddu')], ['伸拇指和小指', () => hand('udddu')]]],
    ['三隻手指', [['食中無名指張開', () => hand('duuud')], ['食中無名指併攏', () => hand('duuud', false)], ['食中無名指彎曲', () => hand('dbbbd')], ['拇食中指張開', () => hand('uuudd')], ['拇食中指彎曲', () => hand('bbbdd')], ['拇食中指捏合', () => side('pinch', 2)], ['伸拇食小指', () => hand('uuddu')], ['OK 手形', () => hand('xxuuu', true, limb('M30.500 27C35 17 45 21 40.500 31') + limb('M30.500 38.500Q36.500 38.500 40.500 31') + p('M29 28.500 31 26M28.500 39 31 38.500', W, 5.4))]]],
    ['四隻手指', [['四指張開', () => hand('iuuuu')], ['四指併攏', () => hand('iuuuu', false)], ['四指彎曲', () => hand('ibbbb')], ['只收小指', () => hand('uuuud')], ['只收中指', () => hand('uuduu')], ['只收無名指', () => hand('uuudu')]]],
    ['五隻手指', [['五指張開', () => hand('uuuuu')], ['五指併攏', () => hand('uuuuu', false)], ['五指彎曲', () => hand('bbbbb')], ['五指成半圓', () => side('c', 4)], ['五指圈起', () => side('o', 4)], ['五指捏合', () => side('pinch', 4)], ['手指平伸、拇指分開', () => side('gap', 4)], ['四指彎折成直角', () => side('bend', 4)], ['握拳', () => hand('ddddd')]]],
  ];
  /* ---------- 位置 ---------- */
  const sp = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${X}" opacity=".78"/>`, two = (x, y, rx, ry) => sp(50 - x, y, rx, ry) + sp(50 + x, y, rx, ry);
  const box = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${X}" opacity=".78"/>`;
  const SHIRT = '#CFE0D3', HAIR = '#6B4433';
  const bust = (over = '', under = '', back = false) => svg(`${under}${p('M10 101C10 84 26 80 42 77V66H58V77C74 80 90 84 90 101Z', L, 2, W)}${p('M10 101C10 85 24 81 38 78Q50 88 62 78C76 81 90 85 90 101Z', L, 2, SHIRT)}
<ellipse cx="29.500" cy="45" rx="4" ry="6" fill="${W}" stroke="${L}" stroke-width="2"/><ellipse cx="70.500" cy="45" rx="4" ry="6" fill="${W}" stroke="${L}" stroke-width="2"/>${p('M31 38C31 60 40 70 50 70S69 60 69 38 60 18 50 18 31 22 31 38Z', L, 2, back ? HAIR : W)}
${back ? '' : p('M30 38C26 12 42 10 50 10S74 12 70 38C68 28 62 25 50 25S32 28 30 38Z', L, 2, HAIR) + `<circle cx="42" cy="42" r="2.300" fill="${L}"/><circle cx="58" cy="42" r="2.300" fill="${L}"/>` + p('M38 36.500q4-2.500 7 0M55 36.500q4-2.500 7 0M50 45l-2 6h3M45 58q5 3.500 10 0', L, 1.700)}${over}`, '0 0 100 100');
  const body = (over) => svg(`${p('M40 60 38 97M60 60 62 97', L, 13)}${p('M40 60 38 97M60 60 62 97', W, 10)}${p('M36 32 25 60M64 32 75 60', L, 10)}${p('M36 32 25 60M64 32 75 60', W, 7)}${p('M36 27H64L66 58H34Z', L, 2, SHIRT)}${p('M34 57H66L67 74H52L50 66 48 74H33Z', L, 2, '#E9C9A8')}
${p('M46 22h8v6h-8z', L, 2, W)}<ellipse cx="50" cy="14" rx="9" ry="11" fill="${W}" stroke="${L}" stroke-width="2"/>${p('M41 13C40 3 46 2 50 2S60 3 59 13C57 8 54 7 50 7S43 8 41 13Z', L, 1.500, HAIR)}${over}`, '0 0 100 100');
  const profile = (over) => svg(`${p('M44 101C44 86 50 80 58 77L57 66H76V78C88 82 92 90 92 101Z', L, 2, SHIRT)}${p('M46 24C42 34 43 38 42 42L37 49 42 51 41 56 44 58 43 62C44 68 52 68 58 67L76 66C84 50 82 14 62 14 52 14 48 18 46 24Z', L, 2, W)}${p('M46 24C52 28 60 24 63 34L64 44 70 42 72 58C86 50 88 12 64 10 52 9 46 16 46 24Z', L, 2, HAIR)}<circle cx="49" cy="40" r="2.300" fill="${L}"/>${p('M44 58h5', L, 1.700)}${over}`, '0 0 100 100');
  const ARM = 'M24 14 40 74', FORE = 'M40 74 76 44';
  const arm = (d, w = 11, over = '') => svg(`${p('M4 4C14 2 26 4 32 16L16 32 4 36Z', L, 2, SHIRT)}${p(ARM + 'M40 74 76 44', L, 19)}${p('M76 44 88 33M78 44 92 42M74 42 78 27', L, 8)}${p(ARM + 'M40 74 76 44', W, 15)}${p('M76 44 88 33M78 44 92 42M74 42 78 27', W, 5)}${d ? `<g opacity=".78">${p(d, X, w)}</g>` : ''}${over}`, '0 0 100 100');
  const palm = (over, back) => { const h = hand('uuuuu', true, (back ? p('M14 34Q22 31 29 34', W, 6) + p('M35 11.500h.01M25.600 8.500h.01M16.300 12h.01M9.200 18h.01', M, 3) : '') + over); return back ? h.replace('>', '><g transform="translate(48 0) scale(-1 1)">').replace('</svg>', '</g></svg>') : h; };
  const PLACE = [
    ['臉和頭', [['額頭', () => bust(sp(50, 30, 14, 4.5))], ['太陽穴兩側', () => bust(two(18, 35, 4.5, 6))], ['眼睛部位', () => bust(sp(50, 42, 17, 5.5))], ['鼻子', () => bust(sp(50, 48, 4.5, 6.5))], ['雙耳', () => bust(two(21, 45, 5, 7))], ['兩頰部位', () => bust(two(12.5, 52, 5, 6))], ['嘴巴', () => bust(sp(50, 59, 8, 4))], ['下巴', () => bust(sp(50, 67, 9, 4))], ['下臉部', () => bust(sp(50, 59, 16, 10))], ['臉前', () => profile(box(12, 26, 15, 40))], ['頭周圍', () => bust('', box(12, 2, 76, 72))]]],
    ['身體', [['脖子', () => bust(sp(50, 74, 10, 4.5))], ['肩膀兩側', () => bust(two(28, 84, 9, 5))], ['胸部', () => bust(box(30, 85, 40, 14))], ['腹部', () => body(sp(50, 50, 12, 6))], ['腰部', () => body(two(15, 56, 5, 4.5))], ['腿部', () => body(box(33, 66, 34, 20))], ['身前', () => profile(box(12, 68, 24, 30))], ['背部', () => bust(box(26, 82, 48, 17), '', true)], ['身體兩側', () => body(box(6, 26, 13, 44) + box(81, 26, 13, 44))]]],
    ['手和手臂', [['上手臂', () => arm('M26 22 37 62')], ['手肘', () => arm('', 11, sp(39, 75, 10, 10))], ['下手臂', () => arm('M46 69 72 47')], ['手臂', () => arm('M26 22 40 74 74 45')], ['手腕', () => palm(box(14, 42, 17.5, 6))], ['手', () => palm(`<path d="${PALM}M34 27l8 1-10 11zM32 25l3-15h4l-4 16zM23 24V6h5v18zM17 25l-3-14 4-1 4 15zM12 28 7 17l4-2 5 12z" fill="${X}" stroke="${X}" stroke-width="2" stroke-linejoin="round" opacity=".7"/>`)], ['手指', () => palm(['M31.500 23 35 11.500', 'M25 22 25.600 8', 'M18.200 23 16.300 11.500', 'M12.500 25.500 9.200 17.500'].map((d) => `<g opacity=".78">${p(d, X, 5)}</g>`).join(''))], ['手指側邊', () => palm(`<g opacity=".85">${p('M34.500 26 38 12', X, 3.4)}</g>`)], ['掌心', () => palm(sp(22, 34, 8.5, 6.5))], ['手背', () => palm(sp(22, 34, 8.5, 6.5), true)]]],
  ];
  const all = {}; for (const [k, g] of [['shape', SHAPE], ['place', PLACE]]) all[k] = new Map(g.flatMap(([, l]) => l));
  return { shape: SHAPE, place: PLACE, find: (k, n) => all[k].get(n) };
})();
