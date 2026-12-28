'use strict';
/* 雲端：登入和同步（Supabase）。不用另外載入別人的程式，直接用網址存取。
   對外只給三件事：signIn／signOut、user、db()。db() 的用法跟原本的一樣：
   collection(名稱).onSnapshot(收到全部資料時)、doc(路徑).get／set／update／delete */
window.signCloud = (() => {
  const { url: URL0, key: PUB } = window.SIGN_CONFIG, KEY = 'signdict.auth';
  if (!/^sb_publishable_/.test(PUB)) throw new Error('前端只能放 Publishable key。如果放成別的金鑰，請馬上到 Supabase 換掉。');
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  let ses = read(), out = () => {};
  const keep = (s) => { ses = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* 存不了就這次有效 */ } };
  const err = (code, message = code) => Object.assign(new Error(message), { code });
  async function http(path, { method = 'GET', body, token, ms = 20000 } = {}) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
    try {
      return await fetch(URL0 + path, { method, signal: stop.signal, cache: 'no-store', credentials: 'omit', keepalive: document.hidden && method === 'POST' && (body?.length || 0) < 50000, headers: { apikey: PUB, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body });
    } catch { throw err('unavailable'); } finally { clearTimeout(t); }
  }
  const session = (j) => ({ at: j.access_token, rt: j.refresh_token, exp: Date.now() + (+j.expires_in || 3600) * 1000, id: j.user?.id || ses?.id, email: j.user?.email || ses?.email });
  async function signIn(email, password) {
    const r = await http('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }), j = await r.json().catch(() => ({}));
    if (!r.ok) throw err(r.status === 429 ? 'too_many' : r.status < 500 ? 'bad_login' : 'unavailable');
    keep(session(j)); return ses;
  }
  /* 換新的通行證。同一台開兩個分頁時，一次只讓一個去換；另一個直接用換好的 */
  const lock = (f) => (navigator.locks ? navigator.locks.request('signdict-auth', f) : f());
  const renew = (used) => lock(async () => {
    const now = read(); if (now && now.at !== used) { ses = now; return ses.at; }
    if (!ses) throw err('signed_out');
    const r = await http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: ses.rt }) });
    if (r.ok) { keep(session(await r.json())); return ses.at; }
    if (r.status >= 500 || r.status === 429) throw err('unavailable');
    keep(null); out(); throw err('signed_out');                                  // 通行證真的失效，要重新登入
  });
  async function call(path, opt) {
    if (!ses) throw err('signed_out');
    let token = ses.exp - Date.now() > 60000 ? ses.at : await renew(ses.at);
    let r = await http(path, { ...opt, token });
    if (r.status === 401) { token = await renew(token); r = await http(path, { ...opt, token }); }
    if (r.ok) return r.status === 204 ? null : r.json();
    const j = await r.json().catch(() => ({}));
    throw err(r.status >= 500 || r.status === 429 ? 'unavailable' : ['PGRST202', 'PGRST205', '42P01', '42883'].includes(j.code) ? 'no_table' : 'refused', j.message);
  }

  /* 資料：先抓全部，之後只抓「比上次大」的。畫面開著時每 15 秒看一次，切回來也馬上看一次 */
  function db() {
    const have = {}, subs = {}, dead = new Set(), news = new Set();
    let last = 0, full = 0, bad = 0, told = false, line = Promise.resolve();
    const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(o[k]) && isObj(b[k]) ? merge(o[k], b[k]) : b[k]; return o; };   // 跟資料庫的 sign_merge 一樣
    const run = (f) => { const p = line.then(f); line = p.catch(() => {}); return p; };   // 一次只做一件事，讀和寫才不會交錯
    const box = (c) => (have[c] ||= new Map());
    const tell = (c) => { for (const f of subs[c] || []) f.next({ metadata: { fromCache: false }, docs: [...box(c)].map(([id, data]) => ({ id, exists: true, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } })) }); };
    async function pull(all) {
      let from = all ? 0 : last;
      for (;;) {
        const l = await call(`/rest/v1/sign_docs?select=coll,id,data,gone,rev&rev=gt.${from}&order=rev.asc&limit=500`);
        for (const d of l) {
          const p = d.coll + '/' + d.id; news.add(d.coll); from = d.rev;
          if (d.gone) { box(d.coll).delete(d.id); dead.add(p); } else { box(d.coll).set(d.id, d.data); dead.delete(p); }
        }
        if (l.length < 500) break;
      }
      last = Math.max(last, from); if (all) full = Date.now();
    }
    const spread = () => { const l = [...news]; news.clear(); l.forEach(tell); };
    async function look() {
      await run(() => pull(!full || Date.now() - full > 6e5));
      if (!told || bad) for (const c in subs) news.add(c);                        // 第一次，或剛恢復連線：都通知一次
      told = true; bad = 0; spread();
    }
    const tick = () => look().catch((e) => { if (e.code === 'no_table' || (e.code !== 'signed_out' && ++bad === 1)) for (const l of Object.values(subs)) l.forEach((f) => f.error?.(e)); });
    let on = false;
    function start() {
      if (on) return; on = true; tick();
      setInterval(() => { if (!document.hidden) tick(); }, 15000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
      addEventListener('online', tick);
    }
    async function write(mode, c, id, data) {
      const rev = await call('/rest/v1/rpc/sign_save', { method: 'POST', body: JSON.stringify({ p_mode: mode, p_coll: c, p_id: id, p_data: data ?? {} }) });
      if (rev == null && mode === 'update') throw err('invalid_argument');       // 雲端沒有這一份
      if (rev === last + 1) last = rev;                                          // 中間沒有別台改過，就不用再抓一次自己存的
      return rev;
    }
    return {
      collection: (c) => ({ onSnapshot: (next, error) => { (subs[c] ||= []).push({ next, error }); setTimeout(start); return () => {}; } }),
      doc: (path) => {
        const [c, id] = path.split('/');
        return {
          get: async () => { const d = await run(async () => { await pull(!full); return box(c).get(id); }); setTimeout(spread); return { exists: !!d, data: () => d }; },
          set: (d) => run(async () => { await write('set', c, id, d); box(c).set(id, d); }),
          update: (d) => run(async () => { await write('update', c, id, d); if (box(c).has(id)) box(c).set(id, merge(box(c).get(id), d)); }),
          delete: () => run(async () => { await write('delete', c, id); box(c).delete(id); }),
        };
      },
      known: (path) => { const [c, id] = path.split('/'); return box(c).has(id) || dead.has(path); },   // 有這一份，或以前有、後來刪掉了
      look: tick,
    };
  }
  return {
    signIn, db,
    signOut: async () => { const t = ses?.at; keep(null); if (t) await http('/auth/v1/logout?scope=local', { method: 'POST', token: t, ms: 5000 }).catch(() => {}); },
    get user() { return ses && { id: ses.id, email: ses.email }; },
    set onOut(f) { out = f; },
  };
})();
