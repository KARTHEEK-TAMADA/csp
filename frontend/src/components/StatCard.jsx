export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'navy' }) {
  const tones = {
    navy: 'bg-navy-50 text-navy-700',
    blue: 'bg-sky-50 text-sky-700',
    green: 'bg-emerald-50 text-emerald-700',
    orange: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    slate: 'bg-slate-100 text-slate-700'
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500">{title}</p>
          <p className="text-lg sm:text-xl font-bold text-slate-900 mt-1 break-words">{value}</p>
          {subtitle && <p className="text-[11px] text-slate-500 mt-0.5 break-words">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-2 rounded-lg shrink-0 ${tones[tone] || tones.navy}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
    </div>
  );
}
