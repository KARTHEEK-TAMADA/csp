import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Eye, Camera } from 'lucide-react';
import api from '../../services/api';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { LoadingSpinner, EmptyState } from '../../components/LoadingState';
import { formatDate, CATEGORY_SHORT_LABELS } from '../../utils/constants';

const FILTER_OPTIONS = ['All', 'Normal', 'Emergency', 'Not Started', 'Pending', 'Completed'];

export default function MyComplaintsPage() {
  const [issues, setIssues] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (['Normal', 'Emergency'].includes(activeFilter)) {
        params.priority = activeFilter;
      } else if (['Not Started', 'Pending', 'Completed'].includes(activeFilter)) {
        params.status = activeFilter;
      }
      const { data } = await api.get('/issues', { params });
      setIssues(data.data || []);
    } catch {
      setIssues([]);
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-base font-bold text-slate-900">My Complaints</h2>
          <p className="text-xs text-slate-500">Track every issue you have submitted.</p>
        </div>
        <Link
          to="/citizen/report"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 text-white text-xs font-semibold hover:bg-navy-900"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          Report New Issue
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => setActiveFilter(opt)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
              activeFilter === opt
                ? 'bg-navy-800 text-white border-navy-800'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your complaints..." />
      ) : issues.length === 0 ? (
        <EmptyState
          title="No matching complaints"
          description="Try another filter or report a new village issue."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 whitespace-nowrap">Complaint ID</th>
                  <th className="px-3 py-2">Issue Title</th>
                  <th className="px-3 py-2 whitespace-nowrap">Category</th>
                  <th className="px-3 py-2 whitespace-nowrap">Priority</th>
                  <th className="px-3 py-2 whitespace-nowrap">Date</th>
                  <th className="px-3 py-2 whitespace-nowrap">Status</th>
                  <th className="px-3 py-2 text-right whitespace-nowrap">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {issues.map((issue) => (
                  <tr
                    key={issue._id}
                    className={`hover:bg-slate-50 ${issue.priority === 'Emergency' ? 'bg-red-50/30' : ''}`}
                  >
                    <td className="px-3 py-2 font-mono text-xs font-semibold text-navy-800 whitespace-nowrap">
                      {issue.complaintCode}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-900 max-w-[190px]" title={issue.title}>
                      <span className="block truncate">{issue.title}</span>
                      {issue.images?.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-sky-700 font-medium mt-0.5">
                          <Camera className="w-3 h-3" />
                          {issue.images.length} photo{issue.images.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-slate-600 whitespace-nowrap" title={issue.category}>
                      {CATEGORY_SHORT_LABELS[issue.category] || issue.category}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <PriorityBadge priority={issue.priority} />
                    </td>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{formatDate(issue.createdAt)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <StatusBadge status={issue.status} />
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <Link
                        to={`/citizen/complaints/${issue._id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-navy-800 text-xs font-semibold hover:bg-sky-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Details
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
