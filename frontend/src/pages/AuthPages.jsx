import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Mail, Lock, User, GraduationCap, ArrowRight, KeyRound } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back to StudyBook"
      subtitle="Sign in to sync your library, bookmarks, and reading progress."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <ErrorAlert message={error} />}

        <InputField
          label="Email Address"
          type="email"
          icon={Mail}
          value={email}
          onChange={setEmail}
          placeholder="student@studybook.edu"
          required
        />

        <InputField
          label="Password"
          type="password"
          icon={Lock}
          value={password}
          onChange={setPassword}
          placeholder="••••••••"
          required
        />

        <div className="flex items-center justify-between text-xs">
          <Link to="/forgot-password" className="font-semibold text-blue-600 hover:underline">
            Forgot password?
          </Link>
          <Link to="/admin/login" className="font-semibold text-purple-600 hover:underline">
            Admin Portal
          </Link>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold text-sm shadow-md transition-all disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {submitting ? 'Signing in...' : 'Sign In'}
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-600 space-y-1">
          <p className="font-bold text-blue-800">Demo Student Account:</p>
          <p>
            Email: <span className="font-mono">student@studybook.edu</span> | Password:{' '}
            <span className="font-mono">Student@123</span>
          </p>
        </div>

        <p className="text-center text-sm text-slate-500 pt-2">
          New to StudyBook?{' '}
          <Link to="/signup" className="font-bold text-blue-600 hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function SignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    targetClass: 'Class 12',
    targetExam: 'CBSE / Competitive',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your Student Account"
      subtitle="Join StudyBook for free access to textbooks, PDF notes, and exam prep."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <ErrorAlert message={error} />}

        <InputField
          label="Full Name"
          type="text"
          icon={User}
          value={form.name}
          onChange={(v) => setForm({ ...form, name: v })}
          placeholder="Aarav Sharma"
          required
        />

        <InputField
          label="Email Address"
          type="email"
          icon={Mail}
          value={form.email}
          onChange={(v) => setForm({ ...form, email: v })}
          placeholder="you@example.com"
          required
        />

        <InputField
          label="Password (min 6 characters)"
          type="password"
          icon={Lock}
          value={form.password}
          onChange={(v) => setForm({ ...form, password: v })}
          placeholder="Create a strong password"
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Class / Level</label>
            <select
              value={form.targetClass}
              onChange={(e) => setForm({ ...form, targetClass: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 bg-white"
            >
              <option>Class 1-5</option>
              <option>Class 6-8</option>
              <option>Class 9</option>
              <option>Class 10</option>
              <option>Class 11</option>
              <option>Class 12</option>
              <option>Competitive</option>
            </select>
          </div>
          <InputField
            label="Target Exam"
            type="text"
            icon={GraduationCap}
            value={form.targetExam}
            onChange={(v) => setForm({ ...form, targetExam: v })}
            placeholder="CBSE / SSC / UPSC"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold text-sm shadow-md transition-all disabled:opacity-60"
        >
          {submitting ? 'Creating Account...' : 'Sign Up Free'}
        </button>

        <p className="text-center text-sm text-slate-500 pt-2">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-blue-600 hover:underline">
            Sign In
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devToken, setDevToken] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      if (data.devResetToken) {
        setDevToken(data.devResetToken);
        setToken(data.devResetToken);
      }
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', { token, password: newPassword });
      setMessage(data.message);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your Password"
      subtitle="Enter your registered email to receive a password reset token."
    >
      {step === 1 ? (
        <form onSubmit={handleRequestReset} className="space-y-4">
          {error && <ErrorAlert message={error} />}
          <InputField
            label="Registered Email"
            type="email"
            icon={Mail}
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-sm shadow-md"
          >
            {loading ? 'Sending...' : 'Send Reset Token'}
          </button>
          <p className="text-center text-sm text-slate-500">
            Remembered it?{' '}
            <Link to="/login" className="font-bold text-blue-600 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-4">
          {error && <ErrorAlert message={error} />}
          {message && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
              {message}
            </div>
          )}
          {devToken && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs">
              <p className="font-bold">Development Reset Token (auto-filled):</p>
              <p className="font-mono break-all mt-1">{devToken}</p>
            </div>
          )}
          <InputField
            label="Reset Token"
            type="text"
            icon={KeyRound}
            value={token}
            onChange={setToken}
            placeholder="Paste reset token"
            required
          />
          <InputField
            label="New Password"
            type="password"
            icon={Lock}
            value={newPassword}
            onChange={setNewPassword}
            placeholder="Min 6 characters"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-sm shadow-md"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white flex items-center justify-center mx-auto shadow-md">
            <BookOpen className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

function InputField({ label, type, icon: Icon, value, onChange, placeholder, required }) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-700 mb-1">{label}</label>
      <div className="relative">
        <Icon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 transition-colors"
        />
      </div>
    </div>
  );
}

function ErrorAlert({ message }) {
  return (
    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
      {message}
    </div>
  );
}
