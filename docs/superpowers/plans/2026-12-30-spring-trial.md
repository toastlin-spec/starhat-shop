# 糖霜魔法屋・春天試玩版 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 可以從第 1 天玩到第 7 天的《糖霜魔法屋》春天：花園、廚房、熱鬧櫃台、布置、屋頂看星星，三級算數和英文招呼。

**Architecture:** 規則（出題、一天的安排、櫃台、存檔）是不碰畫面的純函式，Node 直接測；畫面每一格重畫，按鈕每一格重新登記（沿用第七篇）。`src/` 分檔由 `build.sh` 接成一個 `index.html`。

**Tech Stack:** Canvas 2D、Web Audio、Node 測試、Playwright 試玩。沒有外部函式庫；字體 Chiron GoRound TC 從 Google Fonts 載入，載不到就用系統字體。

**Spec:** `docs/設計文件.md`（春天的部分；夏秋冬、英文訂單不在這次）

## Global Constraints

- 全部繁體中文；不動前九篇的檔案和存檔（存檔鍵 `starhat_shop_v1`、`starhat_shop_rest`、`starhat_shop_set`）。
- 畫布高 720、寬 960～1560；手機橫放、平板、電腦都要能玩。
- 忙碌程度：悠閒 2 位／100 秒／計算時 0.08 倍；熱鬧 3 位／70 秒／1/3 倍（預設）；超忙 4 位／50 秒／1/2 倍，只有超忙客人會先離開。
- 乘法、除法每天各至少三成。應付、找錢的答案一定是整數元。分數接受相等的寫法。第二級百分率不超過 100%。
- 答錯第一次拆步驟、第二次示範完整算法且沒有小費；不扣錢、不倒店；故事照天數前進，不看成績。
- 熱食烤 8 秒；英文招呼冷卻 20 秒；一天 7～9 分鐘。

## Review Focus

1. 數字鍵空白就按送出、或輸入 `.`、`0/0`、`3/0`：不算答錯，也不能當掉（任務 1）。
2. 開店到一半關掉再回來：從同一天的開店重來，客人和庫存一樣，錢不會重複拿（任務 2、3）。
3. 種的東西湊不出三樣點心：花婆婆補上，不會卡在廚房（任務 2）。
4. 手機切到別的 App 再回來：自動暫停，耐心條不能在背景跑完（任務 5）。
5. 開店中途改算數級別或忙碌程度：下一天才生效，今天的客人不變（任務 3）。

## 檔案

| 檔案 | 負責 |
|---|---|
| `src/1-head.html` | 頁首、畫布縮放（改自第七篇） |
| `src/2-art.js` `3-audio.js` `6a-sprites.js` `8-cloud.js` | 從第七篇原樣複製（8 只改「過了幾關」那句） |
| `src/3b-words.js` | 單字庫（第七篇的 519 字＋開店用字） |
| `src/3c-songs.js` | 新的音效和三首曲子 |
| `src/4-data.js` | 作物、點心、客人、忙碌程度、布置、升級 |
| `src/4b-math.js` | 三級出題、檢查答案、拆步驟 |
| `src/4c-story.js` | 七天的故事 |
| `src/5-day.js` | 種植、廚房、當天的客人和訂單、結算、買布置 |
| `src/5b-counter.js` | 櫃台：耐心、拿東西、烤箱、算帳、招呼 |
| `src/5c-save.js` | 存檔、合併、家長時間 |
| `src/6b-food.js` `6c-places.js` | 點心、作物、客人；店面、花園、廚房、廣場、屋頂 |
| `src/7-menus.js` `7b-calc.js` `7c-screens.js` `7d-shop.js` | 按鈕和家長設定；計算機、草稿、分數；各個畫面；櫃台畫面 |
| `src/9-main.js` | 主迴圈、輸入、存檔時機 |

### Task 1: 三級出題

**Files:** Create `src/4-data.js`, `src/4b-math.js`, `test/lib.js`, `test/math.test.js`

