import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Library, History, Eye, BookOpen, LogIn } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCard from '../components/BookCard';

export default function LibraryPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('library');
  const [data, setData] = useState({ libraryBooks: [], readingHistory: [], recentlyViewed: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get('/user/library')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <Library className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">My Library</h1>
        <p className="text-sm text-slate-500">
          Sign in to access your personal library, reading history, and synced page progress across devices.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-sm shadow-md"
        >
          <LogIn className="w-4 h-4" /> Sign In to Continue
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">My Library</h1>
        <p className="text-sm text-slate-500 mt-1">
          Your saved study collection, reading progress, and recently viewed books
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-200 pb-3">
        <button
          onClick={() => setTab('library')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            tab === 'library'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          <Library className="w-4 h-4" />
          Saved Collection ({data.libraryBooks.length})
        </button>
        <button
          onClick={() => setTab('history')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            tab === 'history'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          <History className="w-4 h-4" />
          Reading History ({data.readingHistory.length})
        </button>
        <button
          onClick={() => setTab('recent')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            tab === 'recent'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          <Eye className="w-4 h-4" />
          Recently Viewed ({data.recentlyViewed.length})
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : tab === 'library' ? (
        data.libraryBooks.length === 0 ? (
          <EmptyState
            title="Your library is empty"
            subtitle="Add textbooks or start reading any PDF to see it here."
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {data.libraryBooks.map((book) => (
              <BookCard key={book._id} book={book} />
            ))}
          </div>
        )
      ) : tab === 'history' ? (
        data.readingHistory.length === 0 ? (
          <EmptyState
            title="No reading history yet"
            subtitle="Open any PDF in the StudyBook reader to track your last read page."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.readingHistory.map((item) => {
              const pct = Math.min(100, Math.round((item.lastPage / item.totalPages) * 100));
              return (
                <div
                  key={item.book._id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold">
                        {item.book.classLevel}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(item.lastReadAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 truncate">{item.book.title}</h3>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-500">
                        <span>
                          Page {item.lastPage} of {item.totalPages}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-purple-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/read/${item.book._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0"
                  >
                    <BookOpen className="w-4 h-4" /> Resume
                  </Link>
                </div>
              );
            })}
          </div>
        )
      ) : data.recentlyViewed.length === 0 ? (
        <EmptyState
          title="No recently viewed books"
          subtitle="Books you open will appear here for quick access."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {data.recentlyViewed.map((book) => (
            <BookCard key={book._id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState({ title, subtitle }) {
  return (
    <div className="text-center py-16 bg-slate-50 rounded-3xl border border-dashed border-slate-200 space-y-3">
      <p className="text-base font-bold text-slate-800">{title}</p>
      <p className="text-sm text-slate-500">{subtitle}</p>
      <Link
        to="/categories"
        className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold"
      >
        Browse Books
      </Link>
    </div>
  );
}
