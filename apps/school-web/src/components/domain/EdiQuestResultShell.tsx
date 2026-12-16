'use client';

import type { DomainId } from '@edinnoverse/config';
import type { ReactNode } from 'react';
import { DiyLabThemeProvider } from '@/context/DiyLabThemeContext';
import { getDomainDesignTokens, tokensToCssProperties } from '@/lib/domain-design-tokens';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';
import { getDomainTheme } from '@/lib/domain-themes';
import { DomainAmbientGlow } from './DomainAmbientGlow';
import { DomainStarfield } from './DomainStarfield';
import { DomainScene } from './scenes/DomainScenes';
import cloudsIcon from '@/assets/icons/Clouds.png';
import cloud2Icon from '@/assets/icons/Cloud2.png';

interface EdiQuestResultShellProps {
  domainId: DomainId;
  children: ReactNode;
}

function EdiQuestResultScene({ domainId }: { domainId: DomainId }) {
  const theme = getDomainTheme(domainId);
  const sceneConfig = getDomainSceneConfig(domainId);
  const isLight = sceneConfig.sceneTone === 'light';

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {!isLight && (
        <div className="absolute inset-0" style={{ background: 'var(--page-bg-gradient)' }} />
      )}

      {/* Ambient orbs — intro-style breathe */}
      <div
        className="absolute -right-24 top-16 h-80 w-80 rounded-full blur-3xl animate-ediquest-breathe"
        style={{ background: theme.borderGradient, opacity: 0.35 }}
      />
      <div
        className="absolute -left-20 bottom-24 h-64 w-64 rounded-full blur-3xl animate-ediquest-breathe-slow"
        style={{ background: theme.borderGradient, opacity: 0.25 }}
      />

      {isLight && (
        <>
          <img
            src={cloudsIcon.src}
            alt=""
            className="absolute left-8 top-24 w-36 object-contain drop-shadow-xl animate-ediquest-drift opacity-80"
          />
          <img
            src={cloud2Icon.src}
            alt=""
            className="absolute right-10 top-28 w-32 object-contain drop-shadow-xl animate-ediquest-drift-slow opacity-75"
          />
          <img
            src={cloudsIcon.src}
            alt=""
            className="absolute right-[28%] bottom-20 hidden w-28 object-contain opacity-70 drop-shadow-xl animate-ediquest-drift md:block"
          />
        </>
      )}

      {isLight ? (
        <div
          className={`absolute inset-0 domain-scene-enter ${
            domainId === 'agritech'
              ? 'domain-agri-scene-full'
              : domainId === 'health'
                ? 'domain-health-scene-full'
                : ''
          }`}
        >
          <DomainScene domainId={domainId} variant="hub" />
        </div>
      ) : (
        <div className="absolute bottom-0 left-0 right-0 h-[min(52vh,480px)] min-h-[240px] opacity-90 domain-scene-enter">
          <DomainScene domainId={domainId} variant="hub" />
        </div>
      )}

      {sceneConfig.showStarfield ? <DomainStarfield theme={theme} /> : null}
      {!isLight && <DomainAmbientGlow />}

      {isLight ? (
        domainId === 'health' ? (
          <div className="absolute inset-0 bg-gradient-to-b from-[#f0fdfa]/82 via-[#f0fdfa]/35 to-transparent" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-[#fffdf5]/75 via-[#fffdf5]/25 to-transparent" />
        )
      ) : (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/35 to-black/10" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.35)_100%)]" />
        </>
      )}

      {sceneConfig.equipmentIcons.slice(0, isLight ? 6 : 4).map((icon, index) => (
        <span
          key={`${icon}-${index}`}
          className={`domain-scene-equipment absolute ${isLight ? 'text-3xl opacity-40 md:text-4xl' : 'text-2xl opacity-25 md:text-3xl'}`}
          style={{
            top: `${8 + index * 14}%`,
            left: `${5 + index * 16}%`,
            animationDelay: `${index * 0.8}s`,
          }}
        >
          {icon}
        </span>
      ))}
    </div>
  );
}

/** Result page theme scope — uses quiz career domain without changing stored LMS domain. */
export function EdiQuestResultShell({ domainId, children }: EdiQuestResultShellProps) {
  const tokens = getDomainDesignTokens(domainId);
  const scene = getDomainSceneConfig(domainId);

  return (
    <DiyLabThemeProvider domainId={domainId}>
      <div
        data-domain={domainId}
        data-scene-tone={scene.sceneTone}
        data-icon-style={tokens.iconStyle}
        className="domain-token-root relative isolate min-h-screen overflow-hidden"
        style={tokensToCssProperties(tokens)}
      >
        <EdiQuestResultScene domainId={domainId} />
        <div className="relative z-10 min-h-screen">{children}</div>
      </div>
    </DiyLabThemeProvider>
  );
}
