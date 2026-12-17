export const STAGES = [
  { key: 'wishlist', label: 'Wishlist', tone: 'slate' },
  { key: 'applied', label: 'Applied', tone: 'blue' },
  { key: 'screening', label: 'Screening', tone: 'amber' },
  { key: 'interview', label: 'Interview', tone: 'violet' },
  { key: 'offer', label: 'Offer', tone: 'emerald' },
  { key: 'rejected', label: 'Rejected', tone: 'rose' },
  { key: 'archived', label: 'Archived', tone: 'slate' },
];

export const BOARD_STAGES = STAGES.filter((s) => s.key !== 'archived');

export const STAGE_MAP = Object.fromEntries(STAGES.map((s) => [s.key, s]));

export const PRIORITIES = [
  { key: 'high', label: 'High', tone: 'rose' },
  { key: 'medium', label: 'Medium', tone: 'amber' },
  { key: 'low', label: 'Low', tone: 'slate' },
];

export const WORK_MODES = [
  { key: 'remote', label: 'Remote' },
  { key: 'hybrid', label: 'Hybrid' },
  { key: 'onsite', label: 'On-site' },
];

export const INTERVIEW_FORMATS = [
  { key: 'video', label: 'Video Call' },
  { key: 'phone', label: 'Phone Screen' },
  { key: 'onsite', label: 'On-site' },
  { key: 'take-home', label: 'Take-home' },
];

export const INTERVIEW_OUTCOMES = [
  { key: 'scheduled', label: 'Scheduled', tone: 'blue' },
  { key: 'passed', label: 'Passed', tone: 'emerald' },
  { key: 'failed', label: 'Not Passed', tone: 'rose' },
  { key: 'cancelled', label: 'Cancelled', tone: 'slate' },
];

export function formatSalaryRange(min, max, currency = 'USD') {
  if (min == null && max == null) return '—';
  const fmt = (val) => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency || 'USD',
        maximumFractionDigits: 0,
      }).format(val);
    } catch {
      return `${currency || 'USD'} ${Number(val).toLocaleString()}`;
    }
  };
  if (min != null && max != null) return `${fmt(min)} – ${fmt(max)}`;
  if (max != null) return `Up to ${fmt(max)}`;
  return `${fmt(min)}+`;
}

export function formatShortDate(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function toDateInputValue(dateValue) {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function getFollowUpStatus(followUpDate, status) {
  if (!followUpDate || status === 'rejected' || status === 'archived') return null;
  const target = new Date(followUpDate);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDay = new Date(target);
  targetDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round((targetDay - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      type: 'overdue',
      label: `Overdue by ${Math.abs(diffDays)}d`,
    };
  }
  if (diffDays === 0) {
    return { type: 'today', label: 'Follow up today' };
  }
  if (diffDays <= 7) {
    return { type: 'upcoming', label: `In ${diffDays}d` };
  }
  return { type: 'scheduled', label: formatShortDate(followUpDate) };
}
