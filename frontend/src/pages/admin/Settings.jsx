import { useEffect, useState } from 'react';
import api from '../../api.js';

export default function AdminSettings() {
  const [days, setDays] = useState('');
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/settings/overdue-days').then((r) => setDays(String(r.data.days)));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    setSaved(false);
    setBusy(true);
    try {
      await api.put('/settings', { key: 'OVERDUE_DAYS', value: String(parseInt(days, 10)) });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setErr(e?.response?.data?.detail || 'Failed to save');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 max-w-xl">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <form onSubmit={save} className="bg-white rounded-lg shadow p-5 space-y-3">
        {err && <div className="bg-red-50 text-red-700 text-sm rounded p-2">{err}</div>}
        {saved && <div className="bg-emerald-50 text-emerald-700 text-sm rounded p-2">Saved.</div>}
        <label className="block text-sm">
          Overdue threshold (days)
          <input
            type="number"
            min={1}
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="mt-1 w-full border rounded px-3 py-2"
          />
          <p className="text-xs text-slate-500 mt-1">
            A complaint is considered overdue if it has remained unresolved for more than this many days.
            Resolved complaints are never overdue.
          </p>
        </label>
        <button
          type="submit"
          disabled={busy}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded text-sm disabled:opacity-60"
        >
          {busy ? 'Saving…' : 'Save settings'}
        </button>
      </form>
    </div>
  );
}
