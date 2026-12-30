import { FileText, Film, Image as ImageIcon } from 'lucide-react';
import type { GalleryCollection, MediaItem } from '../types';

export function CollectionCoverPlate({
  collection,
  className = '',
}: {
  collection: GalleryCollection;
  className?: string;
}) {
  const plate = collection.guestPlate;
  const accentMap = {
    gold: 'from-[#282118] via-[#1C1713] to-[#13100E]',
    bronze: 'from-[#2A1F18] via-[#1D1714] to-[#13100E]',
    slate: 'from-[#221F1C] via-[#1A1614] to-[#13100E]',
    charcoal: 'from-[#241F1B] via-[#1B1714] to-[#13100E]',
  };
  const bg = accentMap[plate?.accentTone || 'charcoal'];

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br ${bg} flex flex-col justify-between p-6 overflow-hidden select-none ${className}`}
    >
      <div className="absolute inset-3.5 rounded-lg border border-[#3B3129]/70 pointer-events-none" />
      <div className="relative z-10 flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-[#B5AA9B]">
        <span>{plate?.vol || 'FOLIO'}</span>
        <span>{plate?.dateLabel || 'STUDIO'}</span>
      </div>
      <div className="relative z-10 space-y-1.5 my-auto py-3">
        <p className="font-serif text-2xl leading-snug text-[#F5EFE4] line-clamp-2 [text-wrap:balance]">
          {collection.title}
        </p>
        <p className="text-xs text-[#CFA65B] italic font-serif">
          {plate?.subtitle || 'Private Media Collection'}
        </p>
      </div>
      <div className="relative z-10 flex items-center justify-between text-[11px] text-[#B5AA9B] tabular-nums">
        <span>{collection.mediaCount} {collection.mediaCount === 1 ? 'work' : 'works'}</span>
        <span className="h-px w-10 bg-[#CFA65B]/50" aria-hidden="true" />
      </div>
    </div>
  );
}

export function MediaArtworkPlate({
  item,
  compact = false,
}: {
  item: MediaItem;
  compact?: boolean;
}) {
  const plate = item.guestPlate;
  const composition =
    plate?.composition ||
    (item.type === 'video' ? 'film' : item.type === 'other' ? 'manuscript' : 'monolith');

  const Icon =
    item.type === 'video' ? Film : item.type === 'other' ? FileText : ImageIcon;

  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#211C18] via-[#191512] to-[#13100E] overflow-hidden flex flex-col justify-between p-5 select-none">
      {composition === 'monolith' && (
        <div className="absolute inset-0 pointer-events-none opacity-50">
          <div className="absolute right-[14%] top-[14%] w-[42%] h-[72%] rounded-sm border border-[#CFA65B]/30 bg-gradient-to-b from-[#2E261D] to-transparent" />
          <div className="absolute left-[14%] bottom-[16%] w-[36%] h-px bg-[#463B32]" />
        </div>
      )}
      {composition === 'horizon' && (
        <div className="absolute inset-0 pointer-events-none opacity-50">
          <div className="absolute inset-x-0 top-[54%] h-px bg-[#CFA65B]/45" />
          <div className="absolute inset-x-0 top-[54%] bottom-0 bg-gradient-to-b from-[#2A221B] to-transparent" />
          <div className="absolute left-[50%] -translate-x-1/2 top-[38%] w-16 h-16 rounded-full border border-[#CFA65B]/35" />
        </div>
      )}
      {composition === 'arch' && (
        <div className="absolute inset-0 pointer-events-none opacity-50 flex items-end justify-center">
          <div className="w-[52%] h-[78%] rounded-t-full border border-b-0 border-[#CFA65B]/35 bg-gradient-to-b from-[#2D241C] to-transparent" />
        </div>
      )}
      {composition === 'grid' && (
        <div className="absolute inset-0 pointer-events-none opacity-35 grid grid-cols-3 grid-rows-3 p-4 gap-2">
          <div className="border border-[#463B32] rounded-sm" />
          <div className="border border-[#CFA65B]/35 rounded-sm" />
          <div className="border border-[#463B32] rounded-sm" />
          <div className="border border-[#463B32] rounded-sm" />
          <div className="border border-[#463B32] rounded-sm bg-[#262019]" />
          <div className="border border-[#463B32] rounded-sm" />
          <div className="border border-[#463B32] rounded-sm" />
          <div className="border border-[#CFA65B]/25 rounded-sm" />
          <div className="border border-[#463B32] rounded-sm" />
        </div>
      )}
      {composition === 'film' && (
        <div className="absolute inset-0 pointer-events-none opacity-55 flex items-center justify-center">
          <div className="w-[74%] h-[56%] rounded-lg border border-[#CFA65B]/40 flex items-center justify-center bg-[#14110E]/30">
            <div className="w-11 h-11 rounded-full border border-[#CFA65B]/65 flex items-center justify-center">
              <div className="w-0 h-0 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent border-l-[9px] border-l-[#CFA65B] ml-0.5" />
            </div>
          </div>
        </div>
      )}
      {composition === 'manuscript' && (
        <div className="absolute inset-0 pointer-events-none opacity-45 p-6 flex flex-col justify-center gap-2.5">
          <div className="h-px w-2/3 bg-[#CFA65B]/55" />
          <div className="h-px w-full bg-[#463B32]" />
          <div className="h-px w-5/6 bg-[#463B32]" />
          <div className="h-px w-3/4 bg-[#463B32]" />
          <div className="h-px w-1/2 bg-[#463B32]" />
        </div>
      )}

      <div className="relative z-10 flex items-center justify-between text-[10px] tracking-[0.2em] uppercase text-[#B5AA9B]">
        <span className="font-mono">{plate?.accession || item.type.toUpperCase()}</span>
        <Icon className="w-3.5 h-3.5 text-[#CFA65B]/85" />
      </div>

      {!compact ? (
        <div className="relative z-10 space-y-1">
          <p className="font-serif text-lg leading-snug text-[#F5EFE4] line-clamp-2">
            {item.title}
          </p>
          <p className="text-[11px] text-[#B5AA9B]">
            {plate?.medium || item.mimeType}
          </p>
        </div>
      ) : (
        <div className="relative z-10 text-[10px] text-[#B5AA9B] truncate font-mono">
          {item.fileName}
        </div>
      )}
    </div>
  );
}
