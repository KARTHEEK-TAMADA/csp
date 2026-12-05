import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  UserCheck,
  Phone,
  Mail,
  UploadCloud,
  CheckCircle2,
  Clock,
  IndianRupee,
  Edit3,
  X,
  Camera
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { IssueMapViewer } from '../components/MapPicker';
import { LoadingSpinner, AlertMessage } from '../components/LoadingState';
import {
  formatDateTime,
  formatCurrency,
  getMediaUrl,
  ISSUE_STATUSES,
  ISSUE_CATEGORIES
} from '../utils/constants';

export default function ComplaintDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Staff/Admin Management State
  const [progressNote, setProgressNote] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [progressFiles, setProgressFiles] = useState([]);
  const [savingNote, setSavingNote] = useState(false);

  const [newStatus, setNewStatus] = useState('Pending');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [completionDesc, setCompletionDesc] = useState('');
  const [completionFiles, setCompletionFiles] = useState([]);
  const [completionPreviews, setCompletionPreviews] = useState([]);
  const [actualCost, setActualCost] = useState('');
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const completionPreviewUrlsRef = useRef([]);

  // Citizen Edit State (allowed while Not Started)
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', category: '', description: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  // Citizen Issue Photo Upload State (allowed while not Completed)
  const [citizenFiles, setCitizenFiles] = useState([]);
  const [citizenPreviews, setCitizenPreviews] = useState([]);
  const [uploadingCitizenPhotos, setUploadingCitizenPhotos] = useState(false);
  const citizenPreviewUrlsRef = useRef([]);

  useEffect(() => {
    citizenPreviewUrlsRef.current = citizenPreviews.map((p) => p.url);
  }, [citizenPreviews]);

  useEffect(() => {
    completionPreviewUrlsRef.current = completionPreviews.map((p) => p.url);
  }, [completionPreviews]);

  useEffect(() => {
    return () => {
      citizenPreviewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      completionPreviewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const fetchIssue = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/issues/${id}`);
      setIssue(data.data);
      setHistory(data.history || []);
      setNewStatus(data.data.status);
      setCompletionDesc(data.data.completionDescription || '');
      setEstimatedCost(data.data.estimatedCost || '');
      setActualCost(data.data.actualCost || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load complaint details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchIssue();
  }, [fetchIssue]);

  const canManage = user?.role === 'staff' || user?.role === 'admin';
  const isReportingCitizen =
    user?.role === 'citizen' &&
    String(issue?.reportedBy?._id || issue?.reportedBy || '') === String(user?._id || '');

  const validateAndBuildPreviews = (chosenFiles, currentCount, maxAllowed) => {
    if (currentCount + chosenFiles.length > maxAllowed) {
      setError(`You can upload up to ${maxAllowed} photos (${Math.max(0, maxAllowed - currentCount)} remaining).`);
      return null;
    }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    const valid = [];
    const previews = [];
    for (const file of chosenFiles) {
      if (!allowedTypes.includes(file.type)) {
        setError(`"${file.name}" is not a supported image. Use JPG, PNG, or WEBP.`);
        return null;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(`"${file.name}" exceeds the 5 MB limit.`);
        return null;
      }
      valid.push(file);
      previews.push({ name: file.name, url: URL.createObjectURL(file) });
    }
    return { valid, previews };
  };

  const handleCitizenFilesSelected = (e) => {
    setError('');
    const chosen = Array.from(e.target.files || []);
    const existingCount = issue?.images?.length || 0;
    const res = validateAndBuildPreviews(chosen, existingCount + citizenFiles.length, 5);
    e.target.value = '';
    if (!res) return;
    setCitizenFiles((prev) => [...prev, ...res.valid]);
    setCitizenPreviews((prev) => [...prev, ...res.previews]);
  };

  const removeCitizenPreview = (idx) => {
    URL.revokeObjectURL(citizenPreviews[idx].url);
    setCitizenFiles((prev) => prev.filter((_, i) => i !== idx));
    setCitizenPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCompletionFilesSelected = (e) => {
    setError('');
    const chosen = Array.from(e.target.files || []);
    const res = validateAndBuildPreviews(chosen, completionFiles.length, 5);
    e.target.value = '';
    if (!res) return;
    setCompletionFiles((prev) => [...prev, ...res.valid]);
    setCompletionPreviews((prev) => [...prev, ...res.previews]);
  };

  const removeCompletionPreview = (idx) => {
    URL.revokeObjectURL(completionPreviews[idx].url);
    setCompletionFiles((prev) => prev.filter((_, i) => i !== idx));
    setCompletionPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUploadCitizenPhotos = async (e) => {
    e.preventDefault();
    if (citizenFiles.length === 0) return;
    setError('');
    setSuccess('');
    setUploadingCitizenPhotos(true);
    try {
      const formData = new FormData();
      citizenFiles.forEach((f) => formData.append('images', f));
      const { data } = await api.post(`/issues/${id}/photos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      citizenPreviews.forEach((p) => URL.revokeObjectURL(p.url));
      setCitizenFiles([]);
      setCitizenPreviews([]);
      setIssue(data.data);
      setHistory(data.history || []);
      setSuccess(data.message || 'Issue photographs uploaded successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to upload issue photographs.');
    } finally {
      setUploadingCitizenPhotos(false);
    }
  };

  const handleAddProgress = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSavingNote(true);
    try {
      const formData = new FormData();
      formData.append('note', progressNote);
      if (estimatedCost !== '') formData.append('estimatedCost', String(estimatedCost));
      Array.from(progressFiles).forEach((f) => formData.append('images', f));

      const { data } = await api.post(`/issues/${id}/progress`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setIssue(data.data);
      setHistory(data.history || []);
      setProgressNote('');
      setProgressFiles([]);
      setSuccess('Progress update added successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add progress note.');
    } finally {
      setSavingNote(false);
    }
  };

  const executeStatusUpdate = async () => {
    setError('');
    setSuccess('');
    setUpdatingStatus(true);
    try {
      const formData = new FormData();
      formData.append('status', newStatus);
      if (statusRemarks) formData.append('remarks', statusRemarks);
      if (estimatedCost !== '') formData.append('estimatedCost', String(estimatedCost));
      if (actualCost !== '') formData.append('actualCost', String(actualCost));
      if (newStatus === 'Completed') {
        formData.append('completionDescription', completionDesc);
        Array.from(completionFiles).forEach((f) => formData.append('completionImages', f));
      }

      const { data } = await api.patch(`/issues/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setIssue(data.data);
      setHistory(data.history || []);
      setStatusRemarks('');
      completionPreviews.forEach((p) => URL.revokeObjectURL(p.url));
      setCompletionFiles([]);
      setCompletionPreviews([]);
      setCompletionDesc(data.data.completionDescription || '');
      setShowCompleteConfirm(false);
      setSuccess(`Complaint status updated to ${newStatus}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Status update failed.');
      setShowCompleteConfirm(false);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleStatusSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (newStatus === 'Completed') {
      if (!completionDesc.trim()) {
        setError('Please enter a completion description before marking Completed.');
        return;
      }
      if (completionFiles.length === 0 && (issue?.completionImages?.length || 0) === 0) {
        setError('Please upload at least one completion photograph before marking Completed.');
        return;
      }
      setShowCompleteConfirm(true);
      return;
    }
    executeStatusUpdate();
  };

  if (loading) return <LoadingSpinner label="Loading complaint details..." />;

  if (!issue) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-700 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <AlertMessage type="error" message={error || 'Complaint not found.'} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700 hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to list
      </button>

      <AlertMessage type="error" message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

      {/* Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-navy-50 text-navy-800">
                {issue.complaintCode}
              </span>
              <PriorityBadge priority={issue.priority} />
              <StatusBadge status={issue.status} />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">{issue.title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Category: <span className="font-semibold text-slate-700">{issue.category}</span> • Village:{' '}
              <span className="font-semibold text-slate-700">{issue.villageId?.name}</span>
            </p>
          </div>

          <div className="text-[11px] text-slate-500 space-y-0.5">
            <p className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Submitted: {formatDateTime(issue.createdAt)}
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Last Updated: {formatDateTime(issue.updatedAt)}
            </p>
            {user?.role === 'citizen' && issue.status === 'Not Started' && (
              <button
                type="button"
                onClick={() => {
                  setEditForm({
                    title: issue.title,
                    category: issue.category,
                    description: issue.description
                  });
                  setShowEditModal(true);
                }}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 text-navy-800 font-semibold hover:bg-sky-100"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Complaint
              </button>
            )}
          </div>
        </div>

        <div className="mt-3.5 pt-3.5 border-t border-slate-100 grid lg:grid-cols-3 gap-4">
          {/* Progress Status Tracker Banner */}
          <div className="lg:col-span-3 rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Issue Progress Status
                </p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {issue.status === 'Completed'
                    ? 'Issue Completed'
                    : issue.status === 'Pending'
                      ? 'In Progress — Not Completed Yet'
                      : 'Submitted — Not Started / Not Completed Yet'}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  issue.status === 'Completed'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}
              >
                {issue.status === 'Completed' ? 'Complete' : 'Not Complete'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'Not Started', label: '1. Submitted (Not Started)' },
                { key: 'Pending', label: '2. Work In Progress (Pending)' },
                { key: 'Completed', label: '3. Completed' }
              ].map((step, idx) => {
                const currentIdx =
                  issue.status === 'Completed' ? 2 : issue.status === 'Pending' ? 1 : 0;
                const reached = idx <= currentIdx;
                const isDoneStep = issue.status === 'Completed' || idx < currentIdx;
                return (
                  <div
                    key={step.key}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold border transition-colors ${
                      isDoneStep
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : reached
                          ? 'bg-sky-50 border-navy-600 text-navy-900'
                          : 'bg-white border-slate-200 text-slate-400'
                    }`}
                  >
                    {step.label}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 mb-1.5">Description</h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {issue.description}
              </p>
            </div>

            {/* Original Uploaded Photos */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">
                  Uploaded Issue Photographs ({issue.images?.length || 0}/5)
                </h3>
              </div>
              {issue.images?.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {issue.images.map((img, i) => (
                    <a
                      key={i}
                      href={getMediaUrl(img.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100"
                    >
                      <img
                        src={getMediaUrl(img.url)}
                        alt={img.originalName || `Issue photo ${i + 1}`}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">No photographs uploaded with this complaint yet.</p>
              )}

              {isReportingCitizen && issue.status !== 'Completed' && (issue.images?.length || 0) < 5 && (
                <form
                  onSubmit={handleUploadCitizenPhotos}
                  className="p-4 rounded-xl border border-dashed border-sky-300 bg-sky-50/40 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-navy-900 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-navy-700" />
                      Upload Issue Photo(s) (JPG, PNG, WEBP up to 5 MB)
                    </span>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50">
                      <UploadCloud className="w-3.5 h-3.5 text-navy-700" />
                      Choose Photo(s)
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleCitizenFilesSelected}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {citizenPreviews.length > 0 && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                        {citizenPreviews.map((img, idx) => (
                          <div
                            key={img.url}
                            className="relative rounded-lg overflow-hidden border border-slate-200 aspect-square bg-white"
                          >
                            <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => removeCitizenPreview(idx)}
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-red-600"
                              aria-label="Remove selected photo"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        type="submit"
                        disabled={uploadingCitizenPhotos}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-800 text-white text-xs font-semibold hover:bg-navy-900 disabled:opacity-60"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        {uploadingCitizenPhotos ? 'Uploading...' : `Upload ${citizenFiles.length} Photo(s)`}
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Completion Proof */}
            {issue.status === 'Completed' && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Resolution & Completion Proof
                </div>
                {issue.completionDescription && (
                  <p className="text-sm text-emerald-900">{issue.completionDescription}</p>
                )}
                {issue.completionImages?.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {issue.completionImages.map((img, i) => (
                      <a
                        key={i}
                        href={getMediaUrl(img.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-xl overflow-hidden border border-emerald-200 aspect-video bg-white"
                      >
                        <img
                          src={getMediaUrl(img.url)}
                          alt={`Completion ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: People & Cost */}
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <h3 className="text-xs font-bold uppercase text-slate-500">Citizen Information</h3>
              <p className="text-sm font-semibold text-slate-900">{issue.reportedBy?.fullName || 'Citizen'}</p>
              {issue.reportedBy?.mobileNumber && (
                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  {issue.reportedBy.mobileNumber}
                </p>
              )}
              {issue.reportedBy?.email && (
                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  {issue.reportedBy.email}
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="text-xs font-bold uppercase text-slate-500">Assigned Grama Sachivalayam Staff</h3>
              {issue.assignedTo ? (
                <>
                  <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-navy-700" />
                    {issue.assignedTo.fullName}
                  </p>
                  {issue.assignedTo.designation && (
                    <p className="text-xs text-slate-600">{issue.assignedTo.designation}</p>
                  )}
                  {issue.assignedTo.mobileNumber && (
                    <p className="text-xs text-slate-600">{issue.assignedTo.mobileNumber}</p>
                  )}
                </>
              ) : (
                <p className="text-xs text-slate-500">Pending staff assignment</p>
              )}
            </div>

            {(issue.estimatedCost > 0 || issue.actualCost > 0) && (
              <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-1.5">
                <h3 className="text-xs font-bold uppercase text-navy-800 flex items-center gap-1">
                  <IndianRupee className="w-3.5 h-3.5" />
                  Cost Summary
                </h3>
                <p className="text-xs text-slate-700">
                  Estimated Cost: <span className="font-bold">{formatCurrency(issue.estimatedCost)}</span>
                </p>
                <p className="text-xs text-slate-700">
                  Recorded Actual Cost: <span className="font-bold">{formatCurrency(issue.actualCost)}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Location Map & Progress Timeline */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-navy-700" />
              Issue Location
            </h3>
            <span className="text-xs font-mono text-slate-500">
              {issue.latitude}, {issue.longitude}
            </span>
          </div>
          <IssueMapViewer
            issues={[issue]}
            centerLat={issue.latitude}
            centerLng={issue.longitude}
            zoom={15}
            height="300px"
          />
        </div>

        {/* Complaint Progress Timeline */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Complaint Progress Timeline</h3>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">No history events recorded yet.</p>
          ) : (
            <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5">
              {history.map((item) => (
                <li key={item._id} className="ml-5">
                  <span className="absolute -left-[9px] w-4 h-4 rounded-full bg-navy-700 border-2 border-white" />
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={item.newStatus} />
                    <span className="text-xs text-slate-400">{formatDateTime(item.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-800 mt-1.5">{item.remarks}</p>
                  {item.updatedBy && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      Updated by {item.updatedBy.fullName} ({item.updatedBy.role})
                    </p>
                  )}
                  {item.images?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {item.images.map((img, idx) => (
                        <a
                          key={idx}
                          href={getMediaUrl(img.url)}
                          target="_blank"
                          rel="noreferrer"
                          className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200"
                        >
                          <img src={getMediaUrl(img.url)} alt="" className="w-full h-full object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* Staff / Admin Action Panels */}
      {canManage && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Add Progress Note */}
          <form
            onSubmit={handleAddProgress}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">Add Progress Update</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Progress Notes *</label>
              <textarea
                required
                rows={3}
                value={progressNote}
                onChange={(e) => setProgressNote(e.target.value)}
                placeholder="Describe inspection findings or ongoing field work..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Estimated Cost (INR, optional)
              </label>
              <input
                type="number"
                min="0"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                placeholder="e.g. 15000"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Upload Progress Photos (optional)
              </label>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setProgressFiles(e.target.files)}
                className="text-xs text-slate-600"
              />
            </div>

            <button
              type="submit"
              disabled={savingNote}
              className="px-5 py-2.5 rounded-xl bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 disabled:opacity-60"
            >
              {savingNote ? 'Saving...' : 'Save Progress Update'}
            </button>
          </form>

          {/* Update Status / Complete Issue */}
          <form
            onSubmit={handleStatusSubmit}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                {issue.status === 'Completed' ? 'Completion Proof & Status' : 'Update Issue Status'}
              </h3>
              {newStatus !== 'Completed' && (
                <button
                  type="button"
                  onClick={() => setNewStatus('Completed')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Complete & Post Photos
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status *</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {ISSUE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                Note: Changing status keeps the original Priority ({issue.priority}) intact.
              </p>
            </div>

            {newStatus !== 'Completed' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Remarks</label>
                <textarea
                  rows={2}
                  value={statusRemarks}
                  onChange={(e) => setStatusRemarks(e.target.value)}
                  placeholder="Reason or action taken..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Completion Description * (Required)
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={completionDesc}
                    onChange={(e) => setCompletionDesc(e.target.value)}
                    placeholder="Describe the completed resolution work..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Actual Expenditure Cost (INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={actualCost}
                    onChange={(e) => setActualCost(e.target.value)}
                    placeholder="e.g. 14200"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-2.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Post Completion Photographs * (Required — JPG, PNG, WEBP up to 5 MB)
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/40 cursor-pointer hover:bg-emerald-50 text-xs font-semibold text-emerald-900">
                    <UploadCloud className="w-4 h-4 text-emerald-700" />
                    <span>
                      {completionFiles.length > 0
                        ? `${completionFiles.length} completion photo(s) ready — click to add more`
                        : 'Select completion photo(s) to upload'}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCompletionFilesSelected}
                      className="hidden"
                    />
                  </label>

                  {completionPreviews.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                      {completionPreviews.map((img, idx) => (
                        <div
                          key={img.url}
                          className="relative rounded-lg overflow-hidden border border-emerald-200 aspect-square bg-slate-100"
                        >
                          <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeCompletionPreview(idx)}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-red-600"
                            aria-label="Remove completion photo"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={updatingStatus}
              className={`px-5 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60 ${
                newStatus === 'Completed'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-navy-800 hover:bg-navy-900'
              }`}
            >
              {updatingStatus
                ? 'Updating...'
                : newStatus === 'Completed'
                  ? issue.status === 'Completed'
                    ? 'Save Completion Proof'
                    : 'Mark Issue Completed'
                  : 'Update Status'}
            </button>
          </form>
        </div>
      )}

      {/* Citizen Edit Complaint Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Edit Complaint</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingEdit(true);
                setError('');
                try {
                  const { data } = await api.put(`/issues/${id}`, editForm);
                  setIssue(data.data);
                  setShowEditModal(false);
                  setSuccess('Complaint details updated successfully.');
                } catch (err) {
                  setError(err.response?.data?.message || 'Unable to update complaint.');
                } finally {
                  setSavingEdit(false);
                }
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
                <select
                  value={editForm.category}
                  onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {ISSUE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-900 disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog before marking Completed */}
      {showCompleteConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Confirm Issue Completion</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to mark <span className="font-semibold">{issue.complaintCode}</span> as{' '}
              <span className="font-semibold text-emerald-700">Completed</span>? The citizen will be notified
              with your completion description and photographs.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCompleteConfirm(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingStatus}
                onClick={executeStatusUpdate}
                className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
              >
                {updatingStatus ? 'Completing...' : 'Yes, Mark Completed'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
