import { Loader2, AlertCircle, CheckCircle2, Inbox } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-slate-500">
      <Loader2 className="w-6 h-6 animate-spin text-navy-700 mb-2" />
      <p className="text-xs font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ title = 'No records found', description = '', action = null }) {
  return (
    <div className="bg-white rounded-xl border border-dashed border-slate-300 p-6 text-center">
      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-2">
        <Inbox className="w-4 h-4" />
      </div>
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      {description && <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function AlertMessage({ type = 'error', message, onClose }) {
  if (!message) return null;
  const isSuccess = type === 'success';
  return (
    <div
      className={`flex items-start justify-between gap-2.5 p-3 rounded-lg border text-xs sm:text-sm ${
        isSuccess
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : 'bg-red-50 border-red-200 text-red-800'
      }`}
    >
      <div className="flex items-start gap-2">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
        )}
        <span>{message}</span>
      </div>
      {onClose && (
        <button onClick={onClose} className="text-xs font-semibold underline shrink-0">
          Dismiss
        </button>
      )}
    </div>
  );
}
