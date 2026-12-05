import { useEffect, useState } from 'react';
import { Wallet, TrendingDown, Landmark } from 'lucide-react';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import { LoadingSpinner, EmptyState } from '../../components/LoadingState';
import { formatCurrency, formatDate } from '../../utils/constants';

export default function StaffFundsPage() {
  const [funds, setFunds] = useState([]);
  const [summary, setSummary] = useState({ totalAllocated: 0, totalExpenditure: 0, remainingBalance: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/funds')
      .then((res) => {
        setFunds(res.data.data || []);
        setSummary(res.data.summary || { totalAllocated: 0, totalExpenditure: 0, remainingBalance: 0 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading village fund records..." />;

  return (
    <div className="space-y-6">
      <div className="bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 text-xs text-navy-900">
        Note: This module is for transparent village financial record keeping and expenditure tracking only.
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Allocated Funds"
          value={formatCurrency(summary.totalAllocated)}
          icon={Landmark}
          tone="navy"
        />
        <StatCard
          title="Total Recorded Expenditure"
          value={formatCurrency(summary.totalExpenditure)}
          icon={TrendingDown}
          tone="orange"
        />
        <StatCard
          title="Remaining Recorded Balance"
          value={formatCurrency(summary.remainingBalance)}
          icon={Wallet}
          tone={summary.remainingBalance >= 0 ? 'green' : 'red'}
        />
      </div>

      {funds.length === 0 ? (
        <EmptyState
          title="No fund allocations found"
          description="Admin has not allocated development funds to your village yet."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Village Project Fund Allocations</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Project Name</th>
                  <th className="px-5 py-3">Financial Year</th>
                  <th className="px-5 py-3">Allocation Date</th>
                  <th className="px-5 py-3">Allocated</th>
                  <th className="px-5 py-3">Spent</th>
                  <th className="px-5 py-3">Remaining</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {funds.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{f.projectName}</p>
                      {f.description && <p className="text-xs text-slate-500 mt-0.5">{f.description}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{f.financialYear}</td>
                    <td className="px-5 py-3.5 text-slate-500">{formatDate(f.allocationDate)}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {formatCurrency(f.allocatedAmount)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-amber-700">
                      {formatCurrency(f.spentAmount)}
                    </td>
                    <td
                      className={`px-5 py-3.5 font-bold ${
                        f.remainingBalance >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {formatCurrency(f.remainingBalance)}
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