**Interfaces（Produces）:**
- `MATH[id] = { lv: 1|2|3, at: 'shop'|'cook', topic, op: 'm'|'d'|'md', make(rnd, c) }`；`c = { it, it2, max }`（`it` 有 `n, u, p` 名稱、量詞、單價；`max` 是庫存）
- `makeQ(rnd, id, c) → { id, lv, topic, op, say, text, ask, unit, ans: {n, d}, form: 'num'|'frac', steps: [[說明, 算式, 值]], qty, qty2, pay }`；分數在文字裡寫成 `{3/4}`、`{1 3/4}`
- `TOPICS[topic] = 中文名`；`readNum(form, input) → {n,d}|null`；`checkAns(q, input) → 'blank'|'ok'|'unsimple'|'no'`；`fmtAns(q) → string`

- [ ] 寫測試 `test/math.test.js`：每個題型用 10,000 個種子，檢查 `ans.d > 0`、`ans.n > 0`、最簡、`form:'num'` 時小數最多兩位且小於 100000、`pay` 是正整數、`qty ≤ max`、最後一步的值等於答案、題目不超過 70 字、第二級百分率不超過 100
- [ ] 同檔：獨立重算。把每題的 `steps` 算式用另一個分數計算器算一次，值要一樣
- [ ] 同檔：`checkAns` 對 `''`、`'.'`、`{w:'',n:'0',d:'0'}`、`{n:'3',d:'0'}` 回傳 `'blank'`；`2/4` 對 `1/2` 回傳 `'unsimple'`；`0.750` 對 `3/4` 回傳 `'ok'`
- [ ] 跑 `node test/math.test.js`，看到失敗 → 寫題型 → 通過
  - 第一級：盒裝再加、兩樣各買、找錢、平分、最多幾袋、最少一樣多、單價；廚房：食譜放大、切方塊、分盤
  - 第二級：打折、百分率、幾分之幾、小數容量、平分成小數、分數平分、烤的時間；廚房：分數乘整數、分數相加、小數乘小數、分數的分數
  - 第三級：比、按比分、分數除法、小數除法、公因數、公倍數、原價、速度；廚房：分數除法、比、基準量、雞兔

### Task 2: 一天的安排和存檔

**Files:** Create `src/5-day.js`, `src/5c-save.js`, `test/day.test.js`

**Interfaces:**
- Consumes: `makeQ`, `MATH`
- Produces: `newSave()`, `cleanSave(raw)`, `cleanSlots`, `mergeSlots`, `cleanRest`, `tickRest`, `dayKey`；`S = { v, id, at, time, lv, pace, mix, day, part, coins, plots[6], bag{}, menu[], good{}, seed, deco{}, own{}, up{}, seen{}, chairs[], stars{}, math{}, words{}, today }`，`part` 是 `'garden'|'cook'|'shop'|'deco'|'night'`
- `harvest(S)`、`plant(S, i, crop)`、`recipesOf(S)`、`fillBag(S) → string[]`（花婆婆補的作物）、`setMenu(S, ids)`、`cookQs(S) → Q[3]`、`dayOrders(S) → Order[]`、`closeDay(S, C) → 結算`、`buyDeco(S, spot, k)`、`buyUp(S, id)`、`nextDay(S)`
- `Order = { who, items: [{ id, qty, hot }], q, pay }`；`dayOrders` 只看 `S`，同一個 `S` 每次結果一樣

- [ ] 寫測試：500 個種子 × 3 級 × 7 天，每天乘除各 ≥ 30%、每樣點心的總量 ≤ 庫存、主要客人在自己的日子一定出現、客人數 `4,5,6,8,8,8,10`
- [ ] 測試：`dayOrders(S)` 連叫兩次 `deepEqual`；存檔轉 JSON 再讀回來也一樣
- [ ] 測試：背包全空時 `fillBag` 後 `recipesOf` 至少三樣能做；每一種種法都不會卡住
- [ ] 測試：壞存檔（`null`、陣列、`NaN`、未知的鍵）不會當掉；兩台合併用比較晚的
- [ ] 看到失敗 → 實作 → 通過

