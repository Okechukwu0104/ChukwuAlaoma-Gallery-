import JSZip from 'jszip';
import type { GalleryCollection, MediaItem } from '../types';
import { incrementMediaDownload } from './galleryService';

export interface ZipExportResult {
  includedCount: number;
  skippedFiles: string[];
}

function deduplicateFileName(name: string, used: Set<string>): string {
  const clean = name.replace(/[\\/]/g, '_') || 'asset';
  if (!used.has(clean)) {
    used.add(clean);
    return clean;
  }
  const dotIdx = clean.lastIndexOf('.');
  const stem = dotIdx > 0 ? clean.slice(0, dotIdx) : clean;
  const ext = dotIdx > 0 ? clean.slice(dotIdx) : '';
  let counter = 2;
  let candidate = `${stem}-${counter}${ext}`;
  while (used.has(candidate)) {
    counter += 1;
    candidate = `${stem}-${counter}${ext}`;
  }
  used.add(candidate);
  return candidate;
}

export async function exportCollectionAsZip(input: {
  collection: GalleryCollection;
  items: MediaItem[];
  isGuest: boolean;
  onProgress: (message: string, percent: number) => void;
}): Promise<ZipExportResult> {
  const { collection, items, isGuest, onProgress } = input;
  if (!items.length) {
    throw new Error('This collection has no media items to export.');
  }

  const zip = new JSZip();
  const folderSlug =
    collection.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'ca-gallery-collection';

  const usedNames = new Set<string>();
  const skippedFiles: string[] = [];
  let includedCount = 0;

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const pct = Math.round((i / items.length) * 80);
    onProgress(`Fetching ${item.fileName} (${i + 1}/${items.length})`, pct);

    if (!item.storageUrl) {
      // Guest sample placeholder text manifest entry
      if (isGuest) {
        const entryName = deduplicateFileName(`${item.fileName}.txt`, usedNames);
        zip.file(
          `${folderSlug}/${entryName}`,
          `ChukwuAlaoma Gallery — Sample Archive Record\nTitle: ${item.title}\nDescription: ${item.description}\nAccession: ${item.guestPlate?.accession || 'N/A'}\nMedium: ${item.guestPlate?.medium || item.mimeType}\n`
        );
        includedCount += 1;
      } else {
        skippedFiles.push(item.fileName);
      }
      continue;
    }

    try {
      const response = await fetch(item.storageUrl, { mode: 'cors' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const entryName = deduplicateFileName(item.fileName, usedNames);
      zip.file(`${folderSlug}/${entryName}`, blob);
      includedCount += 1;
      if (!isGuest) {
        void incrementMediaDownload(item.id);
      }
    } catch {
      skippedFiles.push(item.fileName);
    }
  }

  if (includedCount === 0) {
    throw new Error(
      'None of the files could be fetched for ZIP bundling (likely blocked by external CORS headers). Try downloading individual files instead.'
    );
  }

  onProgress('Compressing archive...', 90);
  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } },
    (meta) => {
      onProgress('Compressing archive...', 80 + Math.round((meta.percent / 100) * 20));
    }
  );

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `${folderSlug}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

  onProgress('Archive ready', 100);
  return { includedCount, skippedFiles };
}

export async function downloadSingleMedia(item: MediaItem, isGuest: boolean): Promise<void> {
  if (!item.storageUrl) {
    if (isGuest) {
      const content = `ChukwuAlaoma Gallery — Sample Archive Record\nTitle: ${item.title}\nFile: ${item.fileName}\nDescription: ${item.description}\n`;
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${item.fileName}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    throw new Error('Asset URL is missing.');
  }

  try {
    const response = await fetch(item.storageUrl, { mode: 'cors' });
    if (!response.ok) throw new Error('Direct download blocked');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.fileName || 'download';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch {
    // Fallback anchor trigger without window.open (iframe-safe)
    const a = document.createElement('a');
    a.href = item.storageUrl;
    a.download = item.fileName || 'download';
    a.rel = 'noopener noreferrer';
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  if (!isGuest) {
    void incrementMediaDownload(item.id);
  }
}
