export type ReminderCadence = 'off' | 'weekly' | 'biweekly' | 'monthly';

export interface ReminderSettings {
  cadence: ReminderCadence;
  dismissedAtMs: number | null;
}

const DEFAULT_SETTINGS: ReminderSettings = {
  cadence: 'monthly',
  dismissedAtMs: null,
};

function storageKey(uid: string): string {
  return `ca_gallery_reminders_${uid || 'guest'}`;
}

export function readReminderSettings(uid: string): ReminderSettings {
  try {
    const raw = window.localStorage.getItem(storageKey(uid));
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    const cadence =
      parsed.cadence === 'off' ||
      parsed.cadence === 'weekly' ||
      parsed.cadence === 'biweekly' ||
      parsed.cadence === 'monthly'
        ? parsed.cadence
        : 'monthly';
    return {
      cadence,
      dismissedAtMs: typeof parsed.dismissedAtMs === 'number' ? parsed.dismissedAtMs : null,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveReminderSettings(uid: string, settings: ReminderSettings): void {
  try {
    window.localStorage.setItem(storageKey(uid), JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

const CADENCE_DAYS: Record<Exclude<ReminderCadence, 'off'>, number> = {
  weekly: 7,
  biweekly: 14,
  monthly: 30,
};

export function isReminderDue(settings: ReminderSettings, lastActivityMs: number | null): boolean {
  if (settings.cadence === 'off') return false;
  const now = Date.now();
  // Don't re-show for 3 days after dismissing
  if (settings.dismissedAtMs && now - settings.dismissedAtMs < 3 * 24 * 60 * 60 * 1000) {
    return false;
  }
  const thresholdMs = CADENCE_DAYS[settings.cadence] * 24 * 60 * 60 * 1000;
  if (!lastActivityMs) {
    return false; // New empty studio already guides them right on the page
  }
  return now - lastActivityMs >= thresholdMs;
}

export function formatCadenceLabel(cadence: ReminderCadence): string {
  switch (cadence) {
    case 'weekly':
      return 'Every week';
    case 'biweekly':
      return 'Every 2 weeks';
    case 'monthly':
      return 'Every month';
    default:
      return 'Off';
  }
}

function toIcsDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}00Z`
  );
}

/**
 * Generates a standard repeating .ics calendar file so Google Calendar,
 * Apple Calendar, or Outlook sends automatic reminders on the chosen schedule.
 */
export function downloadCalendarReminder(
  cadence: Exclude<ReminderCadence, 'off'>,
  studioName = 'ChukwuAlaoma Gallery'
): void {
  const start = new Date();
  start.setDate(start.getDate() + (cadence === 'weekly' ? 7 : cadence === 'biweekly' ? 14 : 30));
  start.setHours(18, 0, 0, 0);
  const end = new Date(start.getTime() + 30 * 60 * 1000);

  const rrule =
    cadence === 'weekly'
      ? 'FREQ=WEEKLY'
      : cadence === 'biweekly'
        ? 'FREQ=WEEKLY;INTERVAL=2'
        : 'FREQ=MONTHLY';

  const uid = `ca-gallery-reminder-${Date.now()}@chukwualaoma.studio`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ChukwuAlaoma Gallery//Memory Reminders//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `RRULE:${rrule}`,
    `SUMMARY:Add new memories to ${studioName}`,
    `DESCRIPTION:Take a quiet moment to upload new photos, videos, or keepsakes to your collections.`,
    'BEGIN:VALARM',
    'TRIGGER:-PT10M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Time to save new memories in ${studioName}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `memory-reminder-${cadence}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildReminderMailtoUrl(toEmail: string, studioName = 'ChukwuAlaoma Gallery'): string {
  const subject = encodeURIComponent(`Time to add a new memory to ${studioName}`);
  const body = encodeURIComponent(
    `Hi,\n\nJust a gentle reminder to drop our latest photos, videos, or favorite moments into ${studioName}.\n\n` +
      `Open the gallery anytime to add to My Love ❤️ or start a new collection.\n`
  );
  const recipient = encodeURIComponent(toEmail.trim());
  return `mailto:${recipient}?subject=${subject}&body=${body}`;
}
