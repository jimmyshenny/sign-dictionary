'use strict';
{
const $ = (id) => document.getElementById(id);
const KEY = 'signdict.v1';
/* 複習間隔：第一次學會，隔天先複習；之後每次「到期又答對」，再隔 3、7、14、30 天。
   還沒到期就多練，只記今天練過，不會往後推；按「還不熟」就重新從隔天開始 */
const GAPS = [0, 1, 3, 7, 14, 30];
const WEEK_START = 4, MEET = 3;              // 一週從週四開始，聚會在週三
const PER_DAY = 3;                           // 每天幾個新詞
const MASTER = 4;                            // 熟悉程度 4 以上算已掌握
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (s) => new Date(s + 'T00:00');
const md = (s) => `${at(s).getMonth() + 1}/${at(s).getDate()}`;
const wd = (s) => '日一二三四五六'[at(s).getDay()];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const word = (name, cat = '') => ({ id: uid(), name, cat, note: '', link: '', file: '', dur: 0, start: 0, end: 0, ok: true, level: 0, due: 0, day: '', ref: '', more: [], rel: [] });
const clipsOf = (w) => [w, ...(w.more || [])];            // 第一個片段存在詞本身，其他放 more
const can = (f) => !!f && (have[f] || jwVideo.is(f));     // 有影片可以看：這台存過的，或 jw.org 的聚會手冊
const avail = (w) => clipsOf(w).filter((c) => can(c.file));
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ic = (n, c = '') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ic ' + c); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + n); s.append(u); return s; };
const art = (n) => { const s = ic(n, 'art'); s.setAttribute('class', 'art'); setArt(s, n); return s; };
const setArt = (s, n) => s.querySelector('use').setAttribute('href', '#a-' + n);
const isoOf = (n) => new Date(n * 864e5).toISOString().slice(0, 10);          // 天數換回日期
const whenOf = (n) => { const d = n - today(); return d <= 0 ? '今天' : d === 1 ? '明天' : `${md(isoOf(n))}（${wd(isoOf(n))}）`; };
const video = $('video'), players = [video, $('rVideo'), $('fVideo')];
const setIc = (b, n) => b.querySelector('use').setAttribute('href', '#i-' + n);

/* ---------- 資料：雲端為主，瀏覽器留一份快取 ----------
   words/<id>：詞彙（欄位沿用舊版；新增的 fav 收藏、miss 忘記次數、prev 標記前的進度、
   more 其他片段、rel 相關的詞、parts 五要素筆記、step 複習到第幾次、seq 拆解的每一步、cuts 每一步的時間，都是選填）
   days/<日期>：當天練過哪些詞，給學習紀錄用 */
let words = [], days = {}, pet = { k: 0, c: 0 }, cloud = null, synced = 'wait';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
{ const c = read(KEY, []); if (Array.isArray(c)) words = c; days = read(KEY + '.days', {}); fed(read(KEY + '.pet', {})); }
// 兩台裝置都餵過時，取比較多的那個
function fed(v) { for (const k of ['k', 'c']) if (Number.isInteger(v?.[k]) && v[k] > pet[k]) pet[k] = v[k]; }
const pending = new Map(), sending = new Set(), busy = (p) => pending.has(p) || sending.has(p);
/* 手機、平板、電腦都會改同一份資料，所以只送「這台真的改過的欄位」，不送整個詞。
   base 是上次從雲端看到的樣子，存的時候跟它比：很久沒開的裝置，就不會拿舊資料蓋掉別台的新筆記。
   owed 是上次沒送成功的欄位；carry 是上次關掉前還沒送出去的修改，下次打開會補送，
   但別台在這期間改過同一欄的話，以別台的為準（settle） */
const plain = (v) => JSON.parse(JSON.stringify(v)), isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const base = new Map(), owed = new Map();
let carry = read(KEY + '.unsent', {});
for (const w of words) base.set('words/' + w.id, plain(w));
for (const k in days) base.set('days/' + k, plain(days[k]));
function diff(o, b, must = [], none = null) {
  const out = {};
  for (const k of new Set([...Object.keys(o), ...Object.keys(b)])) if (k !== 'id' && (must.includes(k) || !eq(o[k], b[k]))) out[k] = !must.includes(k) && isObj(o[k]) && isObj(b[k]) ? diff(o[k], b[k], [], '') : o[k] ?? none;
  return out;
}
const mix = (o, m) => { for (const k in m) o[k] = isObj(m[k]) && isObj(o[k]) ? { ...o[k], ...m[k] } : m[k]; return o; };
const mine = (p, o) => diff(plain(o), base.get(p) || {}, owed.get(p));
function settle({ v, was = {} }, n) {
  const out = {};
  for (const k in v) if (isObj(v[k]) && isObj(n[k])) out[k] = settle({ v: v[k], was: was[k] || {} }, n[k]); else if (eq(n[k] ?? null, was[k] ?? null)) out[k] = v[k];
  return out;
}
let leaving = false;                          // 正在登出或換帳號：不要再把資料寫回這台裝置
function cache() {
  if (leaving) return;
  const un = plain(carry);
  for (const p of new Set([...pending.keys(), ...sending])) {
    const [c, id] = p.split('/'), o = c === 'words' ? words.find((w) => w.id === id) : c === 'days' ? days[id] : null;
    if (o) { const v = mine(p, o), b = base.get(p) || {}; un[p] = { fresh: un[p]?.fresh || !base.has(p), was: { ...Object.fromEntries(Object.keys(v).filter((k) => k in b).map((k) => [k, b[k]])), ...un[p]?.was }, v: mix(un[p]?.v || {}, v) }; }
  }
  try { localStorage.setItem(KEY, JSON.stringify(words)); localStorage.setItem(KEY + '.days', JSON.stringify(days)); localStorage.setItem(KEY + '.pet', JSON.stringify(pet)); localStorage.setItem(KEY + '.unsent', JSON.stringify(un)); } catch { /* 存不了快取不影響雲端 */ }
}
let flushT;
const later = (ms) => { clearTimeout(flushT); flushT = setTimeout(flush, ms); };
function queueSave(path, get) { pending.set(path, get); cache(); later(500); }
const save = (w) => { queueSave('words/' + w.id, () => (words.includes(w) ? w : null)); badge(); };
async function flush() {
  if (!cloud) return;
  let bad = false;
  for (const [path, get] of [...pending]) {
    if (sending.has(path)) continue;   // 同一筆一次只送一次
    pending.delete(path); sending.add(path);
    let part;
    try {
      const d = cloud.doc(path), v = get();
      if (path === 'pet/cat') { const s = await d.get(); if (s.exists) fed(s.data()); await d.set(plain(pet)); }
      else if (!v) { await d.delete(); base.delete(path); }
      else {
        const all = plain(v), b = base.get(path) || (path.startsWith('days/') ? {} : null);
        part = b && diff(all, b, owed.get(path));
        // 雲端還沒有這一筆，才整份存
        if (!b) await d.set(all); else if (Object.keys(part).length) await d.update(part).catch((e) => { if (e?.code !== 'invalid_argument') throw e; return d.set(all); });
        base.set(path, b ? mix(base.get(path) || {}, part) : all); owed.delete(path);
      }
    } catch { if (!pending.has(path)) pending.set(path, get); owed.set(path, [...new Set([...(owed.get(path) || []), ...Object.keys(part || {})])]); bad = true; }
    sending.delete(path);
  }
  synced = bad ? 'error' : 'on'; syncText(); cache();
  if (pending.size) later(bad ? 8000 : 400);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveSeg(); flush(); } });
function syncText() {
  $('sync').textContent = { wait: '正在連線同步…', on: '已同步。手機、平板和電腦登入同一個帳號，詞彙、筆記、練習片段和學習紀錄都會一樣。', error: '現在連不上同步，會自動再試。改過的內容先存在這台裝置。', table: '資料庫還沒設定好：請先在 Supabase 執行 SQL，再重新打開。' }[synced];
  $('tableMsg').hidden = synced !== 'table';
}
const byDay = (a, b) => (a.day || '0').localeCompare(b.day || '0') || a.id.localeCompare(b.id);
const hydrate = (id, d) => ({ ...word(''), fav: false, miss: 0, missed: false, prev: null, ...plain(d), id });
function connect() {
  document.body.classList.remove('boot');
  const me = signCloud.user;
  if (!me) return gate(true);
  $('who').textContent = me.email || '';
  signCloud.onOut = () => { cloud = null; gate(true, '登入過期了，請再登入一次。'); };
  cloud = signCloud.db();
  // 雲端確認過的詞和學習紀錄都到齊了，才補送和換算；瀏覽器先給的舊複本只拿來顯示
  const got = {}, arrived = (k) => { if (got[k]) return; got[k] = true; if (got.words && got.days) { upgrade(); packs().catch(() => {}); } };
  const fail = (e) => { synced = e?.code === 'no_table' ? 'table' : 'error'; syncText(); };
  cloud.collection('words').onSnapshot((snap) => {
    const sure = !snap.metadata?.fromCache; if (!sure && !snap.docs.length) return;
    const left = new Map(words.map((w) => [w.id, w])), list = [], again = [];
    for (const d of snap.docs) {
      const p = 'words/' + d.id, o = left.get(d.id); left.delete(d.id);
      if (!o && busy(p)) continue;                                              // 這台剛刪掉的
      if (o && (!sure || d.metadata?.hasPendingWrites)) { list.push(o); continue; }   // 還沒確認的舊複本，或這台剛送出的：先不動
      const n = hydrate(d.id, d.data()), m = o && busy(p) ? mine(p, o) : {}, c = carry[p] ? settle(carry[p], n) : {};
      base.set(p, plain(n)); mix(mix(n, c), m);
      // 沿用原本的物件，正在看的頁面才不會斷掉
      const w = o ? Object.assign(o, n) : n; list.push(w); if (sure && carry[p]) again.push(w);
    }
    for (const w of left.values()) if (!sure || busy('words/' + w.id)) list.push(w);   // 這台剛新增的
    if (sure) for (const p in carry) if (carry[p].fresh && p.startsWith('words/') && !list.some((w) => 'words/' + w.id === p)) { const w = hydrate(p.slice(6), carry[p].v); if (w.name) { list.push(w); again.push(w); } }
    words = list;
    words.sort(byDay);
    if (sure) { carry = Object.fromEntries(Object.entries(carry).filter(([p]) => !p.startsWith('words/'))); again.forEach(save); arrived('words'); synced = 'on'; }
    cache(); syncText(); refresh();
  }, fail);
  cloud.collection('days').onSnapshot((snap) => {
    const sure = !snap.metadata?.fromCache;
    for (const d of snap.docs) {
      const p = 'days/' + d.id, o = days[d.id], v = plain(d.data()); if (o && (!sure || d.metadata?.hasPendingWrites)) continue;
      const m = o && busy(p) ? mine(p, o) : {};
      base.set(p, plain(v)); days[d.id] = { w: { ...o?.w, ...v.w, ...m.w }, r: Math.max(v.r || 0, o?.r || 0) };
    }
    if (sure) {
      for (const p in carry) if (p.startsWith('days/')) { const k = p.slice(5), b = base.get(p); days[k] = { w: { ...days[k]?.w, ...settle({ v: carry[p].v.w || {}, was: carry[p].was?.w }, b?.w || {}) }, r: Math.max(days[k]?.r || 0, carry[p].v.r || 0) }; delete carry[p]; queueSave(p, () => days[k]); }
      arrived('days');
    }
    cache();
    if (['record', 'list', 'daily', 'review'].includes(view)) draw();
    drawPet();
  }, fail);
  cloud.collection('pet').onSnapshot((snap) => { for (const d of snap.docs) if (d.id === 'cat') fed(d.data()); cache(); drawPet(); }, fail);
}
/* ---------- 登入 ---------- */
const MINE = [KEY, KEY + '.days', KEY + '.pet', KEY + '.unsent'], OWNER = KEY + '.owner';
function gate(on, note) {
  document.body.classList.toggle('out', on);
  if (!on) return;
  for (const v of players) stop(v);
  $('lCat').innerHTML = drawCat.sit(0.4); if (note) $('lNote').textContent = note;
}
$('lForm').onsubmit = async (e) => {
  e.preventDefault();
  const go = $('lGo'), say = (t) => { $('lMsg').textContent = t; };
  if (go.disabled) return;
  go.disabled = true; go.textContent = '登入中…'; say('');
  try {
    const me = await signCloud.signIn($('lMail').value.trim(), $('lPw').value);
    // 換了帳號，就先清掉這台裝置上前一個人的資料
    leaving = true;
    if (localStorage.getItem(OWNER) !== me.id) { MINE.forEach((k) => localStorage.removeItem(k)); localStorage.setItem(OWNER, me.id); }
    location.reload();
  } catch (x) {
    say({ bad_login: 'Email 或密碼不正確。', too_many: '試太多次了，請等一下再試。' }[x.code] || (navigator.onLine === false ? '現在沒有網路，連上以後再試一次。' : '連不上，請稍後再試一次。'));
    go.disabled = false; go.textContent = '登入';
  }
};
$('signOut').onclick = async () => {
  const b = $('signOut');
  saveSeg(); await flush();
  if (pending.size && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = '還有沒同步的修改，再按一次就登出'; return; }
  b.disabled = leaving = true; cloud = null; await signCloud.signOut(); [...MINE, OWNER].forEach((k) => localStorage.removeItem(k)); location.reload();
};
/* ---------- 新一週的詞 ----------
   先選好的詞放在 packs/，打開時自動加進來，每一包只加一次。已經有的詞，只多加一個片段 */
async function packs() {
  const get = async (f) => { const r = await fetch('packs/' + f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f); return r.json(); };
  const ids = await get('index.json'), at = cloud.doc('meta/packs'), old = ids.length ? (await at.get()).data() || {} : {};
  for (const id of ids.filter((x) => /^[\w-]{1,40}$/.test(x) && !old[x])) {
    const p = await get(id + '.json');
    for (const x of p.words || []) if (!cloud.known('words/' + x.id)) {
      const w = words.find((y) => y.name === x.name);
      if (!w) { const n = { ...word(x.name), ...x }; words.push(n); save(n); } else if (!clipsOf(w).some((c) => c.file === x.file)) { putClip(w, x); save(w); }
    }
    await at.update({ [id]: 1 }).catch((e) => { if (e?.code !== 'invalid_argument') throw e; return at.set({ ...old, [id]: 1 }); }); old[id] = 1;
    words.sort(byDay); refresh();
  }
}

function logDay(w) { const k = iso(); (days[k] ||= { w: {} }).w[w.id] = 1; queueSave('days/' + k, () => days[k]); }
// 改回「尚未學習」時，今天就不算練過；記成 0，其他裝置才知道是拿掉
function unlogDay(w) { const k = iso(); if (days[k]?.w[w.id]) { days[k].w[w.id] = 0; queueSave('days/' + k, () => days[k]); } }
function refresh() {
  badge();
  if (view === 'word') { if (!words.includes(cur)) return show('list'); if (ci >= clipsOf(cur).length) ci = 0; drawClips(); drawRel(); if (!dirty) loadSeg(); if (!document.activeElement?.matches('input:not([type=range]),textarea,select')) { fields(); drawCuts(); drawSteps(); } state(); }
  else if (view === 'whole') drawMarks();
  else if (view !== 'card') draw();
}

