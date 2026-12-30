import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileText,
  Film,
  Loader2,
  Pencil,
  Play,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import type {
  EffectiveRole,
  GalleryCollection,
  MediaFilter,
  MediaItem,
  StudioLayoutMode,
} from '../types';
import { formatBytes } from '../lib/validation';
import { MediaArtworkPlate } from './TypographicPlate';
import { StudioLayoutToggle } from './CollectionsGridView';

interface CollectionDetailViewProps {
  collection: GalleryCollection;
  items: MediaItem[];
  loading: boolean;
  role: EffectiveRole;
  isGuest: boolean;
  layoutMode: StudioLayoutMode;
  onChangeLayoutMode: (mode: StudioLayoutMode) => void;
  zipStatus: { active: boolean; message: string; percent: number };
  onBack: () => void;
  onAddMedia: () => void;
  onShare: () => void;
  onEditCollection: () => void;
  onDeleteCollection: () => void;
  onExportZip: () => void;
  onPlayStory: () => void;
  onOpenLightbox: (index: number, filteredItems: MediaItem[]) => void;
  onDownloadItem: (item: MediaItem) => void;
}

const FILTERS: Array<{ id: MediaFilter; label: string }> = [
  { id: 'all', label: 'All Media' },
  { id: 'image', label: 'Images' },
  { id: 'video', label: 'Videos' },
  { id: 'other', label: 'Other' },
];

