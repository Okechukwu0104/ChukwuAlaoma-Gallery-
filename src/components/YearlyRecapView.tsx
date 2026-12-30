import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Pause,
  Play,
  Plus,
  Printer,
  UserPlus,
  X,
} from 'lucide-react';
import type { GalleryCollection, MediaItem } from '../types';
import { CollectionCoverPlate, MediaArtworkPlate } from './TypographicPlate';

interface YearlyRecapViewProps {
  collections: GalleryCollection[];
  media: MediaItem[];
  ownerName: string;
  isGuest: boolean;
  hasPartnerShared: boolean;
  hasReminderEnabled: boolean;
  onOpenCollection: (col: GalleryCollection) => void;
  onCreateCollection: () => void;
  onInviteAlaoma: () => void;
  onOpenReminders: () => void;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const RECAP_THRESHOLD = 5;

function getItemYear(item: MediaItem): number {
  return item.createdAt ? item.createdAt.toDate().getFullYear() : new Date().getFullYear();
}

function getCollectionYear(col: GalleryCollection): number {
  return col.createdAt ? col.createdAt.toDate().getFullYear() : new Date().getFullYear();
}

export function YearlyRecapView({
  collections,
  media,
  ownerName,
  isGuest,
  hasPartnerShared,
  hasReminderEnabled,
  onOpenCollection,
  onCreateCollection,
  onInviteAlaoma,
  onOpenReminders,
}: YearlyRecapViewProps) {
  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const set = new Set<number>([currentYear]);
    media.forEach((m) => set.add(getItemYear(m)));
    collections.forEach((c) => set.add(getCollectionYear(c)));
    return Array.from(set).sort((a, b) => b - a);
  }, [media, collections, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [storyOpen, setStoryOpen] = useState(false);

  const stats = useMemo(() => {
    const yearMedia = media.filter((m) => getItemYear(m) === selectedYear);
    const yearCollections = collections.filter((c) => getCollectionYear(c) === selectedYear);
    const collectionMap = new Map(collections.map((c) => [c.id, c]));

    const monthlyCounts = Array.from({ length: 12 }, () => 0);
    let totalViews = 0;
    let totalDownloads = 0;
    let photos = 0;
    let videos = 0;
    let files = 0;

    const collectionCounts = new Map<string, number>();

    yearMedia.forEach((item) => {
      const mIdx = item.createdAt ? item.createdAt.toDate().getMonth() : new Date().getMonth();
      monthlyCounts[mIdx] += 1;
      totalViews += item.viewCount || 0;
      totalDownloads += item.downloadCount || 0;
      if (item.type === 'image') photos += 1;
      else if (item.type === 'video') videos += 1;
      else files += 1;
      collectionCounts.set(item.collectionId, (collectionCounts.get(item.collectionId) || 0) + 1);
    });

    const maxMonthCount = Math.max(0, ...monthlyCounts);
    const busiestMonthIdx = maxMonthCount > 0 ? monthlyCounts.indexOf(maxMonthCount) : -1;

    let topCollection: GalleryCollection | null = null;
    let topCollectionCount = 0;
    collectionCounts.forEach((cnt, colId) => {
      if (cnt > topCollectionCount) {
        topCollectionCount = cnt;
        topCollection = collectionMap.get(colId) || null;
      }
    });
    if (!topCollection && yearCollections.length > 0) {
      topCollection = yearCollections[0];
    }

    const topMemory =
      yearMedia.length > 0
        ? [...yearMedia].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))[0]
        : null;

    const coverImage =
      yearMedia.find((m) => m.type === 'image' && m.storageUrl)?.storageUrl ||
      collections.find((c) => c.coverMediaUrl)?.coverMediaUrl ||
      '';

    return {
      yearMedia,
      yearCollections,
      totalMemories: yearMedia.length,
      totalViews,
      totalDownloads,
      photos,
      videos,
      files,
      monthlyCounts,
      maxMonthCount,
      busiestMonthIdx,
      topCollection,
      topCollectionCount,
      topMemory,
      coverImage,
    };
  }, [media, collections, selectedYear]);

  const isNewUser = stats.totalMemories < RECAP_THRESHOLD;
  const firstCollection = collections[0] || null;

  return (
    <section className="space-y-8 animate-gallery-fade">
      {/* Header row (hidden when printing) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-6 border-b border-[#312A24]/70">
        <div className="space-y-1.5">
          <p className="font-serif italic text-sm text-[#CFA65B]">
            {isGuest ? 'Sample recap' : 'ChukwuAlaoma Gallery'}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#F5EFE4]">
            {selectedYear} Recap
          </h1>
          <p className="text-sm text-[#B5AA9B]">
            {isNewUser
              ? 'A calm starting place for your yearly story.'
              : 'Look back on every memory you saved this year.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {availableYears.length > 1 && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              aria-label="Choose recap year"
              className="h-10 px-3 rounded-xl bg-[#1B1714] border border-[#312A24] text-xs text-[#F5EFE4] focus:border-[#CFA65B] focus:outline-none"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}

          {!isNewUser && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 px-4 rounded-xl bg-[#1B1714] border border-[#312A24] hover:border-[#CFA65B]/60 text-xs font-medium text-[#F5EFE4] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 text-[#CFA65B]" />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setStoryOpen(true)}
                className="h-10 px-5 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Story</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* NEW USER VIEW: Warm Welcome + First Steps Checklist */}
      {isNewUser ? (
        <div className="space-y-6 max-w-2xl">
          <div className="studio-card rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="space-y-2">
              <p className="font-serif italic text-sm text-[#CFA65B]">Welcome, {ownerName.split(/\s+/)[0] || 'friend'}</p>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#F5EFE4]">
                Your story is just beginning.
              </h2>
              <p className="text-sm text-[#B5AA9B] leading-relaxed">
                Once you save {RECAP_THRESHOLD} memories in {selectedYear}, your full yearly story slideshow and printable summary will appear right here automatically.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#B5AA9B] tabular-nums">
                <span>Progress toward your {selectedYear} recap</span>
                <span className="text-[#CFA65B]">
                  {stats.totalMemories} of {RECAP_THRESHOLD}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#13100E] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#CFA65B] transition-all duration-300"
                  style={{ width: `${Math.min(100, (stats.totalMemories / RECAP_THRESHOLD) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="studio-card rounded-2xl divide-y divide-[#312A24] overflow-hidden">
            <ChecklistStep
              done={collections.length > 0}
              icon={Heart}
              title={firstCollection ? `Open "${firstCollection.title}"` : 'Make your first collection'}
              subtitle={
                firstCollection
                  ? 'Your first room is ready and waiting for photos.'
                  : 'Create a simple folder like My Love ❤️ to keep your favorites.'
              }
              actionLabel={firstCollection ? 'Open' : 'Create'}
              onAction={() => (firstCollection ? onOpenCollection(firstCollection) : onCreateCollection())}
            />
            <ChecklistStep
              done={stats.totalMemories > 0}
              icon={Plus}
              title="Add your first photo or video"
              subtitle="Upload right from your phone or paste a link."
              actionLabel="Add"
              onAction={() => (firstCollection ? onOpenCollection(firstCollection) : onCreateCollection())}
            />
            <ChecklistStep
              done={hasPartnerShared}
              icon={UserPlus}
              title="Invite Alaoma to share"
              subtitle="Give her access so you can both view and add memories."
              actionLabel={hasPartnerShared ? 'Shared' : 'Invite'}
              onAction={onInviteAlaoma}
            />
            <ChecklistStep
              done={hasReminderEnabled}
              icon={Bell}
              title="Set a memory reminder"
              subtitle="Pick a gentle nudge so new moments don't get left behind."
              actionLabel="Reminders"
              onAction={onOpenReminders}
            />
          </div>
        </div>
      ) : (
        /* RETURNING USER VIEW: Printable Editorial Summary + Story Launcher */
        <div className="recap-print-sheet studio-card rounded-3xl p-6 sm:p-10 space-y-8">
          {/* Print & Screen Title Block */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#312A24]">
            <div className="space-y-1.5">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#CFA65B]">
                Year in Review · {selectedYear}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#F5EFE4]">
                ChukwuAlaoma Gallery
              </h2>
              <p className="text-xs text-[#B5AA9B]">
                Chukwukasi &amp; Alaoma · Photos, videos, and collections saved in {selectedYear}.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setStoryOpen(true)}
              className="print:hidden self-start sm:self-auto px-4 py-2 rounded-xl bg-[#CFA65B]/15 border border-[#CFA65B]/45 hover:bg-[#CFA65B]/25 text-xs font-medium text-[#DFBA74] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Watch Slideshow</span>
            </button>
          </div>

          {/* 4 Simple Totals */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            <RecapStat label="Memories Saved" value={stats.totalMemories} />
            <RecapStat label="Collections" value={Math.max(stats.yearCollections.length, stats.topCollection ? 1 : 0)} />
            <RecapStat label="Views" value={stats.totalViews} />
            <RecapStat label="Downloads" value={stats.totalDownloads} />
          </div>

          {/* Month by Month Activity */}
          <div className="pt-6 border-t border-[#312A24] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
              <h3 className="font-serif text-xl font-medium text-[#F5EFE4]">Month by month</h3>
              {stats.busiestMonthIdx >= 0 && (
                <p className="text-xs text-[#B5AA9B]">
                  Busiest month:{' '}
                  <span className="text-[#CFA65B] font-medium">
                    {FULL_MONTH_NAMES[stats.busiestMonthIdx]}
                  </span>{' '}
                  ({stats.maxMonthCount} saved)
                </p>
              )}
            </div>

            <div className="grid grid-cols-12 gap-1.5 sm:gap-2.5 items-end h-28 pt-2">
              {stats.monthlyCounts.map((count, idx) => {
                const pct = stats.maxMonthCount > 0 ? Math.max(8, Math.round((count / stats.maxMonthCount) * 100)) : 4;
                const isPeak = idx === stats.busiestMonthIdx && count > 0;
                return (
                  <div key={MONTH_NAMES[idx]} className="flex flex-col items-center gap-2 h-full justify-end">
                    <div className="w-full flex-1 flex items-end">
                      <div
                        title={`${FULL_MONTH_NAMES[idx]}: ${count}`}
                        className={`w-full rounded-t-md transition-all ${
                          count === 0
                            ? 'bg-[#26201B]'
                            : isPeak
                              ? 'bg-[#CFA65B]'
                              : 'bg-[#CFA65B]/45'
                        }`}
                        style={{ height: `${count === 0 ? 6 : pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-[#B5AA9B] tabular-nums">{MONTH_NAMES[idx].slice(0, 1)}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#B5AA9B] tabular-nums pt-1">
              <span>{stats.photos} photos</span>
              <span aria-hidden="true">·</span>
              <span>{stats.videos} videos</span>
              <span aria-hidden="true">·</span>
              <span>{stats.files} other files</span>
            </div>
          </div>

          {/* Highlight Pair: Favorite Collection + Most-Viewed Memory */}
          <div className="pt-6 border-t border-[#312A24] grid grid-cols-1 md:grid-cols-2 gap-6">
            {stats.topCollection && (
              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#CFA65B]">
                  Top Collection
                </p>
                <div className="rounded-2xl overflow-hidden border border-[#312A24] bg-[#13100E] aspect-[16/10]">
                  {stats.topCollection.coverMediaUrl ? (
                    <img
                      src={stats.topCollection.coverMediaUrl}
                      alt={stats.topCollection.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <CollectionCoverPlate collection={stats.topCollection} />
                  )}
                </div>
                <div>
                  <h4 className="font-serif text-xl text-[#F5EFE4]">{stats.topCollection.title}</h4>
                  <p className="text-xs text-[#B5AA9B] tabular-nums">
                    {stats.topCollectionCount > 0
                      ? `${stats.topCollectionCount} memories added in ${selectedYear}`
                      : `${stats.topCollection.mediaCount} memories saved`}
                  </p>
                </div>
              </div>
            )}

            {stats.topMemory && (
              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#CFA65B]">
                  Most-Viewed Memory
                </p>
                <div className="rounded-2xl overflow-hidden border border-[#312A24] bg-[#13100E] aspect-[16/10]">
                  {stats.topMemory.type === 'image' && stats.topMemory.storageUrl ? (
                    <img
                      src={stats.topMemory.storageUrl}
                      alt={stats.topMemory.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <MediaArtworkPlate item={stats.topMemory} />
                  )}
                </div>
                <div>
                  <h4 className="font-serif text-xl text-[#F5EFE4]">{stats.topMemory.title}</h4>
                  <p className="text-xs text-[#B5AA9B] tabular-nums">
                    {stats.topMemory.viewCount.toLocaleString()} views · {stats.topMemory.downloadCount.toLocaleString()} downloads
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-6 border-t border-[#312A24] flex items-center justify-between text-xs text-[#B5AA9B]">
            <span className="font-serif italic">Every moment worth keeping.</span>
            <span className="tabular-nums">{selectedYear} Edition</span>
          </div>
        </div>
      )}

      {/* Full-Screen Recap Story Slideshow */}
      {storyOpen && !isNewUser && (
        <RecapStoryModal
          year={selectedYear}
          stats={stats}
          onClose={() => setStoryOpen(false)}
          onPrint={() => {
            setStoryOpen(false);
            window.setTimeout(() => window.print(), 180);
          }}
        />
      )}
    </section>
  );
}

function RecapStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <p className="text-[11px] uppercase tracking-[0.18em] text-[#B5AA9B]">{label}</p>
      <p className="font-serif text-3xl sm:text-4xl font-medium text-[#F5EFE4] tabular-nums">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function ChecklistStep({
  done,
  icon: Icon,
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  done: boolean;
  icon: typeof Heart;
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="p-5 flex items-center gap-4">
      <span
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
          done
            ? 'bg-[#CFA65B]/15 border-[#CFA65B] text-[#CFA65B]'
            : 'bg-[#13100E] border-[#312A24] text-[#B5AA9B]'
        }`}
      >
        {done ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[#F5EFE4] truncate">{title}</p>
        <p className="text-xs text-[#B5AA9B] line-clamp-1">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onAction}
        className="h-8 px-3.5 rounded-lg border border-[#312A24] hover:border-[#CFA65B]/60 text-xs font-medium text-[#F5EFE4] transition-colors whitespace-nowrap shrink-0"
      >
        {actionLabel}
      </button>
    </div>
  );
}

interface RecapStatsPayload {
  totalMemories: number;
  totalViews: number;
  totalDownloads: number;
  photos: number;
  videos: number;
  files: number;
  monthlyCounts: number[];
  maxMonthCount: number;
  busiestMonthIdx: number;
  topCollection: GalleryCollection | null;
  topCollectionCount: number;
  topMemory: MediaItem | null;
  coverImage: string;
  yearCollections: GalleryCollection[];
}

function RecapStoryModal({
  year,
  stats,
  onClose,
  onPrint,
}: {
  year: number;
  stats: RecapStatsPayload;
  onClose: () => void;
  onPrint: () => void;
}) {
  const slideCount = 6;
  const SLIDE_MS = 6000;

  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);

  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const goNext = useCallback(() => {
    setIndex((prev) => {
      if (prev + 1 >= slideCount) {
        onClose();
        return prev;
      }
      return prev + 1;
    });
  }, [onClose]);

  const goPrev = useCallback(() => {
    setIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }, []);

  useEffect(() => {
    setProgress(0);
    elapsedRef.current = 0;
    lastTickRef.current = null;
  }, [index]);

  useEffect(() => {
    if (paused) {
      lastTickRef.current = null;
      return;
    }
    let rafId = 0;
    const tick = (ts: number) => {
      if (lastTickRef.current === null) lastTickRef.current = ts;
      elapsedRef.current += ts - lastTickRef.current;
      lastTickRef.current = ts;
      setProgress(Math.min(100, (elapsedRef.current / SLIDE_MS) * 100));
      if (elapsedRef.current >= SLIDE_MS) {
        goNext();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, index, goNext]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, goNext, goPrev]);

  return (
    <div
      className="fixed inset-0 z-[75] bg-[#0B0907]/95 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 animate-modal-in select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${year} Recap Slideshow`}
    >
      {index > 0 && (
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="hidden md:flex absolute left-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#1B1714] border border-[#312A24] hover:border-[#CFA65B] text-[#F5EFE4] items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}

      <div
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const sx = touchStartX.current;
          const ex = e.changedTouches[0]?.clientX ?? null;
          touchStartX.current = null;
          if (sx === null || ex === null) return;
          if (Math.abs(sx - ex) > 50) {
            if (sx > ex) goNext();
            else goPrev();
          }
        }}
        className="relative w-full h-full sm:w-auto sm:h-[88vh] sm:max-h-[780px] sm:aspect-[9/15] md:aspect-[4/5] bg-[#13100E] sm:rounded-3xl sm:border sm:border-[#312A24] overflow-hidden flex flex-col justify-between shadow-2xl"
      >
        {/* Top Bars + Controls */}
        <div className="relative z-30 px-4 pt-[max(1rem,env(safe-area-inset-top))] space-y-3">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: slideCount }).map((_, idx) => (
              <div key={idx} className="h-[3px] flex-1 rounded-full bg-[#F5EFE4]/20 overflow-hidden">
                <div
                  className="h-full bg-[#CFA65B] rounded-full transition-[width] duration-75 ease-linear"
                  style={{ width: `${idx < index ? 100 : idx === index ? progress : 0}%` }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-[#F5EFE4]/85">
            <span className="font-serif italic text-[#CFA65B]">{year} Recap</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close recap"
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Slide Body */}
        <div className="relative flex-1 flex flex-col items-center justify-center px-7 py-6 text-center z-20">
          {index === 0 && (
            <div className="space-y-5 max-w-sm">
              {stats.coverImage && (
                <div className="w-44 h-44 mx-auto rounded-2xl overflow-hidden border border-[#CFA65B]/40 shadow-xl">
                  <img
                    src={stats.coverImage}
                    alt={`${year} cover`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#CFA65B]">
                ChukwuAlaoma Gallery
              </p>
              <h2 className="font-serif text-4xl font-medium text-[#F5EFE4] leading-tight">
                Your {year} in memories
              </h2>
              <p className="text-sm text-[#B5AA9B]">
                Tap through the moments you saved together.
              </p>
            </div>
          )}

          {index === 1 && (
            <div className="space-y-7 max-w-xs w-full">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#CFA65B]">
                At a Glance
              </p>
              <div className="space-y-5">
                <div>
                  <p className="font-serif text-6xl font-medium text-[#F5EFE4] tabular-nums">
                    {stats.totalMemories}
                  </p>
                  <p className="text-sm text-[#B5AA9B] mt-1">memories saved</p>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#312A24]">
                  <div>
                    <p className="font-serif text-2xl text-[#CFA65B] tabular-nums">
                      {stats.totalViews.toLocaleString()}
                    </p>
                    <p className="text-xs text-[#B5AA9B]">views</p>
                  </div>
                  <div>
                    <p className="font-serif text-2xl text-[#F5EFE4] tabular-nums">
                      {stats.totalDownloads.toLocaleString()}
                    </p>
                    <p className="text-xs text-[#B5AA9B]">downloads</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {index === 2 && (
            <div className="space-y-6 w-full max-w-sm">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#CFA65B]">
                Busiest Month
              </p>
              <h2 className="font-serif text-4xl font-medium text-[#F5EFE4]">
                {stats.busiestMonthIdx >= 0 ? FULL_MONTH_NAMES[stats.busiestMonthIdx] : 'Every month'}
              </h2>
              <p className="text-sm text-[#B5AA9B] tabular-nums">
                {stats.maxMonthCount} memories added during your favorite month.
              </p>
              <div className="grid grid-cols-12 gap-1 items-end h-24 pt-2">
                {stats.monthlyCounts.map((cnt, i) => {
                  const pct = stats.maxMonthCount > 0 ? Math.max(10, Math.round((cnt / stats.maxMonthCount) * 100)) : 6;
                  return (
                    <div
                      key={i}
                      className={`rounded-t ${cnt === stats.maxMonthCount && cnt > 0 ? 'bg-[#CFA65B]' : 'bg-[#CFA65B]/35'}`}
                      style={{ height: `${cnt === 0 ? 6 : pct}%` }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {index === 3 && (
            <div className="space-y-5 max-w-sm w-full">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#CFA65B]">
                Top Collection
              </p>
              {stats.topCollection && (
                <>
                  <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#312A24] bg-[#1B1714]">
                    {stats.topCollection.coverMediaUrl ? (
                      <img
                        src={stats.topCollection.coverMediaUrl}
                        alt={stats.topCollection.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <CollectionCoverPlate collection={stats.topCollection} />
                    )}
                  </div>
                  <h2 className="font-serif text-3xl text-[#F5EFE4]">
                    {stats.topCollection.title}
                  </h2>
                  <p className="text-xs text-[#B5AA9B] tabular-nums">
                    {stats.topCollectionCount > 0
                      ? `${stats.topCollectionCount} memories added this year`
                      : `${stats.topCollection.mediaCount} memories saved`}
                  </p>
                </>
              )}
            </div>
          )}

          {index === 4 && (
            <div className="space-y-5 max-w-sm w-full">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#CFA65B]">
                Most-Viewed Memory
              </p>
              {stats.topMemory ? (
                <>
                  <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#312A24] bg-[#1B1714]">
                    {stats.topMemory.type === 'image' && stats.topMemory.storageUrl ? (
                      <img
                        src={stats.topMemory.storageUrl}
                        alt={stats.topMemory.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <MediaArtworkPlate item={stats.topMemory} />
                    )}
                  </div>
                  <h2 className="font-serif text-2xl text-[#F5EFE4] line-clamp-2">
                    {stats.topMemory.title}
                  </h2>
                  <p className="text-xs text-[#B5AA9B] tabular-nums">
                    {stats.topMemory.viewCount.toLocaleString()} views in {year}
                  </p>
                </>
              ) : (
                <ImageIcon className="w-10 h-10 text-[#CFA65B] mx-auto" />
              )}
            </div>
          )}

          {index === 5 && (
            <div className="space-y-6 max-w-xs">
              <Heart className="w-8 h-8 text-[#CFA65B] mx-auto" />
              <h2 className="font-serif text-3xl font-medium text-[#F5EFE4] leading-snug">
                Every moment worth keeping.
              </h2>
              <p className="text-sm text-[#B5AA9B]">
                Here&apos;s to even more memories in {year + 1}.
              </p>
              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={onPrint}
                  className="h-11 px-5 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-5 rounded-xl border border-[#312A24] text-xs text-[#F5EFE4] hover:border-[#CFA65B]/60"
                >
                  Back to Recap
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom hint + Tap zones */}
        <div className="relative z-10 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-[11px] text-[#B5AA9B]/70 tabular-nums">
          {index + 1} / {slideCount}
        </div>

        {index < 5 && (
          <div className="absolute inset-0 z-10 flex">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={goPrev}
              className="w-1/3 h-full focus:outline-none"
            />
            <button
              type="button"
              aria-label={paused ? 'Resume' : 'Pause'}
              onClick={() => setPaused((p) => !p)}
              className="w-1/3 h-full focus:outline-none"
            />
            <button
              type="button"
              aria-label="Next slide"
              onClick={goNext}
              className="w-1/3 h-full focus:outline-none"
            />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={goNext}
        aria-label="Next slide"
        className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#1B1714] border border-[#312A24] hover:border-[#CFA65B] text-[#F5EFE4] items-center justify-center"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
