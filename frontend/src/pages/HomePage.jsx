import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  TrendingUp,
  Clock,
  BookMarked,
  GraduationCap,
  ArrowRight,
  Flame,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCard from '../components/BookCard';
import CategoryCard from '../components/CategoryCard';

const QUICK_CHIPS = ['NCERT', 'SSC', 'UPSC', 'Class 12', 'Class 10', 'Mathematics', 'Science'];

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeClass, setActiveClass] = useState('');

  useEffect(() => {
    let mounted = true;
    api
      .get('/books/home')
      .then((res) => {
        if (!mounted) return;
        setData(res.data);
        if (res.data.classCollections?.length > 0) {
          setActiveClass(res.data.classCollections[0].classLevel);
        }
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
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/categories?q=${encodeURIComponent(q)}` : '/categories');
  };

  const selectedCollection =
    data?.classCollections?.find((c) => c.classLevel === activeClass) ||
    data?.classCollections?.[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-12">
      {/* Welcome Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white p-6 sm:p-10 lg:p-12 shadow-xl">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-purple-400/20 blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold text-blue-50">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>
              {user
                ? `Welcome back, ${user.name.split(' ')[0]}! Ready to study?`
                : 'Your Modern Digital Textbook & Exam Prep Hub'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            Learn Smarter with{' '}
            <span className="text-blue-200">StudyBook</span>
          </h1>

          <p className="text-sm sm:text-base text-blue-100/95 max-w-2xl leading-relaxed">
            Access NCERT, CBSE, State Board textbooks, and competitive exam guides for SSC, UPSC, Railway, and Banking — with an interactive PDF reader, page bookmarks, and progress sync.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="pt-1">
            <div className="flex flex-col sm:flex-row gap-2.5 bg-white p-2 rounded-2xl shadow-lg">
              <div className="flex-1 flex items-center gap-2.5 px-3">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search books, subjects, authors, or exams..."
                  className="w-full py-2 text-sm sm:text-base text-slate-800 placeholder-slate-400 focus:outline-none bg-transparent"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold text-sm transition-all shadow-sm shrink-0"
              >
                Search Library
              </button>
            </div>
          </form>

          {/* Quick Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-blue-100/80">Popular:</span>
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => navigate(`/categories?q=${encodeURIComponent(chip)}`)}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-white/15 hover:bg-white/25 text-white transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      </section>

      {loading && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* Popular Categories */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Popular Categories
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Explore curated school boards and competitive exam tracks
                </p>
              </div>
              <Link
                to="/categories"
                className="inline-flex items-center gap-1 text-sm font-bold text-blue-600 hover:text-purple-600 transition-colors"
              >
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {data.popularCategories.map((cat) => (
                <CategoryCard key={cat._id} category={cat} />
              ))}
            </div>
          </section>

          {/* Class-wise Book Collections */}
          {data.classCollections?.length > 0 && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      Class-wise Book Collections
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Filter textbooks by class or exam level
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {data.classCollections.map((col) => (
                  <button
                    key={col.classLevel}
                    onClick={() => setActiveClass(col.classLevel)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                      activeClass === col.classLevel
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    {col.classLevel} ({col.count})
                  </button>
                ))}
              </div>

              {selectedCollection && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {selectedCollection.books.map((book) => (
                    <BookCard key={book._id} book={book} />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Trending Books */}
          {data.trending?.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Flame className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      Trending Books
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Most read study materials this week
                    </p>
                  </div>
                </div>
                <Link
                  to="/categories?trending=true"
                  className="inline-flex items-center gap-1 text-sm font-bold text-blue-600 hover:text-purple-600"
                >
                  See all <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {data.trending.map((book) => (
                  <BookCard key={book._id} book={book} />
                ))}
              </div>
            </section>
          )}

          {/* Recommended Study Materials */}
          {data.recommended?.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <BookMarked className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      Recommended Study Materials
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Handpicked by educators for top exam performance
                    </p>
                  </div>
                </div>
                <Link
                  to="/categories?recommended=true"
                  className="inline-flex items-center gap-1 text-sm font-bold text-blue-600 hover:text-purple-600"
                >
                  Explore <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {data.recommended.map((book) => (
                  <BookCard key={book._id} book={book} />
                ))}
              </div>
            </section>
          )}

          {/* Recently Added Books */}
          {data.recentlyAdded?.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      Recently Added Books
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Freshly uploaded textbooks and notes
                    </p>
                  </div>
                </div>
                <Link
                  to="/categories"
                  className="inline-flex items-center gap-1 text-sm font-bold text-blue-600 hover:text-purple-600"
                >
                  Browse Library <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {data.recentlyAdded.map((book) => (
                  <BookCard key={book._id} book={book} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