export function CollectionDetailView({
  collection,
  items,
  loading,
  role,
  isGuest,
  layoutMode,
  onChangeLayoutMode,
  zipStatus,
  onBack,
  onAddMedia,
  onShare,
  onEditCollection,
  onDeleteCollection,
  onExportZip,
  onPlayStory,
  onOpenLightbox,
  onDownloadItem,
}: CollectionDetailViewProps) {
  const [filter, setFilter] = useState<MediaFilter>('all');

  const counts = useMemo(
    () => ({
      all: items.length,
      image: items.filter((i) => i.type === 'image').length,
      video: items.filter((i) => i.type === 'video').length,
      other: items.filter((i) => i.type === 'other').length,
    }),
    [items]
  );

  const filteredItems = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.type === filter)),
    [items, filter]
  );

  const canEdit = role === 'owner' || role === 'editor';
  const isOwner = role === 'owner';

  return (
    <section className="space-y-8 animate-gallery-fade">
      {/* Warm Header Panel */}
      <div className="space-y-5 pb-7 border-b border-[#312A24]/80">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-[#B5AA9B] hover:text-[#CFA65B] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Collections</span>
        </button>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#B5AA9B]">
              <span className="text-[#CFA65B]">
                {role === 'owner'
                  ? 'Owner'
                  : role === 'editor'
                    ? 'Can edit'
                    : 'View only'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {items.length} {items.length === 1 ? 'memory' : 'memories'}
              </span>
              {collection.sharedWithEmails.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Shared with {collection.sharedWithEmails.length}</span>
                </>
              )}
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#F5EFE4]">
              {collection.title}
            </h1>
            {collection.description ? (
              <p className="text-sm text-[#B5AA9B] leading-relaxed">
                {collection.description}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={items.length === 0}
              onClick={onPlayStory}
              className="h-10 px-4 rounded-xl bg-[#CFA65B]/15 border border-[#CFA65B]/45 hover:bg-[#CFA65B]/25 text-xs font-medium text-[#DFBA74] inline-flex items-center gap-2 transition-colors disabled:opacity-45 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Story</span>
            </button>

            <button
              type="button"
              disabled={zipStatus.active || items.length === 0}
              onClick={onExportZip}
              className="h-10 px-4 rounded-xl bg-[#1B1714] border border-[#312A24] hover:border-[#CFA65B]/60 text-xs font-medium text-[#F5EFE4] inline-flex items-center gap-2 transition-colors disabled:opacity-45 whitespace-nowrap"
            >
              {zipStatus.active ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#CFA65B]" />
              ) : (
                <Download className="w-3.5 h-3.5 text-[#CFA65B]" />
              )}
              <span className="hidden sm:inline">Save ZIP</span>
              <span className="sm:hidden">ZIP</span>
            </button>

            {isOwner && !isGuest && (
              <button
                type="button"
                onClick={onShare}
                className="h-10 px-4 rounded-xl bg-[#1B1714] border border-[#312A24] hover:border-[#CFA65B]/60 text-xs font-medium text-[#F5EFE4] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            )}

            {canEdit && !isGuest && (
              <>
                <button
                  type="button"
                  onClick={onEditCollection}
                  aria-label="Edit collection details"
                  className="h-10 w-10 rounded-xl bg-[#1B1714] border border-[#312A24] hover:border-[#CFA65B]/60 text-[#B5AA9B] hover:text-[#F5EFE4] flex items-center justify-center transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onDeleteCollection}
                  aria-label="Delete collection"
                  className="h-10 w-10 rounded-xl bg-[#1B1714] border border-[#312A24] hover:border-red-400/50 text-[#B5AA9B] hover:text-red-300 flex items-center justify-center transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {(canEdit || isGuest) && (
              <button
                type="button"
                onClick={onAddMedia}
                className="h-10 px-5 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Media</span>
              </button>
            )}
          </div>
        </div>

        {/* ZIP packaging progress indicator */}
        {zipStatus.active && (
          <div className="studio-card rounded-xl border-[#CFA65B]/40 px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#F5EFE4]">{zipStatus.message}</span>
              <span className="font-mono tabular-nums text-[#CFA65B]">{zipStatus.percent}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#312A24] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#CFA65B] transition-all duration-200"
                style={{ width: `${zipStatus.percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Filter Bar + Layout Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="flex items-center gap-1 p-1 rounded-xl bg-[#1B1714] border border-[#312A24] overflow-x-auto scrollbar-none max-w-full"
          role="tablist"
          aria-label="Filter media by format"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-[#2C251F] text-[#F5EFE4]'
                    : 'text-[#B5AA9B] hover:text-[#F5EFE4]'
                }`}
              >
                {f.label} ({counts[f.id]})
              </button>
            );
          })}
        </div>

        <div className="self-end sm:self-auto">
          <StudioLayoutToggle value={layoutMode} onChange={onChangeLayoutMode} />
        </div>
      </div>

      {/* Media Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="studio-card rounded-2xl p-3 animate-pulse space-y-3">
              <div className="aspect-[4/3] rounded-xl bg-[#26201B]" />
              <div className="px-1 space-y-2 pb-1">
                <div className="h-4 w-3/4 rounded bg-[#312A24]" />
                <div className="h-3 w-1/2 rounded bg-[#26201B]" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="studio-card rounded-2xl px-6 py-16 text-center space-y-4">
          <p className="font-serif text-2xl text-[#F5EFE4]">
            {items.length === 0 ? 'No memories here yet' : 'Nothing matches this filter'}
          </p>
          <p className="text-sm text-[#B5AA9B] max-w-md mx-auto">
            {items.length === 0
              ? 'Add photos, videos, files, or a link to fill this collection.'
              : 'Tap All Media to see everything saved here.'}
          </p>
          {items.length === 0 && canEdit && !isGuest && (
            <button
              type="button"
              onClick={onAddMedia}
              className="mt-2 px-6 py-2.5 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Memory</span>
            </button>
          )}
        </div>
      ) : layoutMode === 'list' ? (
        <div className="studio-card rounded-2xl divide-y divide-[#312A24] overflow-hidden">
          {filteredItems.map((item, idx) => (
            <MediaListRow
              key={item.id}
              item={item}
              onOpen={() => onOpenLightbox(idx, filteredItems)}
              onDownload={() => onDownloadItem(item)}
            />
          ))}
        </div>
      ) : layoutMode === 'wall' ? (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {filteredItems.map((item, idx) => (
            <div key={item.id} className="break-inside-avoid">
              <MediaMatteCard
                item={item}
                aspectClass={
                  idx % 3 === 0 ? 'aspect-[4/5]' : idx % 3 === 1 ? 'aspect-[4/3]' : 'aspect-square'
                }
                onOpen={() => onOpenLightbox(idx, filteredItems)}
                onDownload={() => onDownloadItem(item)}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map((item, idx) => (
            <MediaMatteCard
              key={item.id}
              item={item}
              aspectClass="aspect-[4/3]"
              onOpen={() => onOpenLightbox(idx, filteredItems)}
              onDownload={() => onDownloadItem(item)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function MediaMatteCard({
  item,
  aspectClass,
  onOpen,
  onDownload,
}: {
  item: MediaItem;
  aspectClass: string;
  onOpen: () => void;
  onDownload: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="group studio-card rounded-2xl p-3 transition-transform duration-200 hover:-translate-y-0.5 flex flex-col">
      <div className={`relative ${aspectClass} w-full rounded-xl overflow-hidden bg-[#13100E] border border-[#312A24]/60`}>
        <button
          type="button"
          onClick={onOpen}
          className="w-full h-full block text-left focus-visible:outline-[#CFA65B]"
        >
          {!item.storageUrl || imgFailed ? (
            <MediaArtworkPlate item={item} />
          ) : item.type === 'image' ? (
            <img
              src={item.storageUrl}
              alt={item.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : item.type === 'video' ? (
            <div className="relative w-full h-full bg-[#13100E]">
              <video
                src={item.storageUrl}
                muted
                preload="metadata"
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#13100E]/75 via-[#13100E]/20 to-transparent flex items-center justify-center">
                <span className="w-11 h-11 rounded-full border border-[#CFA65B]/80 bg-[#13100E]/70 flex items-center justify-center">
                  <Film className="w-4 h-4 text-[#CFA65B]" />
                </span>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center gap-2.5 bg-[#15120F]">
              <FileText className="w-8 h-8 text-[#CFA65B]" />
              <p className="text-xs font-mono text-[#F5EFE4] truncate w-full">{item.fileName}</p>
              <p className="text-[11px] text-[#B5AA9B]">{formatBytes(item.fileSizeBytes)}</p>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDownload();
          }}
          aria-label={`Download ${item.title}`}
          className="absolute top-2.5 right-2.5 h-8 w-8 rounded-lg bg-[#13100E]/85 backdrop-blur border border-[#312A24] hover:border-[#CFA65B] text-[#F5EFE4] flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="px-1.5 pt-3.5 pb-1 flex flex-col gap-1">
        <button type="button" onClick={onOpen} className="text-left">
          <h3 className="text-sm font-medium text-[#F5EFE4] group-hover:text-[#DFBA74] transition-colors truncate">
            {item.title}
          </h3>
        </button>
        <div className="flex items-center gap-2 text-[11px] text-[#B5AA9B] tabular-nums truncate">
          <span className="capitalize">{item.type}</span>
          <span aria-hidden="true">·</span>
          <span>{item.viewCount.toLocaleString()} views</span>
          <span aria-hidden="true">·</span>
          <span>{item.downloadCount.toLocaleString()} dl</span>
        </div>
      </div>
    </article>
  );
}

function MediaListRow({
  item,
  onOpen,
  onDownload,
}: {
  item: MediaItem;
  onOpen: () => void;
  onDownload: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="p-4 hover:bg-[#231E1A]/60 transition-colors flex items-center gap-4">
      <button
        type="button"
        onClick={onOpen}
        className="w-16 h-12 rounded-lg overflow-hidden border border-[#312A24] bg-[#13100E] shrink-0"
      >
        {item.type === 'image' && item.storageUrl && !imgFailed ? (
          <img
            src={item.storageUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {item.type === 'video' ? (
              <Film className="w-4 h-4 text-[#CFA65B]" />
            ) : (
              <FileText className="w-4 h-4 text-[#CFA65B]" />
            )}
          </div>
        )}
      </button>

      <button type="button" onClick={onOpen} className="flex-1 min-w-0 text-left space-y-0.5">
        <p className="text-sm font-medium text-[#F5EFE4] truncate">{item.title}</p>
        <p className="text-[11px] text-[#B5AA9B] tabular-nums truncate">
          <span className="capitalize">{item.type}</span> · {formatBytes(item.fileSizeBytes)} ·{' '}
          {item.viewCount.toLocaleString()} views · {item.downloadCount.toLocaleString()} downloads
        </p>
      </button>

      <button
        type="button"
        onClick={onDownload}
        aria-label={`Download ${item.title}`}
        className="p-2 rounded-lg text-[#B5AA9B] hover:text-[#CFA65B] hover:bg-[#1B1714] transition-colors shrink-0"
      >
        <Download className="w-4 h-4" />
      </button>
    </div>
  );
}
