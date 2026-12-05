import { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner } from '../../components/LoadingState';
import { formatCurrency } from '../../utils/constants';

export default function AdminAnalyticsPage() {
  const [villageReports, setVillageReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/village')
      .then((res) => setVillageReports(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading analytics..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Village-Wise Performance & Financial Analytics</h2>
        <p className="text-sm text-slate-500">
          Consolidated complaint resolution rates and budget utilization across all villages.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Village</th>
                <th className="px-5 py-3">Total Issues</th>
                <th className="px-5 py-3">Emergency</th>
                <th className="px-5 py-3">Pending</th>
                <th className="px-5 py-3">Completed</th>
                <th className="px-5 py-3">Allocated Funds</th>
                <th className="px-5 py-3">Spent</th>
                <th className="px-5 py-3">Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {villageReports.map((row) => (
                <tr key={row.village._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {row.village.name}
                    <span className="block text-xs font-normal text-slate-500">{row.village.district}</span>
                  </td>
                  <td className="px-5 py-3.5 font-bold">{row.issues.total}</td>
                  <td className="px-5 py-3.5 text-red-600 font-semibold">{row.issues.emergency}</td>
                  <td className="px-5 py-3.5 text-amber-700 font-semibold">{row.issues.pending}</td>
                  <td className="px-5 py-3.5 text-emerald-700 font-semibold">{row.issues.completed}</td>
                  <td className="px-5 py-3.5">{formatCurrency(row.funds.allocated)}</td>
                  <td className="px-5 py-3.5 text-amber-700">{formatCurrency(row.funds.spent)}</td>
                  <td className="px-5 py-3.5 font-bold text-emerald-700">
                    {formatCurrency(row.funds.remaining)}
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
