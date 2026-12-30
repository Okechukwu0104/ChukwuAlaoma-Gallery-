import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Heart,
  LayoutGrid,
  LayoutList,
  Loader2,
  Pencil,
  Play,
  Plus,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CollectionSort,
  DelegatedGalleryScope,
  EffectiveRole,
  GalleryCollection,
  StudioLayoutMode,
} from '../types';
import { CollectionCoverPlate } from './TypographicPlate';

interface CollectionsGridViewProps {
  collections: GalleryCollection[];
  totalAssetCount: number;
  totalViewsCount: number;
  ownerDisplayName: string;
  loading: boolean;
  isGuest: boolean;
  delegatedScope: DelegatedGalleryScope | null;
  layoutMode: StudioLayoutMode;
  onChangeLayoutMode: (mode: StudioLayoutMode) => void;
  onExitDelegatedScope?: () => void;
  canCreate: boolean;
  storyLoadingId?: string | null;
  hasPartnerShared?: boolean;
  showReminderNudge?: boolean;
  onDismissReminderNudge?: () => void;
  onOpenReminders?: () => void;
  onInviteAlaoma: () => void;
  onOpenCollection: (col: GalleryCollection) => void;
  onPlayCollectionStory: (col: GalleryCollection) => void;
  onPlayAllStories: () => void;
  onCreateCollection: () => void;
  onEditCollection: (col: GalleryCollection) => void;
  onShareCollection: (col: GalleryCollection) => void;
  onDeleteCollection: (col: GalleryCollection) => void;
  getEffectiveRole: (col: GalleryCollection) => EffectiveRole;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function CollectionsGridView({
  collections,
  totalAssetCount,
  totalViewsCount,
  ownerDisplayName,
  loading,
  isGuest,
  delegatedScope,
  layoutMode,
  onChangeLayoutMode,
  onExitDelegatedScope,
  canCreate,
  storyLoadingId = null,
  hasPartnerShared = false,
  showReminderNudge = false,
  onDismissReminderNudge,
  onOpenReminders,
  onInviteAlaoma,
  onOpenCollection,
  onPlayCollectionStory,
  onPlayAllStories,
  onCreateCollection,
  onEditCollection,
  onShareCollection,
  onDeleteCollection,
  getEffectiveRole,
}: CollectionsGridViewProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<CollectionSort>('updated');

  const firstName = ownerDisplayName.trim().split(/\s+/)[0] || 'Friend';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? collections.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q)
        )
      : collections;

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'count') return b.mediaCount - a.mediaCount;
      return (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0);
    });
  }, [collections, search, sortBy]);

  const carouselCollections = useMemo(() => {
    if (search.trim() || collections.length === 0) return [];
    return [...collections]
      .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0))
      .slice(0, 6);
  }, [collections, search]);

  const storyCollections = useMemo(
    () =>
      [...collections]
        .filter((c) => c.mediaCount > 0)
        .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0)),
    [collections]
  );

  return (
    <section className="space-y-10 sm:space-y-12 animate-gallery-fade">
      {/* Open, Minimal Personal Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-2">
        <div className="space-y-2 max-w-xl">
          {delegatedScope && onExitDelegatedScope ? (
            <button
              type="button"
              onClick={onExitDelegatedScope}
              className="inline-flex items-center gap-1.5 text-xs text-[#CFA65B] hover:text-[#DFBA74] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Shared</span>
            </button>
          ) : (
            <p className="font-serif italic text-sm text-[#CFA65B]">
              {isGuest
                ? 'Sample preview'
                : `${getTimeGreeting()}, ${firstName} · Chukwukasi & Alaoma`}
            </p>
          )}

          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight leading-[1.12] text-[#F5EFE4]">
            {delegatedScope
              ? `${delegatedScope.ownerName}’s Studio`
              : 'ChukwuAlaoma Gallery'}
          </h1>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#B5AA9B] tabular-nums">
            <span>
              {collections.length} {collections.length === 1 ? 'collection' : 'collections'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalAssetCount} {totalAssetCount === 1 ? 'memory' : 'memories'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{totalViewsCount.toLocaleString()} views</span>
            {delegatedScope ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#CFA65B]">
                  {delegatedScope.role === 'editor' ? 'Can edit' : 'View only'}
                </span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-auto">
          {!delegatedScope && !isGuest && (
            <button
              type="button"
              onClick={onInviteAlaoma}
              className="h-10 px-4 rounded-xl bg-[#1B1714] border border-[#312A24] hover:border-[#CFA65B]/60 text-[#F5EFE4] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Heart className="w-3.5 h-3.5 text-[#CFA65B]" />
              <span>{hasPartnerShared ? 'Sharing' : 'Invite Alaoma'}</span>
            </button>
          )}

          {(canCreate || isGuest) && (
            <button
              type="button"
              onClick={onCreateCollection}
              className="h-10 px-5 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>New Collection</span>
            </button>
          )}
        </div>
      </div>

      {/* Gentle Memory Reminder Nudge (only shown when overdue) */}
      {showReminderNudge && !isGuest && !delegatedScope && (
        <div className="studio-card rounded-2xl px-4 py-3.5 border-[#CFA65B]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Bell className="w-4 h-4 text-[#CFA65B] shrink-0" />
            <p className="text-xs sm:text-sm text-[#F5EFE4]">
              Been a little while—want to add a new photo or memory today?
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenReminders && (
              <button
                type="button"
                onClick={onOpenReminders}
                className="text-xs text-[#CFA65B] hover:text-[#DFBA74] font-medium px-2 py-1 transition-colors"
              >
                Reminders
              </button>
            )}
            {onDismissReminderNudge && (
              <button
                type="button"
                onClick={onDismissReminderNudge}
                aria-label="Dismiss reminder"
                className="p-1 rounded-lg text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* WhatsApp Status–Style Collection Stories Strip */}
      {!loading && storyCollections.length > 0 && !search.trim() && (
        <div className="space-y-3" aria-label="Collection stories">
          <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
            {/* Play All Combined Reel */}
            <button
              type="button"
              onClick={onPlayAllStories}
              className="group flex flex-col items-center gap-2 shrink-0 w-[68px] sm:w-[74px] focus:outline-none"
            >
              <span className="w-15 h-15 sm:w-16 sm:h-16 rounded-full p-[2px] bg-gradient-to-tr from-[#9C7436] via-[#CFA65B] to-[#EAD092] transition-transform duration-200 group-hover:scale-[1.04]">
                <span className="w-full h-full rounded-full bg-[#1B1714] border-2 border-[#13100E] flex items-center justify-center">
                  <Play className="w-5 h-5 text-[#CFA65B] fill-[#CFA65B]/20 ml-0.5" />
                </span>
              </span>
              <span className="text-[11px] font-medium text-[#F5EFE4] truncate w-full text-center">
                All Stories
              </span>
            </button>

            {storyCollections.map((col) => (
              <StoryRingItem
                key={col.id}
                collection={col}
                loading={storyLoadingId === col.id}
                onPlay={() => onPlayCollectionStory(col)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Minimalist On the Studio Wall Carousel */}
      {!loading && carouselCollections.length >= 2 && (
        <StudioWallCarousel
          collections={carouselCollections}
          storyLoadingId={storyLoadingId}
          onOpenCollection={onOpenCollection}
          onPlayCollectionStory={onPlayCollectionStory}
        />
      )}

      {/* Catalog Toolbar: Search + Sort + Studio Layout Toggle */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-6 border-t border-[#312A24]/60">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-serif text-2xl font-medium text-[#F5EFE4]">
              {delegatedScope ? 'Shared Collections' : 'All Collections'}
            </h2>
            <span className="text-xs text-[#B5AA9B] tabular-nums">
              {filtered.length}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 sm:w-52 md:w-56">
              <Search className="w-4 h-4 text-[#B5AA9B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search collections..."
                aria-label="Search collections"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-[#1B1714] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/60 focus:border-[#CFA65B] focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2.5">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CollectionSort)}
                aria-label="Sort collections"
                className="flex-1 sm:flex-initial h-10 px-3 rounded-xl bg-[#1B1714] border border-[#312A24] text-xs text-[#F5EFE4] focus:border-[#CFA65B] focus:outline-none"
              >
                <option value="updated">Newest</option>
                <option value="title">Name (A–Z)</option>
                <option value="count">Most Memories</option>
              </select>

              <StudioLayoutToggle value={layoutMode} onChange={onChangeLayoutMode} />
            </div>
          </div>
        </div>

        {/* Collections Content */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="studio-card rounded-2xl p-3.5 animate-pulse space-y-4"
              >
                <div className="aspect-[4/3] rounded-xl bg-[#26201B]" />
                <div className="px-1 pb-2 space-y-2.5">
                  <div className="h-5 w-2/3 rounded bg-[#312A24]" />
                  <div className="h-3.5 w-full rounded bg-[#26201B]" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="studio-card rounded-2xl px-6 py-16 text-center space-y-4">
            <p className="font-serif text-2xl text-[#F5EFE4]">
              {search.trim() ? 'No matching collections' : 'Your studio shelves are ready'}
            </p>
            <p className="text-sm text-[#B5AA9B] max-w-md mx-auto">
              {search.trim()
                ? 'Try clearing your search to view every collection in your gallery.'
                : 'Start your first collection to frame photographs, films, and keepsake documents.'}
            </p>
            {!search.trim() && canCreate && (
              <button
                type="button"
                onClick={onCreateCollection}
                className="mt-2 px-6 py-2.5 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium inline-flex items-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Collection</span>
              </button>
            )}
          </div>
        ) : layoutMode === 'list' ? (
          <div className="studio-card rounded-2xl divide-y divide-[#312A24] overflow-hidden">
            {filtered.map((col) => (
              <CollectionListRow
                key={col.id}
                collection={col}
                role={getEffectiveRole(col)}
                isGuest={isGuest}
                onOpen={() => onOpenCollection(col)}
                onEdit={() => onEditCollection(col)}
                onShare={() => onShareCollection(col)}
                onDelete={() => onDeleteCollection(col)}
              />
            ))}
          </div>
        ) : layoutMode === 'wall' ? (
          <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
            {filtered.map((col, idx) => (
              <div key={col.id} className="break-inside-avoid">
                <CollectionMatteCard
                  collection={col}
                  role={getEffectiveRole(col)}
                  isGuest={isGuest}
                  aspectClass={
                    idx % 3 === 0 ? 'aspect-[4/5]' : idx % 3 === 1 ? 'aspect-[4/3]' : 'aspect-square'
                  }
                  onOpen={() => onOpenCollection(col)}
                  onEdit={() => onEditCollection(col)}
                  onShare={() => onShareCollection(col)}
                  onDelete={() => onDeleteCollection(col)}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((col) => (
              <CollectionMatteCard
                key={col.id}
                collection={col}
                role={getEffectiveRole(col)}
                isGuest={isGuest}
                aspectClass="aspect-[4/3]"
                onOpen={() => onOpenCollection(col)}
                onEdit={() => onEditCollection(col)}
                onShare={() => onShareCollection(col)}
                onDelete={() => onDeleteCollection(col)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function StudioLayoutToggle({
  value,
  onChange,
}: {
  value: StudioLayoutMode;
  onChange: (mode: StudioLayoutMode) => void;
}) {
  const options: Array<{ id: StudioLayoutMode; label: string; icon: typeof LayoutGrid }> = [
    { id: 'grid', label: 'Grid', icon: LayoutGrid },
    { id: 'wall', label: 'Gallery Wall', icon: Columns3 },
    { id: 'list', label: 'List', icon: LayoutList },
  ];

  return (
    <div
      className="inline-flex items-center p-1 rounded-xl bg-[#1B1714] border border-[#312A24] gap-0.5 shrink-0"
      role="group"
      aria-label="Choose studio layout"
    >
      {options.map(({ id, label, icon: Icon }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={active}
            title={label}
            className={`h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              active
                ? 'bg-[#2C251F] text-[#F5EFE4]'
                : 'text-[#B5AA9B] hover:text-[#F5EFE4]'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#CFA65B]' : ''}`} />
            <span className="hidden xl:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

function StoryRingItem({
  collection,
  loading,
  onPlay,
}: {
  collection: GalleryCollection;
  loading: boolean;
  onPlay: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <button
      type="button"
      onClick={onPlay}
      disabled={loading}
      className="group flex flex-col items-center gap-2 shrink-0 w-[68px] sm:w-[74px] focus:outline-none disabled:opacity-70"
      title={`Play ${collection.title} story`}
    >
      <span className="relative w-15 h-15 sm:w-16 sm:h-16 rounded-full p-[2px] bg-gradient-to-tr from-[#9C7436] via-[#CFA65B] to-[#EAD092] transition-transform duration-200 group-hover:scale-[1.04]">
        <span className="block w-full h-full rounded-full overflow-hidden bg-[#1B1714] border-2 border-[#13100E]">
          {collection.coverMediaUrl && !imgFailed ? (
            <img
              src={collection.coverMediaUrl}
              alt={collection.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="w-full h-full flex items-center justify-center font-serif text-base text-[#CFA65B]">
              {collection.title.slice(0, 1).toUpperCase()}
            </span>
          )}
        </span>
        {loading && (
          <span className="absolute inset-0 rounded-full bg-[#13100E]/70 flex items-center justify-center">
            <Loader2 className="w-4 h-4 text-[#CFA65B] animate-spin" />
          </span>
        )}
      </span>
      <span className="text-[11px] text-[#B5AA9B] group-hover:text-[#F5EFE4] transition-colors truncate w-full text-center">
        {collection.title}
      </span>
    </button>
  );
}

function StudioWallCarousel({
  collections,
  storyLoadingId,
  onOpenCollection,
  onPlayCollectionStory,
}: {
  collections: GalleryCollection[];
  storyLoadingId: string | null;
  onOpenCollection: (col: GalleryCollection) => void;
  onPlayCollectionStory: (col: GalleryCollection) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = collections.length;
  const safeIndex = activeIndex >= count ? 0 : activeIndex;

  useEffect(() => {
    if (count < 2 || isPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [count, isPaused]);

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % count);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setIsPaused(false);
    if (startX === null || endX === null) return;
    const delta = startX - endX;
    if (Math.abs(delta) > 48) {
      if (delta > 0) goNext();
      else goPrev();
    }
  };

  return (
    <div
      className="space-y-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#F5EFE4] truncate">
            On the Studio Wall
          </h2>
          <span className="hidden sm:inline text-xs text-[#B5AA9B]">
            Featured highlights
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous featured collection"
            className="w-8 h-8 rounded-lg bg-[#1B1714] border border-[#312A24] hover:border-[#CFA65B]/60 text-[#B5AA9B] hover:text-[#F5EFE4] flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next featured collection"
            className="w-8 h-8 rounded-lg bg-[#1B1714] border border-[#312A24] hover:border-[#CFA65B]/60 text-[#B5AA9B] hover:text-[#F5EFE4] flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Carousel Viewport */}
      <div
        className="overflow-hidden rounded-2xl studio-card p-2.5 sm:p-3"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {collections.map((col) => (
            <CarouselSlide
              key={col.id}
              collection={col}
              storyLoading={storyLoadingId === col.id}
              onOpen={() => onOpenCollection(col)}
              onPlayStory={() => onPlayCollectionStory(col)}
            />
          ))}
        </div>
      </div>

      {/* Minimal Pagination Dots */}
      <div className="flex items-center justify-center gap-2" role="tablist" aria-label="Featured slides">
        {collections.map((col, idx) => {
          const active = idx === safeIndex;
          return (
            <button
              key={col.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`View ${col.title}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                active ? 'w-6 bg-[#CFA65B]' : 'w-1.5 bg-[#463B32] hover:bg-[#B5AA9B]'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

function CarouselSlide({
  collection,
  storyLoading,
  onOpen,
  onPlayStory,
}: {
  collection: GalleryCollection;
  storyLoading: boolean;
  onOpen: () => void;
  onPlayStory: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="w-full shrink-0">
      <div className="group relative aspect-[16/10] sm:aspect-[21/9] max-h-[380px] w-full overflow-hidden rounded-xl bg-[#13100E]">
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 w-full h-full text-left focus-visible:outline-[#CFA65B]"
          aria-label={`Open ${collection.title}`}
        >
          {collection.coverMediaUrl && !imgFailed ? (
            <img
              src={collection.coverMediaUrl}
              alt={collection.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
          ) : (
            <CollectionCoverPlate collection={collection} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#13100E]/90 via-[#13100E]/20 to-transparent" />
        </button>

        <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3 pointer-events-none">
          <div className="space-y-1 min-w-0">
            <h3 className="font-serif text-xl sm:text-3xl font-medium text-[#F5EFE4] leading-snug line-clamp-1">
              {collection.title}
            </h3>
            <p className="text-xs text-[#F5EFE4]/75 line-clamp-1 tabular-nums">
              {collection.mediaCount} {collection.mediaCount === 1 ? 'memory' : 'memories'}
              {collection.description ? ` · ${collection.description}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 pointer-events-auto">
            {collection.mediaCount > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlayStory();
                }}
                disabled={storyLoading}
                className="h-9 px-3.5 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-70"
              >
                {storyLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>Play Story</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpen}
              className="h-9 px-3.5 rounded-xl bg-[#13100E]/75 backdrop-blur-sm border border-[#F5EFE4]/20 hover:border-[#CFA65B] text-[#F5EFE4] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>Open</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#DFBA74]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CollectionMatteCard({
  collection,
  role,
  isGuest,
  aspectClass,
  onOpen,
  onEdit,
  onShare,
  onDelete,
}: {
  collection: GalleryCollection;
  role: EffectiveRole;
  isGuest: boolean;
  aspectClass: string;
  onOpen: () => void;
  onEdit: () => void;
  onShare: () => void;
  onDelete: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const updatedLabel = collection.updatedAt
    ? collection.updatedAt.toDate().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Just now';

  const canEdit = role === 'owner' || role === 'editor';
  const isOwner = role === 'owner';

  return (
    <article className="group studio-card rounded-2xl p-3.5 transition-transform duration-200 hover:-translate-y-0.5 flex flex-col">
      <button
        type="button"
        onClick={onOpen}
        className={`relative ${aspectClass} w-full rounded-xl overflow-hidden text-left bg-[#13100E] border border-[#312A24]/60 focus-visible:outline-[#CFA65B]`}
      >
        {collection.coverMediaUrl && !imgFailed ? (
          <>
            <img
              src={collection.coverMediaUrl}
              alt={collection.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#13100E]/45 via-transparent to-transparent pointer-events-none" />
          </>
        ) : (
          <CollectionCoverPlate
            collection={collection}
            className="transition-transform duration-500 group-hover:scale-[1.02]"
          />
        )}
      </button>

      <div className="px-1.5 pt-4 pb-1 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onOpen}
            className="text-left block w-full group/title"
          >
            <h3 className="font-serif text-xl font-medium text-[#F5EFE4] group-hover/title:text-[#DFBA74] transition-colors line-clamp-1">
              {collection.title}
            </h3>
          </button>
          {collection.description ? (
            <p className="text-xs text-[#B5AA9B] leading-relaxed line-clamp-2">
              {collection.description}
            </p>
          ) : null}
        </div>

        <div className="pt-3 border-t border-[#312A24]/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-[#B5AA9B] min-w-0 truncate">
            <span className="tabular-nums shrink-0">
              {collection.mediaCount} {collection.mediaCount === 1 ? 'memory' : 'memories'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{updatedLabel}</span>
            {collection.sharedWithEmails.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#CFA65B] shrink-0">Shared</span>
              </>
            )}
          </div>

          {!isGuest && (canEdit || isOwner) && (
            <div className="flex items-center gap-0.5 shrink-0">
              {isOwner && (
                <button
                  type="button"
                  onClick={onShare}
                  aria-label={`Share ${collection.title}`}
                  className="p-1.5 rounded-lg text-[#B5AA9B] hover:text-[#CFA65B] hover:bg-[#231E1A] transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  aria-label={`Edit ${collection.title}`}
                  className="p-1.5 rounded-lg text-[#B5AA9B] hover:text-[#F5EFE4] hover:bg-[#231E1A] transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={onDelete}
                  aria-label={`Delete ${collection.title}`}
                  className="p-1.5 rounded-lg text-[#B5AA9B] hover:text-red-300 hover:bg-[#231E1A] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function CollectionListRow({
  collection,
  role,
  isGuest,
  onOpen,
  onEdit,
  onShare,
  onDelete,
}: {
  collection: GalleryCollection;
  role: EffectiveRole;
  isGuest: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onShare: () => void;
  onDelete: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const canEdit = role === 'owner' || role === 'editor';
  const isOwner = role === 'owner';

  const updatedLabel = collection.updatedAt
    ? collection.updatedAt.toDate().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Just now';

  return (
    <div className="p-4 hover:bg-[#231E1A]/60 transition-colors flex items-center gap-4">
      <button
        type="button"
        onClick={onOpen}
        className="w-20 h-14 rounded-lg overflow-hidden bg-[#13100E] border border-[#312A24] shrink-0"
      >
        {collection.coverMediaUrl && !imgFailed ? (
          <img
            src={collection.coverMediaUrl}
            alt={collection.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <CollectionCoverPlate collection={collection} className="p-2 text-[8px]" />
        )}
      </button>

      <button type="button" onClick={onOpen} className="flex-1 min-w-0 text-left space-y-0.5">
        <h3 className="font-serif text-lg text-[#F5EFE4] truncate">{collection.title}</h3>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#B5AA9B] tabular-nums">
          <span>
            {collection.mediaCount} {collection.mediaCount === 1 ? 'memory' : 'memories'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{updatedLabel}</span>
          {collection.sharedWithEmails.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#CFA65B]">Shared</span>
            </>
          )}
        </div>
      </button>

      {!isGuest && (canEdit || isOwner) && (
        <div className="flex items-center gap-1 shrink-0">
          {isOwner && (
            <button
              type="button"
              onClick={onShare}
              aria-label={`Share ${collection.title}`}
              className="p-2 rounded-lg text-[#B5AA9B] hover:text-[#CFA65B] hover:bg-[#1B1714] transition-colors"
            >
              <Share2 className="w-4 h-4" />
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${collection.title}`}
              className="p-2 rounded-lg text-[#B5AA9B] hover:text-[#F5EFE4] hover:bg-[#1B1714] transition-colors"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete ${collection.title}`}
              className="p-2 rounded-lg text-[#B5AA9B] hover:text-red-300 hover:bg-[#1B1714] transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
