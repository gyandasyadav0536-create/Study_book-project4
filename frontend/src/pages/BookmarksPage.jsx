import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, LogIn } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCard from '../components/BookCard';

export default function BookmarksPage() {
  const { user } = useAuth();
  const [savedBooks, setSavedBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    api
      .get('/user/library')
      .then((res) => setSavedBooks(res.data.savedBooks || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, user?.savedBooks?.length]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
          <Bookmark className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">Saved Books & Bookmarks</h1>
        <p className="text-sm text-slate-500">
          Sign in to save your favourite textbooks and competitive exam guides.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-sm shadow-md"
        >
          <LogIn className="w-4 h-4" /> Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Bookmarks & Favourites</h1>
        <p className="text-sm text-slate-500 mt-1">
          Quick access to your starred textbooks and reference guides
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : savedBooks.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 rounded-3xl border border-dashed border-slate-200 space-y-3">
          <p className="text-base font-bold text-slate-800">No bookmarked books yet</p>
          <p className="text-sm text-slate-500">Tap the bookmark icon on any book card to save it here.</p>
          <Link
            to="/categories"
            className="inline-block px-5 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-bold"
          >
            Explore Books
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {savedBooks.map((book) => (
            <BookCard key={book._id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}
