import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, LogOut, Settings2, Share2 } from 'lucide-react';
import type { UserProfile, WorkspaceTab } from '../types';
import { BrandMark } from './BrandMark';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  userProfile: UserProfile | null;
  isGuest: boolean;
  onSignOut: () => void;
  onOpenGalleryShare: () => void;
  onOpenReminders: () => void;
  onOpenSetupGuide: () => void;
  onExitGuestToAuth: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; shortLabel: string }> = [
  { id: 'collections', label: 'Collections', shortLabel: 'Collections' },
  { id: 'shared', label: 'Shared', shortLabel: 'Shared' },
  { id: 'insights', label: 'Stats', shortLabel: 'Stats' },
  { id: 'recap', label: 'Recap', shortLabel: 'Recap' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  userProfile,
  isGuest,
  onSignOut,
  onOpenGalleryShare,
  onOpenReminders,
  onOpenSetupGuide,
  onExitGuestToAuth,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const initials = (userProfile?.displayName || userProfile?.email || 'G')
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="sticky top-0 z-40 bg-[#13100E]/90 backdrop-blur-md border-b border-[#312A24]/90">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line brand mark */}
        <button
          type="button"
          onClick={() => onSelectTab('collections')}
          className="whitespace-nowrap shrink-0 flex items-center focus-visible:outline-[#CFA65B]"
          aria-label="Go to My Collections"
        >
          <BrandMark size="sm" layout="inline" />
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-8"
          aria-label="Primary workspace navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative h-16 px-0.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#F5EFE4]' : 'text-[#B5AA9B] hover:text-[#F5EFE4]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#CFA65B] transition-opacity duration-200 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action or account menu */}
        <div className="relative shrink-0" ref={menuRef}>
          {isGuest ? (
            <button
              type="button"
              onClick={onExitGuestToAuth}
              className="px-5 py-2 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 h-10 px-2.5 rounded-xl hover:bg-[#1B1714] border border-transparent hover:border-[#312A24] transition-colors whitespace-nowrap shrink-0"
              >
                {userProfile?.photoUrl ? (
                  <img
                    src={userProfile.photoUrl}
                    alt={userProfile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-lg object-cover border border-[#312A24] shrink-0"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-lg bg-[#1B1714] border border-[#CFA65B]/45 text-[#CFA65B] text-[11px] font-semibold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                )}
                <span className="hidden sm:inline text-sm text-[#F5EFE4] max-w-[140px] truncate">
                  {userProfile?.displayName || 'Account'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#B5AA9B] shrink-0" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 studio-card rounded-2xl py-2 animate-modal-in z-50"
                >
                  <div className="px-4 py-2.5 border-b border-[#312A24]">
                    <p className="text-sm font-medium text-[#F5EFE4] truncate">
                      {userProfile?.displayName}
                    </p>
                    <p className="text-xs text-[#B5AA9B] truncate">{userProfile?.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenGalleryShare();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-[#F5EFE4] hover:bg-[#231E1A] flex items-center gap-3 transition-colors"
                  >
                    <Share2 className="w-4 h-4 text-[#CFA65B] shrink-0" />
                    <span>Share Studio</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenReminders();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-[#F5EFE4] hover:bg-[#231E1A] flex items-center gap-3 transition-colors"
                  >
                    <Bell className="w-4 h-4 text-[#CFA65B] shrink-0" />
                    <span>Memory Reminders</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSetupGuide();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-[#F5EFE4] hover:bg-[#231E1A] flex items-center gap-3 transition-colors"
                  >
                    <Settings2 className="w-4 h-4 text-[#B5AA9B] shrink-0" />
                    <span>Storage &amp; Sign-In Help</span>
                  </button>
                  <div className="my-1 border-t border-[#312A24]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-red-300 hover:bg-[#231E1A] flex items-center gap-3 transition-colors"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        className="md:hidden flex items-center justify-around border-t border-[#312A24]/80 h-11 px-2"
        aria-label="Mobile workspace navigation"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative h-full px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active ? 'text-[#CFA65B]' : 'text-[#B5AA9B]'
              }`}
            >
              <span className="sm:hidden">{item.shortLabel}</span>
              <span className="hidden sm:inline">{item.label}</span>
              {active && (
                <span className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-[#CFA65B]" />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
