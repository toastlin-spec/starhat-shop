// ============================================================
//  主迴圈和輸入
// ============================================================
const GM = { S: null, slot: 1, slots: cleanSlots(readJson(KEY)), rest: cleanRest(readJson(KEY_REST)), stopWhy: '', restT: 0, touch: false,
  store(now) { const S = this.S; if (!S) return; const s = this.slots[this.slot]; if (Cloud.base && !(this.slot in Cloud.base)) Cloud.base[this.slot] = s ? s.at : 0; S.at = Math.max(Date.now(), s ? s.at + 1 : 0); this.slots[this.slot] = { at: S.at, save: JSON.parse(JSON.stringify(S)) }; writeJson(KEY, this.slots); Cloud.want[this.slot] = 1; if (now) pushCloud(this); },
  storeSet() { writeJson(KEY_SET, { muted: save.muted, musicOff: save.musicOff }); }, storeRest() { writeJson(KEY_REST, this.rest); },
  lastSlot() { return SLOT_IDS.filter(n => this.slots[n] && this.slots[n].save).sort((a, b) => this.slots[b].at - this.slots[a].at)[0] || 0; },
  open(S, n) { this.slot = n; this.S = S; X = null; Object.assign(UI, { slotMode: '', over: '', quiz: null, tale: null, res: null, night: null, cook: null, cookQ: null, cookSnd: 0, steps: 0, focus: '', fx: [], coin: null, back: '', ui0: 0 }); },
  start(n) { const S = newSave(); S.seed = Math.floor(Math.random() * 4294967295); S.id = Math.random().toString(36).slice(2, 12); this.open(S, n); UI.screen = 'setup'; this.store(true); },
  load(n) { const S = this.slots[n] && cleanSave(this.slots[n].save); if (!S) { toast('這一格讀不到'); return; } this.open(S, n); if (!S.seen.setup) UI.screen = 'setup'; else this.go(); },
  erase(n) { if (Cloud.base && !(n in Cloud.base)) Cloud.base[n] = this.slots[n].at; this.slots[n] = { at: Math.max(Date.now(), this.slots[n].at + 1), save: null }; writeJson(KEY, this.slots); Cloud.want[n] = 1; pushCloud(this); toast('刪掉了'); },
  toTitle() { this.store(true); delete Cloud.hold[this.slot]; Object.assign(UI, { ask: null, over: '', slotMode: '', quiz: null, tale: null, night: null, fx: [], screen: 'title', focus: '' }); this.S = null; X = null; SFX.click(); },
  // 說故事：說過的不再說。說完接著做 then
  tell(k, then) { const S = this.S; if (!STORY[k] || S.seen[k]) { then(); return; } UI.tale = { k, d: STORY[k], i: 0, t: 0, t0: 0, then }; UI.screen = 'story'; UI.focus = ''; },
  taleDone() { const Z = UI.tale; if (!Z) return; this.S.seen[Z.k] = 1; UI.tale = null; this.store(); Z.then(); },
  // 照存檔的時段，接著玩
  go() {
    const S = this.S, to = s => () => { UI.screen = s; UI.focus = ''; }; UI.over = ''; UI.quiz = null; UI.fx = [];
    if (S.part === 'garden') { const g = () => this.tell('m' + S.day, to('garden')); if (S.day === 1) this.tell('intro', g); else g(); } else if (S.part === 'cook') { UI.cook = S.cook && S.cook < 3 ? { t: 0, tries: 0, step: 0, st: 0, ok: 0 } : null; to('cook')(); } else if (S.part === 'shop') this.openShopNow(); else if (S.part === 'deco') this.tell('g' + S.day, to('deco')); else this.tell('n' + S.day, () => { UI.night = null; to('night')(); }); this.store(true);
  },
  toCook() { openCook(this.S); this.go(); }, toShop() { openShop(this.S); this.go(); },
  openShopNow() { openCounterView(this.S); UI.screen = 'shop'; UI.over = 'ready'; UI.focus = ''; },
  closeShop() { const C = X.C, r = closeDay(this.S, C); X = null; UI.res = { ...r, best: C.best, t: 0, snd: 0 }; UI.coin = this.S.coins; UI.screen = 'close'; UI.focus = ''; UI.fx = []; UI.quiz = null; this.store(true); setTimeout(() => SFX.clear(), 100); },
  toNight() { this.S.part = 'night'; UI.night = null; this.go(); }, nextDay() { nextDay(this.S); UI.night = null; UI.seed = ''; UI.cookQ = null; this.store(true); },
  // 第一次種的種子：包裝是英文，要配對中文
  seedQuiz(c) { const S = this.S, opts = CROP_IDS.slice().sort(() => Math.random() - 0.5); SFX.click(); speakWord(CROPS[c].en); UI.quiz = { title: '種子包上寫什麼？', text: CROPS[c].en, sub: '選出它的中文', opts: opts.map(o => CROPS[o].n), right: opts.indexOf(c), speak: CROPS[c].en, t: 0, res: null, mark: ok => { if (isWord(CROPS[c].en)) noteWord(S, CROPS[c].en, ok); }, done: () => { S.seen['seed-' + c] = 1; UI.seed = c; this.store(); } }; UI.focus = ''; },
};
Object.assign(save, (s => ({ muted: s.muted === true, musicOff: s.musicOff === true }))(obj(readJson(KEY_SET))));
const covered = () => !!(UI.over || UI.ask || UI.pinFor || GM.stopWhy);
const calcLive = () => !covered() && !UI.quiz && !!Calc.on && (UI.screen === 'shop' || UI.screen === 'cook');
const pickSong = () => ({ shop: 'shop', close: 'shop', story: 'tale', night: 'tale', end: 'tale' })[UI.screen] || 'morning';