/* ---------- 狀態 ---------- */
const stateOf = (w) => (w.level >= MASTER ? 2 : w.level ? 1 : 0);
const STATE = ['尚未學習', '學習中', '已掌握'];
const chip = (w) => el('span', 'st s' + stateOf(w), STATE[stateOf(w)]);
const finished = (w) => w.level > 0 && !w.missed;                   // 練過而且最後一次答對
/* 答對或標記學會：到期了才往後推一格，同一天練幾次都只算一次 */
function passed(w) {
  const t = today();
  if (!w.step) { w.step = 1; w.due = t + 1; }
  else if (w.due <= t) { w.step = Math.min(5, w.step + 1); w.due = t + GAPS[w.step]; }
  w.missed = false; w.level = Math.max(w.level, w.step);
}
const failed = (w) => Object.assign(w, { step: 0, level: 1, due: today(), missed: true, miss: (w.miss || 0) + 1 });
/* 舊紀錄沒有 step，而且同一天重複練就會跳到很久以後：改成從最後練習那天的隔天開始複習 */
function upgrade(list = words) {
  const last = new Map(); for (const k of Object.keys(days).sort()) for (const i of idsOf(k)) last.set(i, Math.round(Date.parse(k) / 864e5));
  for (const w of list) {
    if (!w.level) continue;
    const step = w.step ?? (w.missed ? 0 : 1), from0 = w.step == null ? last.get(w.id) ?? today() : today(), due = Math.min(w.due || 0, from0 + GAPS[Math.max(1, step)]);
    if (w.step === step && w.due === due) continue;
    Object.assign(w, { step, due }); save(w);
  }
}
const isDue = (w) => w.level > 0 && w.due <= today();            // 練過，而且到了該複習的日子；沒學過的詞不算
const due = () => words.filter(isDue);
// 下一次有詞要複習是哪一天
const soon = () => { const l = words.filter((w) => w.level > 0 && w.due > today()), d = Math.min(...l.map((w) => w.due)); return l.length ? `下一次是${whenOf(d)}，${l.filter((w) => w.due === d).length} 個詞。` : ''; };
function badge() { $('due').textContent = due().length || ''; }

/* ---------- 影片 ----------
   聚會手冊直接從 jw.org 播（jw.js），不用選檔案。下面是存在這台裝置的：自己的影片，或先存起來沒網路時看的。
   iPhone、iPad 的瀏覽器把影片「檔案」存進 IndexedDB 再讀出來，有時會壞掉（WebKit 的問題），
   所以改存影片「內容」，要播的時候才重新組成影片。meta 放清單，data 放內容。 */
const openDb = (name, stores) => new Promise((ok, no) => {
  const r = indexedDB.open(name, 1);
  r.onupgradeneeded = () => stores.forEach((s) => r.result.createObjectStore(s, { keyPath: 'id' }));
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const dbs = {};
async function idb(name, store, mode, fn) {
  const all = store === 'videos' ? ['videos'] : ['meta', 'data'];
  let q;
  for (let n = 0; ; n++) {
    try { const t = (await (dbs[name] ||= openDb(name, all))).transaction(store, mode); q = fn(t.objectStore(store)); return await new Promise((ok, no) => { t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); }
    catch (e) { delete dbs[name]; if (n || e?.name === 'QuotaExceededError') throw e; }        // 放到背景太久連線會斷，重連一次
  }
}
const vdb = (store, mode, fn) => idb('signdict-video', store, mode, fn);
const keyOf = (n) => n.replace(/\.[^.]+$/, '').replace(/_r\d+P$/i, '').trim();   // 同一支影片的不同畫質算同一支
const BIG = 300 * 1048576;
let videos = [];                              // [{id,name,size}]，id 就是影片代號
const have = {}, live = new Map();            // have：這台有哪些影片；live：最近用到的播放網址
async function store(id, name, blob) {
  const type = /quicktime|\.mov$/i.test(blob.type + name) ? 'video/quicktime' : blob.type || 'video/mp4';
  const rec = blob.size > BIG ? { id, type, blob } : { id, type, buf: await blob.arrayBuffer() };
  if (!blob.size || (rec.buf && !rec.buf.byteLength)) throw new Error('empty');
  setLive(id, new Blob([rec.buf || blob], { type }));
  await vdb('data', 'readwrite', (s) => s.put(rec));
  await vdb('meta', 'readwrite', (s) => s.put({ id, name, size: blob.size }));
}
function setLive(id, blob) {
  const old = live.get(id); if (old) URL.revokeObjectURL(old);
  live.delete(id);
  const u = URL.createObjectURL(blob); live.set(id, u);
  for (const [k, v] of live) if (live.size > 2 && k !== id && !players.some((p) => p.src === v)) { URL.revokeObjectURL(v); live.delete(k); }
  return u;
}
async function srcOf(id, fresh) {
  if (!fresh && live.has(id)) return live.get(id);
  const r = have[id] ? await vdb('data', 'readonly', (s) => s.get(id)).catch(() => null) : null;
  if (!r && jwVideo.is(id)) return jwVideo.url(id, fresh).catch(() => '');
  if (!r) return live.get(id) || '';                                          // 沒存成功的，至少這次還能看
  return setLive(id, r.buf ? new Blob([r.buf], { type: r.type }) : r.blob);
}
async function loadVideos() {
  try { videos = await vdb('meta', 'readonly', (s) => s.getAll()); } catch { videos = []; }
  // 舊版存的影片搬到新的存法；讀得出來才搬，搬好才刪舊的
  try {
    for (const { id, name, blob } of await idb('signdict', 'videos', 'readonly', (s) => s.getAll())) {
      try {
        if (!videos.some((v) => v.id === id)) { await store(id, name, blob); videos.push({ id, name, size: blob.size }); }
        await idb('signdict', 'videos', 'readwrite', (s) => s.delete(id));
      } catch { /* 這支已經讀不出來，會請使用者重新選 */ }
    }
  } catch { /* 沒有舊資料 */ }
  for (const v of videos) have[v.id] = true;
}
const urlOf = (w) => can(w.file);
// 回傳 ok｜temp（可以看，但沒存起來）｜bad（檔案讀不到）
async function addVideo(f, id) {
  navigator.storage?.persist?.().catch(() => {});
  let how = 'ok';
  live.delete(id);
  try { await store(id, f.name, f); } catch { how = live.has(id) ? 'temp' : 'bad'; }
  if (how === 'bad') return how;
  have[id] = true;
  videos = [...videos.filter((v) => v.id !== id), { id, name: f.name, size: f.size }];
  return how;
}
const WHY = { temp: '影片可以先看，但這台裝置沒有存起來，下次要重新選。', bad: '讀不到這支影片。如果放在 iCloud，請先在「檔案」App 點一下讓它下載完，再選一次。' };
const lengthOf = (f) => new Promise((ok) => {
  const v = document.createElement('video'), u = URL.createObjectURL(f), end = (d) => { clearTimeout(t); URL.revokeObjectURL(u); ok(d); };
  const t = setTimeout(() => end(0), 8000);
  v.preload = 'metadata'; v.muted = true; v.onloadedmetadata = () => end(v.duration); v.onerror = () => end(0); v.src = u;
});

/* ---------- 加入影片：檔名對得上就用檔名，對不上再用長度找 ---------- */
$('weekFile').onchange = async (e) => {
  const files = [...e.target.files], m = $({ settings: 'vidMsg', whole: 'fMsg' }[view] || 'weekMsg');
  e.target.value = '';
  if (!files.length) return;
  const say = (t, bad) => { m.textContent = t; m.classList.toggle('bad', !!bad); };
  const known = new Map(words.flatMap(clipsOf).filter((c) => c.file).map((c) => [c.file, c.dur]));
  const odd = []; let how = 'ok', n = 0;
  for (const f of files) {
    say(`加入影片 ${++n}／${files.length}…`);
    let id = keyOf(f.name);
    if (!known.has(id)) {
      const len = await lengthOf(f), fit = [...known].filter(([, d]) => d && Math.abs(d - len) <= 1.5);
      if (fit.length === 1) id = fit[0][0]; else { odd.push(f.name); if (view !== 'settings') continue; }
    }
    const r = await addVideo(f, id); if (r !== 'ok') how = r;
  }
  draw();
  if (how !== 'ok') say(WHY[how], true);
  else if (odd.length && view !== 'settings') say(`這支對不上目前的詞，沒有加入：${odd.join('、')}`, true);
  else say(view === 'settings' ? `加入了 ${files.length} 支影片。` : '');
};

/* ---------- 片段播放 ---------- */
const job = new Map();                        // 每個播放器目前的工作：{w, tries, load}
function clip(v, w, play, owner) {
  const me = { w, tries: 0 };
  uncycle(v);
  job.set(v, me);
  const on = () => job.get(v) === me;
  me.load = async (fresh, at = w.start, run = play) => {
    const u = await srcOf(w.file, fresh);
    if (!on()) return;
    if (!u) return broken(v);
    if (v.getAttribute('src') !== u || fresh) { v.src = u; v.load(); }
    const go = () => {
      if (!on() || !v.duration) return;
      me.good = performance.now();
      if (owner && (!w.end || Math.abs((w.dur || 0) - v.duration) > 1.5)) { w.dur = Math.round(v.duration * 1000) / 1000; w.end = Math.min(w.end || w.dur, w.dur); save(owner); }
      if (v === video) { if (!dirty) loadSeg(); $('seek').max = v.duration; }
      v.defaultPlaybackRate = v.playbackRate = v === $('fVideo') ? fRate : rate;
      v.currentTime = at;
      if (run) v.play().catch(() => {});
    };
    v.readyState ? go() : v.addEventListener('loadedmetadata', go, { once: true });
    clearTimeout(me.t);
    me.t = setTimeout(() => { if (on() && !v.readyState && !v.error && !me.slow) { me.slow = true; me.load(true, at, run); } }, u.startsWith('blob:') ? 6000 : 15000);      // 沒報錯但一直沒反應，重讀一次
  };
  me.load(false);
}
// 影片讀到一半失敗：從儲存的內容重新讀一次，最多三次，回到原本的位置
const play0 = (v) => v === $('rVideo');
async function again(v) {
  const me = job.get(v);
  if (!me || me.busy) return;
  if (me.good && performance.now() - me.good > 400) { me.tries = 0; me.at = v.currentTime || me.w.start; me.run = !v.paused; }   // 本來播得好好的：記住位置，重新計次
  me.good = 0;
  if (++me.tries > 3) return broken(v);
  me.busy = true;
  const at = me.at ?? me.w.start, run = me.run ?? play0(v);
  await new Promise((r) => setTimeout(r, me.tries * 250));
  me.busy = false;
  if (job.get(v) === me) me.load(true, at, run);
}
function broken(v) {
  const net = navigator.onLine === false;
  if (v === video) { msg(net ? '現在沒有網路，影片沒辦法播。' : '影片沒有讀取成功。', true); const b = el('button', '', '再試一次'); b.onclick = () => { const me = job.get(video); if (me) { me.tries = 0; msg(''); me.load(true); } }; $('vMsg').append(b); }
  else if (v === $('fVideo')) fsay(net ? '現在沒有網路，影片沒辦法播。' : '影片沒有讀取成功，請按返回，再打開一次。', true);
  else $('rNote').textContent = net ? '現在沒有網路，影片沒辦法播。' : '影片沒有讀取成功，請打開這個詞的頁面再試一次。';
}
function stop(v) { job.delete(v); uncycle(v); v.pause(); if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); } }

// 從網路讀影片的時候，畫面上轉一個小圈
for (const v of players) {
  const w = (on) => v.parentElement.classList.toggle('wait', on);
  v.addEventListener('loadstart', () => w(!!v.getAttribute('src'))); v.addEventListener('waiting', () => w(true));
  for (const e of ['canplay', 'playing', 'seeked', 'error', 'emptied']) v.addEventListener(e, () => w(false));
}

/* 片段播完：停在最後一格，再停在第一格，然後重播。很短的片段才看得清楚開頭和結尾 */
const turn = new Map();
function uncycle(v) { clearTimeout(turn.get(v)); return turn.delete(v); }
function cycle(v, start) {
  const wait = (fn) => turn.set(v, setTimeout(fn, 380));
  wait(() => { v.currentTime = start(); wait(() => { turn.delete(v); v.play().catch(() => {}); }); });
  v.pause();
}

/* ---------- 切頁 ---------- */
let cur = null, view = 'list', from = 'list';
const TAB = { list: 'list', settings: 'list', daily: 'daily', review: 'review', record: 'record', tips: 'tips' };
const pages = { list: drawList, word: drawWord, daily: drawDaily, review: drawReview, card: next, record: drawRecord, settings: drawSettings, tips: () => {}, whole: drawFilm };
const draw = () => pages[view]();
function show(v) {
  if (view === 'word') saveSeg();
  if (!['word', 'card', 'whole'].includes(v)) from = v;
  view = v;
  for (const s of Object.keys(pages)) $('v-' + s).hidden = s !== v;
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.v === TAB[from]);
  if (v !== 'word') stop(video);
  if (v !== 'card') stop($('rVideo'));
  if (v !== 'whole') stop($('fVideo'));
  draw(); drawPet(); drawMini(); badge(); scrollTo(0, 0);
}
for (const b of document.querySelectorAll('nav button')) b.onclick = () => show(b.dataset.v);
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => show(b.dataset.go);
$('back').onclick = $('cBack').onclick = $('fBack').onclick = () => show(from);
/* trail：從哪份清單點進來，「下一個」就照那份順序；past：這一路看過哪些詞，「上一個」就往回走，沒有才照清單往前；
   coming：往回走以後，「下一個」先走回原來的地方；
   learning：打開時是不是還在學的新詞 */
let trail = [], past = [], coming = [], learning = false;
function openWord(w, list, back) {
  if (view === 'word') saveSeg();
  if (list) trail = [...list];
  if (list || view !== 'word') { past = []; coming = []; }
  else if (back) { past = past.slice(0, Math.max(0, past.lastIndexOf(w))); coming.push(cur); }
  else if (cur !== w) { past.push(cur); if (coming.at(-1) === w) coming.pop(); else coming = []; }
  learning = isNew(w); cur = w; si = -1; dirty = false; ci = Math.max(0, clipsOf(w).findIndex((c) => can(c.file))); show('word');
}

/* ---------- 貓咪 ----------
   練過一個詞得一顆飼料，一天練滿三個詞得一個罐罐，練習卡每練完一輪再得一個；從學習紀錄直接算，所以不會漏也不會重複。
   pet/cat 只記吃掉多少。沒練習時牠只是打瞌睡，不會變瘦。 */
