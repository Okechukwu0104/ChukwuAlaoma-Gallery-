import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import type { GalleryCollection } from '../types';
import { isValidHttpsUrl, VALIDATION_LIMITS } from '../lib/validation';

interface CollectionFormModalProps {
  open: boolean;
  editingCollection: GalleryCollection | null;
  onClose: () => void;
  onSubmit: (values: { title: string; description: string; coverMediaUrl: string }) => Promise<void>;
}

export function CollectionFormModal({
  open,
  editingCollection,
  onClose,
  onSubmit,
}: CollectionFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverMediaUrl, setCoverMediaUrl] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(editingCollection?.title || '');
      setDescription(editingCollection?.description || '');
      setCoverMediaUrl(editingCollection?.coverMediaUrl || '');
      setError('');
    }
  }, [open, editingCollection]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanTitle = title.trim();
    const cleanCover = coverMediaUrl.trim();

    if (!cleanTitle) {
      setError('Please provide a collection name.');
      return;
    }
    if (cleanCover && !isValidHttpsUrl(cleanCover)) {
      setError('Cover image URL must begin with https://');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        title: cleanTitle,
        description: description.trim(),
        coverMediaUrl: cleanCover,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save collection.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B0907]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="collection-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg studio-card rounded-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#312A24] flex items-center justify-between gap-4">
          <h2 id="collection-modal-title" className="font-serif text-xl font-medium text-[#F5EFE4]">
            {editingCollection ? 'Edit Collection' : 'New Collection'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="col-title" className="text-[#B5AA9B]">
                Collection name
              </label>
              <span className="text-[#B5AA9B]/70 tabular-nums">
                {title.length}/{VALIDATION_LIMITS.COLLECTION_TITLE_MAX}
              </span>
            </div>
            <input
              id="col-title"
              type="text"
              required
              autoFocus
              maxLength={VALIDATION_LIMITS.COLLECTION_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. My Love ❤️ or Weekend Trip"
              className="w-full h-11 px-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="col-desc" className="text-[#B5AA9B]">
                Short note (optional)
              </label>
              <span className="text-[#B5AA9B]/70 tabular-nums">
                {description.length}/{VALIDATION_LIMITS.COLLECTION_DESC_MAX}
              </span>
            </div>
            <textarea
              id="col-desc"
              rows={3}
              maxLength={VALIDATION_LIMITS.COLLECTION_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write a quick note about these memories."
              className="w-full p-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="col-cover" className="block text-xs text-[#B5AA9B]">
              Cover photo link (optional)
            </label>
            <input
              id="col-cover"
              type="url"
              maxLength={VALIDATION_LIMITS.URL_MAX}
              value={coverMediaUrl}
              onChange={(e) => setCoverMediaUrl(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className="w-full h-11 px-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors"
            />
          </div>

          {error ? (
            <p className="text-xs text-red-200 bg-red-950/35 border border-red-400/30 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          ) : null}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-sm text-[#B5AA9B] hover:text-[#F5EFE4] border border-[#312A24] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl text-sm font-medium bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] transition-colors inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingCollection ? 'Save Changes' : 'Create Collection'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
