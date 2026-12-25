// 再構成した本文を、元のサマリ HTML に組み込む。
// 使い方: node splice.js <対象HTML> <本文フラグメント> <共通CSS> [追加CSS]
//   - 元の <head> とスタイルは残し、</style> の直前に共通CSS（と追加CSS）を足す
//   - <body> から末尾までを、フラグメント（<body> で始まり </html> で終わる）に置き換える
const fs = require('fs');
const [target, frag, cssFile, extraCss] = process.argv.slice(2);
if (!target || !frag || !cssFile) {
  console.error('使い方: node splice.js <対象HTML> <本文フラグメント> <共通CSS> [追加CSS]');
  process.exit(1);
}
let s = fs.readFileSync(target, 'utf8');
let css = fs.readFileSync(cssFile, 'utf8');
if (extraCss) css += fs.readFileSync(extraCss, 'utf8');
const body = fs.readFileSync(frag, 'utf8').trim();
if (s.includes('CLF-C02 仕分け用')) throw new Error('すでに処理済み: ' + target);
if (!body.startsWith('<body') || !body.endsWith('</html>')) throw new Error('フラグメントは <body> で始まり </html> で終わること');
const st = s.lastIndexOf('</style>');
const bi = s.search(/<body[\s>]/);
if (st < 0 || bi < 0 || st > bi) throw new Error('構造が想定と違う（</style> か <body> がない）: ' + target);
s = s.slice(0, st) + css + '    ' + s.slice(st, bi) + body + '\n';
fs.writeFileSync(target, s);
console.log('OK', target);