const ROUNDS = 3;                                         // 練完一輪得一個罐罐，一天最多 3 個
let woke = false, act = 0;
const earned = () => { const n = Object.keys(days).map(nOf); return { k: n.reduce((s, x) => s + x, 0), c: n.filter((x) => x >= 3).length + Object.values(days).reduce((s, d) => s + Math.min(ROUNDS, d.r || 0), 0) }; };
const stock = () => { const e = earned(); return { k: Math.max(0, e.k - pet.k), c: Math.max(0, e.c - pet.c) }; };
const fat = () => 1 - Math.exp(-(pet.k + 3 * pet.c) / 45);
const shape = (f) => (f < 0.3 ? '輕巧' : f < 0.65 ? '剛剛好' : f < 0.9 ? '圓潤' : '圓滾滾');
const say = (s) => { if ($('bubble').textContent !== s) $('bubble').textContent = s; };
let last = '';
function mood() {
  const n = nOf(iso()), s = stock(), asleep = !n && !woke, sig = [n, s.k, s.c, asleep, view].join();
  if (sig === last && awake()) return; last = sig; if ($('hero').offsetWidth) halt();
  $('hero').dataset.mood = asleep ? 'sleep' : 'idle'; pose(asleep ? 'sleep' : 'sit');
  say(asleep ? '呼……呼……' : s.k || s.c ? '有點心！可以吃了嗎？' : n >= 3 ? '今天練好了，好棒！' : n ? '再練一個，就有點心喔' : '今天也一起練習吧');
  wander();
}
function drawPet() {
  const f = fat(), s = stock(), key = f.toFixed(3);
  if ($('kitty').dataset.f !== key) { $('kitty').dataset.f = key; $('kitty').innerHTML = `<span class="poses" id="poses">${drawCat.all(f)}</span>`; $('catDone').innerHTML = drawCat.sit(f); for (const e of document.querySelectorAll('[data-peek]')) e.innerHTML = drawCat.peek(f); $('mini').innerHTML = `<span class="poses">${drawCat.all(f)}</span>`; }
  $('kg').textContent = `${(3.2 + 4.8 * f).toFixed(1)} 公斤，${shape(f)}`;
  $('feedNote').textContent = s.k || s.c ? '點右邊的點心餵牠' : '練詞就能得到點心';
  for (const [b, n, name] of [['kib', s.k, '小魚餅乾'], ['can', s.c, '罐罐']]) { $(b).disabled = !n; $(b + 'N').textContent = n; $(b).setAttribute('aria-label', `餵${name}，還有 ${n} 份`); }
  if (!act) mood();
}
/* 走動：spot 是貓在風景裡的位置（0 最左、1 最右），toy 是毛線球的位置 */
let spot = 0.5, toy = 0.86, plan = 0, chase = 0;
const pose = (p) => { $('kitty').dataset.pose = p; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const place = (e, x, w) => { e.style.left = `calc((100% - ${w}px) * ${x})`; };
const room = () => $('hero').clientWidth - $('walker').offsetWidth;
/* 停在現在走到的地方 */
function halt() {
  clearTimeout(plan); const w = $('walker'), r = room();
  if (r > 0) spot = Math.min(1, Math.max(0, (w.getBoundingClientRect().left - $('hero').getBoundingClientRect().left) / r));
  w.style.transition = 'none'; w.style.left = `calc((100% - var(--cw)) * ${spot})`; void w.offsetWidth;
}
function walkTo(x, then) {
  halt(); x = Math.min(1, Math.max(0, x)); const ms = Math.abs(x - spot) * room() / 0.075;
  if (ms < 120 || calm.matches) { spot = x; $('walker').style.left = `calc((100% - var(--cw)) * ${x})`; return then(); }
  $('poses').classList.toggle('left', x < spot); pose('walk');
  $('walker').style.transition = `left ${ms}ms linear`; $('walker').style.left = `calc((100% - var(--cw)) * ${x})`;
  plan = setTimeout(() => { spot = x; then(); }, ms);
}
const rest = (ms = 1500 + Math.random() * 2500) => { pose('sit'); plan = setTimeout(roam, ms); };
function rollOver(ms = 2600) { pose('roll'); $('hero').dataset.mood = 'glad'; plan = setTimeout(() => { $('hero').dataset.mood = 'idle'; rest(); }, ms); }
/* 毛線球：滾到別的地方，貓會追過去拍 */
function kick(n) { chase = n; let x; do { x = 0.05 + Math.random() * 0.9; } while (Math.abs(x - toy) < 0.3); const d = Math.abs(x - toy); $('ball').style.setProperty('--turn', `${(x - toy) * 900}deg`); toy = x; $('ball').style.transitionDuration = `${500 + d * 700}ms`; $('ball').style.left = `calc((100% - 34px) * ${x})`; }
function hunt() {
  const r = room(), w = $('walker').offsetWidth, bx = toy * ($('hero').clientWidth - 34) + 17, left = bx < spot * r + w / 2;   // 停在球旁邊
  walkTo((bx - w * (left ? 0.22 : 0.78)) / r, () => {
    $('poses').classList.toggle('left', left); pose('play'); $('hero').dataset.mood = 'glad';
    plan = setTimeout(() => { $('hero').dataset.mood = 'idle'; if (chase > 0) { kick(chase - 1); hunt(); } else if (Math.random() < 0.5) rollOver(); else rest(); }, 1000);
  });
}
/* 貓自己決定接下來做什麼；離開首頁或睡覺時就停下來 */
const awake = () => view === 'list' && !document.hidden && !act && $('hero').dataset.mood !== 'sleep' && !calm.matches && $('hero').offsetWidth;
function roam() {
  clearTimeout(plan);
  if (!awake()) return;
  if (Math.random() < 0.12 && !$('hero').classList.contains('puff')) return startle();
  const n = Math.random();
  if (n < 0.35) walkTo(Math.random(), rest); else if (n < 0.52) rollOver(); else if (n < 0.64) { pose('stretch'); plan = setTimeout(rest, 2400); } else if (n < 0.76) { pose('box'); plan = setTimeout(rest, 4200); } else if (n < 0.96) { chase = 1 + Math.floor(Math.random() * 2); hunt(); } else rest();
}
/* 炸毛：麻糬貓偶爾嚇一跳，整隻蓬起來變成長毛貓，照樣走來走去；過一陣子，毛就順回來 */
let furT = 0;
const furry = (e, on) => e.classList.toggle('puff', on), restart = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
function puff() { const h = $('hero'); clearTimeout(furT); furry(h, true); furT = setTimeout(() => furry(h, false), 16000 + Math.random() * 10000); }
function startle() {
  const old = $('bubble').textContent, t = '喵！炸毛了';
  pose('sit'); restart($('hero'), 'r-puff'); puff(); say(t);
  setTimeout(() => { if ($('bubble').textContent === t) say(old); }, 2200); plan = setTimeout(rest, 1700);
}
function wander() { clearTimeout(plan); if (awake()) plan = setTimeout(roam, 1200); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if ($('hero').offsetWidth) halt(); } else if (!act) { last = ''; drawPet(); } });
$('hero').onclick = (e) => {   // 點風景，貓就走過去
  if (e.target.closest('button') || act) return;
  if ($('hero').dataset.mood === 'sleep') return $('kitty').onclick();
  const b = $('hero').getBoundingClientRect(); $('hero').dataset.mood = 'idle'; walkTo((e.clientX - b.left - $('walker').offsetWidth / 2) / room(), () => rest());
};
$('ball').onclick = () => { if (act) return; if ($('hero').dataset.mood === 'sleep') woke = true; $('hero').dataset.mood = 'idle'; say('毛線球！'); kick(1); hunt(); };
/* 做一個動作，結束後回到平常的樣子 */
function react(cls, m, text, ms = 1700) {
  clearTimeout(act); const h = $('hero'); halt(); pose(cls === 'r-roll' ? 'roll' : 'sit');
  h.classList.remove('r-jump', 'r-purr', 'r-roll', 'r-eat', 'r-puff'); void h.offsetWidth;
  h.classList.add(cls); h.dataset.mood = m; say(text);
  act = setTimeout(() => { act = 0; last = ''; h.classList.remove(cls); $('drop').hidden = true; drawPet(); }, ms);
}
function hearts(n) { for (let i = 0; i < n; i++) { const s = el('span', 'heart', '♥'); s.style.cssText = `left:${40 + Math.random() * 20}%;animation-delay:${i * 0.16}s`; $('walker').append(s); setTimeout(() => s.remove(), 1900); } }
let pat = 0;
$('kitty').onclick = () => {
  if ($('hero').dataset.mood === 'sleep') { woke = true; return react('r-jump', 'idle', '喵！你來了'); }
  const [cls, text] = [['r-purr', '呼嚕呼嚕……'], ['r-jump', '喵！'], ['r-roll', '再摸一下嘛'], ['r-puff', '嚇一跳，炸毛了！']][pat++ % 4];
  if (cls === 'r-puff') { puff(); return react(cls, 'idle', text, 1900); }
  react(cls, 'glad', text, cls === 'r-roll' ? 2600 : 1700); hearts(cls === 'r-purr' ? 4 : 2);
};
function feed(k) {
  if (!stock()[k]) return;
  pet[k]++; woke = true; queueSave('pet/cat', () => pet);
  $('drop').replaceChildren(art(k === 'k' ? 'kib' : 'can')); $('drop').hidden = false;
  drawPet(); react('r-eat', 'glad', k === 'k' ? '喀滋喀滋，好吃！' : '是罐罐！最喜歡你了', 2000); if (k === 'c') hearts(5);
}
$('kib').onclick = () => feed('k'); $('can').onclick = () => feed('c');

/* 其他分頁：平常在工具列上散步，偶爾走出畫面，從右上角探頭，再走回來 */
const STROLL = ['daily', 'review', 'record', 'tips'];
let mx = 0.3, mt = 0, strolling = false, peekAt = 0;
const peeks = (on) => { for (const e of document.querySelectorAll('[data-peek]')) e.classList.toggle('up', on); };
/* 散步和探頭的是同一隻，所以一起炸毛、一起順毛 */
let miniT = 0;
function miniFur(on, ms = 14000) { clearTimeout(miniT); for (const e of [$('mini'), ...document.querySelectorAll('[data-peek]')]) furry(e, on); if (on) miniT = setTimeout(miniFur, ms, false); }
function miniTo(x, then) {
  const m = $('mini'), ms = (Math.abs(x - mx) * $('lane').clientWidth) / 0.042;
  m.firstChild.classList.toggle('left', x < mx); m.dataset.pose = 'walk';
  m.style.transition = `left ${ms}ms linear`; m.style.left = `calc((100% - 66px) * ${x})`;
  mt = setTimeout(() => { mx = x; then(); }, ms);
}
const miniDo = (p, ms) => { $('mini').dataset.pose = p; mt = setTimeout(stroll, ms); };
function stroll() {
  if (document.hidden) { mt = setTimeout(stroll, 2000); return; }
  if (Date.now() > peekAt && scrollY < 40) {
    return miniTo(1.4, () => {
      peeks(true); if (Math.random() < 0.4) setTimeout(() => miniFur(true), 1500);
      mt = setTimeout(() => { peeks(false); peekAt = Date.now() + 25000 + Math.random() * 20000; mt = setTimeout(() => miniTo(0.55 + Math.random() * 0.3, stroll), 700); }, 4500);
    });
  }
  if (Math.random() < 0.1 && !$('mini').classList.contains('puff')) { restart($('mini'), 'r-puff'); miniFur(true); return miniDo('sit', 1700); }
  const n = Math.random();
  if (n < 0.72) miniTo(0.06 + Math.random() * 0.88, stroll); else if (n < 0.88) miniDo('sit', 2200); else if (n < 0.95) miniDo('stretch', 2200); else miniDo('roll', 2400);
}
function drawMini() {
  const on = STROLL.includes(view); $('lane').hidden = !on; document.body.classList.toggle('stroll', on);
  if (on === strolling) return; strolling = on; clearTimeout(mt); peeks(false);
  if (!on) return; miniFur(Math.random() < 0.2);
  const m = $('mini'); mx = 0.06 + Math.random() * 0.5; m.style.transition = 'none'; m.style.left = `calc((100% - 66px) * ${mx})`; m.dataset.pose = 'sit'; void m.offsetWidth;
  peekAt = Date.now() + 14000; if (!calm.matches) mt = setTimeout(stroll, 700);
}

/* ---------- 詞典首頁 ---------- */
let day = '';
const allDays = () => [...new Set(words.map((w) => w.day).filter(Boolean))].sort();
const near = (l) => { const t = iso(); return l.includes(t) ? t : l.filter((d) => d < t).pop() || l[0]; };
const ofDay = (d) => words.filter((w) => w.day === d);
const weekOf = (d) => { if (!ofDay(d).length) return [d]; const s = ofDay(d)[0].src; return allDays().filter((x) => ofDay(x).some((w) => w.src === s)); };
function press(b, on) { b.setAttribute('aria-pressed', on); return b; }
/* 今天要學的詞：原本排今天、還沒提早學完的；不到三個，就把後面還沒學的往前補。
   今天才學會的也算在裡面，名單才不會學到一半自己換掉 */
const firstSeen = () => { const m = new Map(); for (const k of Object.keys(days).sort()) for (const i of idsOf(k)) if (!m.has(i)) m.set(i, k); return m; };
const isNew = (w, seen = firstSeen()) => !w.level || seen.get(w.id) === iso();
function ahead() {
  const t = iso(), seen = firstSeen();
  return words.filter((w) => w.day !== t && w.extra !== t && isNew(w, seen) && (w.day || hasClip(w))).sort((x, y) => (x.day || '9').localeCompare(y.day || '9'));
}
function todays() {
  const seen = firstSeen(), own = ofDay(iso()).filter((w) => isNew(w, seen));
  return [...own, ...ahead().slice(0, Math.max(0, PER_DAY - own.length))];
}
function fillNote() {
  const t = iso(), l = todays(), early = ofDay(t).filter((w) => !l.includes(w));
  if (!l.some((w) => w.day !== t)) return '';
  return early.length ? `${early.map((w) => w.name).join('、')}已經提早學完，先補上後面的詞。` : '今天沒有排詞，先學後面還沒學的。';
}
const note = (id, s) => { $(id).textContent = s; $(id).hidden = !s; };
/* 下一個詞：正在學新詞，就找清單裡下一個還沒學的，學完了再往後面找；只是翻看，就照清單順序 */
function nextWord() {
  const f = coming.filter((w) => words.includes(w) && w !== cur).at(-1); if (f) return f;
  const l = trail.filter((w) => words.includes(w)), i = l.indexOf(cur);
  if (!learning) return i < 0 ? undefined : l[i + 1];
  return [...l.slice(i + 1), ...l.slice(0, Math.max(0, i))].find((w) => !w.level) || ahead().find((w) => !w.level && w !== cur);
}
function prevWord() {
  const l = trail.filter((w) => words.includes(w)), i = l.indexOf(cur);
  return past.filter((w) => words.includes(w) && w !== cur).at(-1) || (i > 0 ? l[i - 1] : undefined);
}
function drawWeek() {
  const t = iso(), list = todays(), all = allDays();
  if (list.length && !all.includes(t)) { all.push(t); all.sort(); }
  $('week').hidden = !all.length;
  if (!all.length) return;
  if (!all.includes(day)) day = near(all);
  const now = list, ok = now.filter(finished).length, n = due().length;
  $('dueBar').hidden = !n; $('dueBarT').textContent = `先複習 ${n} 個詞`;
  $('statDate').textContent = `${md(t)}　週${wd(t)}`;
  $('sAll').textContent = now.length; $('sDone').textContent = `${ok}/${now.length}`; $('sDue').textContent = due().length;
  $('sBar').style.width = (now.length ? (ok / now.length) * 100 : 0) + '%';
  // 這一週和下一週；選到更前或更後的日期時，也把那一週放進來
  const firsts = [...new Set(all.map((d) => weekOf(d)[0]))], at0 = firsts.indexOf(weekOf(near(all))[0]);
  const nextOnes = firsts[at0 + 1] ? weekOf(firsts[at0 + 1]) : [], show2 = [...new Set([...weekOf(firsts[at0]), ...nextOnes, ...weekOf(day)])].sort();
  $('days').replaceChildren(...show2.map((d) => { const b = press(el('button', '', d === t ? '今天' : `${md(d)}（${wd(d)}）`), d === day); b.onclick = () => { day = d; drawWeek(); }; return b; }));
  if (nextOnes.length) $('days').children[show2.indexOf(nextOnes[0])].before(el('span', 'wkgap', '下一週'));
  { const box = $('days'), s = box.querySelector('[aria-pressed=true]').getBoundingClientRect(), r = box.getBoundingClientRect(); box.scrollLeft += s.left + s.width / 2 - r.left - r.width / 2; }
  const shownDay = day === t ? now : ofDay(day);
  $('dayTitle').textContent = day === t ? (now.length === 3 ? '今天的三個詞' : `今天的 ${now.length} 個詞`) : `${md(day)}（${wd(day)}）的三個詞`;
  note('dayNote', day === t ? fillNote() : '');
  $('today').replaceChildren(...shownDay.map((w, i, l) => { const li = el('li'), b = el('button'); if (i < 3) b.append(art('h' + (i + 1))); b.append(el('b', '', w.name), chip(w), ic('right')); b.onclick = () => openWord(w, l); li.append(b); return li; }));
  const file = shownDay.map((w) => w.file).find((f) => f && !can(f)), lack = !!file;
  $('need').hidden = !lack;
  if (lack) $('needText').textContent = `這台裝置還沒有這一週的影片（${file}）。選一次就會存起來，也可以一次選好幾支。`;
}
$('dueBar').onclick = () => startCards('今天的複習', due());
function row(w, i, l) {
  const li = el('li'), b = el('button', 'go');
  b.append(el('b', '', w.name)); if (w.fav) b.append(ic('star', 'favd'));
  if (w.more?.length) b.append(el('span', 'n', `${w.more.length + 1} 個片段`));
  b.append(chip(w), ic('right')); b.onclick = () => openWord(w, l); li.append(b);
  return li;
}
let cat = '';
const cats = () => [...new Set(words.map((w) => w.cat).filter(Boolean))];
function drawList() {
  drawWeek();
  $('total').textContent = `共 ${words.length} 個`;
  if (cat && !cats().includes(cat)) cat = '';
  $('cats').hidden = !cats().length;
  $('cats').replaceChildren(...['', ...cats()].map((c) => { const b = press(el('button', '', c || '全部'), c === cat); b.onclick = () => { cat = c; drawList(); }; return b; }));
  const q = $('q').value.trim().toLowerCase();
  const hit = words.filter((w) => (!cat || w.cat === cat) && (w.name + ' ' + noteOf(w) + ' ' + w.cat).toLowerCase().includes(q));
  $('list').replaceChildren(...hit.map(row));
  $('none').hidden = !!hit.length;
  $('none').textContent = words.length ? '找不到符合的詞彙。' : { wait: '正在讀取你的詞彙…', error: '現在連不上，請確認網路，等一下會自動再試。' }[synced] || '還沒有詞彙。';
}
$('q').oninput = drawList;
$('addOpen').onclick = () => { const f = $('addForm'); f.hidden = !f.hidden; $('addOpen').setAttribute('aria-expanded', !f.hidden); if (!f.hidden) $('newWord').focus(); };
$('addForm').onsubmit = (e) => {
  e.preventDefault();
  const n = $('newWord').value.trim();
  if (!n) return $('newWord').focus();
  $('newWord').value = ''; $('addForm').hidden = true; $('addOpen').setAttribute('aria-expanded', false);
  let w = words.find((x) => x.name === n);
  if (!w) { words.unshift(w = word(n, cat)); save(w); }
  openWord(w);
};

