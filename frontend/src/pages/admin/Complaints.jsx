import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api.js';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../../components/Badge.jsx';
import { formatDate, CATEGORIES, STATUSES } from '../../lib/format.js';

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    date_from: '',
    date_to: '',
  });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const params = {};
    if (filters.category) params.category = filters.category;
    if (filters.status) params.status = filters.status;
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;
    const { data } = await api.get('/complaints', { params });
    setComplaints(data);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [filters]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">All Complaints</h1>

      <div className="bg-white rounded-lg shadow p-4 grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="border rounded px-2 py-1"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="border rounded px-2 py-1"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input
          type="date"
          value={filters.date_from}
          onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
          className="border rounded px-2 py-1"
        />
        <input
          type="date"
          value={filters.date_to}
          onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
          className="border rounded px-2 py-1"
        />
        <button
          onClick={load}
          className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1 rounded"
        >
          Apply filters
        </button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading…</div>
        ) : complaints.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No complaints found.</div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4 py-2">#</th>
                <th className="text-left px-4 py-2">Resident</th>
                <th className="text-left px-4 py-2">Category</th>
                <th className="text-left px-4 py-2">Description</th>
                <th className="text-left px-4 py-2">Priority</th>
                <th className="text-left px-4 py-2">Status</th>
                <th className="text-left px-4 py-2">Created</th>
                <th className="text-left px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {complaints.map((c) => (
                <tr key={c.id} className={`hover:bg-slate-50 ${c.overdue ? 'bg-red-50/40' : ''}`}>
                  <td className="px-4 py-2">{c.id}</td>
                  <td className="px-4 py-2">{c.resident?.name || '—'}</td>
                  <td className="px-4 py-2">{c.category}</td>
                  <td className="px-4 py-2 max-w-xs truncate">{c.description}</td>
                  <td className="px-4 py-2"><PriorityBadge priority={c.priority} /></td>
                  <td className="px-4 py-2 flex gap-1 items-center">
                    <StatusBadge status={c.status} />
                    <OverdueBadge overdue={c.overdue} />
                  </td>
                  <td className="px-4 py-2 text-xs text-slate-500">{formatDate(c.created_at)}</td>
                  <td className="px-4 py-2">
                    <Link to={`/admin/complaints/${c.id}`} className="text-indigo-600 hover:underline">
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
