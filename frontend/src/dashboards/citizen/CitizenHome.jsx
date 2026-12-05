import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  CircleDot,
  Clock,
  CheckCircle2,
  PlusCircle,
  ArrowRight
} from 'lucide-react';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { LoadingSpinner, EmptyState } from '../../components/LoadingState';
import { formatDate } from '../../utils/constants';

export default function CitizenHome() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/dashboard')
      .then((res) => setReport(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const counts = report?.counts || { total: 0, notStarted: 0, pending: 0, completed: 0 };
  const recent = report?.recentIssues || [];

  return (
    <div className="space-y-4">
      {/* Action Banner */}
      <div className="bg-navy-800 rounded-xl p-4 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
        <div>
          <h2 className="text-base sm:text-lg font-bold">Notice a problem in your village?</h2>
          <p className="text-xs text-sky-100 mt-0.5">
            Submit photos and pinpoint the exact location so Grama Sachivalayam staff can resolve it quickly.
          </p>
        </div>
        <Link
          to="/citizen/report"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white text-navy-900 font-bold text-xs hover:bg-sky-50 transition-colors shrink-0 shadow-sm"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          Report New Issue
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Total Complaints" value={counts.total} icon={FileText} tone="navy" />
        <StatCard title="Not Started" value={counts.notStarted} icon={CircleDot} tone="slate" />
        <StatCard title="Pending" value={counts.pending} icon={Clock} tone="orange" />
        <StatCard title="Completed" value={counts.completed} icon={CheckCircle2} tone="green" />
      </div>

      {/* Recent Complaints */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Recent Complaints</h3>
          <Link
            to="/citizen/complaints"
            className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline"
          >
            View All
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No complaints submitted yet"
              description="Click Report New Issue above to submit your first village complaint."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 whitespace-nowrap">Complaint ID</th>
                  <th className="px-3 py-2">Issue Title</th>
                  <th className="px-3 py-2 whitespace-nowrap">Priority</th>
                  <th className="px-3 py-2 whitespace-nowrap">Date</th>
                  <th className="px-3 py-2 whitespace-nowrap">Status</th>
                  <th className="px-3 py-2 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((issue) => (
                  <tr key={issue._id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-xs font-semibold text-navy-800 whitespace-nowrap">
                      {issue.complaintCode}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-900 max-w-[220px] truncate" title={issue.title}>
                      {issue.title}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <PriorityBadge priority={issue.priority} />
                    </td>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{formatDate(issue.createdAt)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <StatusBadge status={issue.status} />
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <Link
                        to={`/citizen/complaints/${issue._id}`}
                        className="inline-flex px-2 py-1 rounded-md bg-sky-50 text-[11px] font-semibold text-navy-700 hover:bg-sky-100"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
