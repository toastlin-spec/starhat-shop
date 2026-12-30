// ============================================================
//  存檔：檢查、三個存檔格、雲端合併規則、家長時間設定（後半沿用第七篇；不碰畫面）
// ============================================================
const VER = 1, SLOT_IDS = [1, 2, 3], KEY = 'starhat_shop_v1', KEY_REST = 'starhat_shop_rest', KEY_SET = 'starhat_shop_set';
const fin = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
const int = (v, a, b, d) => Math.floor(fin(v, a, b, d));
const PARTS = ['garden', 'cook', 'shop', 'deco', 'night'];
// 第一天的花園是花婆婆先種好的
const newSave = () => ({ v: VER, id: '', at: 0, time: 0, seed: 1, lv: 1, pace: 'busy', mix: 'math', day: 1, part: 'garden', coins: 0,
  plots: ['wheat', 'strawberry', 'wheat', 'lemon', 'wheat', 'strawberry'].map(c => ({ c, r: true })), bag: {}, gift: {}, menu: [], good: {}, cook: 0, today: null,
  deco: {}, own: {}, up: {}, chairs: [], stars: {}, seen: {}, math: {}, words: { ok: 0, n: 0, wrong: {} }, tot: { coins: 0, guests: 0, right: 0 } });
const isWord = w => VOCAB.some(v => v.w === w);
function cleanSave(raw) {
  raw = obj(raw); if (raw.v !== VER) return null; const S = newSave(), keys = o => Object.keys(obj(o)).slice(0, 700);
  S.id = typeof raw.id === 'string' ? raw.id.slice(0, 40) : ''; S.at = fin(raw.at, 0, 1e14, 0); S.time = fin(raw.time, 0, 1e8, 0); S.seed = int(raw.seed, 0, 4294967295, 1);
  S.lv = int(raw.lv, 1, 3, 1); if (has(PACES, raw.pace)) S.pace = raw.pace; if (has(MIXES, raw.mix)) S.mix = raw.mix; S.day = int(raw.day, 1, 9999, 1); S.coins = int(raw.coins, 0, 9999999, 0);
  if (Array.isArray(raw.plots)) S.plots = S.plots.map((_, i) => { const p = obj(raw.plots[i]); return has(CROPS, p.c) ? { c: p.c, r: p.r === true } : null; });
  for (const c of CROP_IDS) { const b = obj(raw.bag), g = obj(raw.gift); if (has(b, c)) S.bag[c] = int(b[c], 0, 99, 0); if (has(g, c)) S.gift[c] = int(g[c], 0, 99, 0); }
  S.menu = [...new Set(Array.isArray(raw.menu) ? raw.menu : [])].filter(f => has(FOODS, f)).slice(0, 3); for (const f of S.menu) if (obj(raw.good)[f]) S.good[f] = 1; S.cook = int(raw.cook, 0, 3, 0);
  const T = obj(raw.today); if (has(PACES, T.pace) && has(MIXES, T.mix)) { S.today = { lv: int(T.lv, 1, 3, 1), pace: T.pace, mix: T.mix, bad: {}, wrong: {} }; for (const k of keys(T.bad)) if (has(MATH, k)) S.today.bad[k] = int(T.bad[k], 0, 3, 0); for (const k of keys(T.wrong)) if (isWord(k)) S.today.wrong[k] = int(T.wrong[k], 0, 9, 0); }
  if (PARTS.includes(raw.part)) S.part = raw.part; const full = S.menu.length === 3 && S.today; if (S.part === 'cook' ? !S.today || S.cook && !full : S.part === 'shop' ? !full : false) { S.part = 'garden'; } if (S.part === 'garden') { S.menu = []; S.good = {}; S.cook = 0; S.today = null; }
  for (const s of SPOTS) { for (let k = 0; k < 3; k++) if (obj(raw.own)[s.id + k]) S.own[s.id + k] = 1; const d = obj(raw.deco)[s.id]; if (Number.isInteger(d) && S.own[s.id + d]) S.deco[s.id] = d; } for (const u in UPS) if (obj(raw.up)[u]) S.up[u] = 1;
  if (Array.isArray(raw.chairs)) S.chairs = [...new Set(raw.chairs)].filter(w => has(GUESTS, w)); for (const k of keys(raw.stars)) if (/^\d{1,4}$/.test(k)) S.stars[k] = int(raw.stars[k], 0, 7, 0);
  for (const k of keys(raw.seen)) if (raw.seen[k] && /^[a-z0-9_-]{1,16}$/.test(k)) S.seen[k] = 1; for (const k of keys(raw.math)) if (has(MATH, k)) { const m = obj(raw.math[k]); S.math[k] = { n: int(m.n, 0, 1e6, 0), ok: int(m.ok, 0, 1e6, 0), bad: int(m.bad, 0, 3, 0) }; }
  const w = obj(raw.words); S.words.ok = int(w.ok, 0, 1e7, 0); S.words.n = int(w.n, 0, 1e7, 0); for (const k of keys(w.wrong)) if (isWord(k)) S.words.wrong[k] = int(w.wrong[k], 0, 9, 0);
  const z = obj(raw.tot); for (const k in S.tot) S.tot[k] = int(z[k], 0, 1e9, 0); return S;
}
const countBits = s => (s & 1) + (s >> 1 & 1) + (s >> 2 & 1);
const starSum = S => Object.values(S.stars).reduce((a, s) => a + countBits(s), 0);

