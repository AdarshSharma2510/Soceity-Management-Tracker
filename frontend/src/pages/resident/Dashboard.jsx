import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api.js';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../../components/Badge.jsx';
import Stat from '../../components/Stat.jsx';
import { formatDate } from '../../lib/format.js';
import { useAuth } from '../../state/AuthContext.jsx';

export default function ResidentDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/complaints/mine').then((r) => setComplaints(r.data)).finally(() => setLoading(false));
  }, []);

  const counts = {
    total: complaints.length,
    open: complaints.filter((c) => c.status === 'Open').length,
    inProgress: complaints.filter((c) => c.status === 'In Progress').length,
    resolved: complaints.filter((c) => c.status === 'Resolved').length,
    overdue: complaints.filter((c) => c.overdue).length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Welcome, {user?.name}</h1>
          <p className="text-slate-500 text-sm">Track and manage your society complaints.</p>
        </div>
        <Link
          to="/complaints/new"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded text-sm"
        >
          + New Complaint
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Total" value={counts.total} />
        <Stat label="Open" value={counts.open} accent="blue" />
        <Stat label="In Progress" value={counts.inProgress} accent="amber" />
        <Stat label="Resolved" value={counts.resolved} accent="emerald" />
        <Stat label="Overdue" value={counts.overdue} accent="red" />
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <h2 className="font-medium">Recent complaints</h2>
          <Link to="/complaints" className="text-indigo-600 text-sm hover:underline">View all</Link>
        </div>
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading…</div>
        ) : complaints.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No complaints yet. Create your first one.</div>
        ) : (
          <ul className="divide-y">
            {complaints.slice(0, 5).map((c) => (
              <li key={c.id} className="px-4 py-3 hover:bg-slate-50">
                <Link to={`/complaints/${c.id}`} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium truncate">#{c.id} — {c.category}</div>
                    <div className="text-xs text-slate-500 truncate">{c.description}</div>
                    <div className="text-xs text-slate-400">{formatDate(c.created_at)}</div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <PriorityBadge priority={c.priority} />
                    <StatusBadge status={c.status} />
                    <OverdueBadge overdue={c.overdue} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
