import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, FileText, Film, Image as ImageIcon } from 'lucide-react';
import type { DelegatedGalleryScope, GalleryCollection, MediaItem, MediaType } from '../types';

type SortKey = 'viewCount' | 'downloadCount' | 'title' | 'createdAt';

interface MediaInsightsViewProps {
  ownCollections: GalleryCollection[];
  ownMedia: MediaItem[];
  delegatedGalleries: DelegatedGalleryScope[];
  selectedScopeOwnerId: string | 'self';
  onChangeScope: (ownerId: string | 'self') => void;
  scopedCollections: GalleryCollection[];
  scopedMedia: MediaItem[];
  loading: boolean;
  isGuest: boolean;
  onInspectMedia: (item: MediaItem, col: GalleryCollection | undefined) => void;
}

export function MediaInsightsView({
  delegatedGalleries,
  selectedScopeOwnerId,
  onChangeScope,
  scopedCollections,
  scopedMedia,
  loading,
  isGuest,
  onInspectMedia,
}: MediaInsightsViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('viewCount');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const collectionMap = useMemo(() => {
    const map = new Map<string, GalleryCollection>();
    scopedCollections.forEach((c) => map.set(c.id, c));
    return map;
  }, [scopedCollections]);

  const kpis = useMemo(() => {
    const totalViews = scopedMedia.reduce((acc, m) => acc + (m.viewCount || 0), 0);
    const totalDownloads = scopedMedia.reduce((acc, m) => acc + (m.downloadCount || 0), 0);
    return {
      totalViews,
      totalDownloads,
      totalItems: scopedMedia.length,
      totalCollections: scopedCollections.length,
    };
  }, [scopedMedia, scopedCollections]);

  const breakdown = useMemo(() => {
    const types: Array<{ type: MediaType; label: string; count: number; views: number; downloads: number }> = [
      { type: 'image', label: 'Images', count: 0, views: 0, downloads: 0 },
      { type: 'video', label: 'Videos', count: 0, views: 0, downloads: 0 },
      { type: 'other', label: 'Other Media', count: 0, views: 0, downloads: 0 },
    ];
    scopedMedia.forEach((item) => {
      const bucket = types.find((t) => t.type === item.type) || types[2];
      bucket.count += 1;
      bucket.views += item.viewCount || 0;
      bucket.downloads += item.downloadCount || 0;
    });
    const maxViews = Math.max(1, ...types.map((t) => t.views));
    return { types, maxViews };
  }, [scopedMedia]);

  const sortedMedia = useMemo(() => {
    return [...scopedMedia].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortKey === 'createdAt')
        cmp = (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0);
      else cmp = (a[sortKey] || 0) - (b[sortKey] || 0);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [scopedMedia, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'title' ? 'asc' : 'desc');
    }
  };

  return (
    <section className="space-y-10 animate-gallery-fade">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-[#312A24]/80">
        <div className="space-y-2">
          <p className="font-serif italic text-sm text-[#CFA65B]">Activity</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#F5EFE4]">
            Stats
          </h1>
          <p className="text-sm text-[#B5AA9B] max-w-xl">
            {isGuest
              ? 'Sample numbers from the preview. Sign in to see views and downloads on your real memories.'
              : 'See how many photos, videos, and files you have saved—and which ones get opened most.'}
          </p>
        </div>

        {!isGuest && delegatedGalleries.length > 0 && (
          <div className="space-y-1 shrink-0">
            <label htmlFor="insights-scope" className="block text-[11px] uppercase tracking-[0.2em] text-[#B5AA9B]">
              Gallery Scope
            </label>
            <select
              id="insights-scope"
              value={selectedScopeOwnerId}
              onChange={(e) => onChangeScope(e.target.value)}
              className="h-10 px-3.5 rounded-xl bg-[#1B1714] border border-[#312A24] text-sm text-[#F5EFE4] focus:border-[#CFA65B] focus:outline-none min-w-[220px]"
            >
              <option value="self">My Gallery</option>
              {delegatedGalleries.map((g) => (
                <option key={g.ownerId} value={g.ownerId}>
                  {g.ownerName} ({g.role})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Rounded 4-metric KPI strip */}
      <div className="studio-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#312A24] overflow-hidden">
        <KpiTile label="Views" value={kpis.totalViews} loading={loading} />
        <KpiTile label="Downloads" value={kpis.totalDownloads} loading={loading} />
        <KpiTile label="Memories" value={kpis.totalItems} loading={loading} />
        <KpiTile label="Collections" value={kpis.totalCollections} loading={loading} />
      </div>

      {/* Format Breakdown */}
      <div className="studio-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-medium text-[#F5EFE4]">By Type</h2>
          <p className="text-xs text-[#B5AA9B]">
            Photos, videos, and other files you have saved.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {breakdown.types.map((bucket) => {
            const pct = Math.round((bucket.views / breakdown.maxViews) * 100);
            const Icon =
              bucket.type === 'video' ? Film : bucket.type === 'other' ? FileText : ImageIcon;
            return (
              <div key={bucket.type} className="pt-4 border-t border-[#312A24] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-[#F5EFE4]">
                    <Icon className="w-4 h-4 text-[#CFA65B]" />
                    <span>{bucket.label === 'Images' ? 'Photos' : bucket.label === 'Other Media' ? 'Files' : bucket.label}</span>
                  </span>
                  <span className="text-xs text-[#B5AA9B] tabular-nums">
                    {bucket.count} {bucket.count === 1 ? 'memory' : 'memories'}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#13100E] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#CFA65B] transition-all duration-300"
                    style={{ width: `${bucket.views > 0 ? Math.max(4, pct) : 0}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#B5AA9B] font-mono tabular-nums">
                  <span>{bucket.views.toLocaleString()} views</span>
                  <span>{bucket.downloads.toLocaleString()} downloads</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top-Performing Media Table */}
      <div className="studio-card rounded-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#312A24] flex items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-medium text-[#F5EFE4]">
            Most-Viewed Memories
          </h2>
          <span className="text-xs text-[#B5AA9B] tabular-nums">
            {sortedMedia.length} {sortedMedia.length === 1 ? 'memory' : 'memories'}
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-[#26201B] animate-pulse" />
            ))}
          </div>
        ) : sortedMedia.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-[#B5AA9B]">
            Nothing here yet. Add photos or videos to a collection to see your stats.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#312A24] text-[11px] uppercase tracking-[0.18em] text-[#B5AA9B]">
                  <th className="py-3.5 px-6 font-medium">
                    <SortHeader
                      label="Work"
                      active={sortKey === 'title'}
                      dir={sortDir}
                      onClick={() => toggleSort('title')}
                    />
                  </th>
                  <th className="py-3.5 px-4 font-medium hidden md:table-cell">Collection</th>
                  <th className="py-3.5 px-4 font-medium hidden sm:table-cell">Format</th>
                  <th className="py-3.5 px-4 font-medium text-right">
                    <SortHeader
                      label="Views"
                      active={sortKey === 'viewCount'}
                      dir={sortDir}
                      align="right"
                      onClick={() => toggleSort('viewCount')}
                    />
                  </th>
                  <th className="py-3.5 px-6 font-medium text-right">
                    <SortHeader
                      label="Downloads"
                      active={sortKey === 'downloadCount'}
                      dir={sortDir}
                      align="right"
                      onClick={() => toggleSort('downloadCount')}
                    />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#312A24]/80 text-sm">
                {sortedMedia.map((item) => {
                  const col = collectionMap.get(item.collectionId);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => onInspectMedia(item, col)}
                      className="hover:bg-[#231E1A]/70 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <Thumbnail item={item} />
                          <div className="min-w-0">
                            <p className="text-[#F5EFE4] font-medium truncate max-w-[260px]">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#B5AA9B] truncate max-w-[260px] font-mono">
                              {item.fileName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#B5AA9B] hidden md:table-cell">
                        {col?.title || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#B5AA9B] capitalize hidden sm:table-cell">
                        {item.type}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#F5EFE4]">
                        {item.viewCount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums text-[#CFA65B]">
                        {item.downloadCount.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function KpiTile({
  label,
  value,
  loading,
}: {
  label: string;
  value: number;
  loading: boolean;
}) {
  return (
    <div className="p-6 space-y-2">
      <p className="text-[11px] uppercase tracking-[0.2em] text-[#B5AA9B]">{label}</p>
      {loading ? (
        <div className="h-9 w-20 rounded bg-[#312A24] animate-pulse" />
      ) : (
        <p className="font-serif text-3xl sm:text-4xl font-medium text-[#F5EFE4] tabular-nums">
          {value.toLocaleString()}
        </p>
      )}
    </div>
  );
}

function SortHeader({
  label,
  active,
  dir,
  align = 'left',
  onClick,
}: {
  label: string;
  active: boolean;
  dir: 'asc' | 'desc';
  align?: 'left' | 'right';
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 hover:text-[#F5EFE4] transition-colors ${
        active ? 'text-[#CFA65B]' : ''
      } ${align === 'right' ? 'ml-auto' : ''}`}
    >
      <span>{label}</span>
      {active ? (
        dir === 'asc' ? (
          <ArrowUp className="w-3 h-3" />
        ) : (
          <ArrowDown className="w-3 h-3" />
        )
      ) : null}
    </button>
  );
}

function Thumbnail({ item }: { item: MediaItem }) {
  const [failed, setFailed] = useState(false);

  if (item.type === 'image' && item.storageUrl && !failed) {
    return (
      <img
        src={item.storageUrl}
        alt={item.title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-11 h-11 rounded-lg object-cover border border-[#312A24] shrink-0 bg-[#13100E]"
      />
    );
  }

  const Icon = item.type === 'video' ? Film : item.type === 'other' ? FileText : ImageIcon;
  return (
    <div className="w-11 h-11 rounded-lg border border-[#312A24] bg-[#13100E] flex items-center justify-center shrink-0">
      <Icon className="w-4 h-4 text-[#CFA65B]" />
    </div>
  );
}
