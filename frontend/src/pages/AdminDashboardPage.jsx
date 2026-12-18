import React, { useEffect, useState, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Users,
  FolderKanban,
  Plus,
  Trash2,
  Edit3,
  Upload,
  X,
  Eye,
  Download,
  ShieldCheck,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import api, { resolveAssetUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboardPage() {
  const { user, loading: authLoading, showToast } = useAuth();
  const [tab, setTab] = useState('overview');
  const [statsData, setStatsData] = useState(null);
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [bookModal, setBookModal] = useState({ open: false, book: null });
  const [catForm, setCatForm] = useState({ name: '', description: '', accentColor: '#2563EB' });
  const [editingCat, setEditingCat] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, booksRes, catsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/books'),
        api.get('/categories'),
        api.get('/admin/users'),
      ]);
      setStatsData(statsRes.data);
      setBooks(booksRes.data.books || []);
      setCategories(catsRes.data.categories || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user, loadAll]);

  if (authLoading) {
    return <div className="p-10 text-center text-sm text-slate-500">Checking permissions...</div>;
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  const handleDeleteBook = async (bookId, title) => {
    if (!window.confirm(`Delete "${title}" permanently?`)) return;
    try {
      await api.delete(`/admin/books/${bookId}`);
      showToast('Book deleted.');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCat) {
        await api.put(`/admin/categories/${editingCat._id}`, catForm);
        showToast('Category updated.');
      } else {
        await api.post('/admin/categories', catForm);
        showToast('Category created.');
      }
      setCatForm({ name: '', description: '', accentColor: '#2563EB' });
      setEditingCat(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (id, name) => {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    try {
      await api.delete(`/admin/categories/${id}`);
      showToast('Category deleted.');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleUserStatus = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
      showToast(`User ${!u.isActive ? 'activated' : 'suspended'}.`);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleChangeRole = async (u, role) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { role });
      showToast(`Updated role to ${role}.`);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const stats = statsData?.stats || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Upload books, manage PDFs, categories, and student accounts
            </p>
          </div>
        </div>

        <button
          onClick={() => setBookModal({ open: true, book: null })}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white text-sm font-bold shadow-md"
        >
          <Plus className="w-4 h-4" />
          Upload New Book
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-200 pb-3">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'books', label: `Books (${books.length})`, icon: BookOpen },
          { id: 'categories', label: `Categories (${categories.length})`, icon: FolderKanban },
          { id: 'users', label: `Users (${users.length})`, icon: Users },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${
              tab === id
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : tab === 'overview' ? (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard label="Total Books" value={stats.totalBooks || 0} color="text-blue-600" />
            <StatCard label="Students" value={stats.totalStudents || 0} color="text-purple-600" />
            <StatCard label="Categories" value={stats.totalCategories || 0} color="text-indigo-600" />
            <StatCard label="Total Views" value={stats.totalViews || 0} color="text-sky-600" />
            <StatCard label="Downloads" value={stats.totalDownloads || 0} color="text-emerald-600" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Books by Category */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-card space-y-4">
              <h2 className="text-base font-extrabold text-slate-900">Books by Category</h2>
              <div className="space-y-3">
                {(statsData?.booksByCategory || []).map((item) => {
                  const pct = Math.min(100, Math.round((item.count / Math.max(1, stats.totalBooks)) * 100));
                  return (
                    <div key={item._id} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{item.name}</span>
                        <span>
                          {item.count} books ({item.views} views)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: item.accentColor || '#2563EB' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Uploads */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-card space-y-4">
              <h2 className="text-base font-extrabold text-slate-900">Recent Uploads</h2>
              <div className="divide-y divide-slate-100">
                {(statsData?.recentBooks || []).map((b) => (
                  <div key={b._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">{b.title}</p>
                      <p className="text-xs text-slate-500">
                        {b.category?.name} • {b.classLevel} • {b.subject}
                      </p>
                    </div>
                    <Link
                      to={`/read/${b._id}`}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-600 text-xs font-bold shrink-0"
                    >
                      Open PDF
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : tab === 'books' ? (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Book</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Class / Subject</th>
                  <th className="px-4 py-3.5">Stats</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {books.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {b.coverUrl ? (
                          <img
                            src={resolveAssetUrl(b.coverUrl)}
                            alt={b.title}
                            className="w-10 h-13 object-cover rounded-lg border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-12 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                            PDF
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate max-w-xs">{b.title}</p>
                          <p className="text-xs text-slate-500">{b.author}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                        {b.category?.name || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold text-slate-800">{b.classLevel}</p>
                      <p className="text-slate-500">{b.subject}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" /> {b.views}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Download className="w-3.5 h-3.5" /> {b.downloads}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setBookModal({ open: true, book: b })}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteBook(b._id, b.title)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'categories' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 shadow-card space-y-4 self-start"
          >
            <h2 className="text-base font-extrabold text-slate-900">
              {editingCat ? 'Edit Category' : 'Add Category'}
            </h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category Name</label>
              <input
                type="text"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                placeholder="e.g. JEE Main"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Accent Color</label>
              <input
                type="color"
                value={catForm.accentColor}
                onChange={(e) => setCatForm({ ...catForm, accentColor: e.target.value })}
                className="w-16 h-10 rounded-lg border border-slate-200 cursor-pointer"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold"
              >
                {editingCat ? 'Update' : 'Create Category'}
              </button>
              {editingCat && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCat(null);
                    setCatForm({ name: '', description: '', accentColor: '#2563EB' });
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-card divide-y divide-slate-100">
            {categories.map((c) => (
              <div key={c._id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: c.accentColor || '#2563EB' }}
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900">
                      {c.name}{' '}
                      <span className="text-xs font-normal text-slate-400">({c.bookCount} books)</span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">{c.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => {
                      setEditingCat(c);
                      setCatForm({
                        name: c.name,
                        description: c.description || '',
                        accentColor: c.accentColor || '#2563EB',
                      });
                    }}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteCategory(c._id, c.name)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Class / Exam</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {u.targetClass} • {u.targetExam}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={u.role}
                        onChange={(e) => handleChangeRole(u, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                      >
                        <option value="student">student</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.isActive ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Ban className="w-3.5 h-3.5" />
                        )}
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleToggleUserStatus(u)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                          u.isActive
                            ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        }`}
                      >
                        {u.isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload / Edit Book Modal */}
      {bookModal.open && (
        <BookUploadModal
          book={bookModal.book}
          categories={categories}
          onClose={() => setBookModal({ open: false, book: null })}
          onSuccess={() => {
            setBookModal({ open: false, book: null });
            loadAll();
          }}
        />
      )}
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className={`text-2xl sm:text-3xl font-extrabold mt-1 ${color}`}>{value}</p>
    </div>
  );
}

function BookUploadModal({ book, categories, onClose, onSuccess }) {
  const { showToast } = useAuth();
  const isEdit = Boolean(book);

  const [form, setForm] = useState({
    title: book?.title || '',
    author: book?.author || '',
    category: book?.category?._id || book?.category || categories[0]?._id || '',
    classLevel: book?.classLevel || 'Class 12',
    subject: book?.subject || '',
    description: book?.description || '',
    coverUrl: book?.coverUrl || '',
    tags: Array.isArray(book?.tags) ? book.tags.join(', ') : '',
    allowDownload: book?.allowDownload ?? true,
    isTrending: book?.isTrending ?? false,
    isRecommended: book?.isRecommended ?? false,
  });
  const [pdfFile, setPdfFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (pdfFile) fd.append('pdf', pdfFile);
      if (coverFile) fd.append('cover', coverFile);

      if (isEdit) {
        await api.put(`/admin/books/${book._id}`, fd);
        showToast('Book updated successfully!');
      } else {
        await api.post('/admin/books', fd);
        showToast('Book uploaded successfully!');
      }
      onSuccess();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-5 my-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-slate-900">
            {isEdit ? 'Edit Book Details' : 'Upload New Book'}
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Book Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Author Name *</label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Class / Level *</label>
              <input
                type="text"
                value={form.classLevel}
                onChange={(e) => setForm({ ...form, classLevel: e.target.value })}
                placeholder="Class 12 / Competitive"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Subject *</label>
              <input
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Mathematics / Polity / GK"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tags (comma separated)</label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="ncert, physics, class 12"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                PDF File {isEdit ? '(optional to replace)' : '*'}
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-blue-300 bg-blue-50/50 text-xs font-semibold text-blue-700 cursor-pointer hover:bg-blue-50">
                <Upload className="w-4 h-4 shrink-0" />
                <span className="truncate">{pdfFile ? pdfFile.name : 'Choose PDF file'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  className="hidden"
                  required={!isEdit}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cover Image (upload or URL below)
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-purple-300 bg-purple-50/50 text-xs font-semibold text-purple-700 cursor-pointer hover:bg-purple-50">
                <Upload className="w-4 h-4 shrink-0" />
                <span className="truncate">{coverFile ? coverFile.name : 'Choose Cover Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Or Cover Image URL</label>
            <input
              type="text"
              value={form.coverUrl}
              onChange={(e) => setForm({ ...form, coverUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowDownload}
                onChange={(e) => setForm({ ...form, allowDownload: e.target.checked })}
                className="rounded text-blue-600"
              />
              Allow PDF Download
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isTrending}
                onChange={(e) => setForm({ ...form, isTrending: e.target.checked })}
                className="rounded text-purple-600"
              />
              Mark as Trending
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isRecommended}
                onChange={(e) => setForm({ ...form, isRecommended: e.target.checked })}
                className="rounded text-indigo-600"
              />
              Mark as Recommended
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-bold shadow-md disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Upload Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
