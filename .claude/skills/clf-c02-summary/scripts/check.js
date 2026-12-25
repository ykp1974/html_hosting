// 指定フォルダ（既定はカレント）の HTML について、主なタグの開きと閉じの数を比べる。
// 使い方: node check.js [フォルダ]
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.';
const tags = ['div', 'section', 'table', 'thead', 'tbody', 'ul', 'ol', 'li', 'h2', 'h3', 'tr', 'td', 'th', 'main', 'header', 'a', 'span', 'strong', 'p'];
let ng = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) {
  const s = (fs.readFileSync(path.join(dir, f), 'utf8').split(/<body[\s>]/)[1]) || '';
  const bad = tags.filter(t => {
    const o = (s.match(new RegExp('<' + t + '[\\s>]', 'g')) || []).length;
    const c = (s.match(new RegExp('</' + t + '>', 'g')) || []).length;
    return o !== c;
  });
  const done = s.includes('out-scope') || /CLF-C02 の範囲外/.test(s);
  if (bad.length) ng++;
  console.log(`${bad.length ? 'NG' : 'OK'} ${done ? '[仕分け済]' : '[未処理]  '} ${f}${bad.length ? '  不一致: ' + bad.join(',') : ''}`);
}
process.exit(ng ? 1 : 0);
