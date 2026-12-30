import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, FileWarning, Link2, Loader2, Upload, X } from 'lucide-react';
import type { GalleryCollection, MediaItem, UploadProgressEntry } from '../types';
import { importExternalMediaUrl, uploadFileToCollection } from '../lib/galleryService';
import { formatBytes, inferMediaType, isValidHttpsUrl, VALIDATION_LIMITS } from '../lib/validation';

interface UploadMediaModalProps {
  open: boolean;
  collection: GalleryCollection;
  onClose: () => void;
  onUploaded: (items: MediaItem[]) => void;
  onOpenSetupGuide: () => void;
}

export function UploadMediaModal({
  open,
  collection,
  onClose,
  onUploaded,
  onOpenSetupGuide,
}: UploadMediaModalProps) {
  const [tab, setTab] = useState<'files' | 'url'>('files');
  const [isDragging, setIsDragging] = useState(false);
  const [entries, setEntries] = useState<UploadProgressEntry[]>([]);
  const [uploading, setUploading] = useState(false);

  const [urlValue, setUrlValue] = useState('');
  const [urlTitle, setUrlTitle] = useState('');
  const [urlDesc, setUrlDesc] = useState('');
  const [urlError, setUrlError] = useState('');
  const [importingUrl, setImportingUrl] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setEntries([]);
      setUrlValue('');
      setUrlTitle('');
      setUrlDesc('');
      setUrlError('');
      setIsDragging(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading && !importingUrl) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, uploading, importingUrl, onClose]);

  if (!open) return null;

  const detectedType = urlValue.trim() ? inferMediaType(urlValue.trim()) : null;

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const initialEntries: UploadProgressEntry[] = files.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      fileName: file.name,
      progress: 0,
      status: 'uploading',
    }));

    setEntries((prev) => [...initialEntries, ...prev]);
    setUploading(true);

    const createdItems: MediaItem[] = [];

    await Promise.all(
      files.map(async (file, idx) => {
        const entryId = initialEntries[idx].id;
        try {
          const { promise } = uploadFileToCollection({
            file,
            collection,
            onProgress: (pct) => {
              setEntries((prev) =>
                prev.map((e) => (e.id === entryId ? { ...e, progress: pct } : e))
              );
            },
          });
          const saved = await promise;
          createdItems.push(saved);
          setEntries((prev) =>
            prev.map((e) => (e.id === entryId ? { ...e, progress: 100, status: 'done' } : e))
          );
        } catch (err) {
          setEntries((prev) =>
            prev.map((e) =>
              e.id === entryId
                ? {
                    ...e,
                    status: 'error',
                    error: err instanceof Error ? err.message : 'Upload failed.',
                  }
                : e
            )
          );
        }
      })
    );

    setUploading(false);
    if (createdItems.length > 0) {
      onUploaded(createdItems);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      void processFiles(e.dataTransfer.files);
    }
  };

  const handleUrlImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError('');
    if (!isValidHttpsUrl(urlValue)) {
      setUrlError('Please enter a valid external URL starting with https://');
      return;
    }
    setImportingUrl(true);
    try {
      const created = await importExternalMediaUrl({
        collection,
        url: urlValue,
        title: urlTitle,
        description: urlDesc,
      });
      onUploaded([created]);
      onClose();
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'Unable to import media URL.');
    } finally {
      setImportingUrl(false);
    }
  };

  const hasStorageError = entries.some((e) => e.error?.includes('Firebase Storage'));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B0907]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={() => !uploading && !importingUrl && onClose()}
    >
      <div
        className="w-full max-w-xl studio-card rounded-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#312A24] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 id="upload-modal-title" className="font-serif text-xl font-medium text-[#F5EFE4]">
              Add Media
            </h2>
            <p className="text-xs text-[#B5AA9B] truncate mt-0.5">
              Collection: {collection.title}
            </p>
          </div>
          <button
            type="button"
            disabled={uploading || importingUrl}
            onClick={onClose}
            aria-label="Close upload modal"
            className="p-1.5 rounded-lg text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-5 shrink-0">
          <div className="grid grid-cols-2 rounded-xl border border-[#312A24] bg-[#13100E] p-1 gap-1">
            <button
              type="button"
              onClick={() => setTab('files')}
              className={`h-9 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                tab === 'files'
                  ? 'bg-[#2C251F] text-[#F5EFE4]'
                  : 'text-[#B5AA9B] hover:text-[#F5EFE4]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>From Device</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('url')}
              className={`h-9 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                tab === 'url'
                  ? 'bg-[#2C251F] text-[#F5EFE4]'
                  : 'text-[#B5AA9B] hover:text-[#F5EFE4]'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Add Link</span>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {tab === 'files' ? (
            <div className="space-y-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`rounded-2xl border border-dashed px-6 py-10 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-[#CFA65B] bg-[#CFA65B]/8'
                    : 'border-[#463B32] bg-[#13100E] hover:border-[#CFA65B]/65'
                }`}
              >
                <Upload className="w-6 h-6 text-[#CFA65B] mx-auto mb-3" />
                <p className="text-sm text-[#F5EFE4] font-medium">
                  Tap to choose photos, videos, or files
                </p>
                <p className="text-xs text-[#B5AA9B] mt-1.5">
                  Photos, videos, PDFs, audio, or ZIP files · Up to{' '}
                  {formatBytes(VALIDATION_LIMITS.MAX_FILE_SIZE_BYTES)} each
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void processFiles(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />
              </div>

              {entries.length > 0 && (
                <div className="space-y-3">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl bg-[#13100E] border border-[#312A24] px-4 py-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-[#F5EFE4] truncate">{entry.fileName}</span>
                        {entry.status === 'done' ? (
                          <span className="inline-flex items-center gap-1 text-[#CFA65B] shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Uploaded</span>
                          </span>
                        ) : entry.status === 'error' ? (
                          <span className="inline-flex items-center gap-1 text-red-300 shrink-0">
                            <FileWarning className="w-3.5 h-3.5" />
                            <span>Failed</span>
                          </span>
                        ) : (
                          <span className="text-[#B5AA9B] font-mono tabular-nums shrink-0">
                            {entry.progress}%
                          </span>
                        )}
                      </div>
                      {entry.status !== 'error' && (
                        <div className="h-1.5 w-full rounded-full bg-[#312A24] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#CFA65B] transition-all duration-200"
                            style={{ width: `${entry.progress}%` }}
                          />
                        </div>
                      )}
                      {entry.error ? (
                        <p className="text-[11px] text-red-200 leading-relaxed">{entry.error}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}

              {hasStorageError && (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-[#CFA65B]/35 bg-[#CFA65B]/8 px-4 py-3 text-xs">
                  <span className="text-[#F5EFE4]">
                    Need help enabling Firebase Storage or CORS rules?
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSetupGuide}
                    className="text-[#CFA65B] hover:text-[#DFBA74] font-medium whitespace-nowrap"
                  >
                    Open Setup Guide
                  </button>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-sm border border-[#312A24] text-[#F5EFE4] hover:border-[#CFA65B]/50 transition-colors disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Done'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleUrlImport} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="media-url" className="text-[#B5AA9B]">
                    Paste photo or video link (https://)
                  </label>
                  {detectedType && isValidHttpsUrl(urlValue) ? (
                    <span className="text-[#CFA65B] capitalize">Detected: {detectedType}</span>
                  ) : null}
                </div>
                <input
                  id="media-url"
                  type="url"
                  required
                  value={urlValue}
                  onChange={(e) => setUrlValue(e.target.value)}
                  placeholder="https://cdn.example.com/archive/still.jpg"
                  maxLength={VALIDATION_LIMITS.URL_MAX}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="media-title" className="block text-xs text-[#B5AA9B]">
                  Title (optional — defaults to filename)
                </label>
                <input
                  id="media-title"
                  type="text"
                  value={urlTitle}
                  onChange={(e) => setUrlTitle(e.target.value)}
                  placeholder="Evening Study No. 4"
                  maxLength={VALIDATION_LIMITS.MEDIA_TITLE_MAX}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="media-desc" className="block text-xs text-[#B5AA9B]">
                  Notes / Caption (optional)
                </label>
                <textarea
                  id="media-desc"
                  rows={2}
                  value={urlDesc}
                  onChange={(e) => setUrlDesc(e.target.value)}
                  placeholder="Location, camera settings, or provenance details."
                  maxLength={VALIDATION_LIMITS.MEDIA_DESC_MAX}
                  className="w-full p-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors resize-none"
                />
              </div>

              {urlError ? (
                <p className="text-xs text-red-200 bg-red-950/35 border border-red-400/30 rounded-xl px-3.5 py-2.5">
                  {urlError}
                </p>
              ) : null}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={importingUrl}
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-sm border border-[#312A24] text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importingUrl}
                  className="px-6 py-2.5 rounded-xl text-sm font-medium bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] transition-colors inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap"
                >
                  {importingUrl && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Import URL</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