// 三個存檔格。每一格 { at, save }；刪掉的格子留下 { at, save: null }，雲端才知道是刪掉的
const cleanSlots = r => { const o = {}; for (const n of SLOT_IDS) { const s = obj(obj(r)[n]); const save = cleanSave(s.save); o[n] = save ? { at: fin(s.at, 0, 1e14, 0), save } : s.at && s.save === null ? { at: fin(s.at, 0, 1e14, 0), save: null } : null; } return o; };
// 這台和雲端各有一份：每一格都用比較晚存的。回傳 { slots, up：要送上雲端的格子, down：從雲端拿下來的格子 }
// base：這次打開以後、連上雲端以前就存過的格子，原本的時間。不然舊進度一存就變成最新，會蓋掉雲端
function mergeSlots(mine, cloud, base) {
  const out = {}, up = [], down = []; for (const n of SLOT_IDS) { const a = mine[n], b = cloud[n], at = base && n in base ? base[n] : a ? a.at : 0; if (b && (!a || b.at > at)) { out[n] = b; down.push(n); } else { out[n] = a; if (a && (!b || a.at > b.at)) up.push(n); } } return { slots: out, up, down };
}

// ---------- 家長時間設定 ----------
// play：玩幾分鐘要休息；rest：休息幾分鐘；day：一天最多幾分鐘（0 是不限）
const cleanRest = r => { r = obj(r); const c = obj(r.cfg); return { cfg: { on: c.on !== false, play: int(c.play, 5, 120, 10), rest: int(c.rest, 1, 60, 5), day: int(c.day, 0, 600, 0), pin: /^\d{4}$/.test(c.pin) ? c.pin : '9999' }, used: fin(r.used, 0, 1e6, 0), until: fin(r.until, 0, 1e14, 0), key: typeof r.key === 'string' ? r.key.slice(0, 10) : '', today: fin(r.today, 0, 1e6, 0) }; };
const dayKey = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
// 玩了 dt 秒；now 是現在的時間（毫秒）。回傳 ''、'rest'（要休息）或 'day'（今天玩夠了）
function tickRest(R, dt, now) {
  const k = dayKey(new Date(now)), c = R.cfg; if (R.key !== k) { R.key = k; R.today = 0; } if (R.until - now > c.rest * 60000) R.until = now + c.rest * 60000;
  if (!c.on) return ''; if (R.until > now) return 'rest'; if (c.day && R.today >= c.day * 60) return 'day';
  R.used += dt; R.today += dt; if (R.used >= c.play * 60) { R.used = 0; R.until = now + c.rest * 60000; return 'rest'; } return c.day && R.today >= c.day * 60 ? 'day' : '';
}
