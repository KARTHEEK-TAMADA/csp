import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCog,
  MapPinned,
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Landmark,
  Receipt
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line
} from 'recharts';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import { LoadingSpinner } from '../../components/LoadingState';
import { formatCurrency, CATEGORY_SHORT_LABELS } from '../../utils/constants';

const PIE_COLORS = ['#64748b', '#d97706', '#059669'];

export default function AdminHome() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/dashboard')
      .then((res) => setReport(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading admin overview..." />;

  const counts = report?.counts || {};
  const funds = report?.funds || { totalAllocated: 0, totalExpenditure: 0, remainingBalance: 0 };
  const charts = report?.charts || {};

  return (
    <div className="space-y-4">
      {/* 9 Dashboard Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard title="Total Citizens" value={counts.totalCitizens || 0} icon={Users} tone="navy" />
        <StatCard title="Total Staff" value={counts.totalStaff || 0} icon={UserCog} tone="blue" />
        <StatCard title="Total Villages" value={counts.totalVillages || 0} icon={MapPinned} tone="slate" />
        <StatCard title="Total Complaints" value={counts.total || 0} icon={ClipboardList} tone="navy" />
        <StatCard title="Emergency" value={counts.emergency || 0} icon={AlertTriangle} tone="red" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Pending Complaints" value={counts.pending || 0} icon={Clock} tone="orange" />
        <StatCard title="Completed" value={counts.completed || 0} icon={CheckCircle2} tone="green" />
        <StatCard
          title="Total Fund Allocation"
          value={formatCurrency(funds.totalAllocated)}
          icon={Landmark}
          tone="navy"
        />
        <StatCard
          title="Recorded Expenditure"
          value={formatCurrency(funds.totalExpenditure)}
          subtitle={`Remaining: ${formatCurrency(funds.remainingBalance)}`}
          icon={Receipt}
          tone="orange"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Issues by Category</h3>
          {(charts.byCategory || []).length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400">
              No category data available.
            </div>
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.byCategory || []} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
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
          {(charts.byStatus || []).every((s) => s.count === 0) ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400">
              No status data available.
            </div>
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={charts.byStatus || []} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={64} label>
                    {(charts.byStatus || []).map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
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

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Village-wise Complaints</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.byVillage || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" name="Total" fill="#1e40af" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar dataKey="emergency" name="Emergency" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Monthly Complaint Trends</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyTrends || []}>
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
      </div>

      {/* Chart Row 3: Fund Allocation vs Expenditure */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-900">Fund Allocation vs Expenditure (By Village)</h3>
          <Link to="/admin/funds" className="text-xs font-semibold text-navy-700 hover:underline">
            Manage Funds
          </Link>
        </div>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.fundVsExpenditure || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(val) => formatCurrency(val)} />
              <Legend />
              <Bar dataKey="allocated" name="Allocated Funds" fill="#1e40af" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenditure" name="Recorded Expenditure" fill="#d97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
