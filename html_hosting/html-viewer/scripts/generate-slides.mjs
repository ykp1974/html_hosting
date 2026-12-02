// Docs配下の .pptx からスライド画像を取り出し、WebPに変換して public/slides に出力する。
// 対象は「1スライド＝1枚の画像」で作られたpptx（NotebookLMなどの画像貼り付け型）。
// 出力:
//   public/slides/<id>/001.webp      … 表示用（最大幅1920px）
//   public/slides/<id>/t001.webp     … サムネイル（幅320px）
//   public/slides/manifest.json      … pptxのパス → スライド情報
// 元ファイルの内容ハッシュが前回と同じなら変換を省略する。
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../'); // html_hosting フォルダ
const docsDir = path.join(rootDir, 'Docs');
const outRoot = path.join(__dirname, '../public/slides');
const manifestFile = path.join(outRoot, 'manifest.json');

const MAX_WIDTH = 1920;
const THUMB_WIDTH = 320;

async function scanPptx(dir) {
  const results = [];
  const entries = await fsPromises.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await scanPptx(fullPath)));
    } else if (
      entry.isFile() &&
      entry.name.toLowerCase().endsWith('.pptx') &&
      !entry.name.startsWith('~$') // Officeの一時ファイルは除外
    ) {
      results.push(fullPath);
    }
  }
  return results;
}

// rels ファイルから { rId: { target, type } } を作る
function parseRels(xml) {
  const map = {};
  for (const m of xml.matchAll(/<Relationship\b[^>]*>/g)) {
    const tag = m[0];
    const id = tag.match(/\bId="([^"]+)"/)?.[1];
    const target = tag.match(/\bTarget="([^"]+)"/)?.[1];
    const type = tag.match(/\bType="([^"]+)"/)?.[1] ?? '';
    if (id && target) map[id] = { target, type };
  }
  return map;
}

// 相対パス（../media/image1.png など）を zip 内の絶対パスに直す
function resolveZipPath(baseDir, target) {
  if (target.startsWith('/')) return target.slice(1);
  return path.posix.normalize(path.posix.join(baseDir, target));
}

// presentation.xml の並び順どおりに、各スライドのxmlパスを返す
async function getSlideOrder(zip) {
  const presXml = await zip.file('ppt/presentation.xml')?.async('string');
  const presRelsXml = await zip.file('ppt/_rels/presentation.xml.rels')?.async('string');
  if (!presXml || !presRelsXml) throw new Error('presentation.xml が見つかりません');
  const rels = parseRels(presRelsXml);
  const order = [];
  for (const m of presXml.matchAll(/<p:sldId\b[^>]*>/g)) {
    const rId = m[0].match(/\br:id="([^"]+)"/)?.[1];
    const rel = rId && rels[rId];
    if (rel) order.push(resolveZipPath('ppt', rel.target));
  }
  return order;
}

// 1スライド分：最も大きい画像を代表画像とし、画像以外の内容があるかも調べる
async function extractSlide(zip, slidePath) {
  const slideXml = (await zip.file(slidePath)?.async('string')) ?? '';
  const relsPath = path.posix.join(
    path.posix.dirname(slidePath), '_rels', path.posix.basename(slidePath) + '.rels'
  );
  const relsXml = (await zip.file(relsPath)?.async('string')) ?? '';
  const rels = parseRels(relsXml);

  let best = null;
  for (const rel of Object.values(rels)) {
    if (!rel.type.endsWith('/image')) continue;
    const imgPath = resolveZipPath(path.posix.dirname(slidePath), rel.target);
    const file = zip.file(imgPath);
    if (!file) continue;
    const buf = await file.async('nodebuffer');
    if (!best || buf.length > best.length) best = buf;
  }

  // テキストや表・グラフがあれば「画像だけのスライド」ではない
  const hasText = /<a:t>[^<]*\S[^<]*<\/a:t>/.test(slideXml);
  const hasOther = /<(a:tbl|c:chart|dgm:relIds)\b/.test(slideXml);
  return { image: best, imageOnly: !!best && !hasText && !hasOther };
}

async function convertPptx(fullPath, relPath, id, hash) {
  const outDir = path.join(outRoot, id);
  await fsPromises.rm(outDir, { recursive: true, force: true });
  await fsPromises.mkdir(outDir, { recursive: true });

  const zip = await JSZip.loadAsync(await fsPromises.readFile(fullPath));
  const order = await getSlideOrder(zip);

  const slides = [];
  let partial = false;
  for (let i = 0; i < order.length; i++) {
    const { image, imageOnly } = await extractSlide(zip, order[i]);
    if (!imageOnly) partial = true;
    if (!image) {
      // 画像が無いスライドは表示できないので空として記録する
      slides.push({ src: null, thumb: null, w: 16, h: 9 });
      continue;
    }
    const num = String(i + 1).padStart(3, '0');
    const main = await sharp(image)
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(path.join(outDir, `${num}.webp`));
    await sharp(image)
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .webp({ quality: 60 })
      .toFile(path.join(outDir, `t${num}.webp`));
    slides.push({
      src: `/slides/${id}/${num}.webp`,
      thumb: `/slides/${id}/t${num}.webp`,
      w: main.width,
      h: main.height,
    });
  }

  return {
    id,
    hash,
    title: path.basename(relPath).replace(/\.pptx$/i, ''),
    partial,
    slides,
  };
}

async function main() {
  if (!fs.existsSync(docsDir)) {
    console.error('Docs directory not found!');
    process.exit(1);
  }
  await fsPromises.mkdir(outRoot, { recursive: true });

  let prev = {};
  try {
    prev = JSON.parse(await fsPromises.readFile(manifestFile, 'utf-8'));
  } catch {
    // 初回は前回の情報なし
  }

  const files = (await scanPptx(docsDir)).sort();
  const manifest = {};
  let converted = 0;
  let failed = 0;

  for (const fullPath of files) {
    const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
    // URLに日本語を含めないよう、パスのハッシュをフォルダ名にする
    const id = crypto.createHash('sha1').update(relPath).digest('hex').slice(0, 12);
    const hash = crypto.createHash('sha1').update(await fsPromises.readFile(fullPath)).digest('hex');

    const old = prev[relPath];
    if (old && old.hash === hash && old.id === id && fs.existsSync(path.join(outRoot, id))) {
      manifest[relPath] = old;
      continue;
    }

    try {
      manifest[relPath] = await convertPptx(fullPath, relPath, id, hash);
      converted++;
      const m = manifest[relPath];
      console.log(`変換: ${relPath} (${m.slides.length}枚${m.partial ? '、画像以外の内容あり' : ''})`);
    } catch (err) {
      failed++;
      console.error(`変換失敗: ${relPath}`, err);
    }
  }

  // 元のpptxが消えたスライドフォルダを掃除する
  const keepIds = new Set(Object.values(manifest).map(m => m.id));
  for (const entry of await fsPromises.readdir(outRoot, { withFileTypes: true })) {
    if (entry.isDirectory() && !keepIds.has(entry.name)) {
      await fsPromises.rm(path.join(outRoot, entry.name), { recursive: true, force: true });
    }
  }

  await fsPromises.writeFile(manifestFile, JSON.stringify(manifest, null, 2), 'utf-8');
  console.log(
    `スライド生成完了: ${files.length}ファイル（変換 ${converted}、再利用 ${files.length - converted - failed}、失敗 ${failed}）`
  );
  // 1ファイルの失敗でサイト全体のビルドを止めないよう、終了コードは0のままにする
}

main();
