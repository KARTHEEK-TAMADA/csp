import { useEffect, useState, useCallback } from 'react';
import { FileText, ShieldAlert } from 'lucide-react';
import api from '../../services/api';
import { LoadingSpinner, AlertMessage } from '../../components/LoadingState';
import { formatCurrency, formatDate, getMediaUrl } from '../../utils/constants';

export default function AdminExpendituresPage() {
  const [expenditures, setExpenditures] = useState([]);
  const [funds, setFunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [form, setForm] = useState({
    fundAllocationId: '',
    estimatedCost: '',
    actualCost: '',
    description: '',
    expenditureDate: new Date().toISOString().slice(0, 10),
    adminExceptionApproved: false,
    exceptionNote: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [eRes, fRes] = await Promise.all([api.get('/expenditures'), api.get('/funds')]);
      setExpenditures(eRes.data.data || []);
      const fList = fRes.data.data || [];
      setFunds(fList);
      if (fList.length > 0) {
        setForm((p) => (p.fundAllocationId ? p : { ...p, fundAllocationId: fList[0]._id }));
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to load expenditure reports.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRecord = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      await api.post('/expenditures', form);
      setFeedback({ type: 'success', message: 'Expenditure recorded successfully.' });
      setForm((p) => ({
        ...p,
        estimatedCost: '',
        actualCost: '',
        description: '',
        adminExceptionApproved: false,
        exceptionNote: ''
      }));
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Unable to record expenditure.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading expenditure reports..." />;

  return (
    <div className="space-y-6">
      <AlertMessage
        type={feedback.type}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      {/* Admin Expenditure / Exception Approval Form */}
      <form onSubmit={handleRecord} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900">Record Expenditure / Approve Budget Exception</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Village Fund Project *</label>
            <select
              required
              value={form.fundAllocationId}
              onChange={(e) => setForm({ ...form, fundAllocationId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {funds.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.villageId?.name} — {f.projectName} ({formatCurrency(f.remainingBalance)} left)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Estimated Cost *</label>
            <input
              type="number"
              required
              min="0"
              value={form.estimatedCost}
              onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Actual Cost *</label>
            <input
              type="number"
              required
              min="0"
              value={form.actualCost}
              onChange={(e) => setForm({ ...form, actualCost: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
            <input
              type="text"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Expenditure summary..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
            <input
              type="date"
              value={form.expenditureDate}
              onChange={(e) => setForm({ ...form, expenditureDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={form.adminExceptionApproved}
            onChange={(e) => setForm({ ...form, adminExceptionApproved: e.target.checked })}
          />
          <ShieldAlert className="w-4 h-4 text-amber-700" />
          Approve Admin Exception (allow expenditure exceeding remaining allocated balance)
        </label>

        {form.adminExceptionApproved && (
          <input
            type="text"
            value={form.exceptionNote}
            onChange={(e) => setForm({ ...form, exceptionNote: e.target.value })}
            placeholder="Reason for budget exception approval..."
            className="w-full px-3 py-2 rounded-xl border border-amber-300 text-sm"
          />
        )}

        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-900"
        >
          {submitting ? 'Recording...' : 'Record Expenditure'}
        </button>
      </form>

      {/* Expenditure Reports Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-bold text-slate-900">All Recorded Expenditures</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Village</th>
                <th className="px-5 py-3">Project</th>
                <th className="px-5 py-3">Issue</th>
                <th className="px-5 py-3">Actual Cost</th>
                <th className="px-5 py-3">Recorded By</th>
                <th className="px-5 py-3">Bills</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenditures.map((exp) => (
                <tr key={exp._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 text-slate-500">{formatDate(exp.expenditureDate)}</td>
                  <td className="px-5 py-3.5 font-medium text-slate-800">{exp.villageId?.name}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{exp.fundAllocationId?.projectName}</p>
                    <p className="text-xs text-slate-500">{exp.description}</p>
                    {exp.adminExceptionApproved && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                        ADMIN EXCEPTION
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-navy-800">
                    {exp.issueId?.complaintCode || 'General'}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-slate-900">{formatCurrency(exp.actualCost)}</td>
                  <td className="px-5 py-3.5 text-slate-600">{exp.recordedBy?.fullName}</td>
                  <td className="px-5 py-3.5">
                    {exp.supportingDocuments?.length > 0 ? (
                      exp.supportingDocuments.map((doc, idx) => (
                        <a
                          key={idx}
                          href={getMediaUrl(doc.url)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline mr-2"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Doc {idx + 1}
                        </a>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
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
