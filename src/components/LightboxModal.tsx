import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { MediaItem } from '../types';
import { formatBytes, VALIDATION_LIMITS } from '../lib/validation';
import { MediaArtworkPlate } from './TypographicPlate';

interface LightboxModalProps {
  items: MediaItem[];
  activeIndex: number;
  collectionTitle: string;
  canEdit: boolean;
  isGuest: boolean;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
  onDownload: (item: MediaItem) => Promise<void>;
  onUpdateDetails: (item: MediaItem, updates: { title: string; description: string }) => Promise<void>;
  onSetCover: (item: MediaItem) => Promise<void>;
  onDelete: (item: MediaItem) => void;
}

export function LightboxModal({
  items,
  activeIndex,
  collectionTitle,
  canEdit,
  isGuest,
  onClose,
  onNavigate,
  onDownload,
  onUpdateDetails,
  onSetCover,
  onDelete,
}: LightboxModalProps) {
  const item = items[activeIndex];
  const [zoomed, setZoomed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [settingCover, setSettingCover] = useState(false);

  useEffect(() => {
    setZoomed(false);
    setImgFailed(false);
    setEditing(false);
    if (item) {
      setDraftTitle(item.title);
      setDraftDesc(item.description);
    }
  }, [activeIndex, item?.id]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && ['INPUT', 'TEXTAREA'].includes(target.tagName);
      if (e.key === 'Escape') {
        if (editing) setEditing(false);
        else onClose();
      } else if (!inInput && e.key === 'ArrowLeft' && items.length > 1) {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      } else if (!inInput && e.key === 'ArrowRight' && items.length > 1) {
        onNavigate((activeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, items.length, editing, item, onClose, onNavigate]);

  if (!item) return null;

  const formattedDate = item.createdAt
    ? item.createdAt.toDate().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Recently added';

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    setSavingEdit(true);
    try {
      await onUpdateDetails(item, { title: draftTitle, description: draftDesc });
      setEditing(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDownloadClick = async () => {
    setDownloading(true);
    try {
      await onDownload(item);
    } finally {
      setDownloading(false);
    }
  };

  const handleSetCoverClick = async () => {
    setSettingCover(true);
    try {
      await onSetCover(item);
    } finally {
      setSettingCover(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#100D0B] flex flex-col lg:flex-row animate-modal-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Viewing ${item.title}`}
    >
      {/* Main Studio Viewing Stage */}
      <div className="relative flex-1 min-h-[55vh] lg:min-h-0 flex items-center justify-center bg-[#0F0C0A] overflow-hidden">
        <div className="absolute top-0 inset-x-0 z-20 px-5 py-4 flex items-center justify-between gap-4 bg-gradient-to-b from-black/65 to-transparent">
          <div className="flex items-center gap-3 text-xs text-[#B5AA9B] min-w-0">
            <span className="font-mono tabular-nums text-[#F5EFE4]">
              {activeIndex + 1} / {items.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{collectionTitle}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {item.type === 'image' && item.storageUrl && !imgFailed && (
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Reset zoom' : 'Zoom in'}
                className="h-9 px-3.5 rounded-xl bg-[#1B1714]/90 border border-[#312A24] hover:border-[#CFA65B]/60 text-xs text-[#F5EFE4] inline-flex items-center gap-1.5 transition-colors"
              >
                {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                <span>{zoomed ? '100%' : 'Zoom'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close lightbox"
              className="h-9 w-9 rounded-xl bg-[#1B1714]/90 border border-[#312A24] hover:border-[#CFA65B]/60 text-[#F5EFE4] flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Recessed matte print frame */}
        <div className="w-full h-full flex items-center justify-center p-6 sm:p-14 overflow-auto">
          {!item.storageUrl || imgFailed ? (
            <div className="w-full max-w-2xl aspect-[4/3] studio-card rounded-2xl p-3">
              <div className="w-full h-full rounded-xl overflow-hidden">
                <MediaArtworkPlate item={item} />
              </div>
            </div>
          ) : item.type === 'image' ? (
            <div className="p-2.5 sm:p-3.5 rounded-2xl bg-[#1B1714]/70 border border-[#312A24]/80 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85)]">
              <img
                src={item.storageUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                onClick={() => setZoomed((z) => !z)}
                className={`max-w-full max-h-[76vh] rounded-xl object-contain transition-transform duration-200 select-none ${
                  zoomed ? 'scale-175 cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              />
            </div>
          ) : item.type === 'video' ? (
            <div className="p-2.5 rounded-2xl bg-[#1B1714] border border-[#312A24] shadow-2xl">
              <video
                key={item.storageUrl}
                src={item.storageUrl}
                controls
                playsInline
                className="max-w-full max-h-[76vh] rounded-xl bg-black"
              >
                Your browser does not support embedded video playback.
              </video>
            </div>
          ) : (
            <div className="w-full max-w-md studio-card rounded-2xl p-8 text-center space-y-5">
              <FileText className="w-10 h-10 text-[#CFA65B] mx-auto" />
              <div className="space-y-1.5">
                <p className="font-serif text-xl text-[#F5EFE4]">{item.fileName}</p>
                <p className="text-xs text-[#B5AA9B]">
                  {item.mimeType} · {formatBytes(item.fileSizeBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadClick}
                className="px-5 py-2.5 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium inline-flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download File</span>
              </button>
            </div>
          )}
        </div>

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
              aria-label="Previous media"
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-[#1B1714]/85 border border-[#312A24] hover:border-[#CFA65B]/70 text-[#F5EFE4] flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate((activeIndex + 1) % items.length)}
              aria-label="Next media"
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-[#1B1714]/85 border border-[#312A24] hover:border-[#CFA65B]/70 text-[#F5EFE4] flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Warm Espresso Metadata Sidebar */}
      <aside className="w-full lg:w-[360px] xl:w-[390px] bg-[#1B1714] border-t lg:border-t-0 lg:border-l border-[#312A24] flex flex-col max-h-[45vh] lg:max-h-none overflow-y-auto">
        <div className="p-6 space-y-6 flex-1">
          {editing ? (
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="lb-title" className="text-xs text-[#B5AA9B]">
                  Title
                </label>
                <input
                  id="lb-title"
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.MEDIA_TITLE_MAX}
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] focus:border-[#CFA65B] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="lb-desc" className="text-xs text-[#B5AA9B]">
                  Description
                </label>
                <textarea
                  id="lb-desc"
                  rows={4}
                  maxLength={VALIDATION_LIMITS.MEDIA_DESC_MAX}
                  value={draftDesc}
                  onChange={(e) => setDraftDesc(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] focus:border-[#CFA65B] focus:outline-none resize-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-xs font-medium inline-flex items-center gap-1.5"
                >
                  {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-xl border border-[#312A24] text-xs text-[#B5AA9B] hover:text-[#F5EFE4]"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-2.5">
              {item.guestPlate?.accession ? (
                <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#CFA65B]">
                  {item.guestPlate.accession}
                </p>
              ) : (
                <p className="text-[11px] tracking-[0.22em] uppercase text-[#CFA65B]">
                  {item.type}
                </p>
              )}
              <h2 className="font-serif text-2xl font-medium text-[#F5EFE4] leading-snug">
                {item.title}
              </h2>
              {item.description ? (
                <p className="text-sm text-[#B5AA9B] leading-relaxed">{item.description}</p>
              ) : (
                <p className="text-sm text-[#B5AA9B]/60 italic">No caption added.</p>
              )}
            </div>
          )}

          <dl className="border-t border-[#312A24] divide-y divide-[#312A24]/80 text-xs">
            <MetaRow label="File name" value={item.fileName} mono />
            <MetaRow label="Format" value={item.mimeType} />
            <MetaRow label="File size" value={formatBytes(item.fileSizeBytes)} mono />
            {item.guestPlate?.dimensions ? (
              <MetaRow label="Dimensions" value={item.guestPlate.dimensions} mono />
            ) : null}
            <MetaRow label="Views" value={item.viewCount.toLocaleString()} mono />
            <MetaRow label="Downloads" value={item.downloadCount.toLocaleString()} mono />
            <MetaRow label="Added" value={formattedDate} />
          </dl>
        </div>

        <div className="p-6 border-t border-[#312A24] space-y-2.5 shrink-0">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadClick}
            className="w-full h-11 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Download Original</span>
          </button>

          {canEdit && !isGuest && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="h-9 px-3 rounded-xl border border-[#312A24] hover:border-[#CFA65B]/60 text-xs text-[#F5EFE4] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Info</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                className="h-9 px-3 rounded-xl border border-[#312A24] hover:border-red-400/50 text-xs text-red-300 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}

          {canEdit && !isGuest && item.type === 'image' && item.storageUrl && (
            <button
              type="button"
              disabled={settingCover}
              onClick={handleSetCoverClick}
              className="w-full h-9 px-3 rounded-xl border border-[#312A24] hover:border-[#CFA65B]/60 text-xs text-[#B5AA9B] hover:text-[#F5EFE4] inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{settingCover ? 'Updating Cover...' : 'Set as Collection Cover'}</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}

function MetaRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="py-3 flex items-center justify-between gap-4">
      <dt className="text-[#B5AA9B] shrink-0">{label}</dt>
      <dd
        className={`text-[#F5EFE4] text-right truncate ${mono ? 'font-mono tabular-nums' : ''}`}
        title={value}
      >
        {value}
      </dd>
    </div>
  );
}