/* ---------- 影片練習 ---------- */
const seek = $('seek');
let ci = 0, si = -1, loops = 0, noted = false;             // ci：正在看第幾個片段；si：正在看第幾步
let cuts = [];                                             // 每一步從哪裡開始（先改在畫面上，跟片段一起儲存）
// 第 i 步在片段裡的範圍；前後的時間都設過才有
function laneOf(i, [a0, b0], c, n) { if (i < 0 || n < 2) return null; const a = i ? c[i - 1] : a0, b = i < n - 1 ? c[i] : b0; return a != null && b != null && b - a > 0.05 ? [a, b] : null; }
const lane = () => laneOf(si, seg, cuts, seqOf(cur).length) || seg;
const C = () => clipsOf(cur)[ci] || cur;
let looping = true, rate = 1, fRate = 1, delArmed = false, dirty = false, seg = [0, 0], span = [0, 1];
const msg = (t, bad) => { $('vMsg').textContent = t; $('vMsg').classList.toggle('bad', !!bad); };
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function state() {
  $('wState').value = stateOf(cur); $('wState').className = 'st s' + stateOf(cur);
  press($('fav'), !!cur.fav); $('fav').setAttribute('aria-label', cur.fav ? '取消收藏' : '收藏');
  const on = cur.level >= MASTER, n = nextWord(), b0 = prevWord();
  for (const b of document.querySelectorAll('.learnb')) { b.classList.toggle('on', on); b.querySelector('span').textContent = on ? '已學會，按一下取消' : '標記為已學會'; b.parentNode.classList.toggle('done', on); }
  for (const b of document.querySelectorAll('.nextw')) { b.hidden = !n; if (n) b.querySelector('span').textContent = `${learning && !trail.includes(n) ? '多學一個' : '下一個'}：${n.name}`; }
  for (const b of document.querySelectorAll('.prevw')) { b.hidden = !b0; if (b0) b.querySelector('span').textContent = `上一個：${b0.name}`; }
  note('nextRev', cur.level ? `下次複習：${whenOf(cur.due)}` : '');
}
function fields() { for (const k of ['note', 'cat', 'name']) $(k).value = cur[k]; for (const k of ['ref', 'link']) $(k).value = C()[k] || ''; for (const k of FIELDS) { const e = $('p-' + k); e.value = (k === 'face' ? cur.parts : partsOf())?.[k] || ''; grow(e); }  for (const b of document.querySelectorAll('[data-pick]')) drawPics(b.dataset.pick); title(); drawCats(); }
const safe = (u) => /^https?:\/\//i.test(u);
function title() {
  $('wTitle').textContent = cur.name; const c = C(); $('wRef').textContent = c.ref; $('wRef').hidden = !c.ref;
  $('open').hidden = !safe(c.link); if (safe(c.link)) $('open').href = c.link;
  $('dict').href = `https://twtsl.ccu.edu.tw/search/manual?keyword=${encodeURIComponent(cur.name.replace(/[（(].*$/, '').trim())}`;
}
const clipName = (c, i) => (c.ref ? c.ref.replace(/聚會手冊/, '手冊') : `片段 ${i + 1}`);
/* 片段搬家：第一個片段存在詞本身，其他的在 more */
const CLIP = ['file', 'dur', 'start', 'end', 'ok', 'ref', 'link'], NONE = { file: '', dur: 0, start: 0, end: 0, ok: true, ref: '', link: '' };
const hasClip = (c) => !!(c.file || c.link || c.ref), only = (c) => Object.fromEntries(CLIP.map((k) => [k, c[k] ?? NONE[k]]));
function takeClip(w, i) {
  if (i) { w.more = w.more.filter((_, n) => n !== i - 1); return; }
  const [first, ...rest] = w.more || []; Object.assign(w, first ? only(first) : NONE, { cuts: first?.cuts || [] }); w.more = rest;
}
function putClip(w, c) {
  const blank = !w.file || (w.file === c.file && !w.ok && !w.start && w.end >= w.dur - 0.5);   // 還沒設定過的整支影片，直接換成設定好的片段
  if (blank) Object.assign(w, only({ ...c, link: c.link || w.link, ref: c.ref || w.ref }), { cuts: [] }); else w.more = [...(w.more || []), { id: uid(), ...only(c) }];
}
function sendClip(keep) {
  const n = $('moveTo').value.trim(); saveSeg();
  if (!n || n === cur.name) { $('moveMsg').textContent = n ? '這就是現在這個詞。' : '請先填要放到哪個詞。'; return $('moveTo').focus(); }
  let w = words.find((x) => x.name === n); if (!w) words.unshift(w = word(n));
  putClip(w, C()); if (!keep) takeClip(cur, ci);
  save(w); save(cur); $('moveTo').value = ''; $('moveClip').hidden = true; ci = 0; drawWord(); msg(`已經把片段${keep ? '複製' : '移'}到「${n}」。`);
}
$('moveGo').onclick = () => sendClip(false); $('copyGo').onclick = () => sendClip(true); $('moveCancel').onclick = () => { $('moveClip').hidden = true; };
function drawClips() {
  const box = $('clips'), l = clipsOf(cur);
  box.replaceChildren(...l.map((c, i) => { const b = press(el('button', '', clipName(c, i)), i === ci); b.onclick = () => { if (i === ci) return; saveSeg(); ci = i; drawWord(); }; return b; }));
  const add = el('button', '', '加片段'); add.prepend(ic('plus')); add.onclick = () => { $('moveClip').hidden = true; $('addClip').hidden = !$('addClip').hidden; }; box.append(add);
  if (hasClip(C())) { const mv = el('button', '', '移到別的詞'); mv.prepend(ic('swap')); mv.onclick = () => { $('addClip').hidden = true; $('moveMsg').textContent = ''; $('moveClip').hidden = !$('moveClip').hidden; if (!$('moveClip').hidden) $('moveTo').focus(); }; box.append(mv); }
}
let weeks = [];                                             // 上一期到下一期的每一週，問到以後記著
function pickList(sel, skip) {
  const group = (label, l) => { const o = document.createElement('optgroup'); o.label = label; o.append(...l.map((x) => new Option(x.name, x.id))); return l.length ? [o] : []; };
  sel.replaceChildren(new Option(weeks.length ? '請選擇' : '正在讀取…', ''), ...group('聚會手冊', weeks.filter((x) => x.id !== skip)), ...group('自己的影片', videos.filter((v) => !jwVideo.is(v.id) && v.id !== skip)));
}
function drawPick() { const f = C().file; pickList($('reuse'), f); pickList($('clipFrom')); pickList($('wkNew')); }
const loadWeeks = () => jwVideo.weeks().then((l) => { weeks = l; if (view === 'word' && cur && !$('reuse').matches(':focus') && !$('clipFrom').matches(':focus') && !$('wkNew').matches(':focus')) drawPick(); if (view === 'whole') drawFilm(); });
function drawWord() {
  const w = C(), has = !!urlOf(w);
  loops = 0; noted = false;
  fields(); state(); msg(''); drawClips(); drawRel();
  $('addClip').hidden = $('moveClip').hidden = true; titleOpen(false); $('nameMsg').textContent = '';
  delArmed = ''; $('del').textContent = '刪除這個詞'; $('delClip').textContent = '刪除這個片段'; $('delClip').hidden = !hasClip(w);
  $('player').hidden = $('segCard').hidden = !has; $('noVideo').hidden = has;
  $('noText').textContent = w.file ? `這台裝置還沒有這支影片（${w.file}）。` : '這個詞還沒有影片。';
  drawPick();
  splitting = false; $('stMsg').textContent = ''; loadSeg(); drawCuts(); drawSteps();
  if (has) clip(video, w, false, cur); else stop(video);
  video.pause(); video.onpause();
}
// 換成聚會手冊的影片，來源也跟著寫好；原本是聚會手冊、換成自己的影片，就把舊的來源拿掉
const srcName = (id, old = '') => jwVideo.name(id) || (/聚會手冊/.test(old) ? '' : old);
function useVideo(id) { dirty = false; Object.assign(C(), { file: id, dur: 0, start: 0, end: 0, ok: false, cuts: [], ref: srcName(id, C().ref), link: linkOf(id) }); save(cur); drawWord(); }
const linkOf = (id) => words.flatMap(clipsOf).find((c) => c.file === id)?.link || '';     // 同一支影片已經有網頁連結就沿用
$('file').onchange = async (e) => {
  const f = e.target.files[0], w = cur, c = C();
  e.target.value = '';
  if (!f) return;
  msg('正在存到這台裝置…');
  // 選的就是這個片段原本指定的影片：保留練習片段
  const same = c.file && (keyOf(f.name) === c.file || (c.dur && Math.abs((await lengthOf(f)) - c.dur) <= 1.5));
  const how = await addVideo(f, same ? c.file : keyOf(f.name));
  if (how === 'bad') return msg(WHY.bad, true);
  if (!same) { dirty = false; Object.assign(c, { file: keyOf(f.name), dur: 0, start: 0, end: 0, ok: false, cuts: [] }); save(w); }
  if (cur !== w || view !== 'word') return;
  drawWord();
  if (how !== 'ok') msg(WHY[how], true);
};
$('reuse').onchange = $('wkNew').onchange = (e) => { if (e.target.value) useVideo(e.target.value); };

/* 同一個詞的其他片段 */
function newClip(w, id) {
  w.more = [...(w.more || []), { id: uid(), file: id, dur: 0, start: 0, end: 0, ok: false, ref: srcName(id), link: linkOf(id) }];
  save(w);
  if (cur !== w || view !== 'word') return;
  saveSeg(); ci = w.more.length; drawWord();
}
$('clipFrom').onchange = (e) => { if (e.target.value) newClip(cur, e.target.value); };
$('clipCancel').onclick = () => { $('addClip').hidden = true; };
$('clipFile').onchange = async (e) => {
  const f = e.target.files[0], w = cur;
  e.target.value = '';
  if (!f) return;
  msg('正在存到這台裝置…');
  const how = await addVideo(f, keyOf(f.name));
  if (how === 'bad') return msg(WHY.bad, true);
  newClip(w, keyOf(f.name));
  if (how !== 'ok' && cur === w) msg(WHY[how], true);
};

/* 筆記：五個要素分開記，前四個分右手和左手（左手的欄位名稱加 L），另外留一欄自由寫 */
const PARTS = { shape: '手形', place: '位置', move: '動作', palm: '手掌方向', face: '表情和身體' };
const FIELDS = Object.keys(PARTS).flatMap((k) => (k === 'face' ? [k] : [k, k + 'L']));
const linesOf = (p) => Object.entries(PARTS).map(([k, n]) => { const r = p?.[k]?.trim() || '', l = p?.[k + 'L']?.trim() || ''; return r || l ? `${n}：${l ? [r && '右手 ' + r, '左手 ' + l].filter(Boolean).join('；') : r}` : ''; }).filter(Boolean);
const noteOf = (w) => [...linesOf(w.parts), ...seqOf(w).map((x, i) => [`${i + 1} ${x.n}`, ...linesOf(x.p)].join('　')), w.note?.trim()].filter(Boolean).join('\n');
/* 拆解：一個詞由幾個手語組成時，seq 記每一步 {n 名稱, p 這一步的手形、位置、動作、手掌方向}；
   片段的 cuts 記第 2 步起各從第幾秒開始；si 是正在看第幾步，-1 是整個詞。原本整個詞的筆記不會動 */
const seqOf = (w) => w.seq || [];
const filled = (p) => FIELDS.some((k) => k !== 'face' && p?.[k]?.trim());
const partsOf = () => (si < 0 ? cur.parts : seqOf(cur)[si]?.p) || {};
function setPart(k, v) {
  if (si < 0 || k === 'face') cur.parts = { ...cur.parts, [k]: v };
  else cur.seq = cur.seq.map((x, i) => (i === si ? { ...x, p: { ...x.p, [k]: v } } : x));
  save(cur);
}
const grow = (e) => { e.style.height = 'auto'; e.style.height = e.scrollHeight + 2 + 'px'; };
for (const k of FIELDS) $('p-' + k).oninput = (e) => { setPart(k, e.target.value); grow(e.target); if (/^(shape|place)/.test(k)) drawPics(k); };
/* 手形、位置用圖選：存的還是文字，所以搜尋、同步、左右對調都照舊。
   自己寫的字會留在前面；選兩個以上，就是「從前一個變成後一個」 */
