import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Download,
  Eye,
  FileText,
  Layers,
  Plus,
  Check,
  Tag,
} from 'lucide-react';
import api, { resolveAssetUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function BookDetailPage() {
  const { id } = useParams();
  const { isBookSaved, isBookInLibrary, toggleBookmark, toggleLibrary, showToast } = useAuth();
  const [book, setBook] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .get(`/books/${id}`)
      .then((res) => {
        if (!mounted) return;
        setBook(res.data.book);
        setProgress(res.data.readingProgress);
      })
      .catch((err) => {
        if (mounted) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id]);

  const handleDownload = async () => {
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
      setBook((prev) => ({ ...prev, downloads: data.downloads }));
      showToast('Download started.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="h-80 rounded-3xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-lg font-bold text-rose-600">{error || 'Book not found'}</p>
        <Link to="/" className="inline-flex items-center gap-2 text-blue-600 font-bold">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </div>
    );
  }

  const saved = isBookSaved(book._id);
  const inLibrary = isBookInLibrary(book._id);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <Link
        to="/categories"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Library
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Cover */}
        <div className="md:col-span-4">
          <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-slate-100 shadow-md">
            {book.coverUrl ? (
              <img
                src={resolveAssetUrl(book.coverUrl)}
                alt={book.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-600 to-purple-600 p-6 flex flex-col justify-between text-white">
                <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold self-start">
                  {book.classLevel}
                </span>
                <div>
                  <h2 className="text-xl font-extrabold">{book.title}</h2>
                  <p className="text-sm text-blue-100 mt-1">{book.subject}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="md:col-span-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {book.category && (
                <Link
                  to={`/categories/${book.category.slug}`}
                  className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100"
                >
                  {book.category.name}
                </Link>
              )}
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700">
                {book.classLevel}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                {book.subject}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {book.title}
            </h1>
            <p className="text-sm font-semibold text-slate-500">By {book.author}</p>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {book.description || 'Comprehensive digital study material available for instant reading.'}
            </p>

            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <FileText className="w-3.5 h-3.5 text-blue-600" /> Pages
                </div>
                <p className="text-lg font-extrabold text-slate-900 mt-0.5">{book.pageCount || 10}</p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Eye className="w-3.5 h-3.5 text-purple-600" /> Views
                </div>
                <p className="text-lg font-extrabold text-slate-900 mt-0.5">{book.views || 0}</p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" /> Downloads
                </div>
                <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                  {book.allowDownload ? book.downloads || 0 : 'Locked'}
                </p>
              </div>
            </div>

            {book.tags?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Tag className="w-3.5 h-3.5 text-slate-400" />
                {book.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/categories?q=${encodeURIComponent(tag)}`}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-600"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
            <Link
              to={`/read/${book._id}`}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-md transition-all"
            >
              <BookOpen className="w-4 h-4" />
              {progress?.lastPage > 1 ? `Continue Reading (Page ${progress.lastPage})` : 'Read PDF Now'}
            </Link>

            <button
              onClick={() => toggleLibrary(book._id)}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold border transition-colors ${
                inLibrary
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {inLibrary ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {inLibrary ? 'In My Library' : 'Add to Library'}
            </button>

            <button
              onClick={() => toggleBookmark(book._id)}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold border transition-colors ${
                saved
                  ? 'bg-purple-50 border-purple-200 text-purple-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
              {saved ? 'Bookmarked' : 'Bookmark'}
            </button>

            {book.allowDownload && (
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
