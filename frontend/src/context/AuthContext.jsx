import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3000);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('studybook_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      localStorage.removeItem('studybook_token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('studybook_token', data.token);
    setUser(data.user);
    showToast(`Welcome back, ${data.user.name}!`);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('studybook_token', data.token);
    setUser(data.user);
    showToast('Account created! Welcome to StudyBook.');
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('studybook_token');
    setUser(null);
    showToast('Signed out successfully.', 'info');
  };

  const toggleBookmark = async (bookId) => {
    if (!user) {
      showToast('Please sign in to bookmark books.', 'info');
      return null;
    }
    const { data } = await api.post(`/books/${bookId}/bookmark`);
    setUser((prev) => (prev ? { ...prev, savedBooks: data.savedBooks } : prev));
    showToast(data.message);
    return data.isBookmarked;
  };

  const toggleLibrary = async (bookId) => {
    if (!user) {
      showToast('Please sign in to save books to My Library.', 'info');
      return null;
    }
    const { data } = await api.post(`/books/${bookId}/library`);
    setUser((prev) => (prev ? { ...prev, libraryBooks: data.libraryBooks } : prev));
    showToast(data.message);
    return data.inLibrary;
  };

  const isBookSaved = (bookId) => {
    if (!user?.savedBooks) return false;
    return user.savedBooks.some((b) => String(b._id || b) === String(bookId));
  };

  const isBookInLibrary = (bookId) => {
    if (!user?.libraryBooks) return false;
    return user.libraryBooks.some((b) => String(b._id || b) === String(bookId));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        toggleBookmark,
        toggleLibrary,
        isBookSaved,
        isBookInLibrary,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto z-50 flex justify-center md:justify-end pointer-events-none">
          <div
            className={`pointer-events-auto px-4 py-3 rounded-2xl shadow-lg text-sm font-medium text-white flex items-center gap-2.5 animate-fade-in-up ${
              toast.type === 'error'
                ? 'bg-rose-600'
                : toast.type === 'info'
                ? 'bg-slate-800'
                : 'bg-gradient-to-r from-blue-600 to-purple-600'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
