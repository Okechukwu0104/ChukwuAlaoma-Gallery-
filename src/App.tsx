import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from './lib/firebase';
import {
  createCollectionRecord,
  deleteCollectionCascade,
  deleteMediaRecord,
  ensureUserProfile,
  fetchCollectionsByOwner,
  fetchMediaByCollection,
  fetchMediaByOwner,
  fetchSharedCollections,
  fetchSharedGalleries,
  incrementMediaView,
  updateCollectionDetails,
  updateCollectionSharing,
  updateGallerySharing,
  updateMediaDetails,
} from './lib/galleryService';
import { downloadSingleMedia, exportCollectionAsZip } from './lib/zipExport';
import { GUEST_COLLECTIONS, GUEST_MEDIA_ITEMS } from './lib/guestData';
import { normalizeEmail } from './lib/validation';
import type {
  DelegatedGalleryScope,
  EffectiveRole,
  GalleryCollection,
  MediaItem,
  StudioLayoutMode,
  ToastMessage,
  UserProfile,
  WorkspaceTab,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandMark } from './components/BrandMark';
import { AuthScreen } from './components/AuthScreen';
import { TopBar } from './components/TopBar';
import { EmailVerificationBanner } from './components/EmailVerificationBanner';
import { CollectionsGridView } from './components/CollectionsGridView';
import { CollectionDetailView } from './components/CollectionDetailView';
import { SharedWithMeView } from './components/SharedWithMeView';
import { MediaInsightsView } from './components/MediaInsightsView';
import { CollectionFormModal } from './components/CollectionFormModal';
import { UploadMediaModal } from './components/UploadMediaModal';
import { ShareModal } from './components/ShareModal';
import { LightboxModal } from './components/LightboxModal';
import { StoryViewerModal, type StorySlide } from './components/StoryViewerModal';
import { ConfirmModal } from './components/ConfirmModal';
import { FirebaseSetupModal } from './components/FirebaseSetupModal';
import { RemindersModal } from './components/RemindersModal';
import { YearlyRecapView } from './components/YearlyRecapView';
import { ToastContainer } from './components/ToastContainer';
import {
  isReminderDue,
  readReminderSettings,
  saveReminderSettings,
  type ReminderSettings,
} from './lib/reminders';

const LAYOUT_STORAGE_KEY = 'ca_gallery_studio_layout';

function readStoredLayout(): StudioLayoutMode {
  try {
    const val = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (val === 'grid' || val === 'wall' || val === 'list') return val;
  } catch {
    // ignore storage errors
  }
  return 'grid';
}

