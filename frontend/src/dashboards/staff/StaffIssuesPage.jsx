import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, AlertTriangle, Clock } from 'lucide-react';
import api from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { LoadingSpinner, EmptyState } from '../../components/LoadingState';
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  CATEGORY_SHORT_LABELS,
  formatDate,
  formatWaitingDuration
} from '../../utils/constants';

export default function StaffIssuesPage({ mode = 'all' }) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const effectivePriority =
    mode === 'emergency' ? 'Emergency' : mode === 'normal' ? 'Normal' : priorityFilter;

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (category) params.category = category;
      if (status) params.status = status;
      if (effectivePriority) params.priority = effectivePriority;
      if (mode === 'emergency') params.sortBy = 'oldest';

      const { data } = await api.get('/issues', { params });
      setIssues(data.data || []);
    } catch {
      setIssues([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, status, effectivePriority, mode]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  const titles = {
    all: {
      heading: 'All Village Issues',
      sub: 'Complaints within your assigned Grama Sachivalayam jurisdiction. Emergencies are listed first.'
    },
    emergency: {
      heading: 'Emergency Issues Queue',
      sub: 'High-priority complaints requiring immediate action. Waiting duration is tracked continuously.'
    },
    normal: {
      heading: 'Normal Priority Issues',
      sub: 'Standard civic maintenance and service requests in your village.'
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
            {mode === 'emergency' && <AlertTriangle className="w-4 h-4 text-red-600" />}
            {titles[mode].heading}
          </h2>
          <p className="text-xs text-slate-500">{titles[mode].sub}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, description..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-navy-600"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
        >
          <option value="">All Categories</option>
          {ISSUE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {ISSUE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {mode === 'all' && (
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
          >
            <option value="">All Priorities</option>
            <option value="Emergency">Emergency</option>
            <option value="Normal">Normal</option>
          </select>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading issues..." />
      ) : issues.length === 0 ? (
        <EmptyState title="No issues found" description="Try adjusting your search or filter criteria." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-2.5 py-2 whitespace-nowrap">ID</th>
                  <th className="px-2.5 py-2">Issue Title</th>
                  <th className="px-2.5 py-2 whitespace-nowrap">Category</th>
                  <th className="px-2.5 py-2 whitespace-nowrap">Citizen</th>
                  <th className="px-2.5 py-2 whitespace-nowrap">Priority</th>
                  <th className="px-2.5 py-2 whitespace-nowrap">Date</th>
                  {mode === 'emergency' && <th className="px-2.5 py-2 whitespace-nowrap">Waiting</th>}
                  <th className="px-2.5 py-2 whitespace-nowrap">Status</th>
                  <th className="px-2.5 py-2 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {issues.map((issue) => {
                  const isEmergency = issue.priority === 'Emergency';
                  return (
                    <tr
                      key={issue._id}
                      className={
                        isEmergency
                          ? 'bg-red-50/60 hover:bg-red-50 border-l-4 border-l-red-600'
                          : 'hover:bg-slate-50'
                      }
                    >
                      <td className="px-2.5 py-2 font-mono text-xs font-bold text-navy-800 whitespace-nowrap">
                        {issue.complaintCode}
                      </td>
                      <td className="px-2.5 py-2 font-medium text-slate-900 max-w-[140px] truncate" title={issue.title}>
                        {issue.title}
                      </td>
                      <td className="px-2.5 py-2 text-slate-600 whitespace-nowrap" title={issue.category}>
                        {CATEGORY_SHORT_LABELS[issue.category] || issue.category}
                      </td>
                      <td
                        className="px-2.5 py-2 text-slate-700 max-w-[95px] truncate"
                        title={issue.reportedBy?.fullName || ''}
                      >
                        {issue.reportedBy?.fullName || '—'}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap">
                        <PriorityBadge priority={issue.priority} />
                      </td>
                      <td className="px-2.5 py-2 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(issue.createdAt)}
                      </td>
                      {mode === 'emergency' && (
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          {issue.status === 'Completed' ? (
                            <span className="text-xs text-emerald-700 font-semibold">Resolved</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                              <Clock className="w-3 h-3" />
                              {formatWaitingDuration(issue.createdAt)}
                            </span>
                          )}
                        </td>
                      )}
                      <td className="px-2.5 py-2 whitespace-nowrap">
                        <StatusBadge status={issue.status} />
                      </td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap">
                        <Link
                          to={`/staff/issues/${issue._id}`}
                          className={`inline-flex px-2 py-1 rounded-md text-[11px] font-semibold ${
                            isEmergency
                              ? 'bg-red-600 text-white hover:bg-red-700'
                              : 'bg-sky-50 text-navy-800 hover:bg-sky-100'
                          }`}
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
