import { useEffect, useState, useCallback } from 'react';
import { Search, UserPlus, Edit3, Power } from 'lucide-react';
import api from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { LoadingSpinner, AlertMessage, EmptyState } from '../../components/LoadingState';

export default function AdminUsersPage({ roleMode = 'staff' }) {
  const [users, setUsers] = useState([]);
  const [villages, setVillages] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    password: '',
    villageId: '',
    designation: ''
  });
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, vRes] = await Promise.all([
        api.get('/users', {
          params: { role: roleMode, search: debouncedSearch.trim() || undefined, limit: 100 }
        }),
        api.get('/villages')
      ]);
      setUsers(uRes.data.data || []);
      setVillages(vRes.data.data || []);
    } catch {
      setFeedback({ type: 'error', message: 'Failed to load user records.' });
    } finally {
      setLoading(false);
    }
  }, [roleMode, debouncedSearch]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm({
      fullName: '',
      email: '',
      mobileNumber: '',
      password: '',
      villageId: villages[0]?._id || '',
      designation: roleMode === 'staff' ? 'Panchayat Secretary' : ''
    });
    setShowModal(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setForm({
      fullName: u.fullName,
      email: u.email,
      mobileNumber: u.mobileNumber,
      password: '',
      villageId: u.villageId?._id || '',
      designation: u.designation || ''
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      if (editingUser) {
        await api.put(`/users/${editingUser._id}`, {
          fullName: form.fullName,
          email: form.email,
          mobileNumber: form.mobileNumber,
          villageId: form.villageId || null,
          designation: form.designation
        });
        setFeedback({ type: 'success', message: 'User details updated.' });
      } else {
        await api.post('/users', {
          ...form,
          role: roleMode
        });
        setFeedback({ type: 'success', message: `${roleMode === 'staff' ? 'Staff' : 'Citizen'} account created.` });
      }
      setShowModal(false);
      await loadUsers();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Operation failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (u) => {
    try {
      const { data } = await api.patch(`/users/${u._id}/status`, { isActive: !u.isActive });
      setFeedback({ type: 'success', message: data.message });
      await loadUsers();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Status toggle failed.' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {roleMode === 'staff' ? 'Manage Grama Sachivalayam Staff' : 'Manage Citizens'}
          </h2>
          <p className="text-sm text-slate-500">
            {roleMode === 'staff'
              ? 'Provision staff accounts, assign villages, and manage access.'
              : 'View registered citizens, search accounts, and manage activation status.'}
          </p>
        </div>

        {roleMode === 'staff' && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-900"
          >
            <UserPlus className="w-4 h-4" />
            Add Staff Member
          </button>
        )}
      </div>

      <AlertMessage
        type={feedback.type}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or mobile number..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-600"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try another search query or add a new account." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email & Mobile</th>
                  <th className="px-5 py-3">Village</th>
                  {roleMode === 'staff' && <th className="px-5 py-3">Designation</th>}
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{u.fullName}</td>
                    <td className="px-5 py-3.5 text-slate-600">
                      <p>{u.email}</p>
                      <p className="text-xs text-slate-400">{u.mobileNumber}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{u.villageId?.name || 'Unassigned'}</td>
                    {roleMode === 'staff' && (
                      <td className="px-5 py-3.5 text-slate-600">{u.designation || 'Staff'}</td>
                    )}
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 text-navy-800 text-xs font-semibold hover:bg-sky-100"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(u)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                          u.isActive
                            ? 'bg-red-50 text-red-700 hover:bg-red-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {editingUser ? `Edit ${editingUser.fullName}` : 'Add New Staff Member'}
            </h3>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mobile *</label>
                  <input
                    type="tel"
                    required
                    pattern="[0-9]{10,15}"
                    value={form.mobileNumber}
                    onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {!editingUser && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Village *</label>
                <select
                  required={roleMode === 'staff'}
                  value={form.villageId}
                  onChange={(e) => setForm({ ...form, villageId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">Select Village</option>
                  {villages.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.name} ({v.mandal})
                    </option>
                  ))}
                </select>
              </div>

              {roleMode === 'staff' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    placeholder="e.g. Panchayat Secretary"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}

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
                  className="px-5 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-900 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