### Task 3: 熱鬧櫃台

**Files:** Create `src/5b-counter.js`, `test/counter.test.js`

**Interfaces:**
- Produces: `newCounter(orders, { pace, up }) → C`；`stepCounter(C, dt)`；`pickGuest(C, i)`；`pickItem(C, id) → 'got'|'bake'|'busy'|'wrong'|''`；`takeOven(C, k)`；`answer(C, input) → 'blank'|'ok'|'unsimple'|'hint'|'show'`；`passShown(C)`；`greet(C, ok)`；`C.ev` 是這一格發生的事；`C.over`
- `moodOf(g) → 2|1|0`（剩一半以上、兩成以上、其他）；小費 10%／5%／0，最少 5 元

- [ ] 測試：選到還沒算完的客人時，耐心用慢的速度；沒有選就用原本的速度
- [ ] 測試：兩次答錯後 `show`，`passShown` 後客人照樣付錢、小費 0；`blank` 不算次數
- [ ] 測試：拿錯東西扣 3 秒；熱食 8 秒後才能拿；烤箱滿了回 `'busy'`；第二個烤箱升級後能放兩個
- [ ] 測試：悠閒、熱鬧耐心歸零還是會買；超忙會離開，而且最後一定會打烊
- [ ] 測試：`greet(C, true)` 全部補 25%；20 秒內不能再按
- [ ] 模擬：每題想 20 秒、答對七成、動作各 1.5 秒，熱鬧 3 級 × 7 天 × 40 次，平均歸零 ≤ 1 位，開店平均 ≤ 5 分鐘
- [ ] 看到失敗 → 實作、調秒數 → 通過

### Task 4: 畫面

**Files:** Create `src/1-head.html`, `src/3b-words.js`, `src/3c-songs.js`, `src/4c-story.js`, `src/6b-food.js`, `src/6c-places.js`, `src/7-menus.js`, `src/7b-calc.js`, `src/7c-screens.js`, `src/7d-shop.js`, `build.sh`, `test/shot.js`

**Interfaces（Produces）:** `drawFood(id, x, y, s)`、`drawCrop(id, x, y, s, grow)`、`drawGuest(who, x, y, s, mood)`；`rich(s, x, y, size, col, align)`、`richPara(s, x, y, w, lh, size, col) → 高度`；`Calc = { form, s, w, n, d, box }`、`drawCalc(x, y, w, h, q, st, onSend)`；`UI.screen` 有 `title, setup, story, garden, cook, shop, close, deco, night, end, record, help, parent`

- [ ] 照第七篇的 `UI.btns` 做法畫每個畫面；櫃台的位置照 `docs/櫃台示意圖.png`
- [ ] `test/shot.js 寬 高 名字`：每個畫面都能直接跳進去拍，三種大小：1280×720、844×390、1024×768，沒有錯誤訊息
- [ ] 一張一張看：沒有字被切掉、沒有東西疊住、按鈕不小於 44px

### Task 5: 串起來試玩

**Files:** Create `src/9-main.js`, `test/play.js`, `test/cloud.js`, `README.md`

- [ ] `test/play.js`：自動玩家只按畫面上的按鈕，從標題玩到第 7 天的結尾；三級算數各一次；每天記錄模擬時間
- [ ] 同檔：開店到一半重新載入，要回到同一天的開店，而且錢沒有變；背景時耐心不動；連按送出不會重複收錢
- [ ] 同檔：鍵盤輸入數字、`/` 換格、Enter 送出；觸控按得到每一顆鍵
- [ ] `test/cloud.js`：改自第七篇，五種情況都過
- [ ] 發佈成作品頁（只有本人看得到），開啟 `db` 和 `user`，確認能玩
