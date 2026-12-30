// ============================================================
//  一天的安排：種植、廚房、今天的客人和訂單、打烊、買布置（不碰畫面）
//  今天的題目只看 S.today（早上進廚房時記下來的），所以重新載入會遇到一樣的客人
// ============================================================
const MIXES = { math: '算數多', even: '一半一半', eng: '英文多', only: '只有算數' };
const MAINS = [['barton'], ['reindeer'], ['kraken'], ['barton', 'reindeer'], ['reindeer', 'kraken'], ['kraken', 'barton'], ['barton', 'reindeer', 'kraken']];
const dayRnd = (S, k) => rng((S.seed ^ Math.imul(S.day, 0x9E3779B1) ^ Math.imul(k, 0x85EBCA6B)) >>> 0);
const mainsAt = (S, day) => day <= LAST_DAY ? MAINS[day - 1] : MAINS[3 + Math.floor(rng(S.seed + day * 131)() * 3)];
const mainsOf = S => mainsAt(S, S.day);
// 悠閒的客人少一點，慢慢算一天也不會太長
const guestCount = (day, pace) => { const n = day <= LAST_DAY ? GUESTS_OF_DAY[day - 1] : 8; return pace === 'calm' ? Math.max(4, Math.round(n * 0.75)) : n; };

// ---------- 花園 ----------
const cropsOf = S => CROP_IDS.filter(c => c !== 'mint' || S.day > 1);
const knownOf = S => FOOD_IDS.filter(f => FOODS[f].day <= S.day);
function harvest(S, i) { const p = S.plots[i]; if (!p || !p.r) return ''; S.plots[i] = null; S.bag[p.c] = Math.min(99, (S.bag[p.c] || 0) + 1); return p.c; }
function plant(S, i, c) { if (i < 0 || i >= PLOTS || S.plots[i] && S.plots[i].r || !cropsOf(S).includes(c)) return false; S.plots[i] = { c, r: false }; return true; }

// ---------- 廚房 ----------
const enough = (S, f) => FOODS[f].need.every(c => (S.bag[c] || 0) > 0);
const recipesOf = S => knownOf(S).map(id => ({ id, ok: S.menu.includes(id) || enough(S, id) }));
// 湊不出三樣的時候，花婆婆送來缺最少的那一份
function helpBag(S) {
  while (S.menu.length < 3) { const rest = knownOf(S).filter(f => !S.menu.includes(f)); if (rest.some(f => enough(S, f))) return;
    const lack = f => FOODS[f].need.filter(c => !(S.bag[c] > 0)), f = rest.sort((a, b) => lack(a).length - lack(b).length)[0]; for (const c of lack(f)) { S.bag[c] = 1; S.gift[c] = (S.gift[c] || 0) + 1; } }
}
function openCook(S) {
  for (let i = 0; i < PLOTS; i++) harvest(S, i);
  const bad = {}, wrong = {}; for (const k in S.math) if (S.math[k].bad) bad[k] = S.math[k].bad; for (const k in S.words.wrong) wrong[k] = S.words.wrong[k];
  S.today = { lv: S.lv, pace: S.pace, mix: S.mix, bad, wrong }; S.part = 'cook'; S.menu = []; S.good = {}; S.gift = {}; S.cook = 0; helpBag(S);
}
const menuReady = S => S.menu.length === 3;
function toggleMenu(S, f) {
  const i = S.menu.indexOf(f); if (i >= 0) { S.menu.splice(i, 1); for (const c of FOODS[f].need) S.bag[c] = Math.min(99, (S.bag[c] || 0) + 1); }
  else { if (menuReady(S) || !knownOf(S).includes(f) || !enough(S, f)) return false; S.menu.push(f); for (const c of FOODS[f].need) S.bag[c]--; } helpBag(S); return true;
}
// 挑一種題目：錯過的比較容易出現，今天出過的比較不會再出
function pickTopic(rnd, S, ids, used) { const w = ids.map(k => (1 + (S.today.bad[k] || 0) * 1.2) * (used[k] ? 0.12 / used[k] : 1)); let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (i < ids.length - 1 && (r -= w[i]) > 0) i++; used[ids[i]] = (used[ids[i]] || 0) + 1; return ids[i]; }
const lvNow = (rnd, S) => S.today.lv > 1 && rnd() < 0.2 ? S.today.lv - 1 : S.today.lv;
const idsOf = (S, at, lv, op, ok = () => true) => Object.keys(MATH).filter(k => { const M = MATH[k]; return M.at === at && M.lv === lv && M.since <= S.day && (!op || M.op.includes(op)) && ok(k, M); });
const itemOf = id => ({ id, ...FOODS[id] });
function cookQs(S) {
  const rnd = dayRnd(S, 1), used = {}, ops = pick(rnd, [['m', 'd', ''], ['d', 'm', ''], ['', 'd', 'm'], ['d', '', 'm']]);
  return S.menu.map((f, i) => makeQ(rnd, pickTopic(rnd, S, idsOf(S, 'cook', lvNow(rnd, S), ops[i], (k, M) => !(M.dry && FOODS[f].wet)), used), { it: itemOf(f) }));
}
function noteMath(S, id, res) { const m = S.math[id] || (S.math[id] = { n: 0, ok: 0, bad: 0 }); m.n++; if (res === 2) { m.ok++; m.bad = Math.max(0, m.bad - 1); } else if (!res) m.bad = Math.min(3, m.bad + 1); }
// ok：第一次就算對，這樣點心會亮晶晶
function cookDone(S, i, ok, res = ok ? 2 : 0) { if (S.part !== 'cook' || S.cook !== i) return false; S.cook = i + 1; if (ok) S.good[S.menu[i]] = 1; noteMath(S, cookQs(S)[i].id, res); return true; }
function openShop(S) { S.part = 'shop'; }

