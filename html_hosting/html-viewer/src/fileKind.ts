// ファイルの種類を拡張子で判定する（一覧のアイコンとビューアの切り替えに使う）
export type FileKind = 'html' | 'slides' | 'pdf';

export function getFileKind(file: string): FileKind {
  const lower = file.toLowerCase();
  if (lower.endsWith('.pptx')) return 'slides';
  if (lower.endsWith('.pdf')) return 'pdf';
  return 'html';
}

// 表示用に拡張子を取り除く
export function stripExt(name: string): string {
  return name.replace(/\.(html|pptx|pdf)$/i, '');
}
