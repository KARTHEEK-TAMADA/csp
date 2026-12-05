import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UploadCloud, X, Send, CheckCircle2, AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ISSUE_CATEGORIES } from '../../utils/constants';
import { MapLocationPicker } from '../../components/MapPicker';
import { AlertMessage } from '../../components/LoadingState';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export default function ReportIssuePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [villages, setVillages] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(ISSUE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [villageId, setVillageId] = useState(user?.villageId?._id || '');
  const [latitude, setLatitude] = useState(user?.villageId?.latitude || 16.4307);
  const [longitude, setLongitude] = useState(user?.villageId?.longitude || 80.5681);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedIssue, setSubmittedIssue] = useState(null);
  const previewUrlsRef = useRef([]);

  useEffect(() => {
    api
      .get('/villages')
      .then((res) => {
        const active = (res.data?.data || []).filter((v) => v.isActive !== false);
        setVillages(active);
        setVillageId((currentId) => {
          if (currentId) return currentId;
          if (active.length > 0) {
            setLatitude(active[0].latitude || 16.4307);
            setLongitude(active[0].longitude || 80.5681);
            return active[0]._id;
          }
          return '';
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    previewUrlsRef.current = previews.map((p) => p.url);
  }, [previews]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleVillageChange = (e) => {
    const id = e.target.value;
    setVillageId(id);
    const selected = villages.find((v) => v._id === id);
    if (selected?.latitude && selected?.longitude) {
      setLatitude(selected.latitude);
      setLongitude(selected.longitude);
    }
  };

  const handleMapChange = useCallback((lat, lng) => {
    setLatitude(lat);
    setLongitude(lng);
  }, []);

  const handleFilesSelected = (e) => {
    setError('');
    const chosen = Array.from(e.target.files || []);
    if (files.length + chosen.length > 5) {
      setError('You can upload up to 5 images per complaint.');
      return;
    }

    const validFiles = [];
    const newPreviews = [];

    for (const file of chosen) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(`"${file.name}" is not a supported image. Use JPG, PNG, or WEBP.`);
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setError(`"${file.name}" exceeds the 5 MB size limit.`);
        return;
      }
      validFiles.push(file);
      newPreviews.push({ name: file.name, url: URL.createObjectURL(file) });
    }

    setFiles((prev) => [...prev, ...validFiles]);
    setPreviews((prev) => [...prev, ...newPreviews]);
    e.target.value = '';
  };

  const removeImage = (index) => {
    URL.revokeObjectURL(previews[index].url);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('description', description);
      formData.append('priority', priority);
      formData.append('villageId', villageId);
      formData.append('latitude', String(latitude));
      formData.append('longitude', String(longitude));
      files.forEach((file) => formData.append('images', file));

      const { data } = await api.post('/issues', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSubmittedIssue(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint. Please check all fields.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedIssue) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-xl border border-emerald-200 p-5 text-center shadow-sm">
        <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Complaint Submitted Successfully</h2>
        <p className="text-xs text-slate-600 mt-1">
          Your complaint has been registered with your village Grama Sachivalayam office.
        </p>

        <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-[11px] text-slate-500 uppercase font-semibold">Unique Complaint ID</p>
          <p className="text-base font-mono font-bold text-navy-800 mt-0.5">{submittedIssue.complaintCode}</p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            to={`/citizen/complaints/${submittedIssue._id}`}
            className="px-4 py-2 rounded-lg bg-navy-800 text-white text-xs sm:text-sm font-semibold hover:bg-navy-900"
          >
            View Complaint Details
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmittedIssue(null);
              setTitle('');
              setDescription('');
              setPriority('Normal');
              setFiles([]);
              setPreviews([]);
            }}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50"
          >
            Report Another Issue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm">
        <h2 className="text-base sm:text-lg font-bold text-slate-900">Report a Village Issue</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Provide clear details, photographs, and exact map coordinates so staff can locate and fix the problem.
        </p>

        <div className="mt-3">
          <AlertMessage type="error" message={error} onClose={() => setError('')} />
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Issue Title *</label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Broken drinking water pipe near Main Road"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Issue Category *</label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-600"
              >
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Select Village *</label>
              <select
                required
                value={villageId}
                onChange={handleVillageChange}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-600"
              >
                <option value="">Choose Village</option>
                {villages.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} ({v.mandal})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Priority *</label>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <label
                className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                  priority === 'Normal'
                    ? 'border-navy-700 bg-sky-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="priority"
                  value="Normal"
                  checked={priority === 'Normal'}
                  onChange={() => setPriority('Normal')}
                  className="text-navy-800"
                />
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">Normal</span>
                  <span className="text-[11px] text-slate-500">Standard repair or maintenance issue</span>
                </div>
              </label>

              <label
                className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                  priority === 'Emergency'
                    ? 'border-red-600 bg-red-50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="priority"
                  value="Emergency"
                  checked={priority === 'Emergency'}
                  onChange={() => setPriority('Emergency')}
                />
                <div>
                  <span className="text-xs font-bold text-red-700 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Emergency
                  </span>
                  <span className="text-[11px] text-red-600">
                    Safety hazard, live wire, major burst pipe
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue clearly including landmarks, ward number, or severity..."
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-600"
            />
          </div>

          {/* Photo Upload */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Upload Issue Photos (Max 5 images, JPG/PNG/WEBP up to 5 MB each)
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg p-3.5 cursor-pointer hover:border-navy-600 hover:bg-slate-50 transition-colors">
              <UploadCloud className="w-6 h-6 text-navy-700 mb-1" />
              <span className="text-xs font-semibold text-slate-700">Click to select photographs</span>
              <span className="text-[11px] text-slate-500">Multiple photos supported</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFilesSelected}
                className="hidden"
              />
            </label>

            {previews.length > 0 && (
              <div className="mt-2.5 grid grid-cols-3 sm:grid-cols-5 gap-2">
                {previews.map((img, idx) => (
                  <div key={img.url} className="relative rounded-lg overflow-hidden border border-slate-200 aspect-square bg-slate-100">
                    <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-red-600"
                      aria-label="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Leaflet Map Picker */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Select Issue Location on Map *
            </label>
            <MapLocationPicker
              latitude={latitude}
              longitude={longitude}
              onChange={handleMapChange}
              onGeoError={(msg) => setError(msg)}
              height="210px"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => navigate('/citizen/dashboard')}
              className="px-4 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-navy-800 text-white text-xs sm:text-sm font-semibold hover:bg-navy-900 disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
