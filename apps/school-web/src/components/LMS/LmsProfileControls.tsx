'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LEARNING_DOMAINS, type DomainId } from '@edinnoverse/config';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { useLmsUser } from '@/context/LmsUserContext';
import { performLogout } from '@/lib/auth';
import { markDomainManuallySelected } from '@/lib/domain-storage';
import { DOMAIN_DISPLAY_NAME } from '@/lib/domain-dashboard-copy';
import { lmsRoutes } from '@/lib/lms-routes';
import {
  User,
  Settings,
  LogOut,
  Compass,
  Globe,
  ChevronDown,
  CheckCircle as Check,
} from '../icons';

export function LmsProfileControls() {
  const router = useRouter();
  const { userProfile } = useLmsUser();
  const { domainId, theme: domainTheme, setDomainId } = useDomainTheme();

  const [showProfile, setShowProfile] = useState(false);
  const [showDomainMenu, setShowDomainMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const profileName = userProfile?.name || 'Student';
  const profileEmail = userProfile?.email || 'No email';

  useEffect(() => {
    if (!showProfile) {
      setShowDomainMenu(false);
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfile(false);
        setShowDomainMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showProfile]);

  const handleRetakeEdiQuest = () => {
    setShowProfile(false);
    setShowDomainMenu(false);
    // Clear cached result so the new attempt's result is fetched fresh.
    if (typeof window !== 'undefined') {
      localStorage.removeItem('edi_quest_result');
    }
    router.push('/edi-quest/intro?retake=1');
  };

  const handleDomainChange = (id: DomainId) => {
    markDomainManuallySelected();
    setDomainId(id);
    setShowProfile(false);
    setShowDomainMenu(false);
  };

  return (
    <div className="relative shrink-0" ref={profileMenuRef}>
      <button
        type="button"
        onClick={() => setShowProfile(!showProfile)}
        className={`flex max-w-[10rem] items-center gap-2 rounded-full border px-2 py-1.5 transition-colors sm:max-w-none sm:px-3 sm:py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft} hover:bg-white/10`}
      >
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ${domainTheme.accentSoft}`}>
          {userProfile?.avatar_url ? (
            <img src={userProfile.avatar_url} alt={profileName} className="h-full w-full object-cover" />
          ) : (
            <User className="h-4 w-4" style={{ color: 'var(--color-accent)' }} />
          )}
        </div>
        <span className={`hidden truncate text-sm font-semibold sm:inline ${domainTheme.headerText}`}>{profileName}</span>
      </button>
      {showProfile && (
        <div className="absolute right-0 z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-slate-950/95 p-5 shadow-2xl backdrop-blur-xl animate-fadeIn">
          <div className="mb-4 flex items-start gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-orange-400 to-pink-400">
              {userProfile?.avatar_url ? (
                <img src={userProfile.avatar_url} alt={profileName} className="h-full w-full object-cover" />
              ) : (
                <User className="h-7 w-7 text-white" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-bold text-white">{profileName}</h3>
              <p className="truncate text-xs text-white/50">{profileEmail}</p>
            </div>
          </div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setShowProfile(false);
                router.push(lmsRoutes.mySpace());
              }}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-white/85 transition-colors hover:bg-white/10"
            >
              <Settings className="h-5 w-5 shrink-0" />
              <span>Profile &amp; Analytics</span>
            </button>
            <button
              type="button"
              onClick={handleRetakeEdiQuest}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-white/85 transition-colors hover:bg-white/10"
            >
              <Compass className="h-5 w-5 shrink-0" />
              <span>Retake Edi-Quest</span>
            </button>
            <div>
              <button
                type="button"
                onClick={() => setShowDomainMenu((open) => !open)}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-white/85 transition-colors hover:bg-white/10"
              >
                <Globe className="h-5 w-5 shrink-0" />
                <span className="flex-1 text-left">Change your domain</span>
                <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${showDomainMenu ? 'rotate-180' : ''}`} />
              </button>
              {showDomainMenu && (
                <div className="mt-1 max-h-52 space-y-0.5 overflow-y-auto rounded-xl border border-white/10 bg-black/30 p-1.5">
                  {LEARNING_DOMAINS.map((domain) => {
                    const isActive = domain.id === domainId;
                    return (
                      <button
                        key={domain.id}
                        type="button"
                        onClick={() => handleDomainChange(domain.id)}
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                          isActive
                            ? 'bg-white/15 text-white'
                            : 'text-white/75 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span className="text-base">{domain.icon}</span>
                        <span className="flex-1 font-medium">{DOMAIN_DISPLAY_NAME[domain.id]}</span>
                        {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-green-400" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => void performLogout()}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-red-400 transition-colors hover:bg-red-500/10"
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