// ---------- 今天的客人 ----------
const TWO = { two: 1, bags: 1, same: 1, ratio: 1 }, FIRST = { 1: 'box', 2: 'disc', 3: 'less' };
function wordQ(rnd, S, it, n) { const z = makeQuiz(rnd, 'mix', S.today.wrong), q = z.word; return { id: 'en', lv: 0, topic: 'en', op: '', form: 'word', word: q.w, zh: z.zh, say: `${n} ${it.u}，考你英文！`, text: `我要 ${n} ${it.u}${it.n}。我今天學了一個英文字，考考你！`, ask: z.zh ? `「${q.z}」的英文是哪一個？` : `「${q.w}」是什麼意思？`, unit: '', steps: [], opts: z.opts.map(o => z.zh ? o.w : o.z), right: z.ans, qty: n, qty2: 0, pay: n * it.p }; }
function dayOrders(S) {
  const rnd = dayRnd(S, 2), n = guestCount(S.day, S.today.pace), mains = mainsOf(S), mix = S.today.mix, lv0 = S.today.lv;
  // 排隊的順序：主要客人分散在中間，其他是路過的
  const pas = PASSERS.slice(); for (let i = pas.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pas[i], pas[j]] = [pas[j], pas[i]]; }
  const who = pas.slice(0, n - mains.length); mains.forEach((m, i) => who.splice(S.day === 1 ? 0 : Math.min(who.length, 1 + i * Math.floor(n / mains.length)), 0, m));
  const cand = who.map((w, i) => i).filter(i => !GUESTS[who[i]].main), en = {}; let k = Math.min(cand.length, mix === 'only' ? 0 : mix === 'even' ? Math.round(n / 2) : mix === 'eng' ? Math.round(n * 0.75) : n > 4 ? 1 : 0); while (k-- > 0) en[cand.splice(Math.floor(rnd() * cand.length), 1)[0]] = 1;
  const left = {}; for (const f of S.menu) left[f] = STOCK; const used = {}, need = Math.ceil((n - Object.keys(en).length) * 0.3); let todo = n - Object.keys(en).length, nm = 0, nd = 0;
  return who.map((w, i) => {
    const G = GUESTS[w], fav = (G.like || []).filter(f => left[f] >= 36), it = itemOf(fav.length ? pick(rnd, fav) : pick(rnd, S.menu.filter(f => left[f] >= 36))), rest = S.menu.filter(f => f !== it.id && left[f] >= 24), it2 = rest.length ? itemOf(pick(rnd, rest)) : null; let q;
    if (en[i]) q = wordQ(rnd, S, it, ri(rnd, 4, 14));
    else {
      const lv = lvNow(rnd, S), op = need - nm >= todo ? 'm' : need - nd >= todo ? 'd' : need - nm > 0 && need - nd > 0 && need * 2 - nm - nd >= todo ? pick(rnd, ['m', 'd']) : '', can = k => (it2 || !TWO[k]) && (!ONLY[k] || ONLY[k] === w); todo--;
      let ids = G.main ? idsOf(S, 'shop', lv, op, k => G.q.includes(k) && can(k)) : []; if (!ids.length) ids = idsOf(S, 'shop', lv, op, can);
      const id = S.day === 1 && !i ? FIRST[lv0] : pickTopic(rnd, S, ids, used); q = makeQ(rnd, id, { who: w, it, it2, max: Math.min(36, left[it.id]), max2: it2 ? 24 : 0 }); if (q.op.includes('m')) nm++; if (q.op.includes('d')) nd++;
    }
    const items = [{ id: it.id, qty: q.qty, hot: !!it.hot }]; left[it.id] -= q.qty; if (q.qty2) { items.push({ id: it2.id, qty: q.qty2, hot: !!it2.hot }); left[it2.id] -= q.qty2; }
    return { who: w, items, q, pay: q.pay, fav: (G.like || []).includes(it.id), good: items.every(o => S.good[o.id]) };
  });
}

