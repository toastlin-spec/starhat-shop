// ============================================================
//  算帳：直式分數、題目卡、計算機、拆步驟、草稿區
// ============================================================
const TOK = /\{(?:(\d+) )?(\d+)\/(\d+)\}|[A-Za-z0-9.%,'!?]+|[\s\S]/gu;
const setFont = size => { ctx.font = `900 ${size}px ${FONT}`; };
const toks = (s, size) => { const o = []; setFont(size); for (const m of s.matchAll(TOK)) { if (m[2]) { const fs = size * 0.78; setFont(fs); const f = Math.max(ctx.measureText(m[2]).width, ctx.measureText(m[3]).width) + size * 0.3; setFont(size); const a = m[1] ? ctx.measureText(m[1]).width + 3 : 0; o.push({ f: 1, a: m[1] || '', n: m[2], d: m[3], fw: f, aw: a, w: f + a + size * 0.28 }); } else o.push({ s: m[0], w: ctx.measureText(m[0]).width }); } return o; };
function drawTok(o, x, y, size, col) { if (!o.f) { txt(o.s, x, y, size, col, 'left'); return; } let a = x + size * 0.14; if (o.a) { txt(o.a, a, y, size, col, 'left'); a += o.aw; } const c = a + o.fw / 2, fs = size * 0.78; txt(o.n, c, y - size * 0.47, fs, col); txt(o.d, c, y + size * 0.53, fs, col); ctx.fillStyle = col; ctx.fillRect(a, y - 1.5, o.fw, Math.max(2, size * 0.09)); }
// 一行：可以有直式分數
function rich(s, x, y, size, col, align = 'center') { const L = toks(s, size), w = L.reduce((a, o) => a + o.w, 0); let a = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; for (const o of L) { drawTok(o, a, y, size, col); a += o.w; } return w; }
function richLines(s, maxW, size) { const out = []; let l = [], w = 0; for (const o of toks(s, size)) { if (o.s === '\n') { out.push(l); l = []; w = 0; continue; } if (w + o.w > maxW && l.length && !'，。！？、」）'.includes(o.s || 'x')) { out.push(l); l = []; w = 0; } l.push(o); w += o.w; } if (l.length) out.push(l); return out; }
// 兩行以上的時候，讓每一行差不多長，不會最後只剩一個字
function evenW(count, maxW) { const n = count(maxW); if (n < 2) return maxW; let w = maxW; while (w > 60 && count(w - 6) === n) w -= 6; return w; }
const richH = (L, size) => L.reduce((a, l) => a + size * (l.some(o => o.f) ? 1.95 : 1.42), 0);
function richPara(s, x, y, maxW, size, col, align = 'left') { let yy = y; for (const l of richLines(s, maxW, size)) { const h = size * (l.some(o => o.f) ? 1.95 : 1.42), w = l.reduce((a, o) => a + o.w, 0); let a = align === 'center' ? x + (maxW - w) / 2 : x; for (const o of l) { drawTok(o, a, yy + h / 2, size, col); a += o.w; } yy += h; } return yy - y; }
const fitSize = (s, w, h, sizes) => sizes.find(z => richH(richLines(s, w, z), z) <= h) || sizes[sizes.length - 1];

// ---------- 計算機 ----------
const Calc = { key: '', form: 'num', s: '', w: '', n: '', d: '', box: 'w', shake: 0, on: null };
const calcReset = (key, form) => { Object.assign(Calc, { typed: false, key, form, s: '', w: '', n: '', d: '', box: 'w', shake: 0 }); Pad.lines = []; Pad.on = false; };
const calcVal = () => Calc.form === 'frac' ? { w: Calc.w, n: Calc.n, d: Calc.d } : Calc.s;
const BOXES = ['w', 'n', 'd'];
function calcKey(k) {
  const C = Calc; if (C.form === 'word') return; if (k === 'next') { if (C.form === 'frac') { C.box = BOXES[(BOXES.indexOf(C.box) + 1) % 3]; SFX.key(); } return; }
  if (k === 'del') { if (C.form === 'frac') { if (!C[C.box] && C.box !== 'w') C.box = C.box === 'd' ? 'n' : 'w'; else C[C.box] = C[C.box].slice(0, -1); } else C.s = C.s.slice(0, -1); SFX.del(); return; }
  if (C.form === 'frac') { if (k === '.' || C[C.box].length >= 3) return; C[C.box] = C[C.box] === '0' ? k : C[C.box] + k; SFX.key(); return; }
  if (k === '.') { if (C.s.includes('.')) return; C.s = (C.s || '0') + '.'; SFX.key(); return; } const [a, b] = C.s.split('.'); if (b != null ? b.length >= 4 : a.length >= 7) return; C.s = C.s === '0' ? k : C.s + k; SFX.key();
}
// o：{ who, col 名字顏色, send(值), hint() }
function drawCalc(x, w, q, o) {
  const top = 74, ky = 374, rh = 77, g = 8, fr_ = q.form === 'frac', word = q.form === 'word', fh = fr_ ? 98 : 70, fy = ky - 10 - fh, ch = (word ? ky - 10 : fy - 10) - top; Calc.on = o; Calc.shake = Math.max(0, Calc.shake - 1 / 60);
  card(x, top, w, ch, '#fffbe6', 20); txt(o.who, x + w / 2, top + 24, 21, o.col); const iw = w - 32, body = q.text, both = body + q.ask, sz = [24, 22, 20, 18, 16].find(z => richH(richLines(body, iw, z), z) + richH(richLines(q.ask, iw, z + 1), z + 1) + 8 <= ch - 50) || 15;
  let y = top + 42; const need = richH(richLines(body, iw, sz), sz) + richH(richLines(q.ask, iw, sz + 1), sz + 1) + 8; y += Math.max(0, (ch - 50 - need) / 2); y += richPara(body, x + 16, y, iw, sz, OUT) + 8; richPara(q.ask, x + 16, y, iw, sz + 1, '#c8303f', word ? 'center' : 'left');
  if (word) { q.opts.forEach((t, i) => button('w' + i, x, ky + i * (rh + g), w, rh, t, () => o.send(String(i)), { color: ['#8fb8f0', '#ff9fb4', '#7fcf8c', '#ffc05a'][i], size: q.zh ? 30 : 29, disabled: o.no === String(i) })); return; }
  const sx = Calc.shake > 0 && !calm ? Math.sin(Calc.shake * 60) * 7 : 0; rrect(x + sx, fy, w, fh, 18); fillStroke('#fff', 5);
  if (!fr_) { const uw = rich(q.unit, x + sx + w - 16, fy + fh / 2 + 2, 24, '#8a5a3c', 'right'), tx = x + sx + w - 30 - uw; if (Calc.s) txt(Calc.s, tx, fy + fh / 2 + 2, 46, OUT, 'right'); else txt('按數字', tx - 6, fy + fh / 2 + 2, 24, '#c4b8cc', 'right'); if (Math.sin(T * 6) > 0) { ctx.fillStyle = '#7a4fe0'; ctx.fillRect(tx + 4, fy + 14, 4, fh - 28); } }
  else { const bx = x + sx, box = (k, a, b, c, d) => { const on = Calc.box === k; hot('b' + k, a - 8, k === 'n' ? fy : b - 4, c + 16, k === 'w' ? d + 8 : fh / 2, () => { Calc.box = k; SFX.key(); }, { nokey: true }); rrect(a, b, c, d, 9); fillStroke(on ? '#efe4ff' : '#f8f4ee', on ? 4 : 2.5, on ? '#7a4fe0' : '#b8a8b8'); if (Calc[k]) txt(Calc[k], a + c / 2, b + d / 2 + 1, k === 'w' ? 40 : 28, OUT); }; txt('整數', bx + 34, fy + fh / 2, 17, '#a898a8'); box('w', bx + 58, fy + 20, 74, fh - 40); box('n', bx + 160, fy + 9, 84, 35); box('d', bx + 160, fy + 54, 84, 35); ctx.fillStyle = OUT; ctx.fillRect(bx + 150, fy + fh / 2 - 2, 104, 4.5); txt(q.unit, bx + w - 14, fy + fh / 2, 22, '#8a5a3c', 'right'); }
  const kw = (w - g * 3) / 4, K = [['7', '8', '9', 'del'], ['4', '5', '6', fr_ ? 'next' : '.'], ['1', '2', '3', '0']]; K.forEach((r, j) => r.forEach((k, i) => button('k' + k, x + i * (kw + g), ky + j * (rh + g), kw, rh, k === 'del' ? '←' : k === 'next' ? '換格' : k, () => calcKey(k), { nokey: true, color: k === 'del' ? '#ff9fae' : k === '.' || k === 'next' ? '#b9a0f0' : '#f7b267', size: k === 'next' ? 23 : 38 })));
  const by = ky + 3 * (rh + g); button('kpad', x, by, kw, rh, '草稿', () => { Pad.on = !Pad.on; SFX.click(); }, { nokey: true, color: Pad.on ? '#7bd35a' : '#7ab8e8', size: 24 }); button('khint', x + kw + g, by, kw, rh, '提示', () => o.hint(), { nokey: true, color: '#7ab8e8', size: 24 }); button('ksend', x + 2 * (kw + g), by, w - 2 * (kw + g), rh, '送出', () => o.send(calcVal()), { main: true, color: '#5fcb5f', size: 34 });
}
const calcMiss = () => { Calc.shake = 0.4; if (Calc.form === 'frac') { Calc.w = Calc.n = Calc.d = ''; Calc.box = 'w'; } else Calc.s = ''; };
const blankSay = () => Calc.form === 'frac' && (Calc.n || Calc.d) ? '分子和分母都要填喔' : '先按數字，再送出';

// ---------- 拆步驟 ----------
// full：把答案也示範出來；不然只給第一步的算式，後面只說要做什麼
function drawSteps(x, y, w, q, full, t, done) {
  const L = q.steps, rows = L.map((s, i) => ({ a: `${L.length > 1 ? '①②③④'[i] + ' ' : ''}${s[0]}`, b: full ? `${s[1]} = ${stepVal(q, s, i)}` : i ? '' : `${s[1]} = ？` })), sz = 25, rh = rows.map(r => 32 + (r.b ? (r.b.includes('{') ? 54 : 40) : 0)), foot = full ? 142 : 88, h = 66 + rh.reduce((a, b) => a + b, 0) + foot; y = Math.max(70, Math.min(y, H - h - 14));
  card(x, y, w, h, '#fffdf4', 24); drawOwlW(x + 42, y + 60, 1.05, { face: 'right', t: T }); txt(full ? '咕咕算給你看' : '咕咕幫你拆開來', x + 74, y + 34, 26, '#a8662a', 'left'); let yy = y + 66;
  rows.forEach((r, i) => { const on = !full || t > i * 1.1; if (on) { txt(r.a, x + 26, yy + 14, 21, '#7a5a9a', 'left'); if (r.b) { const z = [sz, 22, 19, 16].find(z => toks(r.b, z).reduce((a, o) => a + o.w, 0) < w - 70) || 15; rich(r.b, x + 44, yy + 30 + (rh[i] - 32) / 2, z, OUT, 'left'); } } yy += rh[i]; });
  if (full) { const on = t > L.length * 1.1; if (on) { rrect(x + 22, yy + 2, w - 44, 54, 16); ctx.fillStyle = '#e4f8dc'; ctx.fill(); rich(`答案是 ${fmtAns(q)} ${q.unit}`, x + w / 2, yy + 29, 26, '#2f8a3a'); } button('stepok', x + w / 2 - 110, y + h - 76, 220, 62, on ? '我懂了' : '等一下……', () => done(), { disabled: !on, main: true, color: '#5fcb5f', size: 28 }); }
  else button('stepx', x + w / 2 - 100, y + h - 74, 200, 58, '再試一次', () => done(), { color: '#ff9f7a', size: 26, cancel: true });
}
// 步驟的數字：題目用分數就寫分數；百分率、小數題就寫小數
const stepVal = (q, s) => q.form === 'frac' || s[1].includes('{') ? fTxt(s[2]) : dTxt(s[2]);

// ---------- 草稿區：可以用手指寫 ----------
const Pad = { on: false, lines: [], cur: null, r: null };
function drawPadArea(x, y, w, h) {
  Pad.r = null; if (!Pad.on) return; Pad.r = [x + 8, y + 8, w - 16, h - 90]; card(x, y, w, h, '#fffef8', 20); ctx.save(); rrect(x + 8, y + 8, w - 16, h - 90, 14); ctx.clip(); ctx.strokeStyle = 'rgba(120,150,210,.28)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let a = x + 40; a < x + w; a += 36) { ctx.moveTo(a, y); ctx.lineTo(a, y + h); } for (let b = y + 40; b < y + h; b += 36) { ctx.moveTo(x, b); ctx.lineTo(x + w, b); } ctx.stroke();
  if (!Pad.lines.length) txt('用手指寫寫看', x + w / 2, y + (h - 80) / 2, 28, '#cfc4d6'); ctx.strokeStyle = '#3a4a9a'; ctx.lineWidth = 5; for (const l of Pad.lines) { ctx.beginPath(); l.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); if (l.length === 1) ctx.lineTo(l[0][0] + 0.1, l[0][1]); ctx.stroke(); } ctx.restore();
  hot('padbody', x, y, w, h, () => {}, { nokey: true, under: true }); button('padc', x + 16, y + h - 72, 150, 58, '擦掉', () => { Pad.lines = []; SFX.del(); }, { nokey: true, color: '#ff9f7a', size: 25 }); button('padx', x + w - 176, y + h - 72, 160, 58, '收起來', () => { Pad.on = false; SFX.click(); }, { nokey: true, color: '#b9aec8', size: 25 });
}
const padHit = p => Pad.on && Pad.r && p.x > Pad.r[0] && p.x < Pad.r[0] + Pad.r[2] && p.y > Pad.r[1] && p.y < Pad.r[1] + Pad.r[3];

