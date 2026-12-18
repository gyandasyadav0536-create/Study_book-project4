import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, Bookmark, Library, History, Save, LogOut, ShieldCheck, LogIn } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, refreshUser, logout, showToast } = useAuth();
  const [name, setName] = useState('');
  const [targetClass, setTargetClass] = useState('');
  const [targetExam, setTargetExam] = useState('');
  const [historyCount, setHistoryCount] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setTargetClass(user.targetClass || '');
      setTargetExam(user.targetExam || '');
      api
        .get('/user/library')
        .then((res) => setHistoryCount(res.data.readingHistory?.length || 0))
        .catch(() => {});
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">Student Profile</h1>
        <p className="text-sm text-slate-500">
          Sign in or create a free StudyBook account to manage your profile and learning goals.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-sm shadow-md"
          >
            <LogIn className="w-4 h-4" /> Sign In
          </Link>
          <Link
            to="/signup"
            className="px-6 py-3 rounded-2xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50"
          >
            Sign Up
          </Link>
        </div>
      </div>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', { name, targetClass, targetExam });
      await refreshUser();
      showToast('Profile updated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Card */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-2xl font-extrabold">
            {user.name?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold">{user.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 uppercase">
                {user.role}
              </span>
            </div>
            <p className="text-sm text-blue-100">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-purple-700 font-bold text-xs shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" /> Admin Panel
            </Link>
          )}
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Link
          to="/library"
          className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card hover:border-blue-300 transition-colors"
        >
          <Library className="w-5 h-5 text-blue-600 mb-2" />
          <p className="text-2xl font-extrabold text-slate-900">{user.libraryBooks?.length || 0}</p>
          <p className="text-xs font-semibold text-slate-500">My Library</p>
        </Link>
        <Link
          to="/bookmarks"
          className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card hover:border-purple-300 transition-colors"
        >
          <Bookmark className="w-5 h-5 text-purple-600 mb-2" />
          <p className="text-2xl font-extrabold text-slate-900">{user.savedBooks?.length || 0}</p>
          <p className="text-xs font-semibold text-slate-500">Saved Books</p>
        </Link>
        <Link
          to="/library"
          className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card hover:border-indigo-300 transition-colors"
        >
          <History className="w-5 h-5 text-indigo-600 mb-2" />
          <p className="text-2xl font-extrabold text-slate-900">{historyCount}</p>
          <p className="text-xs font-semibold text-slate-500">Books Read</p>
        </Link>
      </div>

      {/* Edit Profile Form */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl border border-slate-200 p-6 shadow-card space-y-4"
      >
        <h2 className="text-lg font-extrabold text-slate-900">Academic Profile Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Class / Level</label>
            <input
              type="text"
              value={targetClass}
              onChange={(e) => setTargetClass(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Target Exam / Board</label>
            <input
              type="text"
              value={targetExam}
              onChange={(e) => setTargetExam(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-sm shadow-sm disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