// ---------- 每一格 ----------
function update(dt) {
  UI.t += dt; const S = GM.S; if (S && UI.screen !== 'title' && !GM.stopWhy) S.time += dt;
  if (UI.screen !== 'title' && S) { GM.restT += dt; if (GM.restT >= 1) { const w = tickRest(GM.rest, GM.restT, Date.now()); GM.restT = 0; if ((GM.saveT = (GM.saveT || 0) + 1) % 10 === 0) { GM.storeRest(); if (GM.saveT % 30 === 0) GM.store(); } if (w && !GM.stopWhy) { GM.store(true); GM.storeRest(); GM.stopWhy = w; UI.press = null; } } }
  if (GM.stopWhy) { const c = GM.rest.cfg; if (!c.on || (GM.stopWhy === 'rest' ? GM.rest.until <= Date.now() : GM.rest.key !== dayKey(new Date()) || !c.day || GM.rest.today < c.day * 60)) { GM.stopWhy = ''; SFX.star(); } } pushCloud(GM); setMusic(pickSong()); Music.duck = covered();
}
const SCREENS = { title: drawTitle, setup: drawSetup, story: drawStory, garden: drawGardenS, cook: drawCookS, shop: drawShop, close: drawClose, deco: drawDeco, night: drawNight, end: drawEnd, record: drawRecord, help: drawHelp };
function render(dt) {
  ctx.setTransform(K, 0, 0, K, 0, 0); ctx.globalAlpha = 1; ctx.lineJoin = ctx.lineCap = 'round'; layer(); Calc.on = null; Pad.r = null; const live = covered() ? 0 : dt, s = UI.screen;
  if (s === 'parent' || s === 'record') drawFront(W / 2, 1.12); if (s !== 'parent') (SCREENS[s] || drawTitle)(live); if (UI.screen === 'shop' && X && UI.over === 'ready') drawReady(); else if (UI.over === 'menu' && GM.S && s !== 'help') drawPause();
  if (GM.stopWhy && UI.screen !== 'parent') drawRest(GM.stopWhy); if (UI.screen === 'parent') drawParent(); if (UI.pinFor) drawPin(); if (UI.ask) drawConfirm(); drawToast(dt);
  if (!upright) GM.upT = 0; else if ((GM.upT = (GM.upT || 0) + dt) < 6) { const w = Math.min(620, W - 40); rrect(W / 2 - w / 2, H - 70, w, 62, 31); fillStroke('rgba(58,42,74,.94)', 4, '#ffe46b'); txt('把手機轉成橫的，畫面會更大', W / 2, H - 38, 27, '#fff'); }
  // 焦點不見了就換到主要的按鈕
  if (!UI.btns.some(b => b.id === UI.focus && !b.nokey)) { const m = UI.btns.find(b => b.main && !b.nokey) || UI.btns.find(b => !b.nokey); UI.focus = m ? m.id : ''; }
}
// ---------- 輸入 ----------
const ptAt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
const btnAt = p => { for (let i = UI.btns.length - 1, low = null; i >= -1; i--) { if (i < 0) return low; const b = UI.btns[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { if (!b.under) return b; low = low || b; } } return null; };
let pen = null;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio(); cv.focus({ preventScroll: true }); GM.touch = e.pointerType !== 'mouse'; UI.keys = false; const p = ptAt(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {} if (calcLive() && padHit(p)) { if (pen == null) { pen = e.pointerId; if (Pad.lines.length > 200) Pad.lines.shift(); Pad.lines.push([[p.x, p.y]]); } return; } const b = btnAt(p); if (b && !UI.press) UI.press = { id: b.id, pid: e.pointerId };
});
cv.addEventListener('pointermove', e => { if (e.pointerId !== pen) return; const p = ptAt(e), l = Pad.lines[Pad.lines.length - 1]; if (!l || !padHit(p)) return; const q = l[l.length - 1]; if (Math.hypot(p.x - q[0], p.y - q[1]) > 3 && l.length < 900) l.push([p.x, p.y]); });
const lift = (e, cancel) => { if (e.pointerId === pen) { pen = null; return; } if (UI.press && UI.press.pid === e.pointerId) { const id = UI.press.id; UI.press = null; if (cancel) return; const b = btnAt(ptAt(e)); if (b && b.id === id) { if (!b.nokey) UI.focus = id; Calc.typed = false; b.fn(); } } };
cv.addEventListener('pointerup', e => lift(e, false)); cv.addEventListener('pointercancel', e => lift(e, true)); cv.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());
const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
function moveFocus([a, b]) { const list = UI.btns.filter(o => !o.nokey), cur = list.find(o => o.id === UI.focus); if (!cur) return; const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2; let best = null, bs = 1e9; for (const o of list) { if (o === cur) continue; const dx = o.x + o.w / 2 - cx, dy = o.y + o.h / 2 - cy, f = dx * a + dy * b, s = Math.abs(dx * b) + Math.abs(dy * a); if (f < 8) continue; const c = f + s * 2.4; if (c < bs) { bs = c; best = o; } } if (best) { UI.focus = best.id; SFX.click(); } }
window.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, d = DIRS[c], ent = c === 'Enter' || c === 'NumpadEnter', ok = ent || c === 'Space', back = c === 'Backspace' || c === 'Delete', no = c === 'Escape', dm = /^(?:Digit|Numpad)(\d)$/.exec(c), num = dm && !e.shiftKey ? dm[1] : '', dot = c === 'Period' || c === 'NumpadDecimal', nx = c === 'Tab' || c === 'Slash' || c === 'NumpadDivide', ps = c === 'KeyP', hint = c === 'KeyH'; if (!d && !ok && !no && !back && !num && !dot && !nx && !ps && !hint) return; e.preventDefault(); audio(); GM.touch = false;
  if (UI.pinFor && num) { const b = UI.btns.find(o => o.id === 'p' + num); if (b) b.fn(); return; } if (UI.pinFor && (back || no) && UI.pin) { UI.pin = UI.pin.slice(0, -1); return; }
  if (calcLive()) { if (Calc.form === 'word' && num >= '1' && num <= '4') { const b = UI.btns.find(o => o.id === 'w' + (num - 1)); if (b && !e.repeat) b.fn(); return; } if (num || dot || back || nx) { calcKey(num || (dot ? '.' : back ? 'del' : 'next')); Calc.typed = true; return; } if (ent && Calc.typed) { if (!e.repeat) { Calc.typed = false; Calc.on.send(calcVal()); } return; } if (hint) { if (!e.repeat) Calc.on.hint(); return; } }
  if (UI.quiz && !covered() && num >= '1' && num <= '4') { const b = UI.btns.find(o => o.id === 'q' + (num - 1)); if (b && !e.repeat) b.fn(); return; }
  if (e.repeat && !d) return; if ((ps || no) && !covered() && GM.S && ['garden', 'cook', 'shop', 'deco'].includes(UI.screen) && !UI.quiz) { const s = UI.btns.filter(o => o.cancel).pop(); if (no && s) s.fn(); else { UI.over = 'menu'; UI.focus = ''; SFX.click(); } return; } if (ps && UI.over === 'menu') { UI.over = ''; return; }
  UI.keys = true; Calc.typed = false; if (d) { moveFocus(d); return; } const b = no || back ? UI.btns.filter(o => o.cancel).pop() : ok ? UI.btns.find(o => o.id === UI.focus) : null; if (b) b.fn();
});
// 切到別的畫面就暫停，客人的耐心不會偷偷變少
const autoPause = () => { UI.press = null; pen = null; if (UI.screen === 'shop' && X && !UI.over) { UI.over = 'menu'; UI.focus = ''; } };
window.addEventListener('blur', autoPause); document.addEventListener('visibilitychange', () => { if (document.hidden) { autoPause(); GM.store(true); GM.storeRest(); } }); window.addEventListener('pagehide', () => GM.store(true)); window.addEventListener('resize', resize); if (window.visualViewport) visualViewport.addEventListener('resize', resize);

