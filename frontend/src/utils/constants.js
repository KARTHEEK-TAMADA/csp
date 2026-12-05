export const ISSUE_CATEGORIES = [
  'Damaged Roads',
  'Streetlight Problems',
  'Drainage Problems',
  'Waste Management',
  'Drinking Water Problems',
  'Electricity Problems',
  'Public Sanitation',
  'Other'
];

export const CATEGORY_SHORT_LABELS = {
  'Damaged Roads': 'Roads',
  'Streetlight Problems': 'Streetlights',
  'Drainage Problems': 'Drainage',
  'Waste Management': 'Waste',
  'Drinking Water Problems': 'Water',
  'Electricity Problems': 'Electricity',
  'Public Sanitation': 'Sanitation',
  Other: 'Other'
};

export const ISSUE_STATUSES = ['Not Started', 'Pending', 'Completed'];

export const ISSUE_PRIORITIES = ['Normal', 'Emergency'];

export const ROLE_DASHBOARD_PATH = {
  citizen: '/citizen/dashboard',
  staff: '/staff/dashboard',
  admin: '/admin/dashboard'
};

export function getMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  const rawBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  const apiBase = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;
  const serverRoot = apiBase.replace(/\/api$/, '');
  return `${serverRoot}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(num);
}

export function formatDate(dateInput) {
  if (!dateInput) return '—';
  return new Date(dateInput).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  return new Date(dateInput).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatWaitingDuration(dateInput) {
  if (!dateInput) return '—';
  const diffMs = Date.now() - new Date(dateInput).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min${mins === 1 ? '' : 's'}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'}`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return `${days}d ${remHours}h`;
}