const kindOf = (k) => k.replace('L', '');
function picked(k, p = partsOf()) {
  const all = (p?.[k] || '').split(/\s*(?:→|，|\n)\s*/).filter(Boolean), known = all.filter((n) => SIGNS.find(kindOf(k), n));
  return { known, own: all.filter((n) => !known.includes(n)).join('，') };
}
/* 練習卡的答案：把選好的手形、位置用圖排出來；拆解過的詞，一步一格 */
function answerOf(p) {
  p ||= {}; const box = [], rest = { ...p };
  for (const kind of ['shape', 'place']) for (const k of [kind + 'L', kind]) {
    const { known, own } = picked(k, p); if (!known.length) continue;
    rest[k] = own;                                                              // 圖已經說完的，就不用再寫一次字
    const f = el('div', 'ans' + (k === 'shapeL' ? ' mir' : '')), r = el('div', 'ansrow');
    known.forEach((n, i) => { const x = el('span', 'pic1'), g = el('div', 'anspic'); x.innerHTML = SIGNS.find(kind, n)(); g.append(x, el('span', '', n)); if (i) r.append(el('span', 'to', '→')); r.append(g); });
    f.append(el('b', '', `${k.endsWith('L') ? '左手' : '右手'}${PARTS[kind]}`), r); box.push(f);
  }
  return { box, rest };
}
let bit = null;                                // 練習卡只看其中一步時的範圍
function drawAnswer(w) {
  const l = seqOf(w), whole = answerOf(w.parts), has = l.some((x) => filled(x.p));
  bit = null;
  $('rSigns').className = l.length ? 'steplist' : 'signs';
  $('rSigns').replaceChildren(...(l.length ? l.map((x, i) => {
    const { box, rest } = answerOf(x.p), d = el('div', 'stepans'), g = el('div', 'signs'), b = press(el('button', 'stepn'), false), t = linesOf(rest).join('\n');
    b.append(el('i', '', i + 1), x.n); b.dataset.i = i; b.onclick = () => bitOn(i); g.append(...box);
    d.append(b, ...(box.length ? [g] : []), ...(t ? [el('p', '', t)] : [])); return d;
  }) : whole.box));
  $('rSigns').hidden = !$('rSigns').children.length; bitOn(-1);
  // 每一步都記了手形，就不用再把整個詞的重複一次；表情和其他筆記還是要看
  return [...linesOf(has ? { face: w.parts?.face } : l.length ? w.parts : whole.rest), w.note?.trim()].filter(Boolean).join('\n');
}
// 點答案裡的某一步，影片就只播那一步；再點一次，回到整個詞
function bitOn(i) {
  const l = [...$('rSigns').querySelectorAll('.stepn')], r = (n) => (shown ? laneOf(n, [shown.start, shown.end], shown.cuts || [], l.length) : null), same = l[i]?.getAttribute('aria-pressed') === 'true';
  bit = same ? null : r(i);
  l.forEach((b, n) => { b.disabled = !r(n); press(b, n === i && !!bit); });
  if (i >= 0 && shown) { const v = $('rVideo'); uncycle(v); v.currentTime = bit ? bit[0] : shown.start; v.play().catch(() => {}); }
}
function drawPics(k) {
  const b = document.querySelector(`[data-pick="${k}"]`), { known } = picked(k), n = PARTS[kindOf(k)];
  b.classList.toggle('none', !known.length); b.classList.toggle('mir', k === 'shapeL');
  b.replaceChildren(...(known.length ? known.flatMap((x, i) => { const s = el('span', 'pic1'); s.innerHTML = SIGNS.find(kindOf(k), x)(); return i ? [el('span', 'to', '→'), s] : [s]; }) : [ic('plus'), `選${n}`]));
}
let pk = '';
function drawPicker() {
  const { known } = picked(pk);
  for (const b of $('pkList').querySelectorAll('button')) { const i = known.indexOf(b.dataset.n); press(b, i >= 0); b.querySelector('i').textContent = i >= 0 && known.length > 1 ? i + 1 : ''; }
  $('pkClear').disabled = !known.length;
  $('pkHint').textContent = known.length ? `已選：${known.join(' → ')}` : '點一下選，再點一下取消。如果中途會改變，就照順序多選幾個。';
}
function setPicked(l) {
  const v = [picked(pk).own, l.join(' → ')].filter(Boolean).join('，').slice(0, 300), e = $('p-' + pk);
  setPart(pk, v); e.value = v; drawPics(pk); drawPicker(); grow(e);
}
for (const o of document.querySelectorAll('[data-pick]')) o.onclick = () => {
  pk = o.dataset.pick; const kind = kindOf(pk);
  $('pkTitle').textContent = `${si >= 0 ? `「${cur.seq[si].n}」` : ''}${pk.endsWith('L') ? '左手' : '右手'}的${PARTS[kind]}`;
  $('pkSrc').href = `https://twtsl.ccu.edu.tw/${kind === 'shape' ? 'handshapes' : 'locations'}`;
  $('pkList').classList.toggle('mir', pk === 'shapeL');
  $('pkList').replaceChildren(...SIGNS[kind].flatMap(([g, l]) => {
    const d = el('div', 'pkgrid'); d.append(...l.map(([n, f]) => { const b = el('button'), s = el('span', 'pic1'); s.innerHTML = f(); b.dataset.n = n; b.append(s, el('span', '', n), el('i')); b.onclick = () => { const { known } = picked(pk); setPicked(known.includes(n) ? known.filter((x) => x !== n) : [...known, n]); }; return b; }));
    return [el('h3', '', g), d];
  }));
  drawPicker(); $('picker').showModal(); $('picker').scrollTop = 0;
};
$('pkOk').onclick = () => $('picker').close(); $('pkClear').onclick = () => setPicked([]);
$('picker').onclick = (e) => { if (e.target === $('picker')) $('picker').close(); };

$('swapLR').onclick = () => {
  const p = { ...partsOf() };
  for (const k of Object.keys(PARTS)) if (k !== 'face') [p[k], p[k + 'L']] = [p[k + 'L'] || '', p[k] || ''];
  if (si < 0) cur.parts = p; else cur.seq = cur.seq.map((x, i) => (i === si ? { ...x, p } : x));
  save(cur); fields();
};

/* ---------- 拆解 ---------- */
const GAP = /[\s、，,；;。．・＋+→＞>/／]+/;
// 筆記第一行如果寫成「時間、一樣」，就先幫忙填好
function asSteps(w) {
  let t = (w.note || '').trim().split('\n')[0]; const rest = t.slice(w.name.length);
  if (t.startsWith(w.name) && /^\s*[：:]/.test(rest)) t = rest.replace(/^\s*[：:]/, '');
  const l = t.split(GAP).filter(Boolean);
  return l.length > 1 && l.length < 6 && l.every((x) => x.length < 7) ? l.join('、') : '';
}
// 這一步在別的地方記過：先看詞典裡單獨的那個詞，再看其他組合
function known(n) {
  const w = words.find((x) => x !== cur && x.name === n && !seqOf(x).length && filled(x.parts));
  if (w) { const { face, ...p } = w.parts; return { p, from: n }; }
  for (const x of words) if (x !== cur) for (const y of seqOf(x)) if (y.n === n && filled(y.p)) return { p: y.p, from: x.name };
  return null;
}
const stepBtns = (run) => [-1, ...seqOf(cur).keys()].flatMap((i) => {
  const b = press(el('button', '', ''), si === i); if (i >= 0) b.append(el('i', '', i + 1)); b.append(i < 0 ? '整個詞' : cur.seq[i].n); b.onclick = () => pickStep(i, run);
  return i > 0 ? [ic('right', 'to'), b] : [b];
});
let splitting = false;
function drawSteps() {
  const l = seqOf(cur), n = l.length; if (si >= n) si = -1;
  const x = l[si], only = si < 0 && n > 0 && !filled(cur.parts);
  $('stepsV').hidden = !(urlOf(C()) && l.some((_, i) => laneOf(i, seg, cuts, n))); if (!$('stepsV').hidden) $('stepsV').replaceChildren(...stepBtns(true));
  $('stepsN').hidden = !n;
  if (n) { const add = el('button', '', '加一步'); add.prepend(ic('plus')); add.onclick = () => split(true); $('stepsN').replaceChildren(...stepBtns(false), add); }
  $('splitOpen').hidden = $('splitTip').hidden = n > 0 || splitting; $('splitOpen').setAttribute('aria-expanded', splitting); $('splitForm').hidden = !splitting; $('splitBox').hidden = n > 0 && !splitting;
  $('stepBox').hidden = !x; $('nf').classList.toggle('step', !!x); $('nf').classList.toggle('only', only); $('swapLR').hidden = only; $('noteT').textContent = x ? '其他筆記（整個詞）' : '其他筆記';
  if (!x) return;
  $('stName').value = x.n; $('stL').disabled = !si; $('stR').disabled = si === n - 1; $('stDel').textContent = '刪除這一步'; delete $('stDel').dataset.sure;
  const row = (t, ...b) => { const g = el('div', 'rg'); g.append(el('span', 'cap', t), ...b); return g; }, go = (w) => { const b = el('button', '', w.name); b.onclick = () => openWord(w); return b; };
  const others = words.filter((w) => w !== cur && seqOf(w).some((y) => y.n === x.n)), own = words.find((w) => w.name === x.n), k = !filled(x.p) && known(x.n), out = [];
  if (k) { const b = el('button', '', `帶入「${k.from}」記過的`); b.prepend(ic('plus')); b.onclick = () => { cur.seq = cur.seq.map((y, i) => (i === si ? { ...y, p: { ...k.p } } : y)); save(cur); fields(); drawSteps(); }; out.push(row('之前記過', b)); }
  if (others.length) out.push(row('也用在', ...others.map(go)));
  if (own && own !== cur) out.push(row('單獨的詞', go(own)));
  if (!own) { const b = el('button', '', `把「${x.n}」加到詞典`); b.prepend(ic('plus')); b.onclick = () => { const w = word(x.n); w.parts = { ...x.p }; words.unshift(w); save(w); openWord(w); }; out.push(row('單獨的詞', b)); }
  $('stUse').replaceChildren(...out);
}
function pickStep(i, run) {
  si = i; loops = 0; splitting = false; drawSteps(); fields();
  const r = laneOf(i, seg, cuts, seqOf(cur).length);
  if (!urlOf(C()) || !video.readyState || (i >= 0 && !r)) return run && msg('這一步還沒設定從哪裡開始，先播整個詞。到「設定練習片段」就能設定。');
  const go = run || !video.paused || turn.has(video);
  msg(''); uncycle(video); looping = true; press($('loop'), true); video.currentTime = lane()[0];
  if (go) video.play().catch(() => {}); else playIcon();
}
function split(on) {
  splitting = on; drawSteps(); if (!on) return;
  const n = seqOf(cur).length;
  $('splitT').textContent = n ? '接在後面，再加哪一步？' : `「${cur.name}」是由哪幾個手語組成的？`; $('splitGo').textContent = n ? '加入' : '拆開';
  $('splitIn').value = n ? '' : asSteps(cur); $('splitIn').focus();
}
$('splitOpen').onclick = () => split(true); $('splitNo').onclick = () => split(false);
$('splitForm').onsubmit = (e) => {
  e.preventDefault();
  const at0 = seqOf(cur).length, l = $('splitIn').value.split(GAP).filter(Boolean).slice(0, 8 - at0).map((n) => n.slice(0, 12)), from = [];
  if (l.length + at0 < 2) { $('splitT').textContent = at0 ? '請先寫下這一步的名稱' : '至少要兩步，中間用頓號或空格分開'; return $('splitIn').focus(); }
  cur.seq = [...seqOf(cur), ...l.map((n) => { const k = known(n); if (k) from.push(n); return { n, p: { ...k?.p } }; })];
  save(cur); splitting = false; si = at0; drawCuts(); drawSteps(); fields();
  $('stMsg').textContent = from.length ? `「${from.join('」「')}」之前記過，手形和位置已經帶進來，不一樣的話可以直接改。` : '';
};
$('stName').onchange = () => { const n = $('stName').value.trim(); if (!n) return drawSteps(); cur.seq = cur.seq.map((x, i) => (i === si ? { ...x, n } : x)); save(cur); drawCuts(); drawSteps(); };
const shift = (d) => { const l = [...cur.seq], [x] = l.splice(si, 1); l.splice(si + d, 0, x); cur.seq = l; si += d; save(cur); drawCuts(); drawSteps(); fields(); };
$('stL').onclick = () => shift(-1); $('stR').onclick = () => shift(1);
$('stDel').onclick = () => {
  if (!$('stDel').dataset.sure) { $('stDel').dataset.sure = 1; $('stDel').textContent = '再按一次就刪除'; return; }
  saveSeg(); const i = si, less = (c) => (c || []).filter((_, n) => n !== Math.max(0, i - 1));
  cur.seq = cur.seq.filter((_, n) => n !== i); cur.cuts = less(cur.cuts); if (cur.more?.length) cur.more = cur.more.map((c) => ({ ...c, cuts: less(c.cuts) }));
  si = -1; save(cur); loadSeg(); drawCuts(); drawSteps(); fields();
};

