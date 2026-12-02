import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, LayoutGrid, Maximize, Minimize } from 'lucide-react';

// scripts/generate-slides.mjs が出力する manifest.json の形
type Slide = { src: string | null; thumb: string | null; w: number; h: number };
type SlideDeck = { id: string; title: string; partial: boolean; slides: Slide[] };
type Manifest = Record<string, SlideDeck>;

type Props = {
  file: string;        // 例: Docs/G検定/.../xxx.pptx
  downloadUrl: string; // 元のpptxを取得するURL
};

export default function SlideViewer({ file, downloadUrl }: Props) {
  const [params, setParams] = useSearchParams();
  const [deck, setDeck] = useState<SlideDeck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showThumbs, setShowThumbs] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const touchStartX = useRef<number | null>(null);

  // ページ番号はURLの ?p= に持たせ、再読み込みしても同じページに戻れるようにする
  const total = deck?.slides.length ?? 0;
  const rawPage = Number(params.get('p') ?? '1');
  const page = total > 0 ? Math.min(Math.max(Number.isFinite(rawPage) ? rawPage : 1, 1), total) : 1;
  const index = page - 1;

  const goTo = useCallback(
    (p: number) => {
      if (total === 0) return;
      const next = Math.min(Math.max(p, 1), total);
      setParams(
        prev => {
          const np = new URLSearchParams(prev);
          np.set('p', String(next));
          return np;
        },
        { replace: true }
      );
    },
    [setParams, total]
  );

  // スライド情報の読み込み（ファイルが変わったときは呼び出し側で key を変えて作り直す）
  useEffect(() => {
    fetch('/slides/manifest.json')
      .then(res => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: Manifest) => {
        const found = data[file];
        if (found) setDeck(found);
        else setError('このファイルのスライド画像が見つかりません。ビルド時の変換に失敗した可能性があります。');
      })
      .catch(err => setError(`スライド情報を読み込めませんでした（${err.message}）`));
  }, [file]);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else containerRef.current.requestFullscreen?.();
  }, []);

  // キーボード操作
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goTo(page + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goTo(page - 1);
      } else if (e.key === 'Home') {
        goTo(1);
      } else if (e.key === 'End') {
        goTo(total);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goTo, page, total, toggleFullscreen]);

  // 全画面状態の追跡（Escで抜けた場合にも追従する）
  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // 前後のスライドを先読みして、ページ送りを速くする
  useEffect(() => {
    if (!deck) return;
    [index - 1, index + 1].forEach(i => {
      const src = deck.slides[i]?.src;
      if (src) new Image().src = src;
    });
  }, [deck, index]);

  // サムネイル一覧で、表示中のスライドが見える位置までスクロールする
  useEffect(() => {
    if (showThumbs) thumbRefs.current[index]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [showThumbs, index]);

  // スワイプ操作（左右に50px以上動かしたらページ送り）
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 50) return;
    goTo(dx < 0 ? page + 1 : page - 1);
  };

  if (error) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-4 text-slate-500 p-8 text-center">
        <p>{error}</p>
        <a href={downloadUrl} download className="inline-flex items-center gap-2 text-indigo-600 hover:underline">
          <Download className="w-4 h-4" /> 元のpptxをダウンロード
        </a>
      </div>
    );
  }

  if (!deck) {
    return <div className="w-full h-full flex items-center justify-center text-slate-400 animate-pulse">Loading slides...</div>;
  }

  const slide = deck.slides[index];
  const btn = 'p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-30 disabled:hover:bg-transparent';

  return (
    <div ref={containerRef} className="w-full h-full flex flex-col bg-slate-900 select-none">
      {deck.partial && (
        <div className="bg-amber-100 text-amber-800 text-sm px-4 py-2 flex-shrink-0">
          このpptxには画像以外の内容（文字・表など）が含まれるため、表示が元と異なる場合があります。正確な内容は元ファイルで確認してください。
        </div>
      )}

      {/* スライド本体 */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center p-4"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {slide?.src ? (
          <img
            key={slide.src}
            src={slide.src}
            width={slide.w}
            height={slide.h}
            alt={`${deck.title} ${page}枚目`}
            className="max-w-full max-h-full object-contain rounded shadow-2xl bg-white"
            draggable={false}
          />
        ) : (
          <div className="text-slate-400">このスライドには表示できる画像がありません</div>
        )}

        {/* 左右の半分をクリックしてもページ送りできるようにする */}
        <button
          aria-label="前のスライド"
          onClick={() => goTo(page - 1)}
          disabled={page <= 1}
          className="absolute left-0 top-0 h-full w-1/4 flex items-center justify-start pl-3 opacity-0 hover:opacity-100 transition-opacity disabled:hidden"
        >
          <span className="p-2 rounded-full bg-black/40 text-white"><ChevronLeft className="w-7 h-7" /></span>
        </button>
        <button
          aria-label="次のスライド"
          onClick={() => goTo(page + 1)}
          disabled={page >= total}
          className="absolute right-0 top-0 h-full w-1/4 flex items-center justify-end pr-3 opacity-0 hover:opacity-100 transition-opacity disabled:hidden"
        >
          <span className="p-2 rounded-full bg-black/40 text-white"><ChevronRight className="w-7 h-7" /></span>
        </button>
      </div>

      {/* サムネイル一覧 */}
      {showThumbs && (
        <div className="flex-shrink-0 flex gap-2 overflow-x-auto px-4 py-3 bg-slate-950/60">
          {deck.slides.map((s, i) => (
            <button
              key={i}
              ref={el => { thumbRefs.current[i] = el; }}
              onClick={() => goTo(i + 1)}
              className={`relative flex-shrink-0 w-32 rounded overflow-hidden border-2 transition-colors ${i === index ? 'border-indigo-400' : 'border-transparent hover:border-slate-500'}`}
            >
              {s.thumb ? (
                <img src={s.thumb} alt={`${i + 1}枚目`} loading="lazy" className="w-full aspect-video object-cover bg-white" />
              ) : (
                <div className="w-full aspect-video bg-slate-700" />
              )}
              <span className="absolute bottom-0 right-0 text-[10px] px-1 bg-black/60 text-white">{i + 1}</span>
            </button>
          ))}
        </div>
      )}

      {/* 操作バー */}
      <div className="flex-shrink-0 flex items-center justify-between gap-2 px-4 py-2 bg-slate-950 text-slate-300 text-sm">
        <div className="flex items-center gap-1">
          <button onClick={() => setShowThumbs(v => !v)} className={btn} title="サムネイル一覧">
            <LayoutGrid className="w-5 h-5" />
          </button>
          <a href={downloadUrl} download className={btn} title="元のpptxをダウンロード">
            <Download className="w-5 h-5" />
          </a>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => goTo(page - 1)} disabled={page <= 1} className={btn} title="前へ（←）">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="tabular-nums min-w-[4.5rem] text-center">{page} / {total}</span>
          <button onClick={() => goTo(page + 1)} disabled={page >= total} className={btn} title="次へ（→）">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <button onClick={toggleFullscreen} className={btn} title="全画面（F）">
          {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}
