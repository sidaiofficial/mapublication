import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2, Eye } from 'lucide-react';
import { resolveApiPath } from '../lib/api.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

/**
 * Renders ONLY the server-extracted single Index/Preview PDF page onto a
 * protected HTML5 <canvas>. Never fetches the full journal PDF.
 */
export function PreviewPdfCanvas({ slug, title }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let doc = null;

    async function renderPreview() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(resolveApiPath(`/api/journals/${encodeURIComponent(slug)}/preview-pdf`), {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Preview page not available.');
        const bytes = await res.arrayBuffer();
        if (cancelled) return;

        doc = await pdfjsLib.getDocument({ data: bytes }).promise;
        if (cancelled) return;

        const page = await doc.getPage(1);
        const containerWidth = Math.max(260, (containerRef.current?.clientWidth || 520) - 8);
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(1.5, containerWidth / baseViewport.width);
        const viewport = page.getViewport({ scale });

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, viewport.width, viewport.height);

        await page.render({ canvasContext: ctx, viewport }).promise;
        if (cancelled) return;

        // Subtle preview watermark baked onto canvas
        ctx.save();
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = '#0b1b3a';
        ctx.translate(viewport.width / 2, viewport.height / 2);
        ctx.rotate(-Math.PI / 6);
        ctx.textAlign = 'center';
        ctx.font = 'bold 20px Poppins, sans-serif';
        ctx.fillText('FREE INDEX PREVIEW', 0, 0);
        ctx.font = '11px Poppins, sans-serif';
        ctx.fillText('PURCHASE TO READ FULL JOURNAL', 0, 20);
        ctx.restore();
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load preview page.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    renderPreview();

    return () => {
      cancelled = true;
      if (doc) doc.destroy();
    };
  }, [slug]);

  return (
    <div
      ref={containerRef}
      className="protected-surface relative flex min-h-[260px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1 dark:border-[#24325a]"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {loading && (
        <div className="flex flex-col items-center gap-2 py-14 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
          <span className="text-xs">Loading free Index preview...</span>
        </div>
      )}
      {error && (
        <div className="flex flex-col items-center gap-2 py-12 text-center px-4 text-xs text-slate-500">
          <Eye className="h-5 w-5 text-slate-400" />
          <span>{error}</span>
        </div>
      )}
      <canvas
        ref={canvasRef}
        aria-label={`${title} free index preview page`}
        className={`max-w-full rounded-lg ${loading || error ? 'hidden' : 'block'}`}
      />
    </div>
  );
}
