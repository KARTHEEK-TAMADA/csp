import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import api from '../../services/api';
import { LoadingSpinner } from '../../components/LoadingState';
import { formatCurrency } from '../../utils/constants';

export default function StaffReportsPage() {
  const [dashboard, setDashboard] = useState(null);
  const [expReport, setExpReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/reports/dashboard'), api.get('/reports/expenditure')])
      .then(([dRes, eRes]) => {
        setDashboard(dRes.data.data);
        setExpReport(eRes.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Generating village reports..." />;

  const trends = dashboard?.charts?.monthlyTrends || [];
  const projects = expReport?.projects || [];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900 mb-3">Monthly Complaint & Resolution Trends</h2>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="reported" name="Reported" stroke="#1e40af" strokeWidth={2} />
              <Line type="monotone" dataKey="completed" name="Completed" stroke="#059669" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Project-Wise Expenditure Summary</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2">Project Name</th>
                <th className="px-3 py-2">Financial Year</th>
                <th className="px-3 py-2">Allocated</th>
                <th className="px-3 py-2">Expenditure</th>
                <th className="px-3 py-2">Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projects.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-semibold text-slate-900">{p.projectName}</td>
                  <td className="px-3 py-2 text-slate-600">{p.financialYear}</td>
                  <td className="px-3 py-2">{formatCurrency(p.allocatedAmount)}</td>
                  <td className="px-3 py-2 text-amber-700 font-semibold">{formatCurrency(p.spent)}</td>
                  <td className="px-3 py-2 text-emerald-700 font-bold">{formatCurrency(p.remaining)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
