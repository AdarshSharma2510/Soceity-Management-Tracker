import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api.js';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../../components/Badge.jsx';
import { formatDate } from '../../lib/format.js';

export default function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/complaints/mine').then((r) => setComplaints(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My Complaints</h1>
        <Link
          to="/complaints/new"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded text-sm"
        >
          + New Complaint
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading…</div>
        ) : complaints.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No complaints yet.</div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4 py-2">#</th>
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
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2">{c.id}</td>
                  <td className="px-4 py-2">{c.category}</td>
                  <td className="px-4 py-2 max-w-xs truncate">{c.description}</td>
                  <td className="px-4 py-2"><PriorityBadge priority={c.priority} /></td>
                  <td className="px-4 py-2 flex gap-1 items-center">
                    <StatusBadge status={c.status} />
                    <OverdueBadge overdue={c.overdue} />
                  </td>
                  <td className="px-4 py-2 text-xs text-slate-500">{formatDate(c.created_at)}</td>
                  <td className="px-4 py-2">
                    <Link to={`/complaints/${c.id}`} className="text-indigo-600 hover:underline text-sm">
                      View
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