// ---------- 打烊、布置、隔天 ----------
function noteWord(S, w, ok) { S.words.n++; if (ok) { S.words.ok++; if (S.words.wrong[w]) { if (!--S.words.wrong[w]) delete S.words.wrong[w]; } } else S.words.wrong[w] = Math.min(9, (S.words.wrong[w] || 0) + 1); }
// 結算今天。C.done：每位客人 { who, id, word, pay, tip, res: 'ok'|'show'|'left', zero, tries }
function closeDay(S, C) {
  if (S.part !== 'shop') return null; const D = C.done, sum = k => D.reduce((a, d) => a + d[k], 0), right = D.filter(d => d.res === 'ok').length;
  for (const d of D) if (d.res !== 'left') { if (d.id === 'en') noteWord(S, d.word || '', d.tries === 0 && d.res === 'ok'); else if (has(MATH, d.id)) noteMath(S, d.id, d.res === 'show' ? 0 : d.tries ? 1 : 2); }
  const pay = sum('pay'), tip = sum('tip'), stars = (D.every(d => d.res !== 'left') ? 1 : 0) | (D.every(d => !d.zero) ? 2 : 0) | (right >= D.length * 0.8 ? 4 : 0);
  S.coins = Math.min(9999999, S.coins + pay + tip); S.stars[S.day] = stars; S.tot.coins += pay + tip; S.tot.guests += D.length; S.tot.right += right; S.part = 'deco';
  if (S.day >= LAST_DAY) for (const w of ['barton', 'kraken']) if (!S.chairs.includes(w)) S.chairs.push(w);
  return { pay, tip, stars, right, n: D.length };
}
const spotOf = id => SPOTS.find(s => s.id === id);
function buyDeco(S, id, k) { const s = spotOf(id); if (!s || !(k >= 0 && k < 3)) return 'poor'; if (S.own[id + k]) { S.deco[id] = k; return 'use'; } if (S.coins < s.p[k]) return 'poor'; S.coins -= s.p[k]; S.own[id + k] = 1; S.deco[id] = k; return 'buy'; }
function buyUp(S, id) { if (!has(UPS, id)) return 'poor'; if (S.up[id]) return 'have'; if (S.coins < UPS[id].p) return 'poor'; S.coins -= UPS[id].p; S.up[id] = 1; return 'buy'; }
function nextDay(S) { S.day++; S.part = 'garden'; S.menu = []; S.good = {}; S.gift = {}; S.cook = 0; S.today = null; for (const p of S.plots) if (p) p.r = true; }
