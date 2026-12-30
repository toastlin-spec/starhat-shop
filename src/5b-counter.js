// ============================================================
//  熱鬧櫃台：客人排隊、耐心、拿東西、烤箱、算帳、招呼（不碰畫面）
//  C.ev 是發生的事，畫面看完自己清掉
// ============================================================
const LEAVE_T = 0.9;                 // 客人走出去的動畫時間
const paceOf = C => PACES[C.pace];
function newCounter(orders, o) {
  const P = PACES[o.pace]; return { pace: o.pace, up: o.up || {}, t: 0, queue: orders.slice(), total: orders.length, seats: Array(P.max).fill(null), oven: Array(o.up && o.up.oven ? 2 : 1).fill(null), sel: -1, hold: false, greetCd: 0, nextAt: 1.5, streak: 0, best: 0, done: [], ev: [], endT: 0, over: false };
}
const selOf = C => C.sel >= 0 ? C.seats[C.sel] : null;
const moodOf = g => g.pat >= g.max * 0.5 ? 2 : g.pat >= g.max * 0.2 ? 1 : 0;
const waiting = C => C.seats.filter(g => g && !g.out);
function sit(C) {
  const o = C.queue.shift(), i = C.seats.indexOf(null), max = paceOf(C).pat * (C.up.cushion ? 1.1 : 1);
  C.seats[i] = { ...o, items: o.items.map(x => ({ ...x, got: false, bake: false })), seat: i, max, pat: max, tries: 0, solved: false, show: false, zero: false, t: 0, out: 0 };
  C.nextAt = C.t + paceOf(C).gap + (C.queue.length === Math.floor(C.total / 2) ? 5 : 0); C.ev.push({ k: 'in', seat: i });          // 中間休息一下，再來第二批
}
const tipOf = (g, m) => m ? Math.max(5, Math.round(g.pay * (TIP[m] * (HARD[g.q.lv] || 1) + (g.fav ? 0.05 : 0) + (g.good ? 0.05 : 0)))) : 0;
function leave(C, g, d) { g.out = LEAVE_T; if (C.sel === g.seat) C.sel = -1; C.oven = C.oven.map(x => x && x.g === g ? null : x); C.done.push({ who: g.who, id: g.q.id, word: g.q.word || '', tries: g.tries, zero: g.zero, mood: moodOf(g), pay: 0, tip: 0, ...d }); }
function stepCounter(C, dt) {
  if (C.over) return; C.t += dt; C.greetCd = Math.max(0, C.greetCd - dt); const s = selOf(C), P = paceOf(C), rate = s && s.show ? 0 : C.hold || s && !s.solved ? P.slow : 1;
  for (const x of C.oven) if (x && x.t > 0 && (x.t -= dt) <= 0) C.ev.push({ k: 'baked', seat: x.g.seat });
  for (let i = 0; i < C.seats.length; i++) { const g = C.seats[i]; if (!g) continue; g.t += dt; if (g.out) { if ((g.out -= dt) <= 0) C.seats[i] = null; continue; }
    if (g.pat > 0 && (g.pat = Math.max(0, g.pat - dt * rate)) === 0) { g.zero = true; C.ev.push({ k: 'zero', seat: i }); if (P.leave) { C.streak = 0; leave(C, g, { res: 'left' }); C.ev.push({ k: 'left', seat: i }); } } }
  const busy = waiting(C).length; if (!busy) C.nextAt = Math.min(C.nextAt, C.t + 1.5); if (C.queue.length && C.t >= C.nextAt && C.seats.includes(null)) sit(C);
  if (!C.queue.length && C.seats.every(g => !g)) { if ((C.endT += dt) > 1) C.over = true; }
}
function pickGuest(C, i) { const g = C.seats[i], s = selOf(C); if (!g || g.out || s && s.show) return false; C.sel = i; return true; }
function deliver(C, g) {
  if (!g.solved || g.items.some(x => !x.got)) return; const m = g.zero || g.show ? 0 : moodOf(g), tip = tipOf(g, m);
  leave(C, g, { res: g.show ? 'show' : 'ok', pay: g.pay, tip, mood: m }); C.ev.push({ k: 'pay', seat: g.seat, pay: g.pay, tip });
}
// 'got' 拿到了、'bake' 放進烤箱、'busy' 烤箱在忙、'wrong' 不是這個
function pickItem(C, id) {
  const g = selOf(C); if (!g || g.show) return ''; const x = g.items.find(x => x.id === id && !x.got);
  if (!x) { if (!g.items.some(x => x.id === id)) g.pat = Math.max(0.01, g.pat - 3); return 'wrong'; }
  if (!x.hot) { x.got = true; C.ev.push({ k: 'got', seat: g.seat, id }); deliver(C, g); return 'got'; }
  const k = C.oven.indexOf(null); if (x.bake || k < 0) return 'busy'; x.bake = true; C.oven[k] = { g, x, id, t: BAKE }; return 'bake';
}
function takeOven(C, k) { const o = C.oven[k]; if (!o || o.t > 0) return ''; C.oven[k] = null; o.x.got = true; C.ev.push({ k: 'got', seat: o.g.seat, id: o.id, oven: k }); deliver(C, o.g); return 'got'; }
const cheerUp = (C, k) => { for (const g of waiting(C)) if (g.pat > 0) g.pat = Math.min(g.max, g.pat + g.max * k); };
// 第一次就算對，大家都補一點耐心；連續答對補更多
function answer(C, v) {
  const g = selOf(C); if (!g || g.solved || g.show) return ''; const r = checkAns(g.q, v); if (r === 'blank') return r;
  if (r === 'no') { g.tries++; C.streak = 0; if (g.tries < 2) { C.ev.push({ k: 'hint', seat: g.seat }); return 'hint'; } g.show = true; C.ev.push({ k: 'show', seat: g.seat }); return 'show'; }
  g.solved = true; if (!g.tries) { C.streak++; C.best = Math.max(C.best, C.streak); cheerUp(C, 0.03 + 0.01 * Math.min(3, C.streak)); } C.ev.push({ k: 'ok', seat: g.seat }); deliver(C, g); return r;
}
// 看完示範：客人照樣拿到東西
function passShown(C) { const g = selOf(C); if (!g || !g.show) return false; g.solved = true; for (const x of g.items) x.got = true; C.oven = C.oven.map(x => x && x.g === g ? null : x); deliver(C, g); return true; }
const greetReady = C => !C.greetCd && waiting(C).length > 0;
function greet(C, ok) { C.greetCd = C.up.chime ? 12 : GREET_CD; if (ok) { cheerUp(C, 0.25); C.ev.push({ k: 'greet' }); } }
