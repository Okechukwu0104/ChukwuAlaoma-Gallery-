import type { Timestamp } from 'firebase/firestore';

export type MediaType = 'image' | 'video' | 'other';
export type ShareRole = 'viewer' | 'editor';
export type EffectiveRole = 'owner' | 'editor' | 'viewer';
export type WorkspaceTab = 'collections' | 'shared' | 'insights' | 'recap';
export type MediaFilter = 'all' | 'image' | 'video' | 'other';
export type CollectionSort = 'updated' | 'title' | 'count';
export type StudioLayoutMode = 'grid' | 'wall' | 'list';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  gallerySharedWithEmails: string[];
  galleryEditorEmails: string[];
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface GalleryCollection {
  id: string;
  ownerId: string;
  ownerEmail: string;
  title: string;
  description: string;
  coverMediaUrl: string;
  mediaCount: number;
  sharedWithEmails: string[];
  sharedEditorEmails: string[];
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  /** Used exclusively for Guest Mode typographic editorial cover rendering */
  guestPlate?: {
    vol: string;
    subtitle: string;
    accentTone: 'gold' | 'charcoal' | 'bronze' | 'slate';
    dateLabel: string;
  };
}

export interface MediaItem {
  id: string;
  collectionId: string;
  ownerId: string;
  title: string;
  description: string;
  type: MediaType;
  storagePath: string;
  storageUrl: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  viewCount: number;
  downloadCount: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  /** Used exclusively for Guest Mode typographic artwork plates */
  guestPlate?: {
    accession: string;
    medium: string;
    dimensions: string;
    year: string;
    composition: 'monolith' | 'horizon' | 'grid' | 'arch' | 'film' | 'manuscript';
  };
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'gold' | 'neutral' | 'error';
}

export interface UploadProgressEntry {
  id: string;
  fileName: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

export interface DelegatedGalleryScope {
  ownerId: string;
  ownerEmail: string;
  ownerName: string;
  role: ShareRole;
}
