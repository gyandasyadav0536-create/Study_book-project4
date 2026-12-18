import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Bookmark,
  BookmarkCheck,
  Download,
  List,
  X,
} from 'lucide-react';
import api, { resolveAssetUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export default function PdfReaderPage() {
  const { id } = useParams();
  const { user, showToast } = useAuth();

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);

  const [book, setBook] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [scale, setScale] = useState(1.15);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bookmarkedPages, setBookmarkedPages] = useState([]);
  const [showBookmarksPanel, setShowBookmarksPanel] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState('');

  // Load book metadata + initial reading progress
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');

    api
      .get(`/books/${id}`)
      .then(async (res) => {
        if (!mounted) return;
        const loadedBook = res.data.book;
        setBook(loadedBook);

        const savedProgress = res.data.readingProgress;
        const localPage = parseInt(localStorage.getItem(`studybook_page_${id}`) || '1', 10);
        const startPage = savedProgress?.lastPage || localPage || 1;

        if (savedProgress?.bookmarkedPages) {
          setBookmarkedPages(savedProgress.bookmarkedPages);
        } else {
          try {
            const localBm = JSON.parse(localStorage.getItem(`studybook_bm_${id}`) || '[]');
            setBookmarkedPages(localBm);
          } catch {
            setBookmarkedPages([]);
          }
        }

        const pdfUrl = resolveAssetUrl(loadedBook.pdfUrl);
        const loadingTask = pdfjsLib.getDocument(pdfUrl);
        const pdf = await loadingTask.promise;
        if (!mounted) return;

        setPdfDoc(pdf);
        setNumPages(pdf.numPages);
        const clampedStart = Math.min(Math.max(1, startPage), pdf.numPages);
        setCurrentPage(clampedStart);
        setPageInput(String(clampedStart));
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Unable to load PDF document.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  // Render current PDF page onto canvas
  const renderPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current) return;
    setRendering(true);
    try {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }

      const page = await pdfDoc.getPage(currentPage);
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      const outputScale = window.devicePixelRatio || 1;

      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;

      const renderContext = {
        canvasContext: context,
        transform,
        viewport,
      };

      const task = page.render(renderContext);
      renderTaskRef.current = task;
      await task.promise;
    } catch (err) {
      if (err?.name !== 'RenderingCancelledException') {
        console.error('PDF render error:', err);
      }
    } finally {
      setRendering(false);
    }
  }, [pdfDoc, currentPage, scale]);

  useEffect(() => {
    renderPage();
  }, [renderPage]);

  // Persist last read page
  useEffect(() => {
    if (!pdfDoc || !book) return;
    setPageInput(String(currentPage));
    localStorage.setItem(`studybook_page_${id}`, String(currentPage));

    if (user) {
      const timer = setTimeout(() => {
        api
          .put(`/books/${id}/progress`, {
            lastPage: currentPage,
            totalPages: numPages,
          })
          .catch(() => {});
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [currentPage, numPages, pdfDoc, book, id, user]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') goToPage(currentPage + 1);
      if (e.key === 'ArrowLeft') goToPage(currentPage - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const goToPage = (p) => {
    const clamped = Math.min(Math.max(1, p), numPages);
    setCurrentPage(clamped);
  };

  const handlePageJump = (e) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed);
    }
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen is not supported in this browser.', 'info');
    }
  };

  const isCurrentPageBookmarked = bookmarkedPages.some((b) => b.page === currentPage);

  const togglePageBookmark = async () => {
    if (user) {
      try {
        const { data } = await api.post(`/books/${id}/page-bookmarks`, {
          page: currentPage,
          label: `Page ${currentPage}`,
        });
        setBookmarkedPages(data.progress.bookmarkedPages || []);
        showToast(data.added ? `Bookmarked Page ${currentPage}` : `Removed Page ${currentPage} bookmark`);
      } catch (err) {
        showToast(err.message, 'error');
      }
    } else {
      let next;
      if (isCurrentPageBookmarked) {
        next = bookmarkedPages.filter((b) => b.page !== currentPage);
        showToast(`Removed Page ${currentPage} bookmark`);
      } else {
        next = [...bookmarkedPages, { page: currentPage, label: `Page ${currentPage}` }].sort(
          (a, b) => a.page - b.page
        );
        showToast(`Bookmarked Page ${currentPage}`);
      }
      setBookmarkedPages(next);
      localStorage.setItem(`studybook_bm_${id}`, JSON.stringify(next));
    }
  };

  const handleDownload = async () => {
    if (!book?.allowDownload) return;
    try {
      const { data } = await api.post(`/books/${book._id}/download`);
      const url = resolveAssetUrl(data.pdfUrl);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${book.title.replace(/[^a-z0-9]/gi, '_')}.pdf`;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div
      ref={containerRef}
      className={`flex flex-col bg-slate-900 text-white ${
        isFullscreen ? 'h-screen' : 'min-h-[calc(100vh-4rem)]'
      }`}
    >
      {/* Reader Toolbar */}
      <div className="bg-slate-950/90 border-b border-slate-800 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={book ? `/book/${book._id}` : '/'}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            title="Back to book"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm font-bold truncate max-w-[160px] sm:max-w-xs">
              {book?.title || 'Loading PDF...'}
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              {book?.subject} {book?.classLevel ? `• ${book.classLevel}` : ''}
            </p>
          </div>
        </div>

        {/* Page Navigation */}
        <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-2 py-1">
          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="p-1.5 rounded-lg hover:bg-slate-800 disabled:opacity-40"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <form onSubmit={handlePageJump} className="flex items-center gap-1.5 text-xs">
            <input
              type="number"
              min={1}
              max={numPages}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-12 text-center bg-slate-800 border border-slate-700 rounded-lg py-1 text-white font-bold focus:outline-none focus:border-blue-500"
            />
            <span className="text-slate-400 font-semibold">/ {numPages}</span>
          </form>
          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= numPages}
            className="p-1.5 rounded-lg hover:bg-slate-800 disabled:opacity-40"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Zoom, Bookmark, Fullscreen */}
        <div className="flex items-center gap-1.5">
          <div className="hidden sm:flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl px-1.5 py-1">
            <button
              onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
              className="p-1.5 rounded-lg hover:bg-slate-800"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold px-1.5 min-w-[46px] text-center">
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={() => setScale((s) => Math.min(2.5, +(s + 0.15).toFixed(2)))}
              className="p-1.5 rounded-lg hover:bg-slate-800"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={togglePageBookmark}
            title="Bookmark this page"
            className={`p-2 rounded-xl transition-colors ${
              isCurrentPageBookmarked
                ? 'bg-purple-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            {isCurrentPageBookmarked ? (
              <BookmarkCheck className="w-4 h-4" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
          </button>

          <button
            onClick={() => setShowBookmarksPanel((v) => !v)}
            title="View bookmarked pages"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
          >
            <List className="w-4 h-4" />
            <span className="hidden md:inline">{bookmarkedPages.length}</span>
          </button>

          {book?.allowDownload && (
            <button
              onClick={handleDownload}
              title="Download PDF"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
            >
              <Download className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Zoom Bar */}
      <div className="sm:hidden flex items-center justify-center gap-4 bg-slate-900 border-b border-slate-800 py-1.5 text-xs">
        <button
          onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800"
        >
          <ZoomOut className="w-3.5 h-3.5" /> Zoom Out
        </button>
        <span className="font-bold">{Math.round(scale * 100)}%</span>
        <button
          onClick={() => setScale((s) => Math.min(2.5, +(s + 0.15).toFixed(2)))}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800"
        >
          <ZoomIn className="w-3.5 h-3.5" /> Zoom In
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* PDF Canvas Scroll Area */}
        <div className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center items-start bg-slate-800/60">
          {loading ? (
            <div className="my-20 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-slate-300 font-medium">Loading PDF document...</p>
            </div>
          ) : error ? (
            <div className="my-16 p-6 rounded-2xl bg-rose-950/60 border border-rose-700 text-rose-200 max-w-md text-center space-y-3">
              <p className="font-bold">Could not open PDF</p>
              <p className="text-xs">{error}</p>
              <Link
                to="/"
                className="inline-block px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Return Home
              </Link>
            </div>
          ) : (
            <div className="relative shadow-2xl rounded-lg overflow-hidden bg-white">
              {rendering && (
                <div className="absolute inset-0 bg-white/40 backdrop-blur-[1px] flex items-center justify-center z-10">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              <canvas ref={canvasRef} className="block" />
            </div>
          )}
        </div>

        {/* Bookmarked Pages Drawer */}
        {showBookmarksPanel && (
          <aside className="w-72 bg-slate-950 border-l border-slate-800 p-4 flex flex-col gap-3 z-30">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-purple-400" />
                Page Bookmarks
              </h2>
              <button
                onClick={() => setShowBookmarksPanel(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bookmarkedPages.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No bookmarked pages yet. Click the bookmark icon in the toolbar to save a page.
              </p>
            ) : (
              <div className="space-y-2 overflow-y-auto">
                {bookmarkedPages.map((bm) => (
                  <button
                    key={bm.page}
                    onClick={() => {
                      goToPage(bm.page);
                      setShowBookmarksPanel(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
                      bm.page === currentPage
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-900 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span>{bm.label || `Page ${bm.page}`}</span>
                    <span className="text-[11px] opacity-75">Pg {bm.page}</span>
                  </button>
                ))}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
