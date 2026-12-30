import { ArrowRight, FolderOpen, Layers } from 'lucide-react';
import type { DelegatedGalleryScope, GalleryCollection, ShareRole, UserProfile } from '../types';
import { normalizeEmail } from '../lib/validation';
import { CollectionCoverPlate } from './TypographicPlate';

interface SharedWithMeViewProps {
  currentUserEmail: string;
  isGuest: boolean;
  loading: boolean;
  sharedGalleries: UserProfile[];
  sharedCollections: GalleryCollection[];
  onOpenDelegatedGallery: (scope: DelegatedGalleryScope) => void;
  onOpenSharedCollection: (col: GalleryCollection, role: ShareRole) => void;
  onPromptSignIn: () => void;
}

export function SharedWithMeView({
  currentUserEmail,
  isGuest,
  loading,
  sharedGalleries,
  sharedCollections,
  onOpenDelegatedGallery,
  onOpenSharedCollection,
  onPromptSignIn,
}: SharedWithMeViewProps) {
  const email = normalizeEmail(currentUserEmail);

  return (
    <section className="space-y-10 animate-gallery-fade">
      <div className="space-y-2 pb-6 border-b border-[#312A24]/80">
        <p className="font-serif italic text-sm text-[#CFA65B]">Together</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#F5EFE4]">
          Shared With Me
        </h1>
        <p className="text-sm text-[#B5AA9B] max-w-2xl">
          Collections and studios that someone has shared with your email.
        </p>
      </div>

      {isGuest ? (
        <div className="studio-card rounded-2xl px-6 py-16 text-center space-y-4">
          <p className="font-serif text-2xl text-[#F5EFE4]">Sign in to share together</p>
          <p className="text-sm text-[#B5AA9B] max-w-md mx-auto">
            Sign in with your email to see collections or studios shared with you.
          </p>
          <button
            type="button"
            onClick={onPromptSignIn}
            className="mt-2 px-6 py-2.5 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium transition-colors"
          >
            Sign In
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-44 studio-card rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium text-[#F5EFE4]">
                Shared Studios
              </h2>
              <span className="text-xs text-[#B5AA9B] tabular-nums">
                {sharedGalleries.length} {sharedGalleries.length === 1 ? 'studio' : 'studios'}
              </span>
            </div>

            {sharedGalleries.length === 0 ? (
              <div className="studio-card rounded-2xl px-6 py-10 flex items-center gap-4 text-sm text-[#B5AA9B]">
                <Layers className="w-5 h-5 text-[#B5AA9B]/60 shrink-0" />
                <span>No full studios have been shared with {email} yet.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {sharedGalleries.map((owner) => {
                  const isEditor = owner.galleryEditorEmails
                    .map(normalizeEmail)
                    .includes(email);
                  const role: ShareRole = isEditor ? 'editor' : 'viewer';
                  return (
                    <button
                      key={owner.uid}
                      type="button"
                      onClick={() =>
                        onOpenDelegatedGallery({
                          ownerId: owner.uid,
                          ownerEmail: owner.email,
                          ownerName: owner.displayName || owner.email,
                          role,
                        })
                      }
                      className="group text-left studio-card rounded-2xl p-6 flex items-center justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <p className="text-[11px] uppercase tracking-[0.2em] text-[#CFA65B]">
                          Full Gallery · {role === 'editor' ? 'Editor' : 'Viewer'}
                        </p>
                        <h3 className="font-serif text-xl text-[#F5EFE4] truncate">
                          {owner.displayName || owner.email}
                        </h3>
                        <p className="text-xs text-[#B5AA9B] truncate">{owner.email}</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-[#B5AA9B] group-hover:text-[#CFA65B] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium text-[#F5EFE4]">
                Shared Collections
              </h2>
              <span className="text-xs text-[#B5AA9B] tabular-nums">
                {sharedCollections.length}{' '}
                {sharedCollections.length === 1 ? 'collection' : 'collections'}
              </span>
            </div>

            {sharedCollections.length === 0 ? (
              <div className="studio-card rounded-2xl px-6 py-10 flex items-center gap-4 text-sm text-[#B5AA9B]">
                <FolderOpen className="w-5 h-5 text-[#B5AA9B]/60 shrink-0" />
                <span>No individual collections have been shared with {email} yet.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sharedCollections.map((col) => {
                  const isEditor = col.sharedEditorEmails
                    .map(normalizeEmail)
                    .includes(email);
                  const role: ShareRole = isEditor ? 'editor' : 'viewer';
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => onOpenSharedCollection(col, role)}
                      className="group text-left studio-card rounded-2xl p-3.5 transition-transform duration-200 hover:-translate-y-0.5 flex flex-col"
                    >
                      <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#13100E] border border-[#312A24]/60">
                        {col.coverMediaUrl ? (
                          <img
                            src={col.coverMediaUrl}
                            alt={col.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <CollectionCoverPlate collection={col} />
                        )}
                      </div>
                      <div className="px-1.5 pt-4 pb-1 space-y-2 w-full">
                        <h3 className="font-serif text-xl text-[#F5EFE4] group-hover:text-[#DFBA74] transition-colors truncate">
                          {col.title}
                        </h3>
                        <div className="flex items-center gap-2 text-[11px] text-[#B5AA9B] truncate">
                          <span className="text-[#CFA65B] capitalize">{role}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {col.mediaCount} {col.mediaCount === 1 ? 'memory' : 'memories'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{col.ownerEmail}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
