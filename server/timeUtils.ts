/**
 * Time utility module for West Africa Time (WAT - UTC+1)
 * Standardized across Julitola Institutional Operating System (JTOS)
 */

export function formatToWAT(dateOrIso?: string | Date): string {
  if (!dateOrIso) return 'Pending Upload';
  try {
    const d = typeof dateOrIso === 'string' ? new Date(dateOrIso) : dateOrIso;
    if (isNaN(d.getTime())) return String(dateOrIso);

    // Format in Africa/Lagos (West Africa Time, UTC+1)
    const formatted = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Lagos',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(d);

    return `${formatted} WAT`;
  } catch {
    return String(dateOrIso);
  }
}

export function getWATDateString(dateOrIso?: string | Date): string {
  const d = dateOrIso ? (typeof dateOrIso === 'string' ? new Date(dateOrIso) : dateOrIso) : new Date();
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}