let last = 0, slow = 0;
function frame(now) { requestAnimationFrame(frame); const raw = (now - last) / 1000 || 0.016; last = now; const dt = Math.min(0.05, raw); if (document.hidden) return; T += dt; if (raw > 0.03 && raw < 0.2) slow++; else slow = Math.max(0, slow - 0.5); if (slow > 140 && !lowFx) { lowFx = true; resize(); } update(dt); render(dt); }
resize(); openCloud(GM);
// 作品頁更新版本時會重新載入：回到剛剛玩的那一格
try { const hot_ = window.claude && window.claude.hot; if (hot_) { hot_.snapshot(() => { GM.store(true); return { slot: GM.S ? GM.slot : 0 }; }); hot_.ready(d => { if (d && d.slot && GM.slots[d.slot] && GM.slots[d.slot].save && !GM.S) GM.load(d.slot); }); } } catch (_) {}
if (/[?&#]test/.test(location.search + location.hash)) window.GAME = { G: GM, UI, Cloud, Calc, Pad, X: () => X, update, render, W: () => W, R: { STORY, FOODS, MATH, newSave, cleanSave, openCook, toggleMenu, recipesOf, cookQs, cookDone, openShop, dayOrders, stepCounter, answer, makeQ, rng, selOf, waiting, nextDay, buyDeco, SPOTS, KEY, calcReset, addT: d => { T += d; } } };
requestAnimationFrame(frame);
})();
</script>
</body>
</html>
