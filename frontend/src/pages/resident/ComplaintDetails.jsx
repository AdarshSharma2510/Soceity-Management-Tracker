import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api.js';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../../components/Badge.jsx';
import { formatDate } from '../../lib/format.js';

export default function ComplaintDetails() {
  const { id } = useParams();
  const [c, setC] = useState(null);
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const { data } = await api.get(`/complaints/${id}`);
      setC(data);
    } catch (e) {
      setErr(e?.response?.data?.detail || 'Failed to load');
    }
  };

  useEffect(() => { load(); }, [id]);

  if (err) return <div className="text-red-600">{err}</div>;
  if (!c) return <div className="text-slate-500">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Complaint #{c.id}</h1>
        <Link to="/complaints" className="text-indigo-600 text-sm hover:underline">← Back</Link>
      </div>

      <div className="bg-white rounded-lg shadow p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <PriorityBadge priority={c.priority} />
          <StatusBadge status={c.status} />
          <OverdueBadge overdue={c.overdue} />
          <span className="text-xs text-slate-500 ml-auto">Created {formatDate(c.created_at)}</span>
        </div>
        <div>
          <div className="text-xs uppercase text-slate-500">Category</div>
          <div className="font-medium">{c.category}</div>
        </div>
        <div>
          <div className="text-xs uppercase text-slate-500">Description</div>
          <div className="whitespace-pre-wrap">{c.description}</div>
        </div>
        {c.photo_url && (
          <div>
            <div className="text-xs uppercase text-slate-500 mb-1">Photo</div>
            <a href={c.photo_url} target="_blank" rel="noreferrer">
              <img src={c.photo_url} alt="complaint" className="max-h-72 rounded border" />
            </a>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="px-4 py-3 border-b font-medium">Status history</div>
        {c.history?.length ? (
          <ul className="divide-y">
            {c.history.map((h) => (
              <li key={h.id} className="px-4 py-3 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <StatusBadge status={h.new_status} />
                    {h.previous_status && (
                      <span className="text-slate-500 text-xs ml-2">(from {h.previous_status})</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">{formatDate(h.created_at)}</div>
                </div>
                {h.note && <div className="text-slate-600 mt-1">“{h.note}”</div>}
                <div className="text-xs text-slate-400 mt-1">By {h.actor_name || 'System'}</div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-4 text-sm text-slate-500">No history yet.</div>
        )}
      </div>
    </div>
  );
}