/* 相關的詞：不同比法、手語相似、近義詞是「一整組」，點進哪一個都看得到其他全部；相反詞只連直接的兩個 */
const REL = { var: '不同比法', like: '手語相似', syn: '近義詞', ant: '相反詞' };
const pairs = (t) => words.flatMap((x) => (x.rel || []).filter((r) => r.t === t).map((r) => [x.name, r.n]));
function group(name, t) {
  const l = pairs(t), seen = new Set([name]);
  for (const n of seen) for (const [p, q] of l) { if (p === n) seen.add(q); if (q === n) seen.add(p); }
  seen.delete(name);
  return [...seen];
}
const oneHop = (name, t) => [...new Set(pairs(t).flatMap(([p, q]) => (p === name ? [q] : q === name ? [p] : [])))];
const relOf = (w) => Object.keys(REL).flatMap((t) => (t === 'ant' ? oneHop(w.name, t) : group(w.name, t)).map((n) => ({ t, n })));
// 把一個詞移出這一組，其他的詞仍然連在一起
function unlink(w, t, n) {
  const rest = t === 'ant' ? [] : group(w.name, t).filter((x) => x !== n);
  for (const x of words) {
    const keep = (x.rel || []).filter((r) => !(r.t === t && ((x.name === n && (t !== 'ant' || r.n === w.name)) || (r.n === n && (t !== 'ant' || x === w)))));
    if (keep.length !== (x.rel || []).length) { x.rel = keep; save(x); }
  }
  const now = t === 'ant' ? [] : group(w.name, t), lost = rest.filter((x) => !now.includes(x));
  if (lost.length) { w.rel = [...(w.rel || []), ...lost.map((x) => ({ t, n: x }))]; save(w); }
}
// 刪掉一個詞時，其他詞裡的標籤也拿掉；原本透過它連在一起的詞，改成直接相連
function forget(name) {
  const teams = ['var', 'like', 'syn'].map((t) => [t, group(name, t).filter((n) => words.some((x) => x.name === n))]);
  for (const x of words) if (x.name !== name && x.rel?.some((r) => r.n === name)) { x.rel = x.rel.filter((r) => r.n !== name); save(x); }
  for (const x of words) if (x.name === name) x.rel = [];
  for (const [t, l] of teams) {
    if (l.length < 2) continue;
    const w = words.find((x) => x.name === l[0]), now = group(l[0], t), lost = l.slice(1).filter((n) => !now.includes(n));
    if (lost.length) { w.rel = [...(w.rel || []), ...lost.map((n) => ({ t, n }))]; save(w); }
  }
}
function drawRel() {
  const l = relOf(cur);
  $('rel').replaceChildren(...Object.keys(REL).filter((t) => l.some((r) => r.t === t)).map((t) => {
    const g = el('div', 'rg'); g.append(el('span', 'cap', REL[t]));
    for (const r of l.filter((x) => x.t === t)) {
      const has = words.find((w) => w.name === r.n), s = el('span', 'rc'), b = el('button', '', r.n), x = el('button', 'rx');
      if (!has) { b.prepend(ic('plus')); b.setAttribute('aria-label', `把「${r.n}」加到詞典`); }
      b.type = x.type = 'button';
      b.onclick = () => { let w = has; if (!w) { words.unshift(w = word(r.n)); save(w); } openWord(w); };
      x.append(ic('x')); x.setAttribute('aria-label', `移除「${r.n}」`);
      x.onclick = () => { unlink(cur, t, r.n); drawRel(); };
      s.append(b, x); g.append(s);
    }
    return g;
  }));
  const inside = words.filter((w) => w !== cur && seqOf(w).some((x) => x.n === cur.name));
  if (inside.length) { const g = el('div', 'rg'); g.append(el('span', 'cap', '用在組合'), ...inside.map((w) => { const b = el('button', '', w.name); b.onclick = () => openWord(w); return b; })); $('rel').append(g); }
  $('wordList').replaceChildren(...words.filter((w) => w !== cur).map((w) => { const o = el('option'); o.value = w.name; return o; }));
}
const RELHINT = { var: '同一個詞，意思或對象不同，比法也不同，例如「忠貞」。', like: '意思不同，但手勢看起來很像，容易搞混。', syn: '意思接近，手勢不一定像，例如家人和親戚。', ant: '意思相反。' };
($('relT').onchange = () => { $('relHint').textContent = RELHINT[$('relT').value]; })();
$('relForm').onsubmit = (e) => {
  e.preventDefault();
  const n = $('relN').value.trim(), t = $('relT').value;
  if (!n || n === cur.name) return $('relN').focus();
  if (!relOf(cur).some((r) => r.t === t && r.n === n)) { cur.rel = [...(cur.rel || []), { t, n }]; save(cur); }
  $('relN').value = ''; drawRel();
};

/* 分類：點一下選，再點一下取消 */
const PRE = ['聖經', '品格', '聚會', '傳道', '家庭', '生活'];
function drawCats() {
  $('catPick').replaceChildren(...[...new Set([...PRE, ...cats()])].map((c) => { const b = press(el('button', '', c), cur.cat === c); b.onclick = () => { cur.cat = cur.cat === c ? '' : c; $('cat').value = cur.cat; save(cur); drawCats(); }; return b; }));
}
for (const v of players) v.onerror = () => { if (v.getAttribute('src')) again(v); };
// 從別的 App 切回來時，影片可能已經被系統收掉
document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const v of players) if (job.has(v) && (v.error || !v.readyState)) { job.get(v).tries = 0; again(v); } });

const play = () => { const [a, b] = lane(); if (looping && (video.currentTime >= b - 0.02 || video.currentTime < a - 0.3)) video.currentTime = a; video.play().catch(() => {}); };
$('play').onclick = () => { if (uncycle(video)) return playIcon(); video.paused ? play() : video.pause(); };        // 重播前的停頓也算正在播，按一下就是暫停
video.onclick = $('play').onclick;
const playIcon = video.onplay = video.onpause = () => { const on = !video.paused || turn.has(video); setIc($('play'), on ? 'pause' : 'play'); $('play').setAttribute('aria-label', on ? '暫停' : '播放'); };
const freeze = () => { uncycle(video); video.pause(); playIcon(); };
const free = () => { if (looping) { looping = false; press($('loop'), false); } };          // 離開片段去看別處，就先停止循環
const jump = (t) => { const go = uncycle(video), [a, b] = lane(); t = Math.max(0, Math.min(video.duration || 0, t)); if (t < a - 0.3 || t > b) free(); video.currentTime = t; if (go) video.play().catch(() => {}); };
$('rew').onclick = () => jump(video.currentTime - 1);
$('fwd').onclick = () => jump(video.currentTime + 1);
seek.oninput = () => jump(+seek.value);
$('mute').onclick = () => { video.muted = !video.muted; setIc($('mute'), video.muted ? 'mute' : 'vol'); $('mute').setAttribute('aria-label', video.muted ? '開啟聲音' : '關閉聲音'); };
$('full').onclick = () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  const s = $('screen');
  if (s.requestFullscreen) s.requestFullscreen().catch(() => video.webkitEnterFullscreen?.()); else video.webkitEnterFullscreen?.();
};
$('loop').onclick = () => { looping = !looping; press($('loop'), looping); if (uncycle(video)) playIcon(); if (looping) { video.currentTime = lane()[0]; video.play().catch(() => {}); } };
/* 速度：影片練習和練習卡共用同一個設定，記在這台裝置 */
const SLOWER = { 1: 0.75, 0.75: 0.5, 0.5: 1 };
function setRate(r) {
  rate = r; for (const v of [video, $('rVideo')]) v.defaultPlaybackRate = v.playbackRate = r;
  for (const b of ['speed', 'rSpeed']) { $(b).querySelector('span').textContent = `速度 ${r} 倍`; press($(b), r !== 1); }
  try { localStorage.setItem(KEY + '.rate', JSON.stringify(r)); } catch { /* 記不住也沒關係 */ }
}
$('speed').onclick = $('rSpeed').onclick = () => setRate(SLOWER[rate]);
{ const r = read(KEY + '.rate', 1); setRate(SLOWER[r] ? r : 1); }
/* 鏡像：影片練習和練習卡共用同一個設定，記在這台裝置 */
let mirror = read(KEY + '.flip', false) === true;
function setMirror(on) {
  mirror = on; for (const v of players) v.classList.toggle('flip', on); for (const b of ['flip', 'rFlip', 'fFlip']) press($(b), on);
  try { localStorage.setItem(KEY + '.flip', JSON.stringify(on)); } catch { /* 記不住也沒關係 */ }
}
$('flip').onclick = $('rFlip').onclick = $('fFlip').onclick = () => setMirror(!mirror);
setMirror(mirror);
video.onended = () => { if (looping) { if (lane() === seg) lap(); cycle(video, () => lane()[0]); } };
/* 片段循環看完兩遍，就算今天練過；新詞會變成「學習中」 */
function lap() {
  if (++loops < 2 || noted) return;
  noted = true;
  if (!cur.level && cur.day > iso() && !todays().includes(cur)) return msg(`這是 ${md(cur.day)} 的詞，先看不會算進紀錄。想提早學，可以把上面的狀態改成「學習中」。`);
  if (!cur.level) { passed(cur); save(cur); state(); }
  const had = nOf(iso()); logDay(cur); msg(nOf(iso()) > had ? `已記下今天練過這個詞。${gift()}` : '已記下今天練過這個詞。');
}
const gift = () => (nOf(iso()) === 3 ? '得到一片小魚餅乾和一個罐罐！' : '得到一片小魚餅乾！');
function watch() {
  if (view === 'word') {
    const [a, b] = lane();
    if (!video.paused && looping && b > a) {
      if (video.currentTime >= b) { if (lane() === seg) lap(); cycle(video, () => lane()[0]); } else if (video.currentTime < a - 0.3) video.currentTime = a;      // 只看其中一步，不算看完一遍
    }
    if (video.duration) { seek.value = video.currentTime; const t = `${clock(video.currentTime)} / ${clock(video.duration)}`; if ($('time').textContent !== t) $('time').textContent = t; }
  } else if (view === 'card') {
    const v = $('rVideo'), w = shown;
    if (w && !v.paused && w.end > w.start) { const [a, b] = bit || [w.start, w.end]; if (v.currentTime >= b) cycle(v, () => (bit ? bit[0] : w.start)); else if (v.currentTime < a - 0.3) v.currentTime = a; }
  } else if (view === 'whole') filmTick();
  requestAnimationFrame(watch);
}

/* 練習片段：先改在畫面上，按儲存（或離開這一頁）才寫回去 */
function loadSeg() {
  const c = C();
  seg = [c.start, c.end]; cuts = [...(c.cuts || [])];
  const max = job.get(video)?.w === c && video.readyState ? video.duration : c.dur || c.end || 1;
  span = [Math.max(0, seg[0] - 2), Math.min(max, seg[1] + 2)];
  drawSeg();
}
function drawSeg() {
  const c = C(), max = (job.get(video)?.w === c && video.readyState && video.duration) || c.dur || 1, r = 1 / Math.max(0.1, span[1] - span[0]);
  $('tStart').textContent = seg[0].toFixed(1); $('tEnd').textContent = seg[1].toFixed(1);
  for (const [k, i] of [['rStart', 0], ['rEnd', 1]]) { $(k).min = span[0]; $(k).max = span[1]; $(k).value = seg[i]; }
  $('dualFill').style.left = (seg[0] - span[0]) * r * 100 + '%'; $('dualFill').style.width = (seg[1] - seg[0]) * r * 100 + '%';
  $('segMark').style.left = (seg[0] / max) * 100 + '%'; $('segMark').style.width = ((seg[1] - seg[0]) / max) * 100 + '%';
  $('segHint').textContent = c.ok ? '' : '目前是整段。請先生指出是哪個手勢，再縮短到那個詞。'; $('segHint').hidden = c.ok;
  sayCuts(); $('saveSeg').classList.toggle('dirty', dirty); $('saveSeg').disabled = !dirty; $('saveSeg').textContent = dirty ? '儲存練習片段' : '練習片段已儲存';
}
function setTime(i, t, wide = true) {
  const max = video.duration || C().dur;
  t = Math.max(0, Math.min(max, Math.round(t * 10) / 10));
  if (i === 0) t = Math.min(t, Math.round((seg[1] - 0.2) * 10) / 10); else t = Math.max(t, Math.round((seg[0] + 0.2) * 10) / 10);
  seg[i] = Math.max(0, t); dirty = true; msg('');
  if (wide) span = [Math.min(span[0], Math.max(0, seg[0] - 1)), Math.max(span[1], Math.min(max, seg[1] + 1))];
  drawSeg();
}
/* 每一步從哪裡開始：第 1 步就是片段開頭，所以從第 2 步開始設 */
const CUTTIP = $('cutTip').textContent;
function drawCuts() {
  const l = seqOf(cur).slice(1); $('cutBox').hidden = !l.length; $('cutTip').textContent = CUTTIP;
  $('cuts').replaceChildren(...l.map((x, i) => {
    const d = el('div'), p = el('p'), r = el('div', 'row'), b = (t, icon, fn) => { const e = el('button', '', icon ? '' : t); if (icon) { e.append(ic(icon)); e.setAttribute('aria-label', t); } e.type = 'button'; e.onclick = fn; return e; };
    p.append(el('span', '', `${i + 2} ${x.n}　`), el('b'));
    r.append(b(`「${x.n}」提早 0.1 秒`, 'minus', () => setCut(i, cuts[i] - 0.1, true)), b('設為目前', '', () => setCut(i, video.currentTime)), b(`「${x.n}」延後 0.1 秒`, 'plus', () => setCut(i, cuts[i] + 0.1, true)));
    d.append(p, r); return d;
  }));
  sayCuts();
}
function sayCuts() { [...$('cuts').children].forEach((d, i) => { const t = cuts[i], [m, , a] = d.querySelectorAll('button'); d.querySelector('b').textContent = t == null ? '還沒設定' : `${t.toFixed(1)} 秒`; d.querySelector('b').className = t == null ? 'none' : ''; m.disabled = a.disabled = t == null; }); }
function setCut(i, t, near) {
  t = Math.round(t * 10) / 10;
  const a = cuts.slice(0, i).filter((x) => x != null).at(-1) ?? seg[0], b = cuts.slice(i + 1).find((x) => x != null) ?? seg[1], good = t > a + 0.04 && t < b - 0.04;
  $('cutTip').textContent = good ? CUTTIP : near ? '已經碰到前一步或後一步了。' : '目前的畫面不在這一步的範圍裡。先播到換下一步的地方，再按一次。';
  if (!good) return;
  cuts = Array.from({ length: Math.max(cuts.length, i + 1) }, (_, n) => (n === i ? t : cuts[n] ?? null)); dirty = true; drawSeg(); drawSteps();
  if (near) { freeze(); video.currentTime = t; }
}
for (const b of document.querySelectorAll('[data-now]')) b.onclick = () => {
  const i = b.dataset.now === 'start' ? 0 : 1, t = video.currentTime;
  // 目前位置在另一端之外：整段一起移過去
  if (i === 0 && t >= seg[1] - 0.2) seg[1] = Math.min(video.duration, Math.round((t + 1) * 10) / 10);
  if (i === 1 && t <= seg[0] + 0.2) seg[0] = Math.max(0, Math.round((t - 1) * 10) / 10);
  setTime(i, t);
};
for (const b of document.querySelectorAll('[data-n]')) b.onclick = () => { const [k, d] = b.dataset.n.split(','), i = k === 'start' ? 0 : 1; setTime(i, seg[i] + +d); freeze(); video.currentTime = seg[i]; };
for (const [k, i] of [['rStart', 0], ['rEnd', 1]]) $(k).oninput = () => { freeze(); setTime(i, +$(k).value, false); video.currentTime = seg[i]; };
function saveSeg() {
  if (!dirty || !cur) return;
  const c = C();
  cuts = cuts.map((t) => (t > seg[0] && t < seg[1] ? t : null));
  dirty = false; [c.start, c.end] = seg; c.ok = true; if (cuts.length || c.cuts) c.cuts = [...cuts]; save(cur); drawSeg(); drawSteps();
}
$('saveSeg').onclick = saveSeg;

