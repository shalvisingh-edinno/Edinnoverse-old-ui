/**
 * TopNav — header bar with user info, XP badge, notifications
 * Source: specs/uiux.md §3.2 Student Home Dashboard
 * TODO: Connect to real user session (Cognito) in W3
 */
'use client';

import * as React from 'react';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/badge';

export interface DomainMenuOption {
  id: string;
  label: string;
  icon: string;
}

interface TopNavProps {
  userName?: string;
  userAvatar?: string;
  xp?: number;
  notificationCount?: number;
  className?: string;
  onLogout?: () => void;
  onRetakeEdiQuest?: () => void;
  onEditProfile?: () => void;
  domains?: DomainMenuOption[];
  currentDomainId?: string;
  onDomainChange?: (domainId: string) => void;
}

export function TopNav({
  userName = 'Explorer',
  userAvatar,
  xp = 0,
  notificationCount = 0,
  className,
  onLogout,
  onRetakeEdiQuest,
  onEditProfile,
  domains,
  currentDomainId,
  onDomainChange,
}: TopNavProps) {
  const [showMenu, setShowMenu] = React.useState(false);
  const [showDomainMenu, setShowDomainMenu] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const hasProfileMenu = Boolean(onLogout || onRetakeEdiQuest || onEditProfile || (domains && onDomainChange));

  React.useEffect(() => {
    if (!showMenu) {
      setShowDomainMenu(false);
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
        setShowDomainMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  const closeMenu = () => {
    setShowMenu(false);
    setShowDomainMenu(false);
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-[var(--z-modal)] flex items-center justify-between',
        'h-16 px-[var(--spacing-lg)] bg-[var(--color-surface)]',
        'border-b border-[var(--color-border)]',
        className
      )}
    >
      <div className="flex items-center gap-[var(--spacing-sm)]">
        <span className="text-[length:var(--font-size-body)] font-semibold text-[var(--color-text-heading)]">
          👋 Hey, {userName}
        </span>
      </div>

      <div className="flex items-center gap-[var(--spacing-md)]">
        <Badge variant="xp" aria-label={`${xp} XP`}>
          ⭐ {xp.toLocaleString()} XP
        </Badge>

        <button
          type="button"
          className="relative p-2 rounded-full hover:bg-[var(--color-surface-muted)] transition-colors"
          aria-label={`${notificationCount} notifications`}
        >
          <span className="text-xl">🔔</span>
          {notificationCount > 0 && (
            <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-[var(--color-error)] text-white text-[10px] font-bold flex items-center justify-center">
              {notificationCount > 9 ? '9+' : notificationCount}
            </span>
          )}
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => hasProfileMenu && setShowMenu((open) => !open)}
            className="flex items-center justify-center h-9 w-9 rounded-full bg-[var(--color-brand-blue)] text-white font-bold text-sm"
            aria-label="User profile"
            aria-expanded={showMenu}
          >
            {userAvatar ? (
              <img src={userAvatar} alt={userName} className="h-9 w-9 rounded-full object-cover" />
            ) : (
              userName.charAt(0).toUpperCase()
            )}
          </button>

          {showMenu && hasProfileMenu && (
            <div
              className="absolute right-0 mt-2 w-72 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-xl"
              role="menu"
            >
              <div className="px-3 py-2 border-b border-[var(--color-border)] mb-1">
                <p className="text-sm font-semibold text-[var(--color-text-heading)]">{userName}</p>
              </div>

              {onEditProfile ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeMenu();
                    onEditProfile();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)] transition-colors"
                >
                  <span>⚙️</span>
                  <span>Edit Profile</span>
                </button>
              ) : null}

              {onRetakeEdiQuest ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeMenu();
                    onRetakeEdiQuest();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)] transition-colors"
                >
                  <span>🧭</span>
                  <span>Retake Edi-Quest</span>
                </button>
              ) : null}

              {domains && onDomainChange ? (
                <div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setShowDomainMenu((open) => !open)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)] transition-colors"
                  >
                    <span>🌐</span>
                    <span className="flex-1 text-left">Change your domain</span>
                    <span className={`text-xs transition-transform ${showDomainMenu ? 'rotate-180' : ''}`}>▼</span>
                  </button>
                  {showDomainMenu && (
                    <div className="mt-1 max-h-48 space-y-0.5 overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-1">
                      {domains.map((domain) => {
                        const isActive = domain.id === currentDomainId;
                        return (
                          <button
                            key={domain.id}
                            type="button"
                            onClick={() => {
                              onDomainChange(domain.id);
                              closeMenu();
                            }}
                            className={cn(
                              'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors',
                              isActive
                                ? 'bg-[var(--color-brand-blue)]/15 font-semibold text-[var(--color-brand-blue)]'
                                : 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface)]'
                            )}
                          >
                            <span>{domain.icon}</span>
                            <span className="flex-1">{domain.label}</span>
                            {isActive ? <span>✓</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}

              {onLogout ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeMenu();
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--color-error)] hover:bg-[var(--color-error)]/10 transition-colors mt-1"
                >
                  <span>🚪</span>
                  <span>Logout</span>
                </button>
              ) : null}
            </div>
          )}
        </div>

        {onLogout && !hasProfileMenu ? (
          <button
            type="button"
            onClick={onLogout}
            className="text-[length:var(--font-size-caption)] font-semibold text-[var(--color-error)] hover:opacity-80 transition-opacity"
          >
            Logout
          </button>
        ) : null}
      </div>
    </header>
  );
}
