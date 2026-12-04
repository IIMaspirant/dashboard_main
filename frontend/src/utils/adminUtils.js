const RAW_ADMIN_EMAILS =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_ADMIN_EMAILS) ||
  'admin@iimaspirant.in';

const SUPER_ADMIN_EMAILS = new Set(
  String(RAW_ADMIN_EMAILS)
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export function isConfiguredSuperAdminEmail(email) {
  if (!email) return false;
  return SUPER_ADMIN_EMAILS.has(String(email).trim().toLowerCase());
}

export function sanitizeExternalUrl(url, allowDataImage = false) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

export function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function isMockGranted(mock, enrolledMocks) {
  if (!mock || !Array.isArray(enrolledMocks) || enrolledMocks.length === 0) return false;
  const mockId = String(mock.id || '').trim().toLowerCase();
  const mockTitle = String(mock.title || '').trim().toLowerCase();
  return enrolledMocks.some((entry) => {
    if (typeof entry === 'string') {
      const val = entry.trim().toLowerCase();
      return (mockId && val === mockId) || (mockTitle && val === mockTitle);
    }
    const entryId = String(entry?.id || '').trim().toLowerCase();
    const entryTitle = String(entry?.title || '').trim().toLowerCase();
    return (mockId && entryId === mockId) || (mockTitle && entryTitle === mockTitle);
  });
}

export function checkIsApprovedAdmin(user, isSignedIn) {
  if (!isSignedIn || !user) return false;
  if (user.role === 'admin' || user.isAdmin === true) return true;
  if (isConfiguredSuperAdminEmail(user.email)) return true;
  return false;
}

/**
 * Extracts a valid JavaScript Date from various activity timestamp representations
 * (Firestore Timestamp object, ISO string, milliseconds, seconds, or fallback string).
 */
export function parseActivityDate(act) {
  if (!act) return null;
  if (act.timestamp && typeof act.timestamp.toDate === 'function') {
    return act.timestamp.toDate();
  }
  if (act.timestamp && typeof act.timestamp.seconds === 'number') {
    return new Date(act.timestamp.seconds * 1000);
  }
  if (act.attemptedAt && typeof act.attemptedAt.toDate === 'function') {
    return act.attemptedAt.toDate();
  }
  if (act.createdAt) {
    const d = new Date(act.createdAt);
    if (!isNaN(d.getTime())) return d;
  }
  if (typeof act.timestamp === 'number') {
    return new Date(act.timestamp);
  }
  if (typeof act.time === 'string' && act.time !== 'Just Now' && act.time !== 'Recent' && act.time !== 'Just now') {
    const d = new Date(act.time);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

/**
 * Formats an activity timestamp into clear, accurate date/time with relative time badges.
 * e.g. "22 Sep 2026, 12:08 PM (2m ago)" or "Today, 12:08 PM (Just now)"
 */
export function formatActivityTimestamp(act) {
  const d = parseActivityDate(act);
  if (!d) {
    return {
      full: act?.time || 'Just now',
      exactTime: act?.time || 'Just now',
      relative: 'Just now',
      display: act?.time || 'Just now'
    };
  }

  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - d.getTime());
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  let relative = 'Just now';
  if (diffSecs < 45) {
    relative = 'Just now';
  } else if (diffMins < 60) {
    relative = `${diffMins}m ago`;
  } else if (diffHours < 24) {
    relative = `${diffHours}h ago`;
  } else if (diffDays === 1) {
    relative = 'Yesterday';
  } else if (diffDays < 7) {
    relative = `${diffDays}d ago`;
  } else {
    relative = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  }

  const exactTime = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const exactDate = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return {
    full: `${exactDate}, ${exactTime}`,
    exactDate,
    exactTime,
    relative,
    display: `${exactDate}, ${exactTime}`
  };
}

/**
 * Filters recent activities such that for any individual person (by email / userId / name),
 * no more than the latest `maxPerPerson` (default: 2) activities are included.
 */
export function filterActivitiesPerPerson(activitiesList = [], maxPerPerson = 2) {
  if (!Array.isArray(activitiesList)) return [];

  // Sort newest first by timestamp / date
  const sorted = [...activitiesList].sort((a, b) => {
    const dateA = parseActivityDate(a)?.getTime() || (a?.createdAt ? new Date(a.createdAt).getTime() : 0);
    const dateB = parseActivityDate(b)?.getTime() || (b?.createdAt ? new Date(b.createdAt).getTime() : 0);
    return dateB - dateA;
  });

  const personCounts = {};
  const filtered = [];

  for (const act of sorted) {
    const personKey = (
      act?.userEmail ||
      act?.userId ||
      act?.email ||
      act?.user ||
      'system'
    ).toString().toLowerCase().trim();

    const currentCount = personCounts[personKey] || 0;
    if (currentCount < maxPerPerson) {
      personCounts[personKey] = currentCount + 1;
      filtered.push(act);
    }
  }

  return filtered;
}