/* 改名：成功回傳空字串，不行就回傳原因。別的詞記的關係跟著改 */
function rename(t) {
  if (!t) return '名稱不能空白。';
  if (t === cur.name) return '';
  if (words.some((w) => w !== cur && w.name === t)) return `已經有「${t}」這個詞了，所以沒有改名。意思不同的話，可以加括號分開，例如「${t}（工作）」。`;
  for (const x of words) if (x.rel?.some((r) => r.n === cur.name)) { x.rel = x.rel.map((r) => (r.n === cur.name ? { ...r, n: t } : r)); save(x); }
  cur.name = t; save(cur); title(); $('name').value = t; drawRel();
  return '';
}
const titleOpen = (on) => {
  $('titleBox').hidden = !on; $('titleBtn').setAttribute('aria-expanded', on); $('titleMsg').textContent = $('senseMsg').textContent = '';
  if (on) { $('titleIn').value = cur.name; $('senseIn').value = `${cur.name.replace(/（[^）]*）$/, '')}（）`; $('titleIn').focus(); }
};
$('titleBtn').onclick = () => titleOpen($('titleBox').hidden); $('titleNo').onclick = () => titleOpen(false);
$('titleForm').onsubmit = (e) => { e.preventDefault(); const bad = rename($('titleIn').value.trim()); if (bad) { $('titleMsg').textContent = bad; $('titleIn').focus(); } else titleOpen(false); };
$('senseIn').onfocus = () => { const v = $('senseIn').value; if (v.endsWith('（）')) setTimeout(() => $('senseIn').setSelectionRange(v.length - 1, v.length - 1)); };   // 游標直接放在括號裡
$('senseForm').onsubmit = (e) => {
  e.preventDefault(); const n = $('senseIn').value.trim(), empty = !n || /（\s*）/.test(n) || n === cur.name;
  if (empty || words.some((w) => w.name === n)) { $('senseMsg').textContent = empty ? '請在括號裡寫出是哪個意思。' : `已經有「${n}」這個詞了。`; return $('senseIn').focus(); }
  const w = word(n, cur.cat); w.rel = [{ t: 'var', n: cur.name }]; words.unshift(w); save(w); openWord(w); msg('新增好了，可以選這個意思的影片，或寫筆記。');
};
for (const k of ['note', 'cat', 'name', 'ref', 'link']) $(k)[k === 'name' ? 'onchange' : 'oninput'] = () => {   // 名稱打完才存，免得打到一半影響別的詞
  const t = k === 'note' ? $(k).value : $(k).value.trim();
  if (k === 'name') { $('nameMsg').textContent = t ? rename(t) : ''; $('name').value = cur.name; return; }
  (k === 'ref' || k === 'link' ? C() : cur)[k] = t; save(cur);
  if (k === 'cat') drawCats(); else if (k !== 'note') title();
  if (k === 'ref') drawClips();
};
$('fav').onclick = () => { cur.fav = !cur.fav; save(cur); state(); };
const learn = () => {
  if (cur.level >= MASTER) { const [l, d, s] = Array.isArray(cur.prev) ? cur.prev : [1, Math.min(cur.due, today() + 1), 1]; Object.assign(cur, { level: l, due: d, step: s ?? (l ? 1 : 0), prev: null }); if (!l) unlogDay(cur); }
  else { cur.prev = [cur.level, cur.due, cur.step || 0]; passed(cur); cur.level = Math.max(MASTER, cur.level); const had = nOf(iso()); logDay(cur); if (nOf(iso()) > had) msg(gift()); }
  save(cur); state();
};
for (const b of document.querySelectorAll('.learnb')) b.onclick = learn;
for (const b of document.querySelectorAll('.nextw')) b.onclick = () => { const n = nextWord(); if (n) openWord(n); };
for (const b of document.querySelectorAll('.prevw')) b.onclick = () => { const w = prevWord(); if (w) openWord(w, null, true); };
$('wState').onchange = () => {
  const s = +$('wState').value, was = stateOf(cur); if (s === was) return;
  if (s === 2) return learn();
  if (s === 1) { Object.assign(cur, { level: 1, step: 1, due: today() + 1, missed: false, prev: null }); if (!was) logDay(cur); }
  else { Object.assign(cur, { level: 0, step: 0, due: 99999, missed: false, prev: null }); unlogDay(cur); }
  save(cur); state();
};
$('del').onclick = () => {
  if (delArmed !== 'word') { delArmed = 'word'; $('del').textContent = '再按一次就刪除'; return; }
  const w = cur; dirty = false; forget(w.name); words = words.filter((x) => x !== w); save(w); show(from);
};

$('delClip').onclick = () => {
  if (delArmed !== 'clip') { delArmed = 'clip'; $('delClip').textContent = '再按一次就刪除'; return; }
  dirty = false; takeClip(cur, ci); ci = 0; save(cur); drawWord();
};

/* ---------- 每日學習 ---------- */
let wk = '';
/* 當天多學的詞：不是排在那天、但那天第一次練的；或是在「多學一個」加進來的 */
const extras = (d) => { const seen = firstSeen(); return words.filter((w) => w.day !== d && (w.extra === d || seen.get(w.id) === d)); };
const task = (w, _, l) => { const li = el('li'), b = el('button'), c = el('span', 'tick' + (finished(w) ? ' on' : '')); c.append(ic('check')); b.append(c, el('b', '', w.name), chip(w), ic('right')); b.onclick = () => openWord(w, l); li.append(b); return li; };
$('moreOpen').onclick = () => { const f = $('moreForm'); f.hidden = !f.hidden; $('moreOpen').setAttribute('aria-expanded', !f.hidden); if (!f.hidden) $('moreWord').focus(); };
$('moreForm').onsubmit = (e) => {
  e.preventDefault();
  const n = $('moreWord').value.trim(); if (!n) return $('moreWord').focus();
  $('moreWord').value = ''; $('moreForm').hidden = true; $('moreOpen').setAttribute('aria-expanded', false);
  let w = words.find((x) => x.name === n); if (!w) words.unshift(w = word(n));
  w.extra = iso(); save(w); openWord(w, []);
};
function drawDaily() {
  const t = iso(), list = todays(), ok = list.filter(finished).length, all = allDays(), old = due(), wf = weekFilm();
  $('meetBar').hidden = !(new Date().getDay() === MEET && wf); $('meetN').textContent = wf ? filmNote(wf) : '';
  $('dueCard').hidden = !old.length; $('dueN').textContent = `${old.length} 個`;
  $('dueNames').textContent = old.slice(0, 12).map((w) => w.name).join('、') + (old.length > 12 ? '……' : '');
  $('dDate').textContent = `${md(t)}　週${wd(t)}`;
  $('dDone').textContent = list.length ? `已完成 ${ok}/${list.length}` : '都學完了';
  note('dNote', list.length ? fillNote() : '後面的詞都學完了。想再學，可以按「多學一個」。');
  $('dBar').style.width = (list.length ? (ok / list.length) * 100 : 0) + '%';
  $('dToday').replaceChildren(...list.map(task));
  const more = extras(t).filter((w) => !list.includes(w));
  $('dMore').replaceChildren(...more.map(task)); $('dMoreN').textContent = more.length ? `${more.length} 個` : '';
  $('moreList').replaceChildren(...words.filter((w) => !w.level && w.day !== t && !more.includes(w)).map((w) => { const o = el('option'); o.value = w.name; return o; }));
  $('dStart').hidden = !list.length && !more.length; $('dStart').textContent = [...list, ...more].every(finished) ? '再練一次' : '開始練習';
  if (!all.length) { $('wkTitle').textContent = '還沒有排詞'; $('wkDays').replaceChildren(); $('wPrev').disabled = $('wNext').disabled = true; return; }
  const firsts = [...new Set(all.map((d) => weekOf(d)[0]))];
  if (!firsts.includes(wk)) wk = weekOf(near(all))[0];
  const i = firsts.indexOf(wk), ds = weekOf(wk);
  $('wkTitle').textContent = `${md(ds[0])}－${md(ds[ds.length - 1])}`;
  $('wPrev').disabled = !i; $('wNext').disabled = i === firsts.length - 1;
  $('wPrev').onclick = () => { wk = firsts[i - 1]; drawDaily(); }; $('wNext').onclick = () => { wk = firsts[i + 1]; drawDaily(); };
  const week = ds.flatMap(ofDay);
  $('wkDays').replaceChildren(...ds.map((d) => {
    const li = el('li', d === t ? 'on' : ''), l = ofDay(d), r = el('div', 'row');
    r.append(...l.map((w) => { const b = el('button', finished(w) ? 'fin' : '', w.name); b.onclick = () => openWord(w, week); return b; }), ...extras(d).map((w) => { const b = el('button', 'plus' + (finished(w) ? ' fin' : ''), w.name); b.prepend(ic('plus')); b.setAttribute('aria-label', `多學的詞：${w.name}`); b.onclick = () => openWord(w); return b; }));
    li.append(el('span', '', d === t ? '今天' : `${md(d)}（${wd(d)}）`), r, el('span', 'cap', `${l.filter(finished).length}/${l.length}`));
    return li;
  }));
}
$('dueGo').onclick = () => startCards('今天的複習', due());
$('dStart').onclick = () => { const l = [...new Set([...todays(), ...extras(iso())])], left = l.filter((w) => !finished(w)); startCards('今天的詞', left.length ? left : l); };

/* ---------- 複習 ---------- */
// 前三個是全部的詞，依學習狀態分；後三個是需要特別練的
const GROUPS = [['尚未學習', (w) => stateOf(w) === 0, '所有的詞都學過了。'], ['學習中', (w) => stateOf(w) === 1, '還沒有學習中的詞彙。'], ['已掌握', (w) => stateOf(w) === 2, '還沒有已掌握的詞彙。按「標記為已學會」就會出現在這裡。'],
  ['待複習', isDue, '目前沒有要複習的詞彙。練過的詞，到了該複習的日子才會出現在這裡。'], ['容易忘記', (w) => w.missed || w.miss >= 2, '還沒有容易忘記的詞彙。按過「還不熟」的詞會出現在這裡。'], ['已收藏', (w) => w.fav, '還沒有收藏。在詞彙頁按星號就會加進來。']];
let grp = 3;
function drawReview() {
  const tab = ([n, f], i) => { const b = press(el('button'), i === grp), k = words.filter(f).length; b.append(...(i < 3 ? [el('span', 'st s' + i, n), el('strong', '', k)] : [`${n} ${k}`])); b.onclick = () => { grp = i; drawReview(); }; return b; }, tabs = GROUPS.map(tab);
  $('rLevels').replaceChildren(...tabs.slice(0, 3)); $('rTabs').replaceChildren(...tabs.slice(3));
  const l = words.filter(GROUPS[grp][1]), t = iso();
  if (!grp) l.sort((x, y) => (x.day >= t ? x.day : '9').localeCompare(y.day >= t ? y.day : '9'));   // 排好日期的在前面
  $('rStart2').hidden = !l.length; $('rStart2').replaceChildren(ic('loop'), `開始${grp === 3 ? '複習' : '練習'}（${l.length} 個）`);
  $('rStart2').onclick = () => startCards(GROUPS[grp][0], l);
  $('rList').hidden = !l.length; $('rList').replaceChildren(...l.map((w) => { const li = el('li'), b = el('button'), m = el('span', 'two'); const s = el('span', 'rowst'); s.append(chip(w)); if (!w.level && w.day >= t) s.append(el('span', 'cap', w.day === t ? '今天要學' : `${md(w.day)} 要學`)); if (w.level) s.append(el('span', 'cap', `${whenOf(w.due)}複習`)); m.append(el('b', '', w.name), s); b.append(art('tap'), m, ic('right')); b.onclick = () => openWord(w, l); li.append(b); return li; }));
  $('rNone').hidden = !!l.length; $('rNone').textContent = grp === 3 && soon() ? `今天沒有要複習的詞。${soon()}` : GROUPS[grp][2];
  { const wf = weekFilm() || films().pop(); $('goFilm').hidden = !wf; $('goFilmN').textContent = wf ? filmNote(wf) : ''; }
}

/* ---------- 練習卡 ---------- */
/* 練完一輪練習卡，或看完一支整支影片，得一個罐罐 */
function roundDone() { const k = iso(), d = (days[k] ||= { w: {} }); if ((d.r || 0) >= ROUNDS) return false; d.r = (d.r || 0) + 1; queueSave('days/' + k, () => days[k]); return true; }
let prize = 0, round = 0, mode = 'sign', queue = [], now = null, deck = [], shown = null;
function startCards(name, list) { $('cTitle').textContent = name; deck = [...list]; deal(); show('card'); }
function deal() {
  queue = deck.filter((w) => words.includes(w) && (mode === 'sign' || avail(w).length));
  for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; }
  round = queue.length;
}
function tally() { $('nLeft').textContent = queue.length; $('nDone').textContent = Math.max(0, round - queue.length); }
function showClip(i) {
  const l = avail(now); shown = l[i]; clip($('rVideo'), shown, true, now);
  $('swap').hidden = l.length < 2; $('swap').textContent = `看另一個片段（${i + 1}/${l.length}）`; $('swap').onclick = () => { showClip((i + 1) % l.length); bitOn(-1); };
}
function next() {
  while (queue.length && !words.includes(queue[0])) queue.shift();
  now = queue[0] || null;
  press($('mSign'), mode === 'sign'); press($('mMean'), mode === 'mean');
  tally(); $('tally').hidden = !now; $('cPic').hidden = mode !== 'sign'; $('ask').textContent = mode === 'sign' ? '請比出這個詞的手語' : '看影片，猜猜看';
  $('card').hidden = !now; $('done').hidden = !!now; $('left').textContent = now ? `還有 ${queue.length} 個` : '';
  stop($('rVideo')); shown = null; $('swap').hidden = true;
  if (!now) {
    const can = deck.some((w) => mode === 'sign' || avail(w).length);
    const n = prize; prize = 0;
    $('doneText').textContent = can ? (n > 0 ? '這一輪練完了！得到一個罐罐，貓咪在首頁等你' : '這一輪練完了！') : '這台裝置還沒有影片，先加入影片才能看手語猜意思。';
    $('prize').hidden = !(can && n > 0);
    $('again').hidden = !can; return;
  }
  $('prompt').textContent = mode === 'sign' ? now.name : '這是什麼意思？';
  $('rPic').hidden = mode === 'sign'; $('rNote').textContent = ''; $('rSigns').hidden = true;
  if (mode === 'mean') showClip(0);
  $('reveal').hidden = false; $('grade').hidden = true;
  $('reveal').replaceChildren(ic('play', 'solid'), mode === 'sign' ? '比完了，看示範' : '看答案');
}
$('reveal').onclick = () => {
  $('cPic').hidden = true; $('ask').textContent = '答案';
  $('prompt').textContent = now.name; $('rNote').textContent = drawAnswer(now) || (!$('rSigns').hidden || avail(now).length ? '' : '這台裝置還沒有這支影片。');
  if (mode === 'sign' && avail(now).length) { $('rPic').hidden = false; showClip(0); }
  bitOn(-1);
  $('reveal').hidden = true; $('grade').hidden = false;
};
for (const b of document.querySelectorAll('[data-g]')) b.onclick = () => {
  const w = queue.shift();
  if (b.dataset.g === '1') {
    passed(w);
  } else { failed(w); queue.push(w); }   // 不熟的，這一輪最後再出現
  w.prev = null; logDay(w); save(w);
  if (!queue.length && roundDone()) prize = 1;
  next(); drawPet();
};
for (const [k, m] of [['mSign', 'sign'], ['mMean', 'mean']]) $(k).onclick = () => { mode = m; deal(); next(); };
$('again').onclick = () => { deal(); next(); };

/* ---------- 整支影片：播到學過的詞就亮起來 ----------
   亮的是「學過，而且片段已經縮短」的詞；還是整段的不亮，因為不知道確切在第幾秒 */
