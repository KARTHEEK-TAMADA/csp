import { useEffect, useState, useCallback } from 'react';
import { Landmark, TrendingDown, Wallet, Plus, Edit3 } from 'lucide-react';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import { LoadingSpinner, AlertMessage } from '../../components/LoadingState';
import { formatCurrency, formatDate } from '../../utils/constants';

export default function AdminFundsPage() {
  const [funds, setFunds] = useState([]);
  const [villages, setVillages] = useState([]);
  const [summary, setSummary] = useState({ totalAllocated: 0, totalExpenditure: 0, remainingBalance: 0 });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    villageId: '',
    projectName: '',
    financialYear: '2026-27',
    allocatedAmount: '',
    allocationDate: new Date().toISOString().slice(0, 10),
    description: ''
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [fRes, vRes] = await Promise.all([api.get('/funds'), api.get('/villages')]);
      setFunds(fRes.data.data || []);
      setSummary(fRes.data.summary || { totalAllocated: 0, totalExpenditure: 0, remainingBalance: 0 });
      const vList = vRes.data.data || [];
      setVillages(vList);
      if (vList.length > 0) {
        setForm((prev) => (prev.villageId ? prev : { ...prev, villageId: vList[0]._id }));
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to load fund allocations.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      if (editing) {
        await api.put(`/funds/${editing._id}`, form);
        setFeedback({ type: 'success', message: 'Fund allocation updated.' });
      } else {
        await api.post('/funds', form);
        setFeedback({ type: 'success', message: 'Fund allocation created.' });
      }
      setEditing(null);
      setForm((prev) => ({ ...prev, projectName: '', allocatedAmount: '', description: '' }));
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Unable to save fund allocation.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading fund records..." />;

  return (
    <div className="space-y-6">
      <div className="bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 text-xs text-navy-900">
        Record Keeping Only: All fund allocations and expenditure balances are tracked for local administrative accountability without payment gateway integration.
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

      <AlertMessage
        type={feedback.type}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      {/* Fund Allocation Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-navy-700" />
          {editing ? `Edit Fund Allocation: ${editing.projectName}` : 'Allocate Village Development Fund'}
        </h3>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Village *</label>
            <select
              required
              disabled={Boolean(editing)}
              value={form.villageId}
              onChange={(e) => setForm({ ...form, villageId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100"
            >
              <option value="">Select Village</option>
              {villages.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Project Name *</label>
            <input
              type="text"
              required
              value={form.projectName}
              onChange={(e) => setForm({ ...form, projectName: e.target.value })}
              placeholder="e.g. Panchayat Road & Drain Grant"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Financial Year *</label>
            <input
              type="text"
              required
              value={form.financialYear}
              onChange={(e) => setForm({ ...form, financialYear: e.target.value })}
              placeholder="2026-27"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Allocated Amount (INR) *</label>
            <input
              type="number"
              required
              min="1"
              value={form.allocatedAmount}
              onChange={(e) => setForm({ ...form, allocatedAmount: e.target.value })}
              placeholder="e.g. 500000"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Allocation Date *</label>
            <input
              type="date"
              required
              value={form.allocationDate}
              onChange={(e) => setForm({ ...form, allocationDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Grant purpose..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-900 disabled:opacity-60"
          >
            {saving ? 'Saving...' : editing ? 'Update Fund Allocation' : 'Allocate Fund'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setForm((p) => ({ ...p, projectName: '', allocatedAmount: '', description: '' }));
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Village-wise Allocations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-bold text-slate-900">Village-Wise Fund Allocations</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Village</th>
                <th className="px-4 py-3 min-w-[220px]">Project Name</th>
                <th className="px-4 py-3 whitespace-nowrap">Date</th>
                <th className="px-4 py-3 whitespace-nowrap">Allocated</th>
                <th className="px-4 py-3 whitespace-nowrap">Spent</th>
                <th className="px-4 py-3 whitespace-nowrap">Remaining</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {funds.map((f) => (
                <tr key={f._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                    {f.villageId?.name}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900">{f.projectName}</p>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-medium whitespace-nowrap">
                        FY {f.financialYear}
                      </span>
                    </div>
                    {f.description && (
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{f.description}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(f.allocationDate)}</td>
                  <td className="px-4 py-3 font-semibold whitespace-nowrap">{formatCurrency(f.allocatedAmount)}</td>
                  <td className="px-4 py-3 font-semibold text-amber-700 whitespace-nowrap">
                    {formatCurrency(f.spentAmount)}
                  </td>
                  <td
                    className={`px-4 py-3 font-bold whitespace-nowrap ${
                      f.remainingBalance >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {formatCurrency(f.remainingBalance)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(f);
                        setForm({
                          villageId: f.villageId?._id || '',
                          projectName: f.projectName,
                          financialYear: f.financialYear,
                          allocatedAmount: String(f.allocatedAmount),
                          allocationDate: new Date(f.allocationDate).toISOString().slice(0, 10),
                          description: f.description || ''
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 text-navy-800 text-xs font-semibold hover:bg-sky-100"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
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
