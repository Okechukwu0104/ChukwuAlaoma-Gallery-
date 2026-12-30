import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from 'firebase/storage';
import type { User as FirebaseUser } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType, storage } from './firebase';
import type { GalleryCollection, MediaItem, ShareRole, UserProfile } from '../types';
import {
  extractFileNameFromUrl,
  inferMediaType,
  inferMimeType,
  isValidEmail,
  isValidHttpsUrl,
  normalizeEmail,
  VALIDATION_LIMITS,
} from './validation';

function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.slice(0, VALIDATION_LIMITS.FILE_NAME_MAX) || 'asset';
}

function toTimestamp(val: unknown): Timestamp | null {
  return val && typeof val === 'object' && 'toMillis' in val ? (val as Timestamp) : null;
}

function mapUserDoc(id: string, data: Record<string, unknown>): UserProfile {
  return {
    uid: typeof data.uid === 'string' ? data.uid : id,
    email: typeof data.email === 'string' ? data.email : '',
    displayName: typeof data.displayName === 'string' ? data.displayName : 'Collector',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    gallerySharedWithEmails: Array.isArray(data.gallerySharedWithEmails)
      ? (data.gallerySharedWithEmails as string[])
      : [],
    galleryEditorEmails: Array.isArray(data.galleryEditorEmails)
      ? (data.galleryEditorEmails as string[])
      : [],
    createdAt: toTimestamp(data.createdAt),
    updatedAt: toTimestamp(data.updatedAt),
  };
}

function mapCollectionDoc(id: string, data: Record<string, unknown>): GalleryCollection {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    ownerEmail: typeof data.ownerEmail === 'string' ? data.ownerEmail : '',
    title: typeof data.title === 'string' ? data.title : 'Untitled Collection',
    description: typeof data.description === 'string' ? data.description : '',
    coverMediaUrl: typeof data.coverMediaUrl === 'string' ? data.coverMediaUrl : '',
    mediaCount: typeof data.mediaCount === 'number' ? data.mediaCount : 0,
    sharedWithEmails: Array.isArray(data.sharedWithEmails)
      ? (data.sharedWithEmails as string[])
      : [],
    sharedEditorEmails: Array.isArray(data.sharedEditorEmails)
      ? (data.sharedEditorEmails as string[])
      : [],
    createdAt: toTimestamp(data.createdAt),
    updatedAt: toTimestamp(data.updatedAt),
  };
}

function mapMediaDoc(id: string, data: Record<string, unknown>): MediaItem {
  const typeVal = data.type;
  const type = typeVal === 'image' || typeVal === 'video' ? typeVal : 'other';
  return {
    id,
    collectionId: typeof data.collectionId === 'string' ? data.collectionId : '',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    title: typeof data.title === 'string' ? data.title : 'Untitled Media',
    description: typeof data.description === 'string' ? data.description : '',
    type,
    storagePath: typeof data.storagePath === 'string' ? data.storagePath : '',
    storageUrl: typeof data.storageUrl === 'string' ? data.storageUrl : '',
    fileName: typeof data.fileName === 'string' ? data.fileName : 'media-asset',
    mimeType: typeof data.mimeType === 'string' ? data.mimeType : 'application/octet-stream',
    fileSizeBytes: typeof data.fileSizeBytes === 'number' ? data.fileSizeBytes : 0,
    viewCount: typeof data.viewCount === 'number' ? data.viewCount : 0,
    downloadCount: typeof data.downloadCount === 'number' ? data.downloadCount : 0,
    createdAt: toTimestamp(data.createdAt),
    updatedAt: toTimestamp(data.updatedAt),
  };
}

// -----------------------------------------------------------------------------
// User Profiles & Gallery-Wide Delegation
// -----------------------------------------------------------------------------
export async function ensureUserProfile(fbUser: FirebaseUser): Promise<UserProfile> {
  const userRef = doc(db, 'users', fbUser.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return mapUserDoc(snap.id, snap.data() as Record<string, unknown>);
    }
    const email = normalizeEmail(fbUser.email || '');
    const displayName = (fbUser.displayName || email.split('@')[0] || 'Curator').slice(
      0,
      VALIDATION_LIMITS.DISPLAY_NAME_MAX
    );
    const photoUrl =
      fbUser.photoURL && isValidHttpsUrl(fbUser.photoURL)
        ? fbUser.photoURL.slice(0, VALIDATION_LIMITS.PHOTO_URL_MAX)
        : '';

    const payload = {
      uid: fbUser.uid,
      email,
      displayName,
      photoUrl,
      gallerySharedWithEmails: [] as string[],
      galleryEditorEmails: [] as string[],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, payload);
    const createdSnap = await getDoc(userRef);
    return mapUserDoc(createdSnap.id, (createdSnap.data() || payload) as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
  }
}

