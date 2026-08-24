import { useEffect, useState } from 'react';
import api from '../../api.js';
import { ImportantBadge } from '../../components/Badge.jsx';
import { formatDate } from '../../lib/format.js';

export default function ResidentNotices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/notices').then((r) => setNotices(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Notices</h1>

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
                <span className="text-xs text-slate-500">{formatDate(n.created_at)}</span>
              </div>
              <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap">{n.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
