import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../api/client';
import BookCard from '../components/BookCard';
import CategoryCard from '../components/CategoryCard';

const CLASS_FILTERS = ['All', 'Class 12', 'Class 10', 'Class 8', 'Class 6', 'Competitive'];

export default function CategoriesPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [classFilter, setClassFilter] = useState(searchParams.get('classLevel') || 'All');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'newest');

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const params = {
      sort: sortBy,
    };
    if (slug) params.category = slug;
    if (searchParams.get('q')) params.q = searchParams.get('q');
    if (classFilter && classFilter !== 'All') params.classLevel = classFilter;
    if (searchParams.get('trending') === 'true') params.trending = 'true';
    if (searchParams.get('recommended') === 'true') params.recommended = 'true';

    api
      .get('/books', { params })
      .then((res) => {
        if (mounted) setBooks(res.data.books || []);
      })
      .catch(() => {
        if (mounted) setBooks([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug, searchParams, classFilter, sortBy]);

  const activeCategory = categories.find((c) => c.slug === slug);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (query.trim()) {
      next.set('q', query.trim());
    } else {
      next.delete('q');
    }
    setSearchParams(next);
  };

  const clearFilters = () => {
    setQuery('');
    setClassFilter('All');
    setSortBy('newest');
    navigate('/categories');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {activeCategory ? activeCategory.name : 'Explore Categories & Library'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {activeCategory?.description ||
              'Browse NCERT, CBSE, State Board, Class 1 to 12, and Competitive Exam books.'}
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-96">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, subject, author..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      {/* Category Grid (when on /categories without specific slug) */}
      {!slug && categories.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-800">All Categories</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {categories.map((cat) => (
              <CategoryCard key={cat._id} category={cat} />
            ))}
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200/80 rounded-2xl p-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
          {CLASS_FILTERS.map((cls) => (
            <button
              key={cls}
              onClick={() => setClassFilter(cls)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                classFilter === cls
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {(slug || searchParams.get('q') || classFilter !== 'All') && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none"
          >
            <option value="newest">Newest First</option>
            <option value="popular">Most Popular</option>
            <option value="title">Title A-Z</option>
          </select>
        </div>
      </div>

      {/* Books Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">
            {loading ? 'Loading books...' : `${books.length} Book${books.length === 1 ? '' : 's'} Found`}
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-72 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="text-center py-16 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
            <p className="text-base font-bold text-slate-700">No books matched your search.</p>
            <p className="text-sm text-slate-500 mt-1">Try clearing filters or searching a different keyword.</p>
            <button
              onClick={clearFilters}
              className="mt-4 px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold"
            >
              Show All Books
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {books.map((book) => (
              <BookCard key={book._id} book={book} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
