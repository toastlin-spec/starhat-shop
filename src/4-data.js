// ============================================================
//  數值和資料：作物、點心、客人、忙碌程度、布置（不碰畫面，Node 就能測）
// ============================================================
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
// 有種子的亂數：同一個種子每次都一樣，重新載入才會遇到同一批客人
const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

const CROPS = {
  wheat: { n: '小麥', en: 'wheat' }, strawberry: { n: '草莓', en: 'strawberry' },
  lemon: { n: '檸檬', en: 'lemon' }, mint: { n: '薄荷', en: 'mint' },
};
// n 名稱、u 量詞、p 單價、box 一盒幾個、need 要哪些作物、day 第幾天學會、hot 要現烤
const FOODS = {
  cookie: { n: '星星餅乾', s: '餅乾', u: '塊', p: 12, box: 8, need: ['wheat'], day: 1 },
  puff: { n: '泡芙', s: '泡芙', u: '個', p: 25, box: 6, need: ['wheat', 'lemon'], day: 1 },
  cake: { n: '草莓蛋糕', s: '蛋糕', u: '個', p: 45, box: 4, need: ['wheat', 'strawberry'], day: 1 },
  pie: { n: '莓果派', s: '莓果派', u: '個', p: 60, box: 4, need: ['wheat', 'strawberry'], day: 2, hot: true },
  soda: { n: '星星汽水', s: '汽水', u: '瓶', p: 30, box: 6, need: ['lemon', 'mint'], day: 3 },
  waffle: { n: '檸檬鬆餅', s: '鬆餅', u: '片', p: 35, box: 5, need: ['wheat', 'lemon'], day: 4, hot: true },
  potion: { n: '月光藥水', s: '藥水', u: '瓶', p: 80, box: 3, need: ['mint', 'strawberry'], day: 5 },
};
// 飲料不用麵粉和奶油：廚房題目裡的盤子、材料要換說法
for (const k in FOODS) { const w = FOODS[k].u === '瓶'; Object.assign(FOODS[k], { wet: w, pan: w ? '鍋' : '盤', milk: w ? '星光水' : '牛奶', cream: w ? '檸檬汁' : '鮮奶油', fat: w ? '蜂蜜' : '奶油', flour: w ? '冰糖' : '麵粉' }); }
const FOOD_IDS = Object.keys(FOODS), CROP_IDS = Object.keys(CROPS);
const STOCK = 180;                   // 做一樣點心有幾份：每位客人最多拿 40 份，10 位客人一定夠
const PLOTS = 6;

const LEVELS = {
  1: { n: '五年級・基礎', t: '多步驟、因數和倍數', ex: '一盒 6 個，4 盒再多 5 個，\n一共幾個？' },
  2: { n: '五年級・進階', t: '分數、小數、打折和百分率', ex: '8 個泡芙，一個 25 元，\n打九折，多少元？' },
  3: { n: '六年級', t: '分數除法、比、速度、原價', ex: '每隻小鹿吃 {3/4} 個，\n12 個可以分給幾隻？' },
};
// max 同時幾位、pat 一位的耐心（秒）、slow 計算時的速度、leave 會不會先離開
const PACES = {
  calm: { n: '悠閒', t: '同時 2 位客人，人也少一點', max: 2, pat: 100, slow: 0.08, leave: false, gap: 7 },
  busy: { n: '熱鬧', t: '同時 3 位客人，要顧著耐心條', max: 3, pat: 70, slow: 1 / 3, leave: false, gap: 5 },
  rush: { n: '超忙', t: '同時 4 位客人，等太久會先離開', max: 4, pat: 50, slow: 0.5, leave: true, gap: 3.5 },
};
const BAKE = 8, GREET_CD = 20;
const TIP = [0, 0.05, 0.1];          // 耐心紅、黃、綠，小費各幾成
const HARD = [1, 1, 5, 5];           // 難題小費加倍：題目難，東西買得比較少，用小費補回來
const GUESTS_OF_DAY = [4, 5, 6, 8, 8, 8, 10];
const LAST_DAY = 7;

// 客人。like：愛吃什麼；q：愛出哪些題（各級都有）
const GUESTS = {
  barton: { n: '巴頓', main: 1, like: ['cake', 'cookie'], q: ['boxpay', 'change', 'box', 'two', 'unit', 'budget', 'disc', 'disctwo', 'rate', 'timed', 'orig', 'base', 'less', 'speedd'] },
  reindeer: { n: '麋鹿王', main: 2, like: ['cake', 'pie'], q: ['share', 'bags', 'sharepay', 'unit', 'fracof', 'fracrest', 'fracsplit', 'decsplit', 'fracdiv', 'partratio', 'ratio', 'speedm', 'ribbon'] },
  kraken: { n: '克拉肯', main: 3, like: ['puff', 'soda'], q: ['hands', 'same', 'boxpay', 'bags', 'handsfrac', 'weight', 'pct', 'timem', 'decsplit', 'meet', 'decdiv', 'ratio', 'less'] },
  master: { n: '師父' }, girl: { n: '小鈴' }, baker: { n: '麵包師傅' }, grandma: { n: '花婆婆' }, guard: { n: '城門衛兵' }, penguin: { n: '小企鵝' }, kitty: { n: '毛線貓' }, ginger: { n: '薑餅人' },
};
const PASSERS = Object.keys(GUESTS).filter(k => !GUESTS[k].main);

// 廣場的布置：每個位置三種樣子
const SPOTS = [
  { id: 'lamp', n: '路燈', k: ['糖果路燈', '星星路燈', '月亮路燈'], p: [600, 900, 1200] },
  { id: 'fountain', n: '噴水池', k: ['果汁噴水池', '星光噴水池', '小鯨魚噴水池'], p: [1500, 2000, 2600] },
  { id: 'tree', n: '大樹', k: ['櫻花樹', '檸檬樹', '棉花糖樹'], p: [1000, 1400, 1800] },
  { id: 'flower', n: '花圃', k: ['鬱金香', '向日葵', '星星花'], p: [500, 700, 1000] },
  { id: 'flag', n: '彩旗', k: ['彩虹旗', '草莓旗', '星星旗'], p: [600, 800, 1000] },
  { id: 'bench', n: '長椅', k: ['餅乾長椅', '巧克力長椅', '雲朵長椅'], p: [700, 1000, 1300] },
];
const UPS = {
  oven: { n: '第二個烤箱', t: '可以同時烤兩樣', p: 2400 },
  cushion: { n: '軟軟的椅墊', t: '客人的耐心多一成', p: 1800 },
  chime: { n: '貓頭鷹風鈴', t: '招呼更快好', p: 1500 },
};