function CAGalleryApp() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [emailVerifiedTick, setEmailVerifiedTick] = useState(0);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [guestMode, setGuestMode] = useState(false);

  const [layoutMode, setLayoutMode] = useState<StudioLayoutMode>(readStoredLayout);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('collections');
  const [selectedCollection, setSelectedCollection] = useState<GalleryCollection | null>(null);
  const [delegatedScope, setDelegatedScope] = useState<DelegatedGalleryScope | null>(null);

  const [ownCollections, setOwnCollections] = useState<GalleryCollection[]>([]);
  const [ownMedia, setOwnMedia] = useState<MediaItem[]>([]);
  const [sharedGalleries, setSharedGalleries] = useState<UserProfile[]>([]);
  const [sharedCollections, setSharedCollections] = useState<GalleryCollection[]>([]);

  const [delegatedCollections, setDelegatedCollections] = useState<GalleryCollection[]>([]);
  const [delegatedMedia, setDelegatedMedia] = useState<MediaItem[]>([]);

  const [activeCollectionMedia, setActiveCollectionMedia] = useState<MediaItem[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [loadingCollectionMedia, setLoadingCollectionMedia] = useState(false);
  const [loadingInsightsScope, setLoadingInsightsScope] = useState(false);

  const [insightsScopeOwnerId, setInsightsScopeOwnerId] = useState<string | 'self'>('self');
  const [insightsScopedCollections, setInsightsScopedCollections] = useState<GalleryCollection[]>([]);
  const [insightsScopedMedia, setInsightsScopedMedia] = useState<MediaItem[]>([]);

  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<GalleryCollection | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [shareModal, setShareModal] = useState<{
    open: boolean;
    scope: 'collection' | 'gallery';
    collection: GalleryCollection | null;
    partnerPreset?: { name: string; defaultRole: 'viewer' | 'editor' } | null;
  }>({ open: false, scope: 'gallery', collection: null, partnerPreset: null });
  const [remindersModalOpen, setRemindersModalOpen] = useState(false);
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>({
    cadence: 'monthly',
    dismissedAtMs: null,
  });
  const [setupModalOpen, setSetupModalOpen] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [lightboxState, setLightboxState] = useState<{
    items: MediaItem[];
    index: number;
    collectionTitle: string;
    collectionObj: GalleryCollection | null;
  } | null>(null);

  const [storyState, setStoryState] = useState<{
    slides: StorySlide[];
    startIndex: number;
    reelTitle: string;
  } | null>(null);
  const [storyLoadingId, setStoryLoadingId] = useState<string | null>(null);

  const [zipStatus, setZipStatus] = useState({ active: false, message: '', percent: 0 });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const viewedIdsInSession = useRef<Set<string>>(new Set());

  const handleChangeLayoutMode = useCallback((mode: StudioLayoutMode) => {
    setLayoutMode(mode);
    try {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const notify = useCallback(
    (title: string, description?: string, tone: 'gold' | 'neutral' | 'error' = 'neutral') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const promptGuestSignIn = useCallback(() => {
    notify(
      'Sign in required',
      'Create a free account or sign in with Google to save, upload, or share collections.',
      'gold'
    );
    setGuestMode(false);
  }, [notify]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      if (user) {
        setGuestMode(false);
      } else {
        setUserProfile(null);
        setOwnCollections([]);
        setOwnMedia([]);
        setSharedGalleries([]);
        setSharedCollections([]);
        setSelectedCollection(null);
        setDelegatedScope(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadWorkspaceData = useCallback(
    async (user: User) => {
      if (!user.emailVerified) return;
      setLoadingWorkspace(true);
      try {
        const profile = await ensureUserProfile(user);
        setUserProfile(profile);
        setReminderSettings(readReminderSettings(user.uid));
        const [cols, media, sg, sc] = await Promise.all([
          fetchCollectionsByOwner(user.uid),
          fetchMediaByOwner(user.uid),
          fetchSharedGalleries(profile.email),
          fetchSharedCollections(profile.email),
        ]);

        let finalCols = cols;
        // One-time welcome starter collection for a brand-new empty studio
        const starterKey = `ca_gallery_starter_created_${user.uid}`;
        let starterAlreadyDone = false;
        try {
          starterAlreadyDone = window.localStorage.getItem(starterKey) === '1';
        } catch {
          starterAlreadyDone = false;
        }
        if (cols.length === 0 && !starterAlreadyDone && sg.length === 0) {
          try {
            const starter = await createCollectionRecord({
              ownerId: user.uid,
              ownerEmail: profile.email,
              title: 'My Love ❤️',
              description: 'Our favorite photos, videos, and moments together.',
              coverMediaUrl: '',
            });
            finalCols = [starter];
            try {
              window.localStorage.setItem(starterKey, '1');
            } catch {
              // ignore storage errors
            }
            notify('Welcome home', 'We created "My Love ❤️" so you can start adding memories right away.', 'gold');
          } catch {
            // Non-fatal: user can still create collections manually
          }
        }

        setOwnCollections(finalCols);
        setOwnMedia(media);
        setSharedGalleries(sg);
        setSharedCollections(sc);
      } catch (err) {
        notify(
          'Unable to load your studio',
          err instanceof Error ? err.message : 'Please check your connection and try again.',
          'error'
        );
      } finally {
        setLoadingWorkspace(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    if (fbUser && fbUser.emailVerified) {
      void loadWorkspaceData(fbUser);
    }
  }, [fbUser, emailVerifiedTick, loadWorkspaceData]);

  useEffect(() => {
    if (!delegatedScope || !fbUser?.emailVerified) return;
    let active = true;
    const loadDelegated = async () => {
      setLoadingWorkspace(true);
      try {
        const [cols, media] = await Promise.all([
          fetchCollectionsByOwner(delegatedScope.ownerId),
          fetchMediaByOwner(delegatedScope.ownerId),
        ]);
        if (active) {
          setDelegatedCollections(cols);
          setDelegatedMedia(media);
        }
      } catch (err) {
        notify(
          'Could not open shared gallery',
          err instanceof Error ? err.message : 'Access may have been revoked.',
          'error'
        );
        if (active) setDelegatedScope(null);
      } finally {
        if (active) setLoadingWorkspace(false);
      }
    };
    void loadDelegated();
    return () => {
      active = false;
    };
  }, [delegatedScope, fbUser, notify]);

  useEffect(() => {
    if (guestMode || !fbUser?.emailVerified) return;
    if (insightsScopeOwnerId === 'self') {
      setInsightsScopedCollections(ownCollections);
      setInsightsScopedMedia(ownMedia);
      return;
    }
    let active = true;
    setLoadingInsightsScope(true);
    Promise.all([
      fetchCollectionsByOwner(insightsScopeOwnerId),
      fetchMediaByOwner(insightsScopeOwnerId),
    ])
      .then(([cols, media]) => {
        if (active) {
          setInsightsScopedCollections(cols);
          setInsightsScopedMedia(media);
        }
      })
      .catch(() => {
        if (active) setInsightsScopeOwnerId('self');
      })
      .finally(() => {
        if (active) setLoadingInsightsScope(false);
      });
    return () => {
      active = false;
    };
  }, [insightsScopeOwnerId, ownCollections, ownMedia, guestMode, fbUser]);

  const openCollection = useCallback(
    async (col: GalleryCollection) => {
      setSelectedCollection(col);
      if (guestMode) {
        setActiveCollectionMedia(GUEST_MEDIA_ITEMS.filter((m) => m.collectionId === col.id));
        return;
      }
      setLoadingCollectionMedia(true);
      try {
        const items = await fetchMediaByCollection(col.id, col.ownerId);
        setActiveCollectionMedia(items);
      } catch (err) {
        notify(
          'Unable to load collection media',
          err instanceof Error ? err.message : 'Try again in a moment.',
          'error'
        );
      } finally {
        setLoadingCollectionMedia(false);
      }
    },
    [guestMode, notify]
  );

  const getEffectiveRole = useCallback(
    (col: GalleryCollection): EffectiveRole => {
      if (guestMode) return 'viewer';
      if (!userProfile) return 'viewer';
      if (col.ownerId === userProfile.uid) return 'owner';
      const email = normalizeEmail(userProfile.email);
      if (delegatedScope && delegatedScope.ownerId === col.ownerId) {
        if (delegatedScope.role === 'editor') return 'editor';
      }
      const galleryMatch = sharedGalleries.find((g) => g.uid === col.ownerId);
      if (galleryMatch?.galleryEditorEmails.map(normalizeEmail).includes(email)) {
        return 'editor';
      }
      if (col.sharedEditorEmails.map(normalizeEmail).includes(email)) {
        return 'editor';
      }
      return 'viewer';
    },
    [guestMode, userProfile, delegatedScope, sharedGalleries]
  );

  const delegatedGalleryScopes = useMemo<DelegatedGalleryScope[]>(() => {
    const email = normalizeEmail(userProfile?.email || '');
    return sharedGalleries.map((owner) => ({
      ownerId: owner.uid,
      ownerEmail: owner.email,
      ownerName: owner.displayName || owner.email,
      role: owner.galleryEditorEmails.map(normalizeEmail).includes(email) ? 'editor' : 'viewer',
    }));
  }, [sharedGalleries, userProfile]);

  const activeCollectionsList = guestMode
    ? GUEST_COLLECTIONS
    : delegatedScope
      ? delegatedCollections
      : ownCollections;

  const activeMediaList = guestMode
    ? GUEST_MEDIA_ITEMS
    : delegatedScope
      ? delegatedMedia
      : ownMedia;

  const totalViewsCount = useMemo(
    () => activeMediaList.reduce((acc, m) => acc + (m.viewCount || 0), 0),
    [activeMediaList]
  );

  const lastActivityMs = useMemo(() => {
    let latest = 0;
    for (const m of ownMedia) {
      const ms = m.createdAt?.toMillis() ?? 0;
      if (ms > latest) latest = ms;
    }
    return latest || null;
  }, [ownMedia]);

  const showReminderNudge = useMemo(
    () => !guestMode && !delegatedScope && isReminderDue(reminderSettings, lastActivityMs),
    [guestMode, delegatedScope, reminderSettings, lastActivityMs]
  );

  const hasPartnerShared = (userProfile?.gallerySharedWithEmails.length ?? 0) > 0;

  const handleSaveReminderSettings = useCallback(
    (next: ReminderSettings) => {
      setReminderSettings(next);
      if (fbUser?.uid) saveReminderSettings(fbUser.uid, next);
    },
    [fbUser]
  );

  const handleDismissReminderNudge = useCallback(() => {
    const next: ReminderSettings = { ...reminderSettings, dismissedAtMs: Date.now() };
    setReminderSettings(next);
    if (fbUser?.uid) saveReminderSettings(fbUser.uid, next);
  }, [reminderSettings, fbUser]);

  const handleOpenInviteAlaoma = useCallback(() => {
    if (guestMode) {
      promptGuestSignIn();
      return;
    }
    setShareModal({
      open: true,
      scope: 'gallery',
      collection: null,
      partnerPreset: { name: 'Alaoma Eze', defaultRole: 'editor' },
    });
  }, [guestMode, promptGuestSignIn]);

  const canCreateInActiveView = guestMode
    ? false
    : delegatedScope
      ? delegatedScope.role === 'editor'
      : Boolean(fbUser?.emailVerified);

  const handleSaveCollection = async (values: {
    title: string;
    description: string;
    coverMediaUrl: string;
  }) => {
    if (guestMode || !userProfile) {
      promptGuestSignIn();
      return;
    }

    if (editingCollection) {
      await updateCollectionDetails(editingCollection.id, values);
      const patch = (list: GalleryCollection[]) =>
        list.map((c) => (c.id === editingCollection.id ? { ...c, ...values } : c));
      setOwnCollections(patch);
      setDelegatedCollections(patch);
      setSharedCollections(patch);
      if (selectedCollection?.id === editingCollection.id) {
        setSelectedCollection({ ...selectedCollection, ...values });
      }
      notify('Collection updated', values.title, 'gold');
    } else {
      const targetOwnerId = delegatedScope ? delegatedScope.ownerId : userProfile.uid;
      const targetOwnerEmail = delegatedScope ? delegatedScope.ownerEmail : userProfile.email;
      const created = await createCollectionRecord({
        ownerId: targetOwnerId,
        ownerEmail: targetOwnerEmail,
        ...values,
      });
      if (delegatedScope) {
        setDelegatedCollections((prev) => [created, ...prev]);
      } else {
        setOwnCollections((prev) => [created, ...prev]);
      }
      notify('Collection created', created.title, 'gold');
    }
  };

  const handleRequestDeleteCollection = (col: GalleryCollection) => {
    if (guestMode) {
      promptGuestSignIn();
      return;
    }
    setConfirmState({
      open: true,
      title: 'Delete Collection',
      description: `Permanently delete "${col.title}" and all ${col.mediaCount} media ${col.mediaCount === 1 ? 'item' : 'items'} inside it? This action cannot be undone.`,
      confirmLabel: 'Delete Collection',
      onConfirm: async () => {
        await deleteCollectionCascade(col);
        setOwnCollections((prev) => prev.filter((c) => c.id !== col.id));
        setDelegatedCollections((prev) => prev.filter((c) => c.id !== col.id));
        setOwnMedia((prev) => prev.filter((m) => m.collectionId !== col.id));
        setDelegatedMedia((prev) => prev.filter((m) => m.collectionId !== col.id));
        if (selectedCollection?.id === col.id) {
          setSelectedCollection(null);
          setActiveCollectionMedia([]);
        }
        notify('Collection deleted', col.title, 'neutral');
      },
    });
  };

  const handleSaveSharing = async (allEmails: string[], editorEmails: string[]) => {
    if (!userProfile) return;
    if (shareModal.scope === 'gallery') {
      await updateGallerySharing(userProfile.uid, allEmails, editorEmails);
      setUserProfile({
        ...userProfile,
        gallerySharedWithEmails: allEmails,
        galleryEditorEmails: editorEmails,
      });
      notify(
        'Gallery sharing updated',
        `${allEmails.length} collaborator${allEmails.length === 1 ? '' : 's'} with access.`,
        'gold'
      );
    } else if (shareModal.collection) {
      const colId = shareModal.collection.id;
      await updateCollectionSharing(colId, allEmails, editorEmails);
      const patch = (list: GalleryCollection[]) =>
        list.map((c) =>
          c.id === colId ? { ...c, sharedWithEmails: allEmails, sharedEditorEmails: editorEmails } : c
        );
      setOwnCollections(patch);
      if (selectedCollection?.id === colId) {
        setSelectedCollection({
          ...selectedCollection,
          sharedWithEmails: allEmails,
          sharedEditorEmails: editorEmails,
        });
      }
      setShareModal((prev) =>
        prev.collection
          ? {
              ...prev,
              collection: {
                ...prev.collection,
                sharedWithEmails: allEmails,
                sharedEditorEmails: editorEmails,
              },
            }
          : prev
      );
      notify('Collection sharing updated', shareModal.collection.title, 'gold');
    }
  };

  const handleUploadedItems = (createdItems: MediaItem[]) => {
    if (!selectedCollection || createdItems.length === 0) return;
    setActiveCollectionMedia((prev) => [...createdItems, ...prev]);

    if (selectedCollection.ownerId === userProfile?.uid) {
      setOwnMedia((prev) => [...createdItems, ...prev]);
    } else {
      setDelegatedMedia((prev) => [...createdItems, ...prev]);
    }

    const firstImage = createdItems.find((i) => i.type === 'image' && i.storageUrl);
    const nextCover = selectedCollection.coverMediaUrl || firstImage?.storageUrl || '';
    const nextCount = (selectedCollection.mediaCount || 0) + createdItems.length;

    const patchCol = (list: GalleryCollection[]) =>
      list.map((c) =>
        c.id === selectedCollection.id ? { ...c, mediaCount: nextCount, coverMediaUrl: nextCover } : c
      );
    setOwnCollections(patchCol);
    setDelegatedCollections(patchCol);
    setSharedCollections(patchCol);
    setSelectedCollection({ ...selectedCollection, mediaCount: nextCount, coverMediaUrl: nextCover });

    notify(
      `${createdItems.length} ${createdItems.length === 1 ? 'work' : 'works'} added`,
      `Saved to ${selectedCollection.title}.`,
      'gold'
    );
  };

  const openLightbox = useCallback(
    (index: number, items: MediaItem[], collectionObj: GalleryCollection | null) => {
      const colTitle = collectionObj?.title || 'Collection';
      setLightboxState({ items, index, collectionTitle: colTitle, collectionObj });

      const item = items[index];
      if (!guestMode && item && !viewedIdsInSession.current.has(item.id)) {
        viewedIdsInSession.current.add(item.id);
        void incrementMediaView(item.id);
        const bump = (list: MediaItem[]) =>
          list.map((m) => (m.id === item.id ? { ...m, viewCount: (m.viewCount || 0) + 1 } : m));
        setActiveCollectionMedia(bump);
        setOwnMedia(bump);
        setDelegatedMedia(bump);
        setInsightsScopedMedia(bump);
        setLightboxState((prev) => (prev ? { ...prev, items: bump(prev.items) } : prev));
      }
    },
    [guestMode]
  );

  const navigateLightbox = useCallback(
    (nextIndex: number) => {
      if (!lightboxState) return;
      openLightbox(nextIndex, lightboxState.items, lightboxState.collectionObj);
    },
    [lightboxState, openLightbox]
  );

  const handleStorySlideView = useCallback(
    (item: MediaItem) => {
      if (guestMode || !item || viewedIdsInSession.current.has(item.id)) return;
      viewedIdsInSession.current.add(item.id);
      void incrementMediaView(item.id);
      const bump = (list: MediaItem[]) =>
        list.map((m) => (m.id === item.id ? { ...m, viewCount: (m.viewCount || 0) + 1 } : m));
      setActiveCollectionMedia(bump);
      setOwnMedia(bump);
      setDelegatedMedia(bump);
      setInsightsScopedMedia(bump);
    },
    [guestMode]
  );

  const handleStartCollectionStory = useCallback(
    async (col: GalleryCollection) => {
      if (guestMode) {
        const items = GUEST_MEDIA_ITEMS.filter((m) => m.collectionId === col.id);
        if (items.length === 0) {
          notify('No media to play yet', 'Add photos, videos, or files to start a story.', 'neutral');
          return;
        }
        setStoryState({
          slides: items.map((item) => ({ item, collection: col })),
          startIndex: 0,
          reelTitle: col.title,
        });
        return;
      }

      if (selectedCollection?.id === col.id && activeCollectionMedia.length > 0) {
        setStoryState({
          slides: activeCollectionMedia.map((item) => ({ item, collection: col })),
          startIndex: 0,
          reelTitle: col.title,
        });
        return;
      }

      setStoryLoadingId(col.id);
      try {
        const items = await fetchMediaByCollection(col.id, col.ownerId);
        if (items.length === 0) {
          notify('No media to play yet', 'Add photos, videos, or files to start a story.', 'neutral');
          return;
        }
        setStoryState({
          slides: items.map((item) => ({ item, collection: col })),
          startIndex: 0,
          reelTitle: col.title,
        });
      } catch (err) {
        notify(
          'Unable to play story',
          err instanceof Error ? err.message : 'Please try again.',
          'error'
        );
      } finally {
        setStoryLoadingId(null);
      }
    },
    [guestMode, selectedCollection, activeCollectionMedia, notify]
  );

  const handleStartAllStories = useCallback(() => {
    const colMap = new Map(activeCollectionsList.map((c) => [c.id, c]));
    const orderedCollections = [...activeCollectionsList].sort(
      (a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0)
    );
    const slides: StorySlide[] = [];
    for (const col of orderedCollections) {
      const items = activeMediaList.filter((m) => m.collectionId === col.id);
      for (const item of items) {
        const matched = colMap.get(item.collectionId);
        if (matched) slides.push({ item, collection: matched });
      }
    }
    if (slides.length === 0) {
      notify('No stories ready yet', 'Add media to a collection to play studio stories.', 'neutral');
      return;
    }
    setStoryState({
      slides,
      startIndex: 0,
      reelTitle: 'All Studio Stories',
    });
  }, [activeCollectionsList, activeMediaList, notify]);

  const handleDownloadMedia = async (item: MediaItem) => {
    try {
      await downloadSingleMedia(item, guestMode);
      if (!guestMode) {
        const bump = (list: MediaItem[]) =>
          list.map((m) =>
            m.id === item.id ? { ...m, downloadCount: (m.downloadCount || 0) + 1 } : m
          );
        setActiveCollectionMedia(bump);
        setOwnMedia(bump);
        setDelegatedMedia(bump);
        setInsightsScopedMedia(bump);
        setLightboxState((prev) => (prev ? { ...prev, items: bump(prev.items) } : prev));
      }
      notify('Download started', item.fileName, 'neutral');
    } catch (err) {
      notify('Download failed', err instanceof Error ? err.message : 'Unable to download.', 'error');
    }
  };

  const handleUpdateMediaDetails = async (
    item: MediaItem,
    updates: { title: string; description: string }
  ) => {
    await updateMediaDetails(item.id, updates);
    const patch = (list: MediaItem[]) =>
      list.map((m) => (m.id === item.id ? { ...m, ...updates } : m));
    setActiveCollectionMedia(patch);
    setOwnMedia(patch);
    setDelegatedMedia(patch);
    setLightboxState((prev) => (prev ? { ...prev, items: patch(prev.items) } : prev));
    notify('Media details saved', updates.title, 'gold');
  };

  const handleSetCover = async (item: MediaItem) => {
    if (!selectedCollection && !lightboxState?.collectionObj) return;
    const col = selectedCollection || lightboxState?.collectionObj;
    if (!col) return;
    await updateCollectionDetails(col.id, { coverMediaUrl: item.storageUrl });
    const patch = (list: GalleryCollection[]) =>
      list.map((c) => (c.id === col.id ? { ...c, coverMediaUrl: item.storageUrl } : c));
    setOwnCollections(patch);
    setDelegatedCollections(patch);
    setSharedCollections(patch);
    if (selectedCollection?.id === col.id) {
      setSelectedCollection({ ...selectedCollection, coverMediaUrl: item.storageUrl });
    }
    notify('Collection cover updated', col.title, 'gold');
  };

  const handleRequestDeleteMedia = (item: MediaItem) => {
    const col = selectedCollection || lightboxState?.collectionObj;
    if (!col) return;
    setConfirmState({
      open: true,
      title: 'Delete Media Item',
      description: `Remove "${item.title}" permanently from "${col.title}"?`,
      confirmLabel: 'Delete Item',
      onConfirm: async () => {
        await deleteMediaRecord(item, col);
        setActiveCollectionMedia((prev) => prev.filter((m) => m.id !== item.id));
        setOwnMedia((prev) => prev.filter((m) => m.id !== item.id));
        setDelegatedMedia((prev) => prev.filter((m) => m.id !== item.id));
        const nextCount = Math.max(0, (col.mediaCount || 1) - 1);
        const patch = (list: GalleryCollection[]) =>
          list.map((c) => (c.id === col.id ? { ...c, mediaCount: nextCount } : c));
        setOwnCollections(patch);
        setDelegatedCollections(patch);
        if (selectedCollection?.id === col.id) {
          setSelectedCollection({ ...selectedCollection, mediaCount: nextCount });
        }
        setLightboxState(null);
        notify('Media deleted', item.title, 'neutral');
      },
    });
  };

  const handleExportZip = async () => {
    if (!selectedCollection) return;
    setZipStatus({ active: true, message: 'Preparing archive...', percent: 5 });
    try {
      const result = await exportCollectionAsZip({
        collection: selectedCollection,
        items: activeCollectionMedia,
        isGuest: guestMode,
        onProgress: (message, percent) => setZipStatus({ active: true, message, percent }),
      });
      notify(
        'ZIP archive downloaded',
        result.skippedFiles.length > 0
          ? `${result.includedCount} exported · ${result.skippedFiles.length} skipped due to remote CORS.`
          : `${result.includedCount} ${result.includedCount === 1 ? 'file' : 'files'} packaged cleanly.`,
        'gold'
      );
      if (!guestMode) {
        const refreshed = await fetchMediaByCollection(
          selectedCollection.id,
          selectedCollection.ownerId
        );
        setActiveCollectionMedia(refreshed);
      }
    } catch (err) {
      notify(
        'ZIP export failed',
        err instanceof Error ? err.message : 'Unable to create collection ZIP.',
        'error'
      );
    } finally {
      setZipStatus({ active: false, message: '', percent: 0 });
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('collections');
    setSelectedCollection(null);
    setDelegatedScope(null);
    notify('Signed out', 'See you back at the studio soon.', 'neutral');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#13100E] flex flex-col items-center justify-center gap-6">
        <BrandMark size="lg" />
        <div className="w-32 h-px bg-[#312A24] overflow-hidden rounded-full">
          <div className="h-full w-1/2 bg-[#CFA65B] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!fbUser && !guestMode) {
    return (
      <>
        <AuthScreen
          onExploreGuest={() => {
            setGuestMode(true);
            setActiveTab('collections');
            setSelectedCollection(null);
          }}
          onNotify={notify}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen text-[#F5EFE4] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSelectedCollection(null);
          if (tab === 'collections') setDelegatedScope(null);
        }}
        userProfile={userProfile}
        isGuest={guestMode}
        onSignOut={() => void handleSignOut()}
        onOpenGalleryShare={() =>
          setShareModal({ open: true, scope: 'gallery', collection: null, partnerPreset: null })
        }
        onOpenReminders={() => setRemindersModalOpen(true)}
        onOpenSetupGuide={() => setSetupModalOpen(true)}
        onExitGuestToAuth={() => {
          setGuestMode(false);
          setSelectedCollection(null);
        }}
      />

      {fbUser && !fbUser.emailVerified && !guestMode && (
        <EmailVerificationBanner
          user={fbUser}
          onVerified={() => setEmailVerifiedTick((t) => t + 1)}
          onNotify={notify}
        />
      )}

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-8 py-7 sm:py-10">
        {activeTab === 'collections' && !selectedCollection && (
          <CollectionsGridView
            collections={activeCollectionsList}
            totalAssetCount={activeMediaList.length}
            totalViewsCount={totalViewsCount}
            ownerDisplayName={userProfile?.displayName || fbUser?.displayName || 'Friend'}
            loading={loadingWorkspace}
            isGuest={guestMode}
            delegatedScope={delegatedScope}
            layoutMode={layoutMode}
            onChangeLayoutMode={handleChangeLayoutMode}
            onExitDelegatedScope={() => {
              setDelegatedScope(null);
              setActiveTab('shared');
            }}
            canCreate={canCreateInActiveView}
            storyLoadingId={storyLoadingId}
            hasPartnerShared={hasPartnerShared}
            showReminderNudge={showReminderNudge}
            onDismissReminderNudge={handleDismissReminderNudge}
            onOpenReminders={() => setRemindersModalOpen(true)}
            onInviteAlaoma={handleOpenInviteAlaoma}
            onOpenCollection={(col) => void openCollection(col)}
            onPlayCollectionStory={(col) => void handleStartCollectionStory(col)}
            onPlayAllStories={handleStartAllStories}
            onCreateCollection={() => {
              if (guestMode) return promptGuestSignIn();
              setEditingCollection(null);
              setCollectionModalOpen(true);
            }}
            onEditCollection={(col) => {
              setEditingCollection(col);
              setCollectionModalOpen(true);
            }}
            onShareCollection={(col) =>
              setShareModal({
                open: true,
                scope: 'collection',
                collection: col,
                partnerPreset: null,
              })
            }
            onDeleteCollection={handleRequestDeleteCollection}
            getEffectiveRole={getEffectiveRole}
          />
        )}

        {activeTab === 'collections' && selectedCollection && (
          <CollectionDetailView
            collection={selectedCollection}
            items={activeCollectionMedia}
            loading={loadingCollectionMedia}
            role={getEffectiveRole(selectedCollection)}
            isGuest={guestMode}
            layoutMode={layoutMode}
            onChangeLayoutMode={handleChangeLayoutMode}
            zipStatus={zipStatus}
            onBack={() => {
              setSelectedCollection(null);
              setActiveCollectionMedia([]);
            }}
            onAddMedia={() => {
              if (guestMode) return promptGuestSignIn();
              setUploadModalOpen(true);
            }}
            onShare={() =>
              setShareModal({ open: true, scope: 'collection', collection: selectedCollection })
            }
            onEditCollection={() => {
              setEditingCollection(selectedCollection);
              setCollectionModalOpen(true);
            }}
            onDeleteCollection={() => handleRequestDeleteCollection(selectedCollection)}
            onExportZip={() => void handleExportZip()}
            onPlayStory={() => void handleStartCollectionStory(selectedCollection)}
            onOpenLightbox={(idx, list) => openLightbox(idx, list, selectedCollection)}
            onDownloadItem={(item) => void handleDownloadMedia(item)}
          />
        )}

        {activeTab === 'shared' && (
          <SharedWithMeView
            currentUserEmail={userProfile?.email || fbUser?.email || ''}
            isGuest={guestMode}
            loading={loadingWorkspace}
            sharedGalleries={sharedGalleries}
            sharedCollections={sharedCollections}
            onOpenDelegatedGallery={(scope) => {
              setDelegatedScope(scope);
              setSelectedCollection(null);
              setActiveTab('collections');
            }}
            onOpenSharedCollection={(col) => {
              setActiveTab('collections');
              void openCollection(col);
            }}
            onPromptSignIn={() => setGuestMode(false)}
          />
        )}

        {activeTab === 'insights' && (
          <MediaInsightsView
            ownCollections={guestMode ? GUEST_COLLECTIONS : ownCollections}
            ownMedia={guestMode ? GUEST_MEDIA_ITEMS : ownMedia}
            delegatedGalleries={delegatedGalleryScopes}
            selectedScopeOwnerId={guestMode ? 'self' : insightsScopeOwnerId}
            onChangeScope={setInsightsScopeOwnerId}
            scopedCollections={guestMode ? GUEST_COLLECTIONS : insightsScopedCollections}
            scopedMedia={guestMode ? GUEST_MEDIA_ITEMS : insightsScopedMedia}
            loading={guestMode ? false : loadingWorkspace || loadingInsightsScope}
            isGuest={guestMode}
            onInspectMedia={(item, col) => openLightbox(0, [item], col || null)}
          />
        )}

        {activeTab === 'recap' && (
          <YearlyRecapView
            collections={guestMode ? GUEST_COLLECTIONS : ownCollections}
            media={guestMode ? GUEST_MEDIA_ITEMS : ownMedia}
            ownerName={userProfile?.displayName || fbUser?.displayName || 'Friend'}
            isGuest={guestMode}
            hasPartnerShared={hasPartnerShared}
            hasReminderEnabled={reminderSettings.cadence !== 'off'}
            onOpenCollection={(col) => {
              setActiveTab('collections');
              void openCollection(col);
            }}
            onCreateCollection={() => {
              if (guestMode) return promptGuestSignIn();
              setEditingCollection(null);
              setCollectionModalOpen(true);
            }}
            onInviteAlaoma={handleOpenInviteAlaoma}
            onOpenReminders={() => setRemindersModalOpen(true)}
          />
        )}
      </main>

      <footer className="border-t border-[#312A24]/80 py-8 mt-8">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B5AA9B]">
          <p className="font-serif italic text-[#B5AA9B]">
            ChukwuAlaoma Gallery &copy; {new Date().getFullYear()}
          </p>
          <div className="flex items-center gap-5">
            {!guestMode && (
              <button
                type="button"
                onClick={() => setSetupModalOpen(true)}
                className="hover:text-[#F5EFE4] transition-colors"
              >
                Storage &amp; Sign-In Help
              </button>
            )}
            <span>Private Studio</span>
          </div>
        </div>
      </footer>

      <CollectionFormModal
        open={collectionModalOpen}
        editingCollection={editingCollection}
        onClose={() => setCollectionModalOpen(false)}
        onSubmit={handleSaveCollection}
      />

      {selectedCollection && (
        <UploadMediaModal
          open={uploadModalOpen}
          collection={selectedCollection}
          onClose={() => setUploadModalOpen(false)}
          onUploaded={handleUploadedItems}
          onOpenSetupGuide={() => setSetupModalOpen(true)}
        />
      )}

      <ShareModal
        open={shareModal.open}
        scope={shareModal.scope}
        targetTitle={
          shareModal.scope === 'gallery'
            ? 'ChukwuAlaoma Gallery — Whole Studio'
            : shareModal.collection?.title || ''
        }
        ownerEmail={userProfile?.email || ''}
        sharedWithEmails={
          shareModal.scope === 'gallery'
            ? userProfile?.gallerySharedWithEmails || []
            : shareModal.collection?.sharedWithEmails || []
        }
        editorEmails={
          shareModal.scope === 'gallery'
            ? userProfile?.galleryEditorEmails || []
            : shareModal.collection?.sharedEditorEmails || []
        }
        partnerPreset={shareModal.partnerPreset || null}
        onClose={() => setShareModal((prev) => ({ ...prev, open: false, partnerPreset: null }))}
        onSave={handleSaveSharing}
      />

      <RemindersModal
        open={remindersModalOpen}
        userEmail={userProfile?.email || fbUser?.email || ''}
        settings={reminderSettings}
        onSave={handleSaveReminderSettings}
        onClose={() => setRemindersModalOpen(false)}
        onNotify={notify}
      />

      {lightboxState && (
        <LightboxModal
          items={lightboxState.items}
          activeIndex={lightboxState.index}
          collectionTitle={lightboxState.collectionTitle}
          canEdit={
            lightboxState.collectionObj
              ? getEffectiveRole(lightboxState.collectionObj) !== 'viewer'
              : false
          }
          isGuest={guestMode}
          onClose={() => setLightboxState(null)}
          onNavigate={navigateLightbox}
          onDownload={handleDownloadMedia}
          onUpdateDetails={handleUpdateMediaDetails}
          onSetCover={handleSetCover}
          onDelete={handleRequestDeleteMedia}
        />
      )}

      {storyState && (
        <StoryViewerModal
          slides={storyState.slides}
          startIndex={storyState.startIndex}
          reelTitle={storyState.reelTitle}
          onClose={() => setStoryState(null)}
          onSlideView={handleStorySlideView}
          onDownload={(item) => void handleDownloadMedia(item)}
          onOpenLightbox={(slide) => {
            setStoryState(null);
            openLightbox(0, [slide.item], slide.collection);
          }}
        />
      )}

      {confirmState && (
        <ConfirmModal
          open={confirmState.open}
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          onClose={() => setConfirmState(null)}
          onConfirm={confirmState.onConfirm}
        />
      )}

      <FirebaseSetupModal open={setupModalOpen} onClose={() => setSetupModalOpen(false)} />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CAGalleryApp />
    </ErrorBoundary>
  );
}
