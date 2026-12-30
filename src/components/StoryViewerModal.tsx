import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GalleryCollection, MediaItem } from '../types';
import { formatBytes } from '../lib/validation';
import { MediaArtworkPlate } from './TypographicPlate';

export interface StorySlide {
  item: MediaItem;
  collection: GalleryCollection;
}

interface StoryViewerModalProps {
  slides: StorySlide[];
  startIndex: number;
  reelTitle: string;
  onClose: () => void;
  onSlideView: (item: MediaItem) => void;
  onDownload: (item: MediaItem) => void;
  onOpenLightbox: (slide: StorySlide) => void;
}

const IMAGE_DURATION_MS = 5500;
const OTHER_DURATION_MS = 5000;
const FALLBACK_VIDEO_DURATION_MS = 8000;

export function StoryViewerModal({
  slides,
  startIndex,
  reelTitle,
  onClose,
  onSlideView,
  onDownload,
  onOpenLightbox,
}: StoryViewerModalProps) {
  const [index, setIndex] = useState(startIndex);
  const [progress, setProgress] = useState(0); // 0..100 for current slide
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const viewedSlideIds = useRef<Set<string>>(new Set());
  const touchStartXRef = useRef<number | null>(null);

  const current = slides[index];
  const isRealVideo = Boolean(current?.item.type === 'video' && current?.item.storageUrl);

  const goNext = useCallback(() => {
    setIndex((prev) => {
      if (prev + 1 >= slides.length) {
        onClose();
        return prev;
      }
      return prev + 1;
    });
  }, [slides.length, onClose]);

  const goPrev = useCallback(() => {
    setIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }, []);

  // Reset per-slide progress and record view
  useEffect(() => {
    setProgress(0);
    setImgFailed(false);
    elapsedRef.current = 0;
    lastTickRef.current = null;
    if (current && !viewedSlideIds.current.has(current.item.id)) {
      viewedSlideIds.current.add(current.item.id);
      onSlideView(current.item);
    }
  }, [index, current?.item.id, onSlideView]);

  // Keep video playback state synced with pause/mute
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !isRealVideo) return;
    vid.muted = muted;
    if (paused) {
      vid.pause();
    } else {
      void vid.play().catch(() => {
        // Autoplay policy fallback: stay paused quietly until user taps play
      });
    }
  }, [paused, muted, isRealVideo, index]);

  // Smooth RAF timer for non-video slides (and fallback if video has no src)
  useEffect(() => {
    if (!current || paused || isRealVideo) {
      lastTickRef.current = null;
      return;
    }

    const duration =
      current.item.type === 'video'
        ? FALLBACK_VIDEO_DURATION_MS
        : current.item.type === 'image'
          ? IMAGE_DURATION_MS
          : OTHER_DURATION_MS;

    let rafId = 0;
    const tick = (ts: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = ts;
      }
      const delta = ts - lastTickRef.current;
      lastTickRef.current = ts;
      elapsedRef.current += delta;

      const pct = Math.min(100, (elapsedRef.current / duration) * 100);
      setProgress(pct);

      if (elapsedRef.current >= duration) {
        goNext();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [current, paused, isRealVideo, index, goNext]);

  // Keyboard navigation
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

  if (!current) return null;

  const { item, collection } = current;
  const dateLabel = item.createdAt
    ? item.createdAt.toDate().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : 'Recently';

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#0B0907]/95 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 animate-modal-in select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Story viewer: ${reelTitle}`}
    >
      {/* Desktop Prev Arrow */}
      {index > 0 && (
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous story"
          className="hidden md:flex absolute left-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#1B1714]/90 border border-[#312A24] hover:border-[#CFA65B] text-[#F5EFE4] items-center justify-center transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}

      {/* Main Vertical/Cinematic Story Frame */}
      <div
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const startX = touchStartXRef.current;
          const endX = e.changedTouches[0]?.clientX ?? null;
          touchStartXRef.current = null;
          if (startX === null || endX === null) return;
          const delta = startX - endX;
          if (Math.abs(delta) > 52) {
            if (delta > 0) goNext();
            else goPrev();
          }
        }}
        className="relative w-full h-full sm:w-auto sm:h-[90vh] sm:max-h-[820px] sm:aspect-[9/15] md:aspect-[4/5] lg:aspect-[5/6] bg-[#13100E] sm:rounded-3xl sm:border sm:border-[#312A24] overflow-hidden shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)] flex flex-col"
      >
        {/* Progress Bars */}
        <div className="absolute top-0 inset-x-0 z-30 px-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-12 bg-gradient-to-b from-[#0D0A08]/88 via-[#0D0A08]/50 to-transparent pointer-events-none">
          <div className="flex items-center gap-1.5 mb-3">
            {slides.map((s, idx) => {
              const fillWidth = idx < index ? 100 : idx === index ? progress : 0;
              return (
                <div
                  key={`${s.item.id}-${idx}`}
                  className="h-[3px] flex-1 rounded-full bg-[#F5EFE4]/25 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-[#CFA65B] transition-[width] duration-75 ease-linear"
                    style={{ width: `${fillWidth}%` }}
                  />
                </div>
              );
            })}
          </div>

          {/* Story Header */}
          <div className="flex items-center justify-between gap-3 pointer-events-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full p-[1.5px] bg-gradient-to-tr from-[#A98140] via-[#CFA65B] to-[#EAD092] shrink-0">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#1B1714] flex items-center justify-center">
                  {collection.coverMediaUrl ? (
                    <img
                      src={collection.coverMediaUrl}
                      alt={collection.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-serif text-xs text-[#CFA65B]">
                      {collection.title.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F5EFE4] truncate leading-tight">
                  {collection.title}
                </p>
                <p className="text-[11px] text-[#F5EFE4]/70 truncate tabular-nums">
                  {index + 1} of {slides.length} · {dateLabel}
                  {paused ? ' · Paused' : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {isRealVideo && (
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute video' : 'Mute video'}
                  className="w-8 h-8 rounded-full hover:bg-white/10 text-[#F5EFE4] flex items-center justify-center transition-colors"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume story' : 'Pause story'}
                className="w-8 h-8 rounded-full hover:bg-white/10 text-[#F5EFE4] flex items-center justify-center transition-colors"
              >
                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close story viewer"
                className="w-8 h-8 rounded-full hover:bg-white/10 text-[#F5EFE4] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Visual Media Layer */}
        <div className="relative flex-1 w-full h-full flex items-center justify-center bg-[#13100E] overflow-hidden">
          {!item.storageUrl || imgFailed ? (
            <div className="w-full h-full flex items-center justify-center p-6 pt-20 pb-28">
              <div className="w-full max-w-md aspect-[4/3] rounded-2xl overflow-hidden border border-[#312A24] shadow-2xl">
                {item.type === 'other' ? (
                  <div className="w-full h-full bg-gradient-to-br from-[#231D18] to-[#13100E] flex flex-col items-center justify-center p-6 text-center gap-3">
                    <FileText className="w-10 h-10 text-[#CFA65B]" />
                    <p className="font-serif text-xl text-[#F5EFE4]">{item.title}</p>
                    <p className="text-xs font-mono text-[#B5AA9B] truncate max-w-full">
                      {item.fileName} · {formatBytes(item.fileSizeBytes)}
                    </p>
                  </div>
                ) : (
                  <MediaArtworkPlate item={item} />
                )}
              </div>
            </div>
          ) : item.type === 'image' ? (
            <div className="relative w-full h-full bg-[#13100E]">
              <img
                src={item.storageUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-25 pointer-events-none"
              />
              <img
                key={item.id}
                src={item.storageUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="relative z-0 w-full h-full object-contain"
              />
            </div>
          ) : item.type === 'video' ? (
            <video
              key={item.id}
              ref={videoRef}
              src={item.storageUrl}
              playsInline
              autoPlay
              muted={muted}
              onTimeUpdate={(e) => {
                const vid = e.currentTarget;
                if (vid.duration && isFinite(vid.duration)) {
                  setProgress(Math.min(100, (vid.currentTime / vid.duration) * 100));
                }
              }}
              onEnded={goNext}
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8">
              <div className="w-full max-w-sm studio-card rounded-2xl p-8 text-center space-y-4">
                <FileText className="w-10 h-10 text-[#CFA65B] mx-auto" />
                <div className="space-y-1">
                  <p className="font-serif text-xl text-[#F5EFE4]">{item.fileName}</p>
                  <p className="text-xs text-[#B5AA9B]">
                    {item.mimeType} · {formatBytes(item.fileSizeBytes)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tap Navigation Zones (WhatsApp Status feel) */}
          <div className="absolute inset-0 z-10 flex pointer-events-auto">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={goPrev}
              className="w-1/3 h-full cursor-w-resize focus:outline-none"
            />
            <button
              type="button"
              aria-label={paused ? 'Resume story' : 'Pause story'}
              onClick={() => setPaused((p) => !p)}
              className="w-1/3 h-full cursor-pointer focus:outline-none"
            />
            <button
              type="button"
              aria-label="Next slide"
              onClick={goNext}
              className="w-1/3 h-full cursor-e-resize focus:outline-none"
            />
          </div>
        </div>

        {/* Bottom Caption & Actions Scrim */}
        <div className="absolute bottom-0 inset-x-0 z-30 px-5 pt-16 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#0D0A08]/95 via-[#0D0A08]/72 to-transparent flex flex-col gap-3">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#DFBA74]">
              {item.type}
              {item.guestPlate?.accession ? ` · ${item.guestPlate.accession}` : ''}
            </p>
            <h2 className="font-serif text-xl text-[#F5EFE4] leading-snug line-clamp-2">
              {item.title}
            </h2>
            {item.description ? (
              <p className="text-xs text-[#F5EFE4]/78 leading-relaxed line-clamp-2">
                {item.description}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenLightbox(current)}
              className="px-3.5 py-2 rounded-xl bg-[#1B1714]/90 border border-[#312A24] hover:border-[#CFA65B]/60 text-xs text-[#F5EFE4] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#CFA65B]" />
              <span className="hidden sm:inline">Inspect in Lightbox</span>
              <span className="sm:hidden">Lightbox</span>
            </button>

            <button
              type="button"
              onClick={() => onDownload(item)}
              aria-label={`Download ${item.title}`}
              className="px-3.5 py-2 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Next Arrow */}
      <button
        type="button"
        onClick={goNext}
        aria-label={index + 1 >= slides.length ? 'Finish stories' : 'Next story'}
        className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#1B1714]/90 border border-[#312A24] hover:border-[#CFA65B] text-[#F5EFE4] items-center justify-center transition-colors"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
