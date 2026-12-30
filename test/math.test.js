// 每一種題目各出一萬題，檢查數字乾淨、答案對。node test/math.test.js
const R = require('./lib'), assert = require('assert'); let n = 0; const t = (name, f) => { f(); n++; console.log('✓ ' + name); };
const { MATH, makeQ, checkAns, readNum, fmtAns, FOODS, FOOD_IDS, rng, TOPICS, GUESTS } = R;
const gcd = (a, b) => b ? gcd(b, a % b) : a, N = +process.env.N || 10000;
// 另外寫的分數計算器：讀算式，不用遊戲裡的計算
function calc(s) {
  let m = /^(\d+) 和 (\d+) 的最大公因數$/.exec(s); if (m) return [gcd(+m[1], +m[2]), 1];
  m = /^(\d+) 和 (\d+) 的最小公倍數$/.exec(s); if (m) return [m[1] * m[2] / gcd(+m[1], +m[2]), 1];
  let whole = false; if (/（取整數）$/.test(s)) { whole = true; s = s.replace('（取整數）', ''); }
  const tk = [...s.matchAll(/\{(?:(\d+) )?(\d+)\/(\d+)\}|(\d+(?:\.\d+)?)|([+−×÷()])/g)].map(m => m[5] || (m[4] != null ? (() => { const f = (m[4].split('.')[1] || '').length; return [Math.round(+m[4] * 10 ** f), 10 ** f]; })() : [(+(m[1] || 0)) * +m[3] + +m[2], +m[3]]));
  assert.equal(s.replace(/\{[^}]*\}|\d+(\.\d+)?|[+−×÷() ]/g, ''), '', '算式裡有看不懂的字：' + s);
  let i = 0; const red = ([a, b]) => { const g = gcd(Math.abs(a), b) || 1; return [a / g, b / g]; };
  const atom = () => { if (tk[i] === '(') { i++; const v = sum(); assert.equal(tk[i++], ')'); return v; } return tk[i++]; };
  const mul = () => { let v = atom(); while (tk[i] === '×' || tk[i] === '÷') { const o = tk[i++], w = atom(); v = red(o === '×' ? [v[0] * w[0], v[1] * w[1]] : [v[0] * w[1], v[1] * w[0]]); } return v; };
  const sum = () => { let v = mul(); while (tk[i] === '+' || tk[i] === '−') { const o = tk[i++], w = mul(); v = red([v[0] * w[1] + (o === '+' ? 1 : -1) * w[0] * v[1], v[1] * w[1]]); } return v; };
  const v = sum(); assert.equal(i, tk.length, '算式沒讀完：' + s); return whole ? [Math.floor(v[0] / v[1]), 1] : red(v);
}
const food = id => ({ id, ...FOODS[id] });
t('每一級、櫃台和廚房都有乘法題和除法題', () => { for (const lv of [1, 2, 3]) for (const at of ['shop', 'cook']) for (const op of ['m', 'd']) assert(Object.values(MATH).some(m => m.lv === lv && m.at === at && m.op.includes(op)), lv + at + op); for (const k in MATH) assert(TOPICS[MATH[k].topic], k); });
t('客人愛出的題都存在，而且每一級都有', () => { for (const g of Object.values(GUESTS)) if (g.main) { for (const k of g.q) assert(MATH[k] && MATH[k].at === 'shop', k); for (const lv of [1, 2, 3]) assert(g.q.filter(k => MATH[k].lv === lv).length >= 3, g.n + lv); } });
for (const id in MATH) t(`${id}：${N} 題`, () => {
  const seen = new Set(), M = MATH[id];
  for (let i = 0; i < N; i++) {
    const rnd = rng(i * 7919 + 13), a = FOOD_IDS[i % 7], b = FOOD_IDS[(i + 1 + i % 5) % 7], max = 12 + i % 25, c = { it: food(a), it2: food(b === a ? FOOD_IDS[(i + 1) % 7] : b), max, max2: 6 + i % 20 }, q = makeQ(rnd, id, c), say = id + ' #' + i + ' ' + JSON.stringify(q);
    assert(q.ans.d > 0 && q.ans.n > 0 && Number.isInteger(q.ans.n) && Number.isInteger(q.ans.d) && gcd(q.ans.n, q.ans.d) === 1, say);
    if (q.form === 'num') { assert(q.ans.n * 100 % q.ans.d === 0, '小數太長 ' + say); assert(q.ans.n / q.ans.d < 100000, say); } else assert(q.ans.d <= 48, '分母太大 ' + say);
    if (q.unit === '元') assert.equal(q.ans.d, 1, '錢要整數 ' + say); if (q.unit === '%') assert(q.ans.n <= 100 && q.ans.d === 1, say);
    if (M.at === 'shop') { assert(Number.isInteger(q.pay) && q.pay > 0, say); assert(Number.isInteger(q.qty) && q.qty >= 1 && q.qty <= max, '太多 ' + say); if (q.qty2) assert(q.qty2 <= c.max2 && q.qty + q.qty2 <= 40 && Number.isInteger(q.qty2), say); assert(q.say.length <= 16, '泡泡太長 ' + say); }
    const plain = (q.text + q.ask).replace(/\{([^}]*)\}/g, 'xx'); assert(plain.length <= 72, `太長 ${plain.length} ` + say); assert(!/undefined|NaN|null/.test(say), say);
    if (M.lv === 2) for (const m of q.text.matchAll(/(\d+)%/g)) assert(+m[1] <= 100, say);
    assert(q.steps.length >= 1 && q.steps.length <= 4, say); for (const s of q.steps) { const [x, y] = calc(s[1]); assert(x === s[2].n && y === s[2].d, `算式不對：${s[1]} 應該是 ${x}/${y}　` + say); }
    const z = q.steps[q.steps.length - 1][2]; assert(z.n === q.ans.n && z.d === q.ans.d, '最後一步不是答案 ' + say);
    const f = fmtAns(q), m = /^\{(?:(\d+) )?(\d+)\/(\d+)\}$/.exec(f), inp = q.form === 'num' ? f : m ? { w: m[1] || '', n: m[2], d: m[3] } : { w: f, n: '', d: '' }; assert.equal(checkAns(q, inp), 'ok', say); seen.add(q.text);
  } assert(seen.size >= 12, `變化太少：${seen.size}`);
});
t('沒填好不算答錯，也不會當掉', () => { const q = { form: 'num', ans: { n: 3, d: 4 } }, f = { form: 'frac', ans: { n: 1, d: 2 } }; for (const s of ['', '.', undefined]) assert.equal(checkAns(q, s), 'blank'); for (const s of [{ w: '', n: '', d: '' }, { w: '', n: '0', d: '0' }, { w: '', n: '3', d: '0' }, { w: '', n: '3', d: '' }, { w: '2', n: '', d: '4' }, undefined]) assert.equal(checkAns(f, s), 'blank', JSON.stringify(s)); });
t('一樣大的寫法都算對', () => { const q = { form: 'num', ans: { n: 3, d: 4 } }, f = { form: 'frac', ans: { n: 3, d: 2 } }; for (const s of ['0.75', '.75', '0.750', '00.75']) assert.equal(checkAns(q, s), 'ok'); assert.equal(checkAns(q, '0.7'), 'no'); assert.equal(checkAns(f, { w: '1', n: '1', d: '2' }), 'ok'); assert.equal(checkAns(f, { w: '', n: '3', d: '2' }), 'ok'); assert.equal(checkAns(f, { w: '', n: '6', d: '4' }), 'unsimple'); assert.equal(checkAns(f, { w: '1', n: '2', d: '4' }), 'unsimple'); assert.equal(checkAns({ form: 'frac', ans: { n: 2, d: 1 } }, { w: '2', n: '', d: '' }), 'ok'); assert.equal(checkAns({ form: 'num', ans: { n: 5, d: 1 } }, '5.'), 'ok'); });
t('飲料用「喝」，不說吃、果醬、淋', () => { let k = 0; for (const id in MATH) for (const f of ['soda', 'potion']) for (let i = 0; i < 60; i++) { if (MATH[id].dry) continue; const it = { id: f, ...FOODS[f] }, q = makeQ(rng(i * 31 + 7), id, { who: i % 2 ? 'reindeer' : 'girl', it, it2: { id: 'cookie', ...FOODS.cookie }, max: 36, max2: 24 }), w = JSON.stringify([q.say, q.text, q.ask, q.steps.map(s => s[0])]); assert(!/吃|果醬|淋/.test(w), id + w); if (/喝|果汁/.test(w)) k++; } assert(k > 50, k); });
console.log(`${n} 項都過了`);
