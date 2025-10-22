import type { DashboardLead, MetricSeriesPoint } from './types';

export function formatNumber(value: number) {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatPercent(value: number) {
  if (!Number.isFinite(value)) return '0%';
  if (Math.abs(value) >= 10) return `${Math.round(value)}%`;
  return `${value.toFixed(1)}%`;
}

export function formatDelta(value: number) {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value) >= 10) return `${Math.round(value)}`;
  return value.toFixed(1);
}

export function formatDateTime(ts: number) {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(ts: number) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(ts));
}

export function formatDuration(durationMs: number) {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return '—';
  const totalSeconds = Math.round(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
}

export function getLeadDisplayName(lead: DashboardLead) {
  if (lead.pii.fullName && lead.pii.fullName.trim().length > 0) return lead.pii.fullName;
  if (lead.pii.name && lead.pii.name.trim().length > 0) return lead.pii.name;
  const combined = [lead.pii.firstName, lead.pii.lastName].filter(Boolean).join(' ').trim();
  if (combined.length > 0) return combined;
  if (lead.pii.email && lead.pii.email.trim().length > 0) return lead.pii.email;
  return 'Unknown lead';
}

export function makeHistogram(values: Array<number>, buckets: number, maxValue: number) {
  if (values.length === 0) return [];
  const width = Math.max(1, Math.ceil((maxValue + 1) / buckets));
  const out: Array<{ x0: number; x1: number; count: number }> = [];
  for (let index = 0; index < buckets; index += 1) {
    const x0 = index * width;
    const x1 = Math.min(maxValue, x0 + width);
    const isLast = index === buckets - 1;
    const count = values.filter(value =>
      isLast ? value >= x0 && value <= x1 : value >= x0 && value < x1
    ).length;
    out.push({ x0, x1, count });
  }
  return out;
}

export function toDailySeries(series: Array<MetricSeriesPoint>) {
  if (series.length === 0) return [];
  const sorted = [...series].sort((a, b) => a.ts - b.ts);
  return sorted.map((point, index) => {
    const previous = index === 0 ? 0 : (sorted[index - 1]?.value ?? 0);
    const value = Math.max(0, point.value - previous);
    return { ts: point.ts, value };
  });
}
