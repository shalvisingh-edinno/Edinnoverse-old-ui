'use client';



import { useDomainTheme } from '@/context/DomainThemeContext';

import { getDomainSceneConfig, type SceneVariant } from '@/lib/domain-scene-config';

import { DomainScene } from './scenes/DomainScenes';

import { DomainStarfield } from './DomainStarfield';

import { DomainAmbientGlow } from './DomainAmbientGlow';



interface DomainSceneBackgroundProps {

  variant?: SceneVariant;

  /** Compact scene for cards/hero panels */

  compact?: boolean;

}



export function DomainSceneBackground({ variant = 'hub', compact = false }: DomainSceneBackgroundProps) {

  const { domainId, theme } = useDomainTheme();

  const sceneConfig = getDomainSceneConfig(domainId);

  const isLight = sceneConfig.sceneTone === 'light';



  const sceneHeight = compact

    ? isLight

      ? 'h-[62%] opacity-85'

      : 'h-[55%] opacity-50'

    : isLight

      ? 'h-[min(68vh,560px)] min-h-[320px] opacity-100'

      : 'h-[min(52vh,480px)] min-h-[240px] opacity-90';



  return (

    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>

      {!compact && !isLight && (

        <div className="absolute inset-0" style={{ background: 'var(--page-bg-gradient)' }} />

      )}



      {/* Full-bleed farm/sky for light domains — scene IS the page bg */}

      {isLight && !compact ? (

        <div
          className={`absolute inset-0 domain-scene-enter ${
            domainId === 'agritech' ? 'domain-agri-scene-full' : domainId === 'health' ? 'domain-health-scene-full' : ''
          }`}
        >

          <DomainScene domainId={domainId} variant={variant} />

        </div>

      ) : (

        <div className={`absolute bottom-0 left-0 right-0 domain-scene-enter ${sceneHeight}`}>

          <DomainScene domainId={domainId} variant={variant} />

        </div>

      )}



      {sceneConfig.showStarfield ? <DomainStarfield theme={theme} /> : null}



      {!isLight && <DomainAmbientGlow />}



      {/* Overlay: light domains = soft cream wash for UI legibility; dark = heavy vignette */}

      {isLight ? (

        <>

          {domainId === 'health' ? (
            <>
              <div className="absolute inset-0 bg-gradient-to-b from-[#f0fdfa]/82 via-[#f0fdfa]/35 to-transparent" />
              {compact && (
                <div className="absolute inset-0 bg-gradient-to-t from-[#f0fdfa]/55 via-transparent to-transparent" />
              )}
            </>
          ) : (
            <>
              <div className="absolute inset-0 bg-gradient-to-b from-[#fffdf5]/75 via-[#fffdf5]/25 to-transparent" />
              {compact && (
                <div className="absolute inset-0 bg-gradient-to-t from-[#fffdf5]/60 via-transparent to-transparent" />
              )}
            </>
          )}

        </>

      ) : (

        <>

          <div

            className={`absolute inset-0 ${

              compact

                ? 'bg-gradient-to-t from-black/50 via-black/20 to-transparent'

                : 'bg-gradient-to-b from-black/70 via-black/35 to-black/10'

            }`}

          />

          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.35)_100%)]" />

        </>

      )}



      {/* Floating leaves / farm icons for agritech */}

      {!compact &&

        sceneConfig.equipmentIcons.slice(0, isLight ? 6 : 4).map((icon, index) => (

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

