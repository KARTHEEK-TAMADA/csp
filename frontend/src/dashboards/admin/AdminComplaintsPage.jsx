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
  formatDate,
  formatWaitingDuration
} from '../../utils/constants';

export default function AdminComplaintsPage({ mode = 'all' }) {
  const [issues, setIssues] = useState([]);
  const [villages, setVillages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [villageId, setVillageId] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    api
      .get('/villages')
      .then((res) => setVillages(res.data.data || []))
      .catch(() => {});
  }, []);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (villageId) params.villageId = villageId;
      if (category) params.category = category;
      if (status) params.status = status;
      if (mode === 'emergency') {
        params.priority = 'Emergency';
        params.sortBy = 'oldest';
      }
      const { data } = await api.get('/issues', { params });
      setIssues(data.data || []);
    } catch {
      setIssues([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, villageId, category, status, mode]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          {mode === 'emergency' && <AlertTriangle className="w-5 h-5 text-red-600" />}
          {mode === 'emergency' ? 'Emergency Complaints Monitor' : 'All Village Complaints'}
        </h2>
        <p className="text-sm text-slate-500">
          Monitor complaint resolution progress, assigned staff, and history across all villages.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search complaint ID or title..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <select
          value={villageId}
          onChange={(e) => setVillageId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Villages</option>
          {villages.map((v) => (
            <option key={v._id} value={v._id}>
              {v.name}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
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
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {ISSUE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading complaints..." />
      ) : issues.length === 0 ? (
        <EmptyState title="No complaints found" description="Adjust filters to view records." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 whitespace-nowrap">ID</th>
                  <th className="px-3 py-3">Issue Title</th>
                  <th className="px-3 py-3 whitespace-nowrap">Village</th>
                  <th className="px-3 py-3 whitespace-nowrap">Priority</th>
                  <th className="px-3 py-3 whitespace-nowrap">Date</th>
                  {mode === 'emergency' && <th className="px-3 py-3 whitespace-nowrap">Waiting</th>}
                  <th className="px-3 py-3 whitespace-nowrap">Status</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {issues.map((issue) => (
                  <tr
                    key={issue._id}
                    className={
                      issue.priority === 'Emergency'
                        ? 'bg-red-50/50 border-l-4 border-l-red-600'
                        : 'hover:bg-slate-50'
                    }
                  >
                    <td className="px-3 py-3 font-mono text-xs font-bold text-navy-800 whitespace-nowrap">
                      {issue.complaintCode}
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-900 max-w-[175px] truncate" title={issue.title}>
                      {issue.title}
                    </td>
                    <td
                      className="px-3 py-3 text-slate-600 max-w-[120px] truncate"
                      title={issue.villageId?.name || ''}
                    >
                      {issue.villageId?.name}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <PriorityBadge priority={issue.priority} />
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(issue.createdAt)}
                    </td>
                    {mode === 'emergency' && (
                      <td className="px-3 py-3 whitespace-nowrap">
                        {issue.status === 'Completed' ? (
                          <span className="text-xs text-emerald-700 font-semibold">Resolved</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                            <Clock className="w-3.5 h-3.5" />
                            {formatWaitingDuration(issue.createdAt)}
                          </span>
                        )}
                      </td>
                    )}
                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusBadge status={issue.status} />
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <Link
                        to={`/admin/complaints/${issue._id}`}
                        className="inline-flex px-2.5 py-1 rounded-lg bg-sky-50 text-navy-800 text-xs font-semibold hover:bg-sky-100"
                      >
                        Inspect
                      </Link>
                    </td>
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
