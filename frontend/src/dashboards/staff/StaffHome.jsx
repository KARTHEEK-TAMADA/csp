import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  AlertTriangle,
  FileText,
  CircleDot,
  Clock,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { LoadingSpinner } from '../../components/LoadingState';
import { formatDate, formatWaitingDuration, CATEGORY_SHORT_LABELS } from '../../utils/constants';

const PIE_COLORS = ['#64748b', '#d97706', '#059669'];

export default function StaffHome() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/dashboard')
      .then((res) => setReport(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading staff dashboard..." />;

  const counts = report?.counts || {};
  const emergencyIssues = report?.emergencyIssues || [];
  const recentIssues = report?.recentIssues || [];
  const byCategory = report?.charts?.byCategory || [];
  const byStatus = report?.charts?.byStatus || [];

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard title="Assigned Issues" value={counts.total || 0} icon={ClipboardList} tone="navy" />
        <StatCard title="Emergency" value={counts.emergency || 0} icon={AlertTriangle} tone="red" />
        <StatCard title="Normal" value={counts.normal || 0} icon={FileText} tone="blue" />
        <StatCard title="Not Started" value={counts.notStarted || 0} icon={CircleDot} tone="slate" />
        <StatCard title="Pending" value={counts.pending || 0} icon={Clock} tone="orange" />
        <StatCard title="Completed" value={counts.completed || 0} icon={CheckCircle2} tone="green" />
      </div>

      {/* Emergency Priority Section at Top */}
      <div className="bg-white rounded-xl border border-red-200 shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-red-800 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            Active Emergency Complaints
          </div>
          <Link to="/staff/emergency" className="text-xs font-bold text-red-700 hover:underline flex items-center gap-1">
            View All Emergencies
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {emergencyIssues.length === 0 ? (
          <div className="p-4 text-xs text-slate-600">No active emergency complaints in your village.</div>
        ) : (
          <div className="divide-y divide-red-100">
            {emergencyIssues.map((issue) => (
              <div
                key={issue._id}
                className="p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3 hover:bg-red-50/40"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-red-700">{issue.complaintCode}</span>
                    <PriorityBadge priority={issue.priority} />
                    <StatusBadge status={issue.status} />
                    <span className="text-xs font-semibold text-red-600">
                      Waiting: {formatWaitingDuration(issue.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{issue.title}</p>
                  <p className="text-xs text-slate-500">
                    {issue.category} • Reported by {issue.reportedBy?.fullName}
                  </p>
                </div>

                <Link
                  to={`/staff/issues/${issue._id}`}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                >
                  Inspect & Act
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Issues by Category</h3>
          {byCategory.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400">
              No issue category data yet.
            </div>
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCategory} margin={{ top: 10, right: 16, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11 }}
                    interval={0}
                    tickFormatter={(v) => CATEGORY_SHORT_LABELS[v] || v}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Complaints" fill="#1e40af" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Issues by Status</h3>
          {byStatus.every((s) => s.count === 0) ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400">
              No issue status data yet.
            </div>
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byStatus} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={64} label>
                    {byStatus.map((_, index) => (
                      <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Complaints */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Recent Village Complaints & Activity</h3>
          <Link to="/staff/issues" className="text-xs font-semibold text-navy-700 hover:underline">
            View All Issues
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 whitespace-nowrap">ID</th>
                <th className="px-3 py-2">Title</th>
                <th className="px-3 py-2 whitespace-nowrap">Citizen</th>
                <th className="px-3 py-2 whitespace-nowrap">Priority</th>
                <th className="px-3 py-2 whitespace-nowrap">Date</th>
                <th className="px-3 py-2 whitespace-nowrap">Status</th>
                <th className="px-3 py-2 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentIssues.map((issue) => (
                <tr
                  key={issue._id}
                  className={issue.priority === 'Emergency' ? 'bg-red-50/40' : 'hover:bg-slate-50'}
                >
                  <td className="px-3 py-2 font-mono text-xs font-semibold text-navy-800 whitespace-nowrap">
                    {issue.complaintCode}
                  </td>
                  <td className="px-3 py-2 font-medium text-slate-900 max-w-[200px] truncate" title={issue.title}>
                    {issue.title}
                  </td>
                  <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{issue.reportedBy?.fullName}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <PriorityBadge priority={issue.priority} />
                  </td>
                  <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{formatDate(issue.createdAt)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <StatusBadge status={issue.status} />
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <Link
                      to={`/staff/issues/${issue._id}`}
                      className="inline-flex px-2 py-1 rounded-md bg-sky-50 text-[11px] font-semibold text-navy-700 hover:bg-sky-100"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
