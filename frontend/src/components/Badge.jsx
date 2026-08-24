const STATUS_COLORS = {
  Open: 'bg-blue-100 text-blue-800',
  'In Progress': 'bg-amber-100 text-amber-800',
  Resolved: 'bg-emerald-100 text-emerald-800',
};

const PRIORITY_COLORS = {
  Low: 'bg-slate-100 text-slate-700',
  Medium: 'bg-indigo-100 text-indigo-800',
  High: 'bg-rose-100 text-rose-800',
};

export function StatusBadge({ status }) {
  const cls = STATUS_COLORS[status] || 'bg-slate-100 text-slate-700';
  return <span className={`inline-block text-xs px-2 py-0.5 rounded ${cls}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const cls = PRIORITY_COLORS[priority] || 'bg-slate-100 text-slate-700';
  return <span className={`inline-block text-xs px-2 py-0.5 rounded ${cls}`}>{priority}</span>;
}

export function OverdueBadge({ overdue }) {
  if (!overdue) return null;
  return <span className="inline-block text-xs px-2 py-0.5 rounded bg-red-100 text-red-800">Overdue</span>;
}

export function ImportantBadge({ important }) {
  if (!important) return null;
  return <span className="inline-block text-xs px-2 py-0.5 rounded bg-yellow-100 text-yellow-900">★ Important</span>;
}
