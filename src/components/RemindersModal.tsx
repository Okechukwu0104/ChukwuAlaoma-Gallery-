import { useEffect, useState } from 'react';
import { Bell, CalendarPlus, Mail, X } from 'lucide-react';
import {
  buildReminderMailtoUrl,
  downloadCalendarReminder,
  type ReminderCadence,
  type ReminderSettings,
} from '../lib/reminders';

interface RemindersModalProps {
  open: boolean;
  userEmail: string;
  settings: ReminderSettings;
  onSave: (next: ReminderSettings) => void;
  onClose: () => void;
  onNotify: (title: string, description?: string, tone?: 'gold' | 'neutral' | 'error') => void;
}

const OPTIONS: Array<{ id: ReminderCadence; label: string; hint: string }> = [
  { id: 'weekly', label: 'Weekly', hint: 'A quick nudge every 7 days' },
  { id: 'biweekly', label: 'Every 2 weeks', hint: 'Twice a month' },
  { id: 'monthly', label: 'Monthly', hint: 'Once a month to catch up' },
  { id: 'off', label: 'Off', hint: 'No reminders for now' },
];

export function RemindersModal({
  open,
  userEmail,
  settings,
  onSave,
  onClose,
  onNotify,
}: RemindersModalProps) {
  const [cadence, setCadence] = useState<ReminderCadence>(settings.cadence);
  const [emailTarget, setEmailTarget] = useState(userEmail);

  useEffect(() => {
    if (open) {
      setCadence(settings.cadence);
      setEmailTarget(userEmail);
    }
  }, [open, settings.cadence, userEmail]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSave = () => {
    onSave({ cadence, dismissedAtMs: null });
    onNotify(
      cadence === 'off' ? 'Reminders turned off' : 'Reminder schedule saved',
      cadence === 'off'
        ? 'You can turn them back on anytime from your menu.'
        : `We'll gently remind you ${cadence === 'biweekly' ? 'every 2 weeks' : cadence}.`,
      'gold'
    );
    onClose();
  };

  const handleDownloadCalendar = () => {
    const activeCadence = cadence === 'off' ? 'monthly' : cadence;
    downloadCalendarReminder(activeCadence);
    onNotify(
      'Calendar reminder downloaded',
      'Open the file to add repeating reminders to your phone or Google Calendar.',
      'gold'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B0907]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminders-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md studio-card rounded-2xl overflow-hidden animate-modal-in max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#312A24] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-[#CFA65B]" />
            <h2 id="reminders-modal-title" className="font-serif text-xl font-medium text-[#F5EFE4]">
              Memory Reminders
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminders"
            className="p-1.5 rounded-lg text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <p className="text-xs text-[#B5AA9B] leading-relaxed">
            Choose how often you&apos;d like a gentle nudge to save new photos, videos, or special moments in your studio.
          </p>

          <div className="grid grid-cols-1 gap-2">
            {OPTIONS.map((opt) => {
              const active = cadence === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCadence(opt.id)}
                  aria-pressed={active}
                  className={`w-full px-4 py-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 ${
                    active
                      ? 'bg-[#26201B] border-[#CFA65B]/70 text-[#F5EFE4]'
                      : 'bg-[#13100E] border-[#312A24] text-[#B5AA9B] hover:border-[#463B32] hover:text-[#F5EFE4]'
                  }`}
                >
                  <span className="text-sm font-medium">{opt.label}</span>
                  <span className="text-[11px] text-[#B5AA9B]">{opt.hint}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#312A24] space-y-3">
            <p className="text-xs text-[#B5AA9B] leading-relaxed">
              Want alerts even when this page is closed? Add a repeating event to your phone calendar or open a ready-to-send email reminder.
            </p>

            <button
              type="button"
              onClick={handleDownloadCalendar}
              className="w-full h-10 px-4 rounded-xl bg-[#13100E] border border-[#312A24] hover:border-[#CFA65B]/60 text-xs font-medium text-[#F5EFE4] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <CalendarPlus className="w-4 h-4 text-[#CFA65B]" />
              <span>Add Repeating Reminder to Calendar</span>
            </button>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={emailTarget}
                onChange={(e) => setEmailTarget(e.target.value)}
                placeholder="Send reminder to email..."
                aria-label="Reminder email address"
                className="flex-1 h-10 px-3 rounded-xl bg-[#13100E] border border-[#312A24] text-xs text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none"
              />
              <a
                href={buildReminderMailtoUrl(emailTarget)}
                className="h-10 px-4 rounded-xl bg-[#13100E] border border-[#312A24] hover:border-[#CFA65B]/60 text-xs font-medium text-[#F5EFE4] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Mail className="w-3.5 h-3.5 text-[#CFA65B]" />
                <span>Draft Email</span>
              </a>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs border border-[#312A24] text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-medium bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] transition-colors"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
