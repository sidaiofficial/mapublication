import { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  List,
  Shield,
  Moon,
  Sun,
  Loader2,
  Lock,
  EyeOff,
  X,
} from 'lucide-react';
import { apiRequest, fetchProtectedPdfBytes } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export function SecureReaderPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const canvasRef = useRef(null);
  const viewerRef = useRef(null);
  const stageRef = useRef(null);
  const renderTaskRef = useRef(null);

  const [session, setSession] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [scale, setScale] = useState(1.25);
  const [tocOpen, setTocOpen] = useState(false);
  const [nightMode, setNightMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [obscured, setObscured] = useState(false);
  const [warning, setWarning] = useState('');
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState('');

  const flashWarning = useCallback((msg) => {
    setWarning(msg);
    setTimeout(() => setWarning(''), 2600);
  }, []);

  // ── 1. Request short-lived reader token & load protected PDF bytes ──
  useEffect(() => {
    let active = true;
    document.body.classList.add('reader-active');

    async function loadSecurePdf() {
      setLoading(true);
      setError('');
      try {
        const sess = await apiRequest(`/reader/session/${encodeURIComponent(slug)}`, {
          method: 'POST',
        });
        if (!active) return;
        setSession(sess);

        const bytes = await fetchProtectedPdfBytes(sess.stream_url, sess.reader_token);
        if (!active) return;

        const loadingTask = pdfjsLib.getDocument({
          data: bytes,
          disableAutoFetch: true,
          disableStream: true,
        });
        const doc = await loadingTask.promise;
        if (!active) {
          doc.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        const start = Math.min(Math.max(1, sess.last_page || 1), doc.numPages);
        setPageNum(start);
        setPageInput(String(start));

        // Responsive auto fit-to-width for phones, tablets, laptops & desktops
        try {
          const firstPage = await doc.getPage(start);
          const baseVp = firstPage.getViewport({ scale: 1 });
          const availW = Math.max(280, (stageRef.current?.clientWidth || window.innerWidth) - 32);
          const fitScale = Math.min(1.45, Math.max(0.55, +(availW / baseVp.width).toFixed(2)));
          setScale(fitScale);
        } catch {
          // keep default scale
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 402) {
          setError('PAYWALL');
        } else {
          setError(err.message || 'Unable to open secure reader.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSecurePdf();

    return () => {
      active = false;
      document.body.classList.remove('reader-active');
    };
  }, [slug]);

  // ── 2. Anti-copy, anti-print, anti-save, blur shield listeners ──────
  useEffect(() => {
    const onContextMenu = (e) => {
      e.preventDefault();
      flashWarning('Right-click is disabled in the protected reader.');
    };

    const onKeyDown = (e) => {
      const key = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      if (
        (ctrl && ['p', 's', 'c', 'u', 'a'].includes(key)) ||
        (ctrl && e.shiftKey && ['i', 'j', 'c', 's'].includes(key)) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        e.stopPropagation();
        flashWarning('Copying, saving, and printing are disabled for this edition.');
      }
      if (e.key === 'PrintScreen') {
        setObscured(true);
        flashWarning('Screen capture discouraged — copyright watermark active.');
        setTimeout(() => setObscured(false), 1800);
      }
      if (e.key === 'ArrowRight') {
        setPageNum((p) => (numPages ? Math.min(numPages, p + 1) : p));
      }
      if (e.key === 'ArrowLeft') {
        setPageNum((p) => Math.max(1, p - 1));
      }
    };

    const onCopy = (e) => {
      e.preventDefault();
      flashWarning('Content copying is disabled.');
    };

    const onBlur = () => setObscured(true);
    const onFocus = () => setObscured(false);
    const onVisChange = () => setObscured(document.hidden);

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('copy', onCopy);
    document.addEventListener('cut', onCopy);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisChange);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('cut', onCopy);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisChange);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [flashWarning, numPages]);

  // ── 3. Render active PDF page onto canvas + bake user watermark ─────
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    async function renderPage() {
      setRendering(true);
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
        }
        const page = await pdfDoc.getPage(pageNum);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, viewport.width, viewport.height);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
        if (cancelled) return;

        // Bake semi-transparent diagonal watermark directly onto canvas pixels
        const wm = session?.watermark;
        const label = `${wm?.name || user?.full_name || 'Authorized Reader'} • ${
          wm?.email || user?.email || ''
        }`;
        const sub = `MAA AKSHARA VIEW ONLY • ID:${wm?.user_id || ''} • ${new Date().toLocaleDateString('en-IN')}`;

        ctx.save();
        ctx.globalAlpha = 0.085;
        ctx.fillStyle = '#0b1b3a';
        ctx.textAlign = 'center';
        ctx.translate(viewport.width / 2, viewport.height / 2);
        ctx.rotate(-Math.PI / 6);

        const stepY = 170;
        const stepX = 360;
        for (let y = -viewport.height; y <= viewport.height; y += stepY) {
          for (let x = -viewport.width; x <= viewport.width; x += stepX) {
            ctx.font = 'bold 14px Poppins, sans-serif';
            ctx.fillText(label, x, y);
            ctx.font = '10px Poppins, sans-serif';
            ctx.fillText(sub, x, y + 16);
          }
        }
        ctx.restore();

        // Corner footer strip baked into canvas
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#475569';
        ctx.font = '9px Poppins, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(
          `Licensed View-Only Copy: ${wm?.email || user?.email || ''}`,
          viewport.width - 14,
          viewport.height - 10
        );
        ctx.restore();
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error('Render error:', err);
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    renderPage();
    setPageInput(String(pageNum));

    // Persist reading progress asynchronously
    if (session?.journal?.id) {
      apiRequest(`/reader/progress/${session.journal.id}`, {
        method: 'POST',
        body: { last_page: pageNum },
      }).catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, scale, session, user]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await viewerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const handleJump = (e) => {
    e.preventDefault();
    const target = parseInt(pageInput, 10);
    if (!Number.isNaN(target) && target >= 1 && target <= numPages) {
      setPageNum(target);
    } else {
      setPageInput(String(pageNum));
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#091224] text-white gap-3">
        <Loader2 className="h-9 w-9 animate-spin text-gold" />
        <p className="text-sm text-slate-300">Verifying license &amp; preparing secure viewer...</p>
      </div>
    );
  }

  if (error === 'PAYWALL') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper p-6 text-center dark:bg-[#0a1224]">
        <div className="card-editorial max-w-md p-8 space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/20 text-gold-dark dark:text-gold">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-navy dark:text-white">
            Payment Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Only the Index/Preview page is available for free. Unlock this journal via Razorpay to
            access the complete edition inside our secure reader.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link to={`/journals/${slug}`} className="btn-gold w-full">
              View Free Index &amp; Unlock
            </Link>
            <Link to="/dashboard" className="btn-outline w-full">
              Go to My Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper p-6 text-center dark:bg-[#0a1224]">
        <div className="card-editorial max-w-md p-8 space-y-4">
          <h1 className="font-serif text-2xl font-bold text-rose-600">Unable to Open Reader</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{error}</p>
          <button onClick={() => navigate(`/journals/${slug}`)} className="btn-navy w-full">
            Return to Journal Page
          </button>
        </div>
      </div>
    );
  }

  const journal = session?.journal;
  const progressPct = numPages ? Math.round((pageNum / numPages) * 100) : 0;

  return (
    <div
      ref={viewerRef}
      className="protected-surface flex h-screen flex-col overflow-hidden bg-[#0e1628] text-white select-none"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* ── Top Reader Toolbar ────────────────────────────────────── */}
      <header className="z-30 flex items-center justify-between gap-2 border-b border-white/10 bg-navy-deep px-3 py-2.5 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            to={`/journals/${slug}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:border-gold hover:text-gold"
            title="Exit reader"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <button
            onClick={() => setTocOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-gold hover:text-gold"
          >
            <List className="h-4 w-4" />
            <span className="hidden sm:inline">Contents</span>
          </button>
          <div className="min-w-0 hidden md:block">
            <h1 className="truncate font-serif text-sm font-semibold text-white">
              {journal?.title}
            </h1>
            <p className="truncate text-[10px] text-gold">
              {journal?.volume} {journal?.issue} • View-Only Protected Edition
            </p>
          </div>
        </div>

        {/* Page Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            disabled={pageNum <= 1}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 disabled:opacity-35 hover:border-gold"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <form onSubmit={handleJump} className="flex items-center gap-1 text-xs">
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-11 rounded-md border border-white/20 bg-white/10 py-1 text-center text-xs font-semibold text-white focus:border-gold focus:outline-none"
            />
            <span className="text-slate-400">/ {numPages}</span>
          </form>

          <button
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
            disabled={pageNum >= numPages}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 disabled:opacity-35 hover:border-gold"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Zoom & Tools */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setScale((s) => Math.max(0.7, +(s - 0.15).toFixed(2)))}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 hover:border-gold"
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="hidden lg:inline text-[11px] font-mono text-slate-300 w-10 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale((s) => Math.min(2.2, +(s + 0.15).toFixed(2)))}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 hover:border-gold"
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            onClick={() => setNightMode((n) => !n)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
              nightMode ? 'border-gold text-gold' : 'border-white/15 text-slate-300'
            } hover:border-gold`}
            title="Toggle night reading filter"
          >
            {nightMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            onClick={toggleFullscreen}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 hover:border-gold"
            title="Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="h-0.5 w-full bg-white/10">
        <div
          className="h-full bg-gold transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Warning Toast */}
      {warning && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-gold/60 bg-navy px-4 py-2 text-xs font-medium text-white shadow-2xl">
          <Shield className="h-4 w-4 text-gold" />
          {warning}
        </div>
      )}

      {/* ── Body: TOC Sidebar + Protected Canvas Stage ────────────── */}
      <div className="relative flex flex-1 overflow-hidden">
        {tocOpen && (
          <aside className="z-20 flex w-72 shrink-0 flex-col border-r border-white/10 bg-navy text-sm shadow-2xl absolute inset-y-0 left-0 md:static">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="font-serif font-semibold text-gold">Table of Contents</span>
              <button onClick={() => setTocOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              <button
                onClick={() => {
                  setPageNum(1);
                  setTocOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/10"
              >
                Cover Page (p. 1)
              </button>
              <button
                onClick={() => {
                  setPageNum(Math.min(2, numPages));
                  setTocOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/10"
              >
                Index / Contents (p. 2)
              </button>
              <div className="my-2 border-t border-white/10" />
              {(journal?.toc || []).map((item) => (
                <button
                  key={item.id || item.serial_no}
                  onClick={() => {
                    setPageNum(Math.min(Math.max(1, item.start_page || 1), numPages));
                    setTocOpen(false);
                  }}
                  className={`w-full rounded-lg px-3 py-2.5 text-left transition ${
                    pageNum === item.start_page
                      ? 'bg-gold/20 text-gold'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <p className="text-xs font-medium leading-snug line-clamp-2">
                    {item.serial_no}. {item.title}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {item.authors} • pp. {item.page_range}
                  </p>
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* Canvas Scroll Area */}
        <div
          ref={stageRef}
          className="relative flex-1 overflow-auto p-3 sm:p-6 lg:p-8 flex justify-center items-start"
        >
          <div
            className={`relative rounded-lg shadow-2xl transition duration-200 ${
              nightMode ? 'invert hue-rotate-180 contrast-90' : ''
            } ${obscured ? 'blur-xl' : ''}`}
          >
            <canvas ref={canvasRef} className="block rounded-lg bg-white" />
            {rendering && (
              <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/40">
                <Loader2 className="h-7 w-7 animate-spin text-navy" />
              </div>
            )}
          </div>

          {/* Privacy Shield when window loses focus */}
          {obscured && (
            <div className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center bg-navy/70 text-center text-white backdrop-blur-md">
              <EyeOff className="h-10 w-10 text-gold mb-2" />
              <p className="font-serif text-xl font-bold">Protected View Paused</p>
              <p className="mt-1 text-xs text-slate-300">
                Return focus to this window to continue reading.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Footer Security Notice ────────────────────────────────── */}
      <footer className="flex items-center justify-between border-t border-white/10 bg-navy-deep px-4 py-1.5 text-[10px] text-slate-400">
        <span className="inline-flex items-center gap-1.5 truncate">
          <Shield className="h-3 w-3 text-emerald-400 shrink-0" />
          Licensed to {user?.email} • Download, print &amp; copy disabled
        </span>
        <span className="shrink-0 font-mono">
          {progressPct}% read
        </span>
      </footer>
    </div>
  );
}