// ---------- 會飛的東西：點心、金幣、字 ----------
const fx = (d, draw, delay = 0) => { if (UI.fx.length < 80) UI.fx.push({ t: -delay, d, draw }); };
function drawFx(dt) { UI.fx = UI.fx.filter(f => (f.t += dt) < f.d); for (const f of UI.fx) if (f.t >= 0) { f.draw(f.t / f.d); ctx.globalAlpha = 1; } }
const easeO = k => 1 - Math.pow(1 - k, 3);
const flyTo = (a, b, h, draw, d = 0.45, delay = 0) => fx(d, k => { const e = easeO(k); draw(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - Math.sin(k * Math.PI) * h, k); }, delay);
const popTxt = (s, x, y, size, col, d = 1.3) => fx(d, k => { ctx.globalAlpha = Math.min(1, (1 - k) * 3); txt(s, x, y - easeO(k) * 46, size, col, 'center', size * 0.28); });
const glitter = (x, y, n = 12, r = 90, cols = ['#ffe46b', '#fff', '#ff9fc4']) => { if (calm) n = 5; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rnd1(0.4), q = r * (0.6 + rnd1(0.6)); fx(0.7, k => { ctx.globalAlpha = 1 - k; const e = easeO(k); drawStar(x + Math.cos(a) * q * e, y + Math.sin(a) * q * e, 9 * (1 - k * 0.5), cols[i % cols.length], OUT, 2.5); }); } };
