import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api.js';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../../components/Badge.jsx';
import Stat from '../../components/Stat.jsx';
import { formatDate } from '../../lib/format.js';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [overdue, setOverdue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/dashboard'), api.get('/complaints?sort=overdue_first')])
      .then(([s, list]) => {
        setStats(s.data);
        setOverdue(list.data.filter((c) => c.overdue).slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) return <div className="text-slate-500">Loading…</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Admin Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Total" value={stats.total} />
        <Stat label="Open" value={stats.open} accent="blue" />
        <Stat label="In Progress" value={stats.in_progress} accent="amber" />
        <Stat label="Resolved" value={stats.resolved} accent="emerald" />
        <Stat label="Overdue" value={stats.overdue} accent="red" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-medium mb-3">By category</h2>
          {stats.by_category.length === 0 ? (
            <div className="text-sm text-slate-500">No data.</div>
          ) : (
            <ul className="space-y-2">
              {stats.by_category.map((c) => {
                const pct = stats.total ? Math.round((c.count / stats.total) * 100) : 0;
                return (
                  <li key={c.category}>
                    <div className="flex items-center justify-between text-sm">
                      <span>{c.category}</span>
                      <span className="text-slate-500">{c.count}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded h-2 mt-1">
                      <div className="bg-indigo-500 h-2 rounded" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="px-4 py-3 border-b font-medium flex items-center justify-between">
            Top overdue
            <Link to="/admin/complaints?sort=overdue_first" className="text-indigo-600 text-sm hover:underline">View all</Link>
          </div>
          {overdue.length === 0 ? (
            <div className="p-4 text-sm text-slate-500">Nothing overdue. Nice.</div>
          ) : (
            <ul className="divide-y">
              {overdue.map((c) => (
                <li key={c.id} className="px-4 py-3 hover:bg-slate-50">
                  <Link to={`/admin/complaints/${c.id}`} className="flex items-center justify-between gap-3">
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
    </div>
  );
}
