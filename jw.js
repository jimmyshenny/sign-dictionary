'use strict';
/* jw.org 的官方影片：直接從官方網址播放，不下載，也不會另外放到別的地方。
   代號 mwb_TSL_202611_08 ＝ 聚會手冊、台灣手語、2026 年 11 月號、第 8 支 */
window.jwVideo = (() => {
  const API = 'https://b.jw-cdn.org/apis/pub-media/GETPUBMEDIALINKS', KEY = 'signdict.jw', KEEP = 3 * 864e5;
  const parse = (id) => { const m = /^mwb_TSL_(\d{6})_(\d{2})$/.exec(id || ''); return m ? { issue: m[1], track: +m[2] } : null; };
  let lists = {};
  try { lists = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* 沒有快取就重新問 */ }
  const good = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)jw-cdn\.org$/.test(x.hostname); } catch { return false; } };
  // 「12月28日～1月3日」→「12/28－1/3」，「1月4-10日」→「1/4－10」
  const short = (t) => t.replace(/(\d+)月(\d+)日?\s*[～~–-]\s*(\d+)月(\d+)日/, '$1/$2－$3/$4').replace(/(\d+)月(\d+)\s*[～~–-]\s*(\d+)日/, '$1/$2－$3');
  const jobs = {};
  /* 問官方這一期有哪些影片。三天內問過就用記住的；fresh 是影片播不出來時，重新問一次 */
  async function issue(n, fresh) {
    const old = lists[n];
    if (!fresh && old && Date.now() - old.t < KEEP) return old.l;
    jobs[n] ||= (async () => {
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000);
      try {
        const r = await fetch(`${API}?output=json&pub=mwb&issue=${n}&fileformat=MP4&langwritten=TSL`, { signal: stop.signal, credentials: 'omit' });
        if (r.status === 404) return [];                                       // 這一期還沒出
        if (!r.ok) throw new Error('jw ' + r.status);
        const by = new Map();
        for (const f of (await r.json())?.files?.TSL?.MP4 || []) {
          const q = parseInt(f.label, 10), k = +f.track;
          if (!k || !q || !good(f.file?.url)) continue;
          const x = by.get(k) || { k, t: String(f.title || ''), d: +f.duration || 0, u: {}, z: {} };
          x.u[q] = f.file.url; x.z[q] = +f.filesize || 0; by.set(k, x);
        }
        const l = [...by.values()].sort((a, b) => a.k - b.k);
        lists[n] = { t: Date.now(), l };
        try { localStorage.setItem(KEY, JSON.stringify(lists)); } catch { /* 記不住就下次再問 */ }
        return l;
      } finally { clearTimeout(t); }
    })().finally(() => { delete jobs[n]; });
    try { return await jobs[n]; } catch (e) { if (old) return old.l; throw e; }
  }
  // 480p 跟之前用的一樣清楚；沒有的話拿最接近的
  const pick = (x) => { const q = Object.keys(x.u).map(Number).sort((a, b) => Math.abs(a - 480) - Math.abs(b - 480))[0]; return { url: x.u[q], size: x.z[q] }; };
  async function find(id, fresh) { const p = parse(id); if (!p) return null; const x = (await issue(p.issue, fresh)).find((y) => y.k === p.track); return x ? { ...pick(x), dur: x.d, title: x.t } : null; }
  const nameOf = (x) => `${short(x.t)} 聚會手冊`;
  // 聚會手冊兩個月一期（1、3、5、7、9、11 月號）
  const issues = (d = new Date()) => [-2, 0, 2].map((n) => { const x = new Date(d.getFullYear(), d.getMonth() - (d.getMonth() % 2) + n, 1); return `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}`; });
  return {
    is: (id) => !!parse(id),
    url: async (id, fresh) => (await find(id, fresh))?.url || '',
    find,
    // 已經知道名稱的先給名稱（不用等網路）
    name: (id) => { const p = parse(id), x = p && lists[p.issue]?.l.find((y) => y.k === p.track); return x ? nameOf(x) : ''; },
    // 上一期、這一期、下一期的每一週，給「加片段」選
    weeks: async () => (await Promise.all(issues().map(async (n) => (await issue(n).catch(() => [])).filter((x) => /\d+月/.test(x.t)).map((x) => ({ id: `mwb_TSL_${n}_${String(x.k).padStart(2, '0')}`, name: nameOf(x) }))))).flat(),
  };
})();
