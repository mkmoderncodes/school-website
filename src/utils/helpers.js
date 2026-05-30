import { GRADE_SCALE } from '../constants';

export const formatDate = (dateString, options = {}) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const defaultOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options,
  };
  return date.toLocaleDateString('en-GB', defaultOptions);
};

export const formatDateShort = (dateString) =>
  formatDate(dateString, { year: 'numeric', month: 'short', day: 'numeric' });

export const formatTime = (timeString) => {
  if (!timeString) return '';
  const [hours, minutes] = timeString.split(':');
  const h = parseInt(hours);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
};

export const formatCurrency = (amount, currency = 'GHS') => {
  if (amount === null || amount === undefined) return '';
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
};

export const getGrade = (score) => {
  const gradeObj = GRADE_SCALE.find((g) => score >= g.min && score <= g.max);
  return gradeObj || { grade: 'N/A', remark: 'N/A' };
};

export const calculateAverage = (scores) => {
  if (!scores || scores.length === 0) return 0;
  const valid = scores.filter((s) => s !== null && s !== undefined);
  if (valid.length === 0) return 0;
  return Math.round(valid.reduce((sum, s) => sum + s, 0) / valid.length);
};

export const truncateText = (text, maxLength = 150) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '…';
};

export const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

export const generateId = () =>
  Math.random().toString(36).substring(2) + Date.now().toString(36);

export const getInitials = (name) => {
  if (!name) return '';
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
};

export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const validatePhone = (phone) => {
  const re = /^[+\d\s()-]{7,15}$/;
  return re.test(phone);
};

export const getAttendanceColor = (percentage) => {
  if (percentage >= 90) return 'text-green-600 bg-green-100';
  if (percentage >= 75) return 'text-yellow-600 bg-yellow-100';
  return 'text-red-600 bg-red-100';
};

export const getPaymentStatusColor = (status) => {
  const colors = {
    paid: 'text-green-700 bg-green-100',
    partial: 'text-yellow-700 bg-yellow-100',
    unpaid: 'text-red-700 bg-red-100',
    overdue: 'text-red-800 bg-red-200',
  };
  return colors[status] || 'text-gray-700 bg-gray-100';
};

export const getAdmissionStatusColor = (status) => {
  const colors = {
    pending: 'text-yellow-700 bg-yellow-100',
    approved: 'text-green-700 bg-green-100',
    rejected: 'text-red-700 bg-red-100',
    waitlisted: 'text-blue-700 bg-blue-100',
  };
  return colors[status] || 'text-gray-700 bg-gray-100';
};

export const groupBy = (array, key) => {
  return array.reduce((result, item) => {
    const group = item[key];
    if (!result[group]) result[group] = [];
    result[group].push(item);
    return result;
  }, {});
};

export const sortByDate = (array, field = 'created_at', order = 'desc') => {
  return [...array].sort((a, b) => {
    const dateA = new Date(a[field]);
    const dateB = new Date(b[field]);
    return order === 'desc' ? dateB - dateA : dateA - dateB;
  });
};

export const isUpcoming = (dateString) => {
  return new Date(dateString) >= new Date();
};

export const daysUntil = (dateString) => {
  const target = new Date(dateString);
  const today = new Date();
  const diff = target - today;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

export const buildAvatarUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${process.env.REACT_APP_SUPABASE_URL}/storage/v1/object/public/avatars/${path}`;
};

export const buildFileUrl = (bucket, path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${process.env.REACT_APP_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
};
