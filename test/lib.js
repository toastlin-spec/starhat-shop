// 把規則檔接起來，讓 Node 可以測（不碰畫面）
const fs = require('fs'), path = require('path'), src = path.join(__dirname, '..', 'src');
const files = ['3b-words.js', '4-data.js', '4b-math.js', '4c-story.js', '5-day.js', '5b-counter.js', '5c-save.js'].filter(f => fs.existsSync(path.join(src, f)));
const code = files.map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
const names = new Set(); for (const m of code.matchAll(/^(?:const|function|let)\s+([^=(;]+(?:=[^;]*?,\s*[A-Z_]+\s*(?==))?)/gm)) for (const w of m[1].matchAll(/[A-Za-z_]\w*/g)) names.add(w[0]);
for (const m of code.matchAll(/^const .*$/gm)) for (const w of m[0].matchAll(/(?:const |, )([A-Za-z_]\w*) = /g)) names.add(w[1]);
module.exports = new Function(code + `\nconst out_ = {}; for (const k of ${JSON.stringify([...names])}) { try { out_[k] = eval(k); } catch (_) {} } return out_;`)();
