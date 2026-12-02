import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../'); // html_hosting folder
const docsDir = path.join(rootDir, 'Docs');
const outputFile = path.join(__dirname, '../public/files.json');
// 一覧に載せる拡張子（pptxは generate-slides.mjs で画像化して表示する）
const TARGET_EXTS = ['.html', '.pptx', '.pdf'];

async function scanDocs(dir) {
  const results = [];
  const entries = await fsPromises.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const subFiles = await scanDocs(fullPath);
      results.push(...subFiles);
    } else if (
      entry.isFile() &&
      TARGET_EXTS.some(ext => entry.name.toLowerCase().endsWith(ext)) &&
      !entry.name.startsWith('~$') // Officeの一時ファイルは除外
    ) {
      // Store path relative to rootDir
      results.push(path.relative(rootDir, fullPath).replace(/\\/g, '/'));
    }
  }
  return results;
}

async function main() {
  try {
    console.log('Scanning Docs directory:', docsDir);
    if (!fs.existsSync(docsDir)) {
      console.error('Docs directory not found!');
      process.exit(1);
    }
    // OSによる走査順の違いで、毎回差分が出ないように並べ替える
    const files = (await scanDocs(docsDir)).sort();
    await fsPromises.writeFile(outputFile, JSON.stringify(files, null, 2), 'utf-8');
    console.log(`Successfully generated ${outputFile} with ${files.length} files.`);
  } catch (err) {
    console.error('Error generating file list:', err);
    process.exit(1);
  }
}

main();
