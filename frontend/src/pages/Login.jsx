import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../state/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const user = await login(email, password);
      nav(user.role === 'admin' ? '/admin/dashboard' : '/dashboard');
    } catch (e) {
      setErr(e?.response?.data?.detail || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <form onSubmit={submit} className="bg-white shadow rounded-lg p-6 w-full max-w-sm space-y-4">
        <h1 className="text-xl font-semibold text-center">Sign in</h1>
        {err && <div className="bg-red-50 text-red-700 text-sm rounded p-2">{err}</div>}
        <label className="block text-sm">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2 rounded disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <div className="text-center text-sm">
          Don't have an account? <Link className="text-indigo-600 hover:underline" to="/register">Register</Link>
        </div>
      </form>
    </div>
  );
}
