import { AlertTriangle, CheckCircle2, Clock, CircleDot } from 'lucide-react';

export function StatusBadge({ status }) {
  const styles = {
    'Not Started': 'bg-slate-100 text-slate-700 border-slate-200',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  };

  const icons = {
    'Not Started': <CircleDot className="w-3 h-3" />,
    Pending: <Clock className="w-3 h-3" />,
    Completed: <CheckCircle2 className="w-3 h-3" />
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
        styles[status] || styles['Not Started']
      }`}
    >
      {icons[status] || icons['Not Started']}
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  if (priority === 'Emergency') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 border border-red-300">
        <AlertTriangle className="w-3 h-3" />
        Emergency
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-sky-50 text-sky-700 border border-sky-200">
      Normal
    </span>
  );
}
