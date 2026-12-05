import { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, EmptyState } from '../../components/LoadingState';
import { formatDateTime } from '../../utils/constants';

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/activity-logs')
      .then((res) => setLogs(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading activity logs..." />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">System Activity Logs</h2>
        <p className="text-sm text-slate-500">Audit trail of authentication, issue updates, and fund actions.</p>
      </div>

      {logs.length === 0 ? (
        <EmptyState title="No activity logs yet" />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-5 py-3">Actor</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900">{log.actorName}</td>
                    <td className="px-5 py-3 capitalize text-xs font-semibold text-navy-700">{log.actorRole}</td>
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-700">{log.action}</td>
                    <td className="px-5 py-3 text-slate-600">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
