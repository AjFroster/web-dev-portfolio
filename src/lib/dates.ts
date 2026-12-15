/** "2025-01" → "Jan 2025"; null → "now". */
export const ym = (v: string | null) =>
  v ? new Date(`${v}-01T12:00:00Z`).toLocaleDateString('en-CA', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'now';