export async function updateGallerySharing(
  ownerUid: string,
  sharedWithEmails: string[],
  editorEmails: string[]
): Promise<void> {
  const cleanAll = Array.from(new Set(sharedWithEmails.map(normalizeEmail).filter(isValidEmail))).slice(
    0,
    VALIDATION_LIMITS.MAX_COLLABORATORS
  );
  const cleanEditors = Array.from(
    new Set(editorEmails.map(normalizeEmail).filter((e) => cleanAll.includes(e)))
  ).slice(0, VALIDATION_LIMITS.MAX_COLLABORATORS);

  try {
    await updateDoc(doc(db, 'users', ownerUid), {
      gallerySharedWithEmails: cleanAll,
      galleryEditorEmails: cleanEditors,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${ownerUid}`);
  }
}

export async function fetchSharedGalleries(recipientEmail: string): Promise<UserProfile[]> {
  const email = normalizeEmail(recipientEmail);
  if (!isValidEmail(email)) return [];
  try {
    const q = query(
      collection(db, 'users'),
      where('gallerySharedWithEmails', 'array-contains', email),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapUserDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

// -----------------------------------------------------------------------------
// Collections CRUD & Sharing
// -----------------------------------------------------------------------------
export async function fetchCollectionsByOwner(ownerId: string): Promise<GalleryCollection[]> {
  try {
    const q = query(
      collection(db, 'collections'),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapCollectionDoc(d.id, d.data() as Record<string, unknown>));
    return items.sort(
      (a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'collections');
  }
}

export async function fetchSharedCollections(recipientEmail: string): Promise<GalleryCollection[]> {
  const email = normalizeEmail(recipientEmail);
  if (!isValidEmail(email)) return [];
  try {
    const q = query(
      collection(db, 'collections'),
      where('sharedWithEmails', 'array-contains', email),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapCollectionDoc(d.id, d.data() as Record<string, unknown>));
    return items.sort(
      (a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'collections');
  }
}

export async function createCollectionRecord(input: {
  ownerId: string;
  ownerEmail: string;
  title: string;
  description: string;
  coverMediaUrl?: string;
}): Promise<GalleryCollection> {
  const title = input.title.trim().slice(0, VALIDATION_LIMITS.COLLECTION_TITLE_MAX);
  const description = input.description.trim().slice(0, VALIDATION_LIMITS.COLLECTION_DESC_MAX);
  const rawCover = (input.coverMediaUrl || '').trim();
  const coverMediaUrl = rawCover && isValidHttpsUrl(rawCover) ? rawCover : '';
  const ownerEmail = normalizeEmail(input.ownerEmail);

  if (!title) throw new Error('Collection title is required.');

  try {
    const refDoc = await addDoc(collection(db, 'collections'), {
      ownerId: input.ownerId,
      ownerEmail,
      title,
      description,
      coverMediaUrl,
      mediaCount: 0,
      sharedWithEmails: [],
      sharedEditorEmails: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(refDoc);
    return mapCollectionDoc(createdSnap.id, (createdSnap.data() || {}) as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'collections');
  }
}

export async function updateCollectionDetails(
  collectionId: string,
  updates: { title?: string; description?: string; coverMediaUrl?: string }
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.title !== undefined) {
    const cleanTitle = updates.title.trim().slice(0, VALIDATION_LIMITS.COLLECTION_TITLE_MAX);
    if (!cleanTitle) throw new Error('Collection title cannot be empty.');
    payload.title = cleanTitle;
  }
  if (updates.description !== undefined) {
    payload.description = updates.description.trim().slice(0, VALIDATION_LIMITS.COLLECTION_DESC_MAX);
  }
  if (updates.coverMediaUrl !== undefined) {
    const rawCover = updates.coverMediaUrl.trim();
    if (rawCover && !isValidHttpsUrl(rawCover)) {
      throw new Error('Cover URL must begin with https://');
    }
    payload.coverMediaUrl = rawCover.slice(0, VALIDATION_LIMITS.URL_MAX);
  }

  try {
    await updateDoc(doc(db, 'collections', collectionId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `collections/${collectionId}`);
  }
}

export async function updateCollectionSharing(
  collectionId: string,
  sharedWithEmails: string[],
  editorEmails: string[]
): Promise<void> {
  const cleanAll = Array.from(new Set(sharedWithEmails.map(normalizeEmail).filter(isValidEmail))).slice(
    0,
    VALIDATION_LIMITS.MAX_COLLABORATORS
  );
  const cleanEditors = Array.from(
    new Set(editorEmails.map(normalizeEmail).filter((e) => cleanAll.includes(e)))
  ).slice(0, VALIDATION_LIMITS.MAX_COLLABORATORS);

  try {
    await updateDoc(doc(db, 'collections', collectionId), {
      sharedWithEmails: cleanAll,
      sharedEditorEmails: cleanEditors,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `collections/${collectionId}`);
  }
}

export async function deleteCollectionCascade(col: GalleryCollection): Promise<void> {
  const items = await fetchMediaByCollection(col.id, col.ownerId);

  // Best-effort Firebase Storage cleanup for uploaded files
  await Promise.allSettled(
    items
      .filter((item) => Boolean(item.storagePath))
      .map((item) => deleteObject(ref(storage, item.storagePath)))
  );

  try {
    const batch = writeBatch(db);
    items.forEach((item) => {
      batch.delete(doc(db, 'mediaItems', item.id));
    });
    batch.delete(doc(db, 'collections', col.id));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `collections/${col.id}`);
  }
}

// -----------------------------------------------------------------------------
// Media Items Queries, Upload, URL Import & Metrics
// -----------------------------------------------------------------------------
export async function fetchMediaByCollection(
  collectionId: string,
  ownerId: string
): Promise<MediaItem[]> {
  try {
    const q = query(
      collection(db, 'mediaItems'),
      where('collectionId', '==', collectionId),
      where('ownerId', '==', ownerId),
      limit(200)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapMediaDoc(d.id, d.data() as Record<string, unknown>));
    return items.sort(
      (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mediaItems');
  }
}

export async function fetchMediaByOwner(ownerId: string): Promise<MediaItem[]> {
  try {
    const q = query(
      collection(db, 'mediaItems'),
      where('ownerId', '==', ownerId),
      limit(300)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapMediaDoc(d.id, d.data() as Record<string, unknown>));
    return items.sort(
      (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mediaItems');
  }
}

export async function importExternalMediaUrl(input: {
  collection: GalleryCollection;
  url: string;
  title?: string;
  description?: string;
}): Promise<MediaItem> {
  const cleanUrl = input.url.trim();
  if (!isValidHttpsUrl(cleanUrl)) {
    throw new Error('Please enter a valid HTTPS URL (starting with https://).');
  }

  const fileName = extractFileNameFromUrl(cleanUrl);
  const type = inferMediaType(cleanUrl);
  const mimeType = inferMimeType(cleanUrl, type);
  const title = (input.title?.trim() || fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')).slice(
    0,
    VALIDATION_LIMITS.MEDIA_TITLE_MAX
  );
  const description = (input.description || '').trim().slice(0, VALIDATION_LIMITS.MEDIA_DESC_MAX);

  try {
    const docRef = await addDoc(collection(db, 'mediaItems'), {
      collectionId: input.collection.id,
      ownerId: input.collection.ownerId,
      title: title || 'External Media',
      description,
      type,
      storagePath: '',
      storageUrl: cleanUrl,
      fileName,
      mimeType,
      fileSizeBytes: 0,
      viewCount: 0,
      downloadCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const colUpdates: Record<string, unknown> = {
      mediaCount: increment(1),
      updatedAt: serverTimestamp(),
    };
    if (!input.collection.coverMediaUrl && type === 'image') {
      colUpdates.coverMediaUrl = cleanUrl;
    }
    await updateDoc(doc(db, 'collections', input.collection.id), colUpdates);

    const createdSnap = await getDoc(docRef);
    return mapMediaDoc(createdSnap.id, (createdSnap.data() || {}) as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'mediaItems');
  }
}

export function uploadFileToCollection(input: {
  file: File;
  collection: GalleryCollection;
  title?: string;
  description?: string;
  onProgress: (percent: number) => void;
}): { task: UploadTask; promise: Promise<MediaItem> } {
  const { file, collection: col, onProgress } = input;
  if (file.size > VALIDATION_LIMITS.MAX_FILE_SIZE_BYTES) {
    throw new Error(`"${file.name}" exceeds the 100 MB upload limit.`);
  }
  const safeName = sanitizeFileName(file.name);
  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const storagePath = `galleries/${col.ownerId}/collections/${col.id}/${uniquePrefix}-${safeName}`.slice(
    0,
    VALIDATION_LIMITS.STORAGE_PATH_MAX
  );
  const storageRef = ref(storage, storagePath);
  const mediaType = inferMediaType(file.name, file.type);
  const mimeType = (file.type || inferMimeType(file.name, mediaType)).slice(
    0,
    VALIDATION_LIMITS.MIME_TYPE_MAX
  );

  const task = uploadBytesResumable(storageRef, file, {
    contentType: mimeType,
    customMetadata: {
      ownerId: col.ownerId,
      collectionId: col.id,
      uploadedBy: auth.currentUser?.uid || col.ownerId,
    },
  });

  const promise = new Promise<MediaItem>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        const pct = snapshot.totalBytes
          ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
          : 0;
        onProgress(pct);
      },
      (err) => {
        const message = err?.message || String(err);
        if (
          message.includes('storage/unknown') ||
          message.includes('storage/unauthorized') ||
          message.includes('storage/bucket-not-found') ||
          message.includes('storage/object-not-found') ||
          message.includes('retry-limit-exceeded')
        ) {
          reject(
            new Error(
              'Firebase Storage is not ready yet. Enable Storage in your Firebase Console and paste storage.rules, or use External HTTPS URL import.'
            )
          );
          return;
        }
        reject(new Error(message));
      },
      async () => {
        try {
          const storageUrl = await getDownloadURL(task.snapshot.ref);
          const cleanTitle = (
            input.title?.trim() || file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
          ).slice(0, VALIDATION_LIMITS.MEDIA_TITLE_MAX);
          const cleanDesc = (input.description || '')
            .trim()
            .slice(0, VALIDATION_LIMITS.MEDIA_DESC_MAX);

          const docRef = await addDoc(collection(db, 'mediaItems'), {
            collectionId: col.id,
            ownerId: col.ownerId,
            title: cleanTitle || safeName,
            description: cleanDesc,
            type: mediaType,
            storagePath,
            storageUrl,
            fileName: safeName,
            mimeType,
            fileSizeBytes: Math.round(file.size),
            viewCount: 0,
            downloadCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const colUpdates: Record<string, unknown> = {
            mediaCount: increment(1),
            updatedAt: serverTimestamp(),
          };
          if (!col.coverMediaUrl && mediaType === 'image') {
            colUpdates.coverMediaUrl = storageUrl;
          }
          await updateDoc(doc(db, 'collections', col.id), colUpdates);

          const createdSnap = await getDoc(docRef);
          resolve(mapMediaDoc(createdSnap.id, (createdSnap.data() || {}) as Record<string, unknown>));
        } catch (err) {
          reject(err);
        }
      }
    );
  });

  return { task, promise };
}

export async function updateMediaDetails(
  mediaItemId: string,
  updates: { title: string; description: string }
): Promise<void> {
  const title = updates.title.trim().slice(0, VALIDATION_LIMITS.MEDIA_TITLE_MAX);
  if (!title) throw new Error('Title cannot be empty.');
  const description = updates.description.trim().slice(0, VALIDATION_LIMITS.MEDIA_DESC_MAX);

  try {
    await updateDoc(doc(db, 'mediaItems', mediaItemId), {
      title,
      description,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `mediaItems/${mediaItemId}`);
  }
}

export async function deleteMediaRecord(item: MediaItem, col: GalleryCollection): Promise<void> {
  if (item.storagePath) {
    try {
      await deleteObject(ref(storage, item.storagePath));
    } catch {
      // Allow metadata cleanup even if Storage object was already removed
    }
  }
  try {
    await deleteDoc(doc(db, 'mediaItems', item.id));
    await updateDoc(doc(db, 'collections', col.id), {
      mediaCount: Math.max(0, (col.mediaCount || 1) - 1),
      ...(col.coverMediaUrl === item.storageUrl ? { coverMediaUrl: '' } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mediaItems/${item.id}`);
  }
}

export async function incrementMediaView(mediaItemId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'mediaItems', mediaItemId), {
      viewCount: increment(1),
    });
  } catch (error) {
    // Non-blocking telemetry error log via structured handler
    console.warn('View metric update skipped:', error);
  }
}

export async function incrementMediaDownload(mediaItemId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'mediaItems', mediaItemId), {
      downloadCount: increment(1),
    });
  } catch (error) {
    console.warn('Download metric update skipped:', error);
  }
}

export function buildCollaboratorList(
  allEmails: string[],
  editorEmails: string[]
): Array<{ email: string; role: ShareRole }> {
  const editorSet = new Set(editorEmails.map(normalizeEmail));
  return allEmails.map((email) => ({
    email: normalizeEmail(email),
    role: editorSet.has(normalizeEmail(email)) ? 'editor' : 'viewer',
  }));
}
