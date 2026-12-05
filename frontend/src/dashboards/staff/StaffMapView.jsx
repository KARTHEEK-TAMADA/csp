import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { IssueMapViewer } from '../../components/MapPicker';
import { LoadingSpinner, EmptyState } from '../../components/LoadingState';

export default function StaffMapView() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/issues', { params: { limit: 200 } })
      .then((res) => setIssues(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading village issue map..." />;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Village Issues Geo Map</h2>
          <p className="text-xs text-slate-500">Click any pin to inspect complaint details.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-600 inline-block" /> Emergency
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-navy-700 inline-block" /> Not Started
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" /> Pending
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" /> Completed
          </span>
        </div>
      </div>

      {issues.length === 0 ? (
        <EmptyState title="No issues to plot" description="No complaints reported in your village yet." />
      ) : (
        <IssueMapViewer
          issues={issues}
          height="520px"
          onSelectIssue={(issue) => navigate(`/staff/issues/${issue._id}`)}
        />
      )}
    </div>
  );
}
