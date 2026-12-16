'use client';

import React from 'react';
import robotHero from '../../assets/login/Robot1.png';

export interface FullScreenLoaderProps {
  open: boolean;
  message?: string;
}

const SEGMENT_COUNT = 24;

export function FullScreenLoader({
  open,
  message = 'Edibot is getting things ready...',
}: FullScreenLoaderProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-white/92 backdrop-blur-sm dark:bg-slate-950/92">
      <div className="flex flex-col items-center px-6 text-center">
        <div className="loader-ring-wrap relative flex h-[11rem] w-[11rem] items-center justify-center sm:h-[12.5rem] sm:w-[12.5rem]">
          <div className="loader-ring absolute inset-0">
            {Array.from({ length: SEGMENT_COUNT }).map((_, index) => (
              <span
                key={index}
                className="loader-ring-segment"
                style={
                  {
                    '--segment-index': index,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          <img
            src={robotHero.src}
            alt="Edibot"
            className="relative z-10 w-20 select-none object-contain drop-shadow-xl sm:w-24"
          />
        </div>

        <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200 sm:text-base">
          {message}
        </p>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
            .loader-ring {
              animation: loader-ring-spin 1.8s linear infinite;
            }

            .loader-ring-segment {
              position: absolute;
              left: 50%;
              top: 50%;
              width: 9px;
              height: 20px;
              margin-left: -4.5px;
              margin-top: -10px;
              border-radius: 9999px;
              background: linear-gradient(180deg, rgba(37, 99, 235, 0.14), rgba(59, 130, 246, 0.9));
              transform:
                rotate(calc(var(--segment-index) * 15deg))
                translateY(-78px);
              opacity: calc(0.18 + (var(--segment-index) / 30));
              box-shadow: 0 0 12px rgba(59, 130, 246, 0.16);
            }

            @media (max-width: 640px) {
              .loader-ring-segment {
                width: 8px;
                height: 18px;
                margin-left: -4px;
                margin-top: -9px;
                transform:
                  rotate(calc(var(--segment-index) * 15deg))
                  translateY(-68px);
              }
            }

            @keyframes loader-ring-spin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `,
        }}
      />
    </div>
  );
}
