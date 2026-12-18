import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Search,
  Home,
  LayoutGrid,
  Library,
  Bookmark,
  User,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/categories?q=${encodeURIComponent(q)}` : '/categories');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
      isActive
        ? 'bg-blue-50 text-blue-600'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              StudyBook
            </span>
            <span className="text-[10px] font-medium text-slate-400 hidden sm:block">
              Smart Digital Library
            </span>
          </div>
        </Link>

        {/* Desktop Search */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search books, subjects, NCERT, SSC..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100/80 border border-transparent focus:border-blue-500 focus:bg-white focus:outline-none text-sm text-slate-800 transition-all"
          />
        </form>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            <Home className="w-4 h-4" />
            Home
          </NavLink>
          <NavLink to="/categories" className={navLinkClass}>
            <LayoutGrid className="w-4 h-4" />
            Categories
          </NavLink>
          <NavLink to="/library" className={navLinkClass}>
            <Library className="w-4 h-4" />
            My Library
          </NavLink>
          <NavLink to="/bookmarks" className={navLinkClass}>
            <Bookmark className="w-4 h-4" />
            Bookmarks
          </NavLink>
          <NavLink to="/profile" className={navLinkClass}>
            <User className="w-4 h-4" />
            Profile
          </NavLink>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {user?.role === 'admin' ? (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          ) : (
            <Link
              to="/admin/login"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-purple-600 hover:bg-purple-50 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/70 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 text-white text-xs font-bold flex items-center justify-center">
                  {user.name?.charAt(0)?.toUpperCase() || 'S'}
                </div>
                <span className="text-xs font-semibold text-slate-700 hidden sm:block max-w-[90px] truncate">
                  {user.name}
                </span>
              </Link>
              <button
                onClick={logout}
                title="Sign out"
                className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-sm transition-all"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
