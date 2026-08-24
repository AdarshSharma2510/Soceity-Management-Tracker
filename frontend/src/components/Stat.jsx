const ACCENTS = {
  slate: 'border-slate-200',
  blue: 'border-blue-200 bg-blue-50',
  amber: 'border-amber-200 bg-amber-50',
  emerald: 'border-emerald-200 bg-emerald-50',
  red: 'border-red-200 bg-red-50',
};

export default function Stat({ label, value, accent = 'slate' }) {
  return (
    <div className={`rounded-lg border p-4 ${ACCENTS[accent] || ACCENTS.slate}`}>
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}
