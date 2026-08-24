import { useEffect, useState } from 'react';
import api from '../../api.js';
import { ImportantBadge } from '../../components/Badge.jsx';
import { formatDate } from '../../lib/format.js';

export default function AdminNotices() {
  const [notices, setNotices] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [important, setImportant] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await api.get('/notices');
    setNotices(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await api.post('/notices', { title, content, important });
      setTitle('');
      setContent('');
      setImportant(false);
      await load();
    } catch (e) {
      setErr(e?.response?.data?.detail || 'Failed to create notice');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this notice?')) return;
    await api.delete(`/notices/${id}`);
    await load();
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Manage Notices</h1>

      <form onSubmit={create} className="bg-white rounded-lg shadow p-4 space-y-3">
        {err && <div className="bg-red-50 text-red-700 text-sm rounded p-2">{err}</div>}
        <label className="block text-sm">
          Title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Content
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            rows={4}
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </label>
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={important}
            onChange={(e) => setImportant(e.target.checked)}
          />
          Mark as important (emails all residents)
        </label>
        <div>
          <button
            type="submit"
            disabled={busy}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded text-sm disabled:opacity-60"
          >
            {busy ? 'Posting…' : 'Post notice'}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="text-slate-500 text-sm">Loading…</div>
      ) : notices.length === 0 ? (
        <div className="text-slate-500 text-sm">No notices yet.</div>
      ) : (
        <div className="space-y-3">
          {notices.map((n) => (
            <div
              key={n.id}
              className={`bg-white rounded-lg shadow p-4 ${n.important ? 'border-l-4 border-yellow-500' : ''}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{n.title}</h3>
                  <ImportantBadge important={n.important} />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">{formatDate(n.created_at)}</span>
                  <button onClick={() => remove(n.id)} className="text-red-600 text-xs hover:underline">
                    Delete
                  </button>
                </div>
              </div>
              <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap">{n.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
