import { useEffect, useState, useCallback } from 'react';
import { Plus, FileText } from 'lucide-react';
import api from '../../services/api';
import { LoadingSpinner, AlertMessage, EmptyState } from '../../components/LoadingState';
import { formatCurrency, formatDate, getMediaUrl } from '../../utils/constants';

export default function StaffExpendituresPage() {
  const [expenditures, setExpenditures] = useState([]);
  const [funds, setFunds] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [form, setForm] = useState({
    issueId: '',
    fundAllocationId: '',
    estimatedCost: '',
    actualCost: '',
    description: '',
    expenditureDate: new Date().toISOString().slice(0, 10)
  });
  const [docs, setDocs] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [expRes, fundRes, issueRes] = await Promise.all([
        api.get('/expenditures'),
        api.get('/funds'),
        api.get('/issues', { params: { limit: 100 } })
      ]);
      setExpenditures(expRes.data.data || []);
      const fundList = fundRes.data.data || [];
      setFunds(fundList);
      setIssues(issueRes.data.data || []);
      if (fundList.length > 0) {
        setForm((prev) => (prev.fundAllocationId ? prev : { ...prev, fundAllocationId: fundList[0]._id }));
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to load expenditure records.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });
    setSubmitting(true);

    try {
      const formData = new FormData();
      if (form.issueId) formData.append('issueId', form.issueId);
      formData.append('fundAllocationId', form.fundAllocationId);
      formData.append('estimatedCost', form.estimatedCost);
      formData.append('actualCost', form.actualCost);
      formData.append('description', form.description);
      formData.append('expenditureDate', form.expenditureDate);
      Array.from(docs).forEach((d) => formData.append('supportingDocuments', d));

      await api.post('/expenditures', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setFeedback({ type: 'success', message: 'Expenditure recorded successfully.' });
      setForm((prev) => ({
        ...prev,
        issueId: '',
        estimatedCost: '',
        actualCost: '',
        description: ''
      }));
      setDocs([]);
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Unable to record expenditure.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading expenditure records..." />;

  const selectedFund = funds.find((f) => f._id === form.fundAllocationId);

  return (
    <div className="space-y-6">
      <AlertMessage
        type={feedback.type}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      {/* Record Expenditure Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-navy-700" />
            Record Issue Expenditure
          </h2>
          {selectedFund && (
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Remaining in selected project: {formatCurrency(selectedFund.remainingBalance)}
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Fund Project *</label>
            <select
              required
              value={form.fundAllocationId}
              onChange={(e) => setForm({ ...form, fundAllocationId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Select Fund Project</option>
              {funds.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.projectName} ({formatCurrency(f.remainingBalance)} left)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Related Issue (Optional)</label>
            <select
              value={form.issueId}
              onChange={(e) => setForm({ ...form, issueId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">General Project Expenditure</option>
              {issues.map((i) => (
                <option key={i._id} value={i._id}>
                  {i.complaintCode} — {i.title.slice(0, 40)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Expenditure Date *</label>
            <input
              type="date"
              required
              value={form.expenditureDate}
              onChange={(e) => setForm({ ...form, expenditureDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Estimated Cost (INR) *</label>
            <input
              type="number"
              required
              min="0"
              value={form.estimatedCost}
              onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })}
              placeholder="e.g. 15000"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Actual Cost (INR) *</label>
            <input
              type="number"
              required
              min="0"
              value={form.actualCost}
              onChange={(e) => setForm({ ...form, actualCost: e.target.value })}
              placeholder="e.g. 14200"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Supporting Bill / Document (JPG/PNG/PDF)
            </label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setDocs(e.target.files)}
              className="w-full text-xs text-slate-600 pt-1.5"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Expenditure Description *</label>
          <textarea
            required
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Materials purchased, contractor details, and work scope..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || funds.length === 0}
          className="px-5 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-900 disabled:opacity-60"
        >
          {submitting ? 'Recording...' : 'Record Expenditure'}
        </button>
      </form>

      {/* Expenditure History */}
      {expenditures.length === 0 ? (
        <EmptyState
          title="No expenditure recorded yet"
          description="Submit your first expenditure entry using the form above."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Expenditure History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Issue ID</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Estimated</th>
                  <th className="px-5 py-3">Actual</th>
                  <th className="px-5 py-3">Bills</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenditures.map((exp) => (
                  <tr key={exp._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                      {formatDate(exp.expenditureDate)}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {exp.fundAllocationId?.projectName || exp.projectName}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-navy-800">
                      {exp.issueId?.complaintCode || 'General'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 max-w-xs">{exp.description}</td>
                    <td className="px-5 py-3.5 text-slate-700">{formatCurrency(exp.estimatedCost)}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">{formatCurrency(exp.actualCost)}</td>
                    <td className="px-5 py-3.5">
                      {exp.supportingDocuments?.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {exp.supportingDocuments.map((doc, idx) => (
                            <a
                              key={idx}
                              href={getMediaUrl(doc.url)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Bill {idx + 1}
                            </a>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">None</span>
                      )}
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
