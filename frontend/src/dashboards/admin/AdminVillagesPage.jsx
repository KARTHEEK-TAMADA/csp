import { useEffect, useState, useCallback } from 'react';
import { Plus, Edit3, MapPinned } from 'lucide-react';
import api from '../../services/api';
import { LoadingSpinner, AlertMessage } from '../../components/LoadingState';
import { formatCurrency } from '../../utils/constants';

export default function AdminVillagesPage() {
  const [villages, setVillages] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    code: '',
    mandal: '',
    district: '',
    state: 'Andhra Pradesh',
    pincode: '',
    population: '',
    latitude: '16.4307',
    longitude: '80.5681',
    staffIds: []
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, sRes] = await Promise.all([
        api.get('/villages', { params: { includeStats: 'true' } }),
        api.get('/users', { params: { role: 'staff', limit: 100 } })
      ]);
      setVillages(vRes.data.data || []);
      setStaffList(sRes.data.data || []);
    } catch {
      setFeedback({ type: 'error', message: 'Failed to load villages.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      code: '',
      mandal: '',
      district: '',
      state: 'Andhra Pradesh',
      pincode: '',
      population: '',
      latitude: '16.4307',
      longitude: '80.5681',
      staffIds: []
    });
    setShowModal(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      name: v.name,
      code: v.code,
      mandal: v.mandal,
      district: v.district,
      state: v.state || 'Andhra Pradesh',
      pincode: v.pincode || '',
      population: v.population || '',
      latitude: String(v.latitude || 16.4307),
      longitude: String(v.longitude || 80.5681),
      staffIds: (v.assignedStaff || []).map((s) => s._id)
    });
    setShowModal(true);
  };

  const toggleStaff = (staffId) => {
    setForm((prev) => ({
      ...prev,
      staffIds: prev.staffIds.includes(staffId)
        ? prev.staffIds.filter((id) => id !== staffId)
        : [...prev.staffIds, staffId]
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      if (editing) {
        await api.put(`/villages/${editing._id}`, form);
        setFeedback({ type: 'success', message: 'Village updated successfully.' });
      } else {
        await api.post('/villages', form);
        setFeedback({ type: 'success', message: 'Village added successfully.' });
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to save village.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading villages..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Manage Villages</h2>
          <p className="text-sm text-slate-500">
            Configure Grama Sachivalayam villages, assign staff, and monitor village-level statistics.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-900"
        >
          <Plus className="w-4 h-4" />
          Add Village
        </button>
      </div>

      <AlertMessage
        type={feedback.type}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {villages.map((v) => (
          <div
            key={v._id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-sky-50 text-navy-800">
                    {v.code}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-1.5 flex items-center gap-1.5">
                    <MapPinned className="w-4 h-4 text-navy-700" />
                    {v.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {v.mandal} Mandal, {v.district} • Pop: {v.population?.toLocaleString() || 0}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(v)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-800"
                  aria-label="Edit village"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-4 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <p className="text-slate-500">Total Issues</p>
                  <p className="font-bold text-slate-900 text-sm">{v.stats?.totalIssues || 0}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50">
                  <p className="text-emerald-700">Completed</p>
                  <p className="font-bold text-emerald-800 text-sm">{v.stats?.completedIssues || 0}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-red-50">
                  <p className="text-red-700">Emergency</p>
                  <p className="font-bold text-red-800 text-sm">{v.stats?.emergencyIssues || 0}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-50">
                  <p className="text-navy-700">Citizens</p>
                  <p className="font-bold text-navy-900 text-sm">{v.stats?.totalCitizens || 0}</p>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 text-xs space-y-1">
                <p className="text-slate-600">
                  Funds Allocated:{' '}
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(v.stats?.allocatedFunds || 0)}
                  </span>
                </p>
                <p className="text-slate-600">
                  Recorded Expenditure:{' '}
                  <span className="font-semibold text-amber-700">
                    {formatCurrency(v.stats?.recordedExpenditure || 0)}
                  </span>
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-[11px] font-semibold uppercase text-slate-400 mb-1">Assigned Staff</p>
              {v.assignedStaff?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {v.assignedStaff.map((s) => (
                    <span
                      key={s._id}
                      className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      {s.fullName}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No staff assigned</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl my-8">
            <h3 className="text-lg font-bold text-slate-900">
              {editing ? `Edit ${editing.name}` : 'Add New Village'}
            </h3>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Village Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Village Code *</label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="e.g. VLG-04"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mandal *</label>
                  <input
                    type="text"
                    required
                    value={form.mandal}
                    onChange={(e) => setForm({ ...form, mandal: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">District *</label>
                  <input
                    type="text"
                    required
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pincode</label>
                  <input
                    type="text"
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Population</label>
                  <input
                    type="number"
                    min="0"
                    value={form.population}
                    onChange={(e) => setForm({ ...form, population: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Center Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Center Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Assign Staff Members</label>
                <div className="max-h-32 overflow-y-auto border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                  {staffList.length === 0 ? (
                    <p className="text-xs text-slate-400">No staff accounts created yet.</p>
                  ) : (
                    staffList.map((s) => (
                      <label key={s._id} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.staffIds.includes(s._id)}
                          onChange={() => toggleStaff(s._id)}
                        />
                        <span>
                          {s.fullName} ({s.designation || 'Staff'})
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-900"
                >
                  {saving ? 'Saving...' : 'Save Village'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
