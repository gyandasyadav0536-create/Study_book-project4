import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Bookmark, Download, Eye, Plus, Check } from 'lucide-react';
import { resolveAssetUrl } from '../api/client';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function BookCard({ book, compact = false }) {
  const { isBookSaved, isBookInLibrary, toggleBookmark, toggleLibrary, showToast } = useAuth();
  const saved = isBookSaved(book._id);
  const inLibrary = isBookInLibrary(book._id);

  const handleDownload = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!book.allowDownload) {
      showToast('Download is restricted for this title.', 'info');
      return;
    }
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
      showToast('Download started.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBookmark = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark(book._id);
  };

  const handleLibrary = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleLibrary(book._id);
  };

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-200 flex flex-col overflow-hidden">
      {/* Cover Image */}
      <Link to={`/book/${book._id}`} className="relative block aspect-[3/4] bg-slate-100 overflow-hidden">
        {book.coverUrl ? (
          <img
            src={resolveAssetUrl(book.coverUrl)}
            alt={book.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-600 to-purple-600 p-4 flex flex-col justify-between text-white">
            <span className="text-xs font-semibold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full self-start">
              {book.classLevel}
            </span>
            <div>
              <p className="font-bold text-base leading-snug line-clamp-3">{book.title}</p>
              <p className="text-xs text-blue-100 mt-1">{book.subject}</p>
            </div>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-blue-700 shadow-sm backdrop-blur-sm">
            {book.classLevel}
          </span>
          <button
            onClick={handleBookmark}
            title={saved ? 'Remove bookmark' : 'Bookmark book'}
            className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm backdrop-blur-sm transition-colors ${
              saved
                ? 'bg-purple-600 text-white'
                : 'bg-white/90 text-slate-600 hover:text-purple-600'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Category pill */}
        {book.category?.name && (
          <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-lg text-[10px] font-semibold bg-slate-900/75 text-white backdrop-blur-sm">
            {book.category.name}
          </span>
        )}
      </Link>

      {/* Details */}
      <div className={`p-3.5 flex-1 flex flex-col ${compact ? 'gap-1.5' : 'gap-2'}`}>
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-purple-600">
          <span className="truncate">{book.subject}</span>
          <span className="flex items-center gap-1 text-slate-400 shrink-0">
            <Eye className="w-3 h-3" />
            {book.views || 0}
          </span>
        </div>

        <Link to={`/book/${book._id}`} className="block">
          <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
            {book.title}
          </h3>
        </Link>

        <p className="text-xs text-slate-500 truncate">by {book.author}</p>

        {/* Actions */}
        <div className="mt-auto pt-2.5 flex items-center gap-2">
          <Link
            to={`/read/${book._id}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition-all shadow-sm"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Read PDF
          </Link>

          <button
            onClick={handleLibrary}
            title={inLibrary ? 'In My Library' : 'Add to My Library'}
            className={`p-2 rounded-xl border text-xs font-semibold transition-colors ${
              inLibrary
                ? 'bg-blue-50 border-blue-200 text-blue-600'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {inLibrary ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </button>

          {book.allowDownload && (
            <button
              onClick={handleDownload}
              title="Download PDF"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50/50 transition-colors"
            >
              <Download className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
