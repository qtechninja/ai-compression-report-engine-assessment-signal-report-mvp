const TONES = {
  primary: 'badge-primary',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  neutral: 'badge bg-gray-100 text-gray-700',
};

// Map a domain status/band to a tone.
const STATUS_TONE = {
  draft: 'neutral',
  in_progress: 'warning',
  scored: 'success',
  Strong: 'success',
  Developing: 'warning',
  'At Risk': 'danger',
  positive: 'success',
  warning: 'warning',
  critical: 'danger',
  High: 'danger',
  Medium: 'warning',
  Low: 'primary',
  Immediate: 'danger',
  Planned: 'warning',
};

export default function Badge({ children, tone, status, className = '' }) {
  const resolved = tone || STATUS_TONE[status] || STATUS_TONE[children] || 'neutral';
  const label = children ?? (status === 'in_progress' ? 'In Progress' : status);
  return <span className={`${TONES[resolved]} ${className}`}>{label}</span>;
}