let film = '', marks = [], litKey = '', guess = false, watched = 0, tickAt = 0;
const fv = $('fVideo');
const fsay = (s, bad) => { $('fMsg').textContent = s; $('fMsg').classList.toggle('bad', !!bad); };
const marksOf = (f) => words.filter((w) => w.level > 0).flatMap((w) => clipsOf(w).filter((x) => x.file === f && x.ok && x.end > x.start).map((x) => ({ w, s: x.start, e: x.end }))).sort((x, y) => x.s - y.s);
const inFilm = (f) => words.flatMap(clipsOf).filter((x) => x.file === f);
const filmName = (f) => inFilm(f).find((x) => /聚會手冊/.test(x.ref))?.ref.replace(/聚會手冊.*$/, '聚會手冊') || jwVideo.name(f) || videos.find((v) => v.id === f)?.name || f;
const weekFilm = () => ofDay(near(allDays()) || '')[0]?.src || '';
const films = () => { const wf = weekFilm(); return [...new Set(words.flatMap(clipsOf).map((x) => x.file).filter(Boolean))].filter((f) => f === wf || marksOf(f).length).sort(); };
const filmNote = (f) => { const n = marksOf(f).length; return `${filmName(f)}，${n ? `${n} 個學過的詞會亮起來` : '學過的詞會亮起來'}`; };
$('goFilm').onclick = $('meetBar').onclick = () => { film = ''; show('whole'); };
function drawFilm() {
  const l = films(), wf = weekFilm();
  if (!l.includes(film)) film = l.includes(wf) ? wf : l[l.length - 1] || '';
  $('films').hidden = l.length < 2;
  $('films').replaceChildren(...l.map((f) => { const b = press(el('button', '', filmName(f).replace(/ ?聚會手冊$/, '')), f === film); b.onclick = () => { film = f; fsay(''); drawFilm(); }; return b; }));
  $('fName').textContent = film ? filmName(film) : '';
  const has = can(film);
  $('fPlayer').hidden = !has; $('fNeed').hidden = has; $('fNeedT').textContent = film ? `這台裝置還沒有這支影片（${film}）。` : '還沒有影片。學過詞以後，這裡就看得到。';
  watched = tickAt = 0;
  if (has) clip(fv, { file: film, start: 0, end: 0 }, false, null); else stop(fv);
  drawMarks(); fIcon();
}
function drawMarks() {
  const dur = inFilm(film).find((x) => x.dur)?.dur || fv.duration || 1;
  marks = marksOf(film); litKey = '';
  $('fList').replaceChildren(...marks.map((m) => { const li = el('li'), b = el('button'); b.append(el('span', 'tm', clock(m.s)), el('b', '', m.w.name)); b.onclick = () => { fv.currentTime = Math.max(0, m.s - 1); fv.play().catch(() => {}); }; li.append(b); return li; }));
  $('fMarks').replaceChildren(...marks.map((m) => { const i = el('i'); i.style.left = (m.s / dur) * 100 + '%'; return i; }));
  const rest = words.filter((w) => clipsOf(w).some((x) => x.file === film) && !marks.some((m) => m.w === w)).length;
  $('fHint').textContent = marks.length ? '點一個詞，會跳到那裡播放。' : '這支影片還沒有可以亮的詞。把學過的詞的練習片段縮短，這裡就會亮起來。';
  note('fMore', rest ? `還有 ${rest} 個詞不會亮：還沒學過，或片段還沒縮短。` : '');
  lit();
}
/* 0 還沒播到、1 正在比、2 剛比完、3 過去了。剛比完還會多亮一下，才來得及看 */
function lit() {
  const s = fv.currentTime || 0, on = marks.map((m) => (s < m.s - 0.1 ? 0 : s < m.e ? 1 : s < Math.max(m.e + 1.2, m.s + 2) ? 2 : 3)), key = on.join('') + guess + (s < 0.5);
  if (key === litKey) return;
  litKey = key;
  const name = (i) => (guess && on[i] < 2 ? '？' : marks[i].w.name);
  $('fLit').classList.toggle('idle', s < 0.5);
  $('fLit').replaceChildren(...on.flatMap((x, i) => (x === 1 || x === 2 ? [el('span', x === 1 ? 'now' : '', name(i))] : [])));
  [...$('fList').children].forEach((li, i) => { const b = li.firstChild; b.className = on[i] === 1 || on[i] === 2 ? 'on' : on[i] ? 'past' : ''; b.lastChild.textContent = name(i); });
  $('fSeen').textContent = marks.length ? `${on.filter((x) => x > 1).length}/${marks.length}` : '';
}
function filmTick() {
  if (!fv.duration) return;
  const n = performance.now();
  if (!fv.paused && !fv.seeking) { if (tickAt) watched += Math.min(0.5, (n - tickAt) / 1000) * fv.playbackRate; tickAt = n; } else tickAt = 0;
  $('fSeek').max = fv.duration; $('fSeek').value = fv.currentTime;
  const s = `${clock(fv.currentTime)} / ${clock(fv.duration)}`; if ($('fTime').textContent !== s) $('fTime').textContent = s;
  lit();
}
const fIcon = () => { setIc($('fPlay'), fv.paused ? 'play' : 'pause'); $('fPlay').setAttribute('aria-label', fv.paused ? '播放' : '暫停'); };
fv.onplay = () => { fIcon(); fsay(''); }; fv.onpause = fIcon;
$('fPlay').onclick = fv.onclick = () => (fv.paused ? fv.play().catch(() => {}) : fv.pause());
for (const [b, d] of [['fRew', -5], ['fFwd', 5]]) $(b).onclick = () => { fv.currentTime = Math.max(0, Math.min(fv.duration || 0, fv.currentTime + d)); };
$('fSeek').oninput = () => { fv.currentTime = +$('fSeek').value; };
$('fGuess').onclick = () => { guess = !guess; press($('fGuess'), guess); lit(); };
$('fSpeed').onclick = () => { fRate = SLOWER[fRate]; fv.defaultPlaybackRate = fv.playbackRate = fRate; $('fSpeed').querySelector('span').textContent = `速度 ${fRate} 倍`; press($('fSpeed'), fRate !== 1); };
// 真的看過大半才算看完，直接拉到最後不算
fv.onended = () => { const full = watched >= fv.duration * 0.6; watched = 0; fsay(full ? `看完整支影片了！${roundDone() ? '得到一個罐罐，貓咪在首頁等你。' : ''}` : ''); drawPet(); };

/* ---------- 學習紀錄：只算真的練過的 ---------- */
let mo = null;
const idsOf = (k) => Object.entries(days[k]?.w || {}).filter(([, v]) => v).map(([i]) => i), nOf = (k) => idsOf(k).length;
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
function drawRecord() {
  const t = iso(), past = words.filter((w) => w.day && w.day <= t), fin = past.filter(finished).length;
  $('nAll').textContent = words.length; $('nOk').textContent = words.filter((w) => stateOf(w) === 2).length;
  $('nRate').textContent = past.length ? Math.round((fin / past.length) * 100) + '%' : '－';
  $('nNote').textContent = past.length ? `完成率：排到今天的 ${past.length} 個詞，練會了 ${fin} 個。` : '';
  const d = new Date(), first = plus(d, -((d.getDay() - WEEK_START + 7) % 7)), wkd = [...Array(7)].map((_, i) => iso(plus(first, i))), top = Math.max(3, ...wkd.map(nOf));
  $('wkN').textContent = `學習 ${wkd.filter(nOf).length} 天`;
  $('wkBars').replaceChildren(...wkd.map((k) => { const n = nOf(k), b = el('div', (n ? 'has' : '') + (k === t ? ' now' : '')), i = el('i'); i.style.height = (n / top) * 95 + 'px'; b.append(el('span', '', n || ''), i, el('span', '', wd(k))); b.setAttribute('aria-label', `週${wd(k)} 練了 ${n} 個詞`); return b; }));
  { const l = idsOf(t).map((i) => words.find((w) => w.id === i)?.name || '已刪除的詞'); $('todayN').textContent = l.length ? `今天練過：${l.join('、')}` : ''; }
  mo ||= new Date(d.getFullYear(), d.getMonth(), 1);
  const cnt = new Date(mo.getFullYear(), mo.getMonth() + 1, 0).getDate(), ks = [...Array(cnt)].map((_, i) => iso(plus(mo, i)));
  $('moTitle').textContent = `${mo.getFullYear()} 年 ${mo.getMonth() + 1} 月`;
  $('mo').replaceChildren(...[...'一二三四五六日'].map((c) => el('span', '', c)), ...[...Array((mo.getDay() + 6) % 7)].map(() => el('div')), ...ks.map((k, i) => el('div', (nOf(k) ? 'has' : '') + (k === t ? ' now' : ''), i + 1)));
  $('moN').textContent = `這個月學習 ${ks.filter(nOf).length} 天`;
  $('mNext').disabled = mo.getFullYear() === d.getFullYear() && mo.getMonth() === d.getMonth();
}
$('mPrev').onclick = () => { mo = new Date(mo.getFullYear(), mo.getMonth() - 1, 1); drawRecord(); };
$('mNext').onclick = () => { mo = new Date(mo.getFullYear(), mo.getMonth() + 1, 1); drawRecord(); };

/* ---------- 設定 ---------- */
const bmsg = (t, bad) => { $('bMsg').textContent = t; $('bMsg').classList.toggle('bad', !!bad); };
const mb = (n) => `${(n / 1048576).toFixed(n < 1e7 ? 1 : 0)} MB`;
async function dropVideo(id) {
  await vdb('data', 'readwrite', (s) => s.delete(id)); await vdb('meta', 'readwrite', (s) => s.delete(id));
  if (live.has(id)) { URL.revokeObjectURL(live.get(id)); live.delete(id); } delete have[id];
  videos = videos.filter((x) => x.id !== id);
}
const vsay = (t, bad) => { $('vidMsg').textContent = t; $('vidMsg').classList.toggle('bad', !!bad); };
let fetching = '';                             // 一次只存一支
async function keepVideo(id, b) {
  if (fetching) return vsay('一次存一支，請等上一支存好。');
  fetching = id; vsay('');
  try {
    const v = await jwVideo.find(id, true); if (!v) throw new Error('none');
    const r = await fetch(v.url, { credentials: 'omit' }); if (!r.ok || !r.body) throw new Error('http');
    const all = +r.headers.get('content-length') || v.size, rd = r.body.getReader(), part = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; part.push(value); n += value.length; b.textContent = all ? `${Math.min(99, Math.floor((n / all) * 100))}%` : mb(n); }
    if (all && n < all) throw new Error('cut');
    const f = new Blob(part, { type: 'video/mp4' }); f.name = jwVideo.name(id);
    const how = await addVideo(f, id);
    if (how !== 'ok') { await dropVideo(id).catch(() => { delete have[id]; }); throw Object.assign(new Error('full'), { full: true }); }
    vsay(`${filmName(id)}存好了，沒有網路也能看。`);
  } catch (e) { vsay(e.full ? '這台裝置的空間不夠，沒有存成功。' : '沒有存成功，請確認網路，再試一次。', true); }
  fetching = ''; if (view === 'settings') drawVideos();
}
function drawVideos() {
  const used = [...new Set(words.flatMap(clipsOf).map((c) => c.file).filter((f) => jwVideo.is(f)))].sort().reverse(), ids = [...used, ...videos.map((v) => v.id).filter((f) => !used.includes(f))];
  $('vids').replaceChildren(...ids.map((id) => {
    const li = el('li'), v = videos.find((x) => x.id === id), n = words.filter((w) => clipsOf(w).some((c) => c.file === id)).length, b = el('button', '', v ? '刪除' : fetching === id ? '存檔中…' : '存起來'), t = el('span', '', jwVideo.is(id) ? filmName(id) : v.name);
    t.append(el('small', '', v ? `已存在這台，${mb(v.size)}` : `${n} 個詞在用`)); li.append(t, b);
    b.onclick = async () => {
      if (!v) return keepVideo(id, b);
      if (b.textContent === '刪除') { b.textContent = '確定刪除'; return; }
      try { await dropVideo(id); } catch { return vsay('刪除失敗，請再試一次。', true); }
      drawVideos();
    };
    return li;
  }));
  $('vTotal').textContent = videos.length ? `這台存了 ${videos.length} 支，共 ${mb(videos.reduce((a, v) => a + v.size, 0))}。` : '';
}
function drawSettings() { bmsg(''); syncText(); vsay(''); drawVideos(); }
$('copy').onclick = async () => {
  const t = JSON.stringify({ app: 'signdict', words, days, pet });
  try { await navigator.clipboard.writeText(t); bmsg('已複製，貼到備忘錄或 LINE Keep 存起來。'); }
  catch { $('paste').value = t; $('paste').select(); bmsg('沒辦法自動複製，請從上面的框框全選複製。'); }
};
$('restore').onclick = () => {
  let d;
  try { d = JSON.parse($('paste').value); } catch { /* 下面處理 */ }
  if (d?.app !== 'signdict' || !Array.isArray(d.words)) return bmsg('這不是完整的備份文字，請重新複製整段。', true);
  const str = (v, n) => String(v ?? '').slice(0, n), num = (v) => (Number.isFinite(v) && v > 0 ? v : 0), tidy = (p) => Object.fromEntries(FIELDS.filter((k) => p?.[k]).map((k) => [k, str(p[k], 300)])), secs = (c) => (Array.isArray(c) ? c : []).slice(0, 7).map((t) => num(t) || null);
  let n = 0; const fresh = [];
  for (const x of d.words) {
    const name = str(x?.name, 30).trim();
    if (!name) continue;
    const old = words.find((w) => w.name === name);
    // 已經有的詞：只在還沒填過、沒練過時才補上備份內容
    if (old && (old.note || old.file || old.level)) continue;
    const w = old || word(name);
    if (!old && /^[\w-]{1,40}$/.test(x.id) && !words.some((y) => y.id === x.id)) w.id = x.id;
    if (Number.isInteger(x.step)) w.step = Math.max(0, Math.min(5, x.step));
    Object.assign(w, { cat: str(x.cat, 12), note: str(x.note, 500), link: str(x.link, 400), file: str(x.file, 120), src: str(x.src, 120), dur: num(x.dur), ok: x.ok !== false, day: /^\d{4}-\d\d-\d\d$/.test(x.day) ? x.day : '', ref: str(x.ref, 60), start: num(x.start), end: num(x.end), level: Math.min(5, Math.floor(num(x.level))), due: Math.floor(num(x.due)), fav: !!x.fav, miss: Math.floor(num(x.miss)), missed: !!x.missed, parts: tidy(x.parts), cuts: secs(x.cuts), seq: (Array.isArray(x.seq) ? x.seq : []).filter((y) => y?.n).slice(0, 8).map((y) => ({ n: str(y.n, 12), p: tidy(y.p) })),
      extra: /^\d{4}-\d\d-\d\d$/.test(x.extra) ? x.extra : '', more: (Array.isArray(x.more) ? x.more : []).slice(0, 30).map((c) => ({ id: uid(), file: str(c?.file, 120), dur: num(c?.dur), start: num(c?.start), end: num(c?.end), ok: c?.ok !== false, ref: str(c?.ref, 60), link: str(c?.link, 400), cuts: secs(c?.cuts) })),
      rel: (Array.isArray(x.rel) ? x.rel : []).filter((r) => REL[r?.t] && r.n).slice(0, 50).map((r) => ({ t: r.t, n: str(r.n, 30) })) });
    if (!old) words.push(w);
    if (Number.isInteger(x.step)) save(w); else fresh.push(w);
    n++;
  }
  for (const [k, v] of Object.entries(d.days || {})) {
    if (!/^\d{4}-\d\d-\d\d$/.test(k) || !v?.w) continue;
    days[k] = { w: { ...Object.fromEntries(Object.keys(v.w).filter((x) => v.w[x]).slice(0, 500).map((x) => [str(x, 40), 1])), ...days[k]?.w  }, r: Math.max(Math.min(ROUNDS, Number.isInteger(v.r) ? v.r : 0), days[k]?.r || 0) };
    queueSave('days/' + k, () => days[k]);
  }
  upgrade(fresh); fresh.forEach(save);
  if (d.pet) { fed(d.pet); queueSave('pet/cat', () => pet); drawPet(); }
  $('paste').value = '';
  bmsg(`還原了 ${n} 個詞彙。已經有內容的詞彙沒有更動。`);
};

show('list');
loadVideos().then(() => { if (view !== 'card') draw(); });
connect();
if (signCloud.user) loadWeeks();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
requestAnimationFrame(watch);
}
