import React, { useEffect, useState } from 'react';
import { Loader2, Trash2, UserPlus, X } from 'lucide-react';
import type { ShareRole } from '../types';
import { buildCollaboratorList } from '../lib/galleryService';
import { isValidEmail, normalizeEmail, VALIDATION_LIMITS } from '../lib/validation';

interface ShareModalProps {
  open: boolean;
  scope: 'collection' | 'gallery';
  targetTitle: string;
  ownerEmail: string;
  sharedWithEmails: string[];
  editorEmails: string[];
  partnerPreset?: { name: string; defaultRole: ShareRole } | null;
  onClose: () => void;
  onSave: (allEmails: string[], editorEmails: string[]) => Promise<void>;
}

export function ShareModal({
  open,
  scope,
  targetTitle,
  ownerEmail,
  sharedWithEmails,
  editorEmails,
  partnerPreset = null,
  onClose,
  onSave,
}: ShareModalProps) {
  const [emailInput, setEmailInput] = useState('');
  const [roleInput, setRoleInput] = useState<ShareRole>('viewer');
  const [collaborators, setCollaborators] = useState<Array<{ email: string; role: ShareRole }>>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setCollaborators(buildCollaboratorList(sharedWithEmails, editorEmails));
      setEmailInput('');
      setRoleInput(partnerPreset?.defaultRole || 'viewer');
      setError('');
    }
  }, [open, sharedWithEmails, editorEmails, partnerPreset]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const persist = async (next: Array<{ email: string; role: ShareRole }>) => {
    setSaving(true);
    setError('');
    try {
      const all = next.map((c) => c.email);
      const editors = next.filter((c) => c.role === 'editor').map((c) => c.email);
      await onSave(all, editors);
      setCollaborators(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update sharing permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const normalized = normalizeEmail(emailInput);
    if (!isValidEmail(normalized)) {
      setError('Enter a valid email address.');
      return;
    }
    if (normalized === normalizeEmail(ownerEmail)) {
      setError('You already own this ' + scope + '.');
      return;
    }
    if (collaborators.some((c) => c.email === normalized)) {
      setError('This email already has access. Adjust their role below.');
      return;
    }
    if (collaborators.length >= VALIDATION_LIMITS.MAX_COLLABORATORS) {
      setError(`Maximum of ${VALIDATION_LIMITS.MAX_COLLABORATORS} collaborators reached.`);
      return;
    }

    const next = [...collaborators, { email: normalized, role: roleInput }];
    await persist(next);
    setEmailInput('');
  };

  const handleRoleChange = async (email: string, nextRole: ShareRole) => {
    const next = collaborators.map((c) => (c.email === email ? { ...c, role: nextRole } : c));
    await persist(next);
  };

  const handleRevoke = async (email: string) => {
    const next = collaborators.filter((c) => c.email !== email);
    await persist(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B0907]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-lg studio-card rounded-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#312A24] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 id="share-modal-title" className="font-serif text-xl font-medium text-[#F5EFE4]">
              {partnerPreset
                ? `Invite ${partnerPreset.name}`
                : scope === 'collection'
                  ? 'Share Collection'
                  : 'Share Whole Studio'}
            </h2>
            <p className="text-xs text-[#B5AA9B] mt-0.5 truncate">{targetTitle}</p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close sharing dialog"
            className="p-1.5 rounded-lg text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <p className="text-xs text-[#B5AA9B] leading-relaxed">
            {partnerPreset
              ? `Enter ${partnerPreset.name}'s email below. With Editor access she can see every collection, watch stories, and add new photos and videos with you.`
              : scope === 'collection'
                ? 'Anyone you add sees this collection under Shared. Viewers can look and download; Editors can also add and update items.'
                : 'Anyone you add can browse your whole studio and stats. Editors can also add photos and manage collections.'}
          </p>

          <form onSubmit={handleAdd} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={partnerPreset ? `${partnerPreset.name.split(' ')[0].toLowerCase()}@email.com` : 'name@email.com'}
                maxLength={VALIDATION_LIMITS.EMAIL_MAX}
                className="flex-1 h-11 px-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors"
              />
              <select
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value as ShareRole)}
                aria-label="Collaborator role"
                className="h-11 px-3 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] focus:border-[#CFA65B] focus:outline-none"
              >
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
              </select>
              <button
                type="submit"
                disabled={saving}
                className="h-11 px-4 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>Add</span>
              </button>
            </div>
            {error ? (
              <p className="text-xs text-red-200 bg-red-950/35 border border-red-400/30 rounded-xl px-3 py-2">
                {error}
              </p>
            ) : null}
          </form>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#B5AA9B]">
              <span>People with access</span>
              <span className="tabular-nums">
                {collaborators.length}/{VALIDATION_LIMITS.MAX_COLLABORATORS}
              </span>
            </div>

            {collaborators.length === 0 ? (
              <div className="rounded-xl border border-[#312A24] bg-[#13100E] px-4 py-6 text-center text-xs text-[#B5AA9B]">
                Private — only you currently have access.
              </div>
            ) : (
              <div className="rounded-xl border border-[#312A24] bg-[#13100E] divide-y divide-[#312A24] max-h-60 overflow-y-auto">
                {collaborators.map((collab) => (
                  <div
                    key={collab.email}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <span className="text-sm text-[#F5EFE4] truncate min-w-0">{collab.email}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={collab.role}
                        disabled={saving}
                        aria-label={`Change role for ${collab.email}`}
                        onChange={(e) =>
                          void handleRoleChange(collab.email, e.target.value as ShareRole)
                        }
                        className="h-8 px-2 rounded-lg bg-[#1B1714] border border-[#312A24] text-xs text-[#F5EFE4] focus:border-[#CFA65B] focus:outline-none disabled:opacity-50"
                      >
                        <option value="viewer">Viewer</option>
                        <option value="editor">Editor</option>
                      </select>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleRevoke(collab.email)}
                        aria-label={`Revoke access for ${collab.email}`}
                        className="p-1.5 rounded-lg text-[#B5AA9B] hover:text-red-300 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
