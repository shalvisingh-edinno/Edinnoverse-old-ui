'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getDomainDesignTokens } from '@/lib/domain-design-tokens';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';

interface DomainThemedButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  icon?: string;
  trailingIcon?: string;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  variant?: 'default' | 'light';
  /** When false, hides the trailing → chevron. Defaults to true. */
  showArrow?: boolean;
}

const SIZE_CLASS = {
  sm: 'domain-themed-btn--sm',
  md: 'domain-themed-btn--md',
  lg: 'domain-themed-btn--lg',
};

export function DomainThemedButton({
  children,
  icon,
  trailingIcon,
  size = 'md',
  fullWidth,
  variant = 'default',
  showArrow = true,
  className = '',
  ...props
}: DomainThemedButtonProps) {
  const { domainId } = useDomainTheme();
  const scene = getDomainSceneConfig(domainId);
  const tokens = getDomainDesignTokens(domainId);
  const lead = icon ?? (tokens.btnChrome === 'robot' ? '🤖' : scene.actionIcon);
  const trail =
    trailingIcon === '' ? null : (trailingIcon ?? scene.equipmentIcons[1]);

  const shapeClass =
    domainId === 'agritech'
      ? variant === 'light'
        ? 'domain-agri-btn-flower'
        : 'domain-agri-btn-leaf'
      : domainId === 'smart-infra'
        ? variant === 'light'
          ? 'domain-si-btn-breaker'
          : 'domain-si-btn-control'
        : domainId === 'health'
          ? variant === 'light'
            ? 'domain-health-btn-bandage'
            : 'domain-health-btn-aidkit'
          : '';

  return (
    <button
      type="button"
      className={`domain-themed-btn ${SIZE_CLASS[size]} ${variant === 'light' ? 'domain-themed-btn--light' : ''} ${shapeClass} ${fullWidth ? 'w-full' : 'w-fit'} ${className}`}
      {...props}
    >
      <span className="domain-btn-icon" aria-hidden>
        {lead}
      </span>
      <span className="flex-1 text-center">{children}</span>
      {trail ? (
        <span className="domain-btn-icon hidden text-base sm:flex" aria-hidden>
          {trail}
        </span>
      ) : null}
      {showArrow ? (
        <span className="text-base opacity-80" aria-hidden>
          →
        </span>
      ) : null}
    </button>
  );
}
