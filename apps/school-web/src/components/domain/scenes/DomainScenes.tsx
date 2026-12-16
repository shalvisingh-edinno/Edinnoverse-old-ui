'use client';

import type { ReactNode } from 'react';
import type { DomainId } from '@edinnoverse/config';
import type { SceneVariant } from '@/lib/domain-scene-config';

interface SceneProps {
  variant?: SceneVariant;
  className?: string;
}

function SceneWrapper({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 500"
      preserveAspectRatio="xMidYMax slice"
      className={`h-full w-full ${className}`}
      aria-hidden
    >
      {children}
    </svg>
  );
}

/** Tree helper for agritech village */
function AgriTree({ x, y, scale = 1, variant = 'round' }: { x: number; y: number; scale?: number; variant?: 'round' | 'palm' }) {
  if (variant === 'palm') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`}>
        <rect x="18" y="35" width="10" height="45" fill="#8b6914" />
        <ellipse cx="23" cy="25" rx="8" ry="20" fill="#5d8a3e" transform="rotate(-30 23 25)" />
        <ellipse cx="23" cy="22" rx="8" ry="22" fill="#6bbf44" transform="rotate(25 23 22)" />
        <ellipse cx="23" cy="20" rx="7" ry="18" fill="#4a9e4a" transform="rotate(-70 23 20)" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} className="domain-scene-crop-sway">
      <rect x="20" y="40" width="12" height="35" fill="#6b4423" />
      <circle cx="26" cy="30" r="28" fill="#2d7a2d" />
      <circle cx="18" cy="22" r="18" fill="#3d9e3d" opacity="0.85" />
      <circle cx="34" cy="26" r="16" fill="#4caf50" opacity="0.8" />
    </g>
  );
}

/** Village hut with thatched roof */
function VillageHut({ x, y, w = 70 }: { x: number; y: number; w?: number }) {
  const h = w * 0.65;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="5" y={h * 0.45} width={w - 10} height={h * 0.55} fill="#d4a574" stroke="#a67c52" strokeWidth="1" />
      <polygon points={`${w / 2},0 ${w + 5},${h * 0.5} -5,${h * 0.5}`} fill="#c4a035" stroke="#8b6914" strokeWidth="1" />
      <rect x={w * 0.35} y={h * 0.6} width={w * 0.3} height={h * 0.4} fill="#5c3d1e" rx="2" />
      <rect x={w * 0.12} y={h * 0.55} width={w * 0.18} height={w * 0.18} fill="#87ceeb" opacity="0.7" rx="1" />
    </g>
  );
}

/** AgriTech — sunny village, farms, trees, crops, pond */
function AgritechScene({ variant = 'hub' }: SceneProps) {
  const isDetail = variant === 'detail' || variant === 'mission';
  return (
    <SceneWrapper>
      <defs>
        <linearGradient id="ag-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5eb3e8" />
          <stop offset="35%" stopColor="#9dd4f0" />
          <stop offset="70%" stopColor="#c8e8b0" />
          <stop offset="100%" stopColor="#e8f5c8" />
        </linearGradient>
        <linearGradient id="ag-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6aaf6a" />
          <stop offset="100%" stopColor="#4a8f4a" />
        </linearGradient>
        <linearGradient id="ag-hill-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7ec87e" />
          <stop offset="100%" stopColor="#5cb85c" />
        </linearGradient>
        <linearGradient id="ag-wheat" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#c4a035" />
          <stop offset="100%" stopColor="#e8d44d" />
        </linearGradient>
        <linearGradient id="ag-paddy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7ec8a0" />
          <stop offset="100%" stopColor="#4a9e78" />
        </linearGradient>
        <linearGradient id="ag-pond" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#87ceeb" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#5ba3c8" />
        </linearGradient>
      </defs>

      <rect width="1440" height="500" fill="url(#ag-sky)" />

      {/* Sun rays */}
      <circle cx="1220" cy="75" r="50" fill="#ffe566" />
      <circle cx="1220" cy="75" r="70" fill="#ffe566" opacity="0.35" />
      <circle cx="1220" cy="75" r="95" fill="#fff5a0" opacity="0.2" />

      {/* Clouds */}
      <g className="domain-scene-cloud" opacity="0.95">
        <ellipse cx="180" cy="70" rx="75" ry="30" fill="white" />
        <ellipse cx="250" cy="58" rx="60" ry="26" fill="white" />
        <ellipse cx="130" cy="82" rx="50" ry="22" fill="white" />
      </g>
      <g className="domain-scene-cloud-slow" opacity="0.9">
        <ellipse cx="520" cy="55" rx="90" ry="32" fill="white" />
        <ellipse cx="600" cy="48" rx="65" ry="28" fill="white" />
      </g>
      <g className="domain-scene-cloud" opacity="0.85" style={{ animationDelay: '4s' }}>
        <ellipse cx="950" cy="65" rx="70" ry="26" fill="white" />
        <ellipse cx="1010" cy="58" rx="55" ry="22" fill="white" />
      </g>

      {/* Birds */}
      {[
        { x: 400, y: 100 },
        { x: 430, y: 95 },
        { x: 780, y: 80 },
        { x: 810, y: 85 },
      ].map((b, i) => (
        <path
          key={i}
          d={`M${b.x},${b.y} q8,-6 16,0 q-8,6 -16,0`}
          fill="none"
          stroke="#4a6741"
          strokeWidth="2"
          className="domain-scene-cloud"
          style={{ animationDelay: `${i * 0.5}s` }}
        />
      ))}

      {/* Forest line on distant hills */}
      <path d="M0,250 Q200,200 400,230 Q600,195 800,225 Q1000,190 1200,220 Q1320,205 1440,215 L1440,500 L0,500 Z" fill="url(#ag-hill-far)" />
      <AgriTree x={80} y={175} scale={0.9} />
      <AgriTree x={200} y={168} scale={1.1} />
      <AgriTree x={350} y={180} scale={0.85} />
      <AgriTree x={1100} y={170} scale={1} />
      <AgriTree x={1250} y={178} scale={0.95} />
      <AgriTree x={1350} y={172} scale={0.8} />

      {/* Rolling green meadows */}
      <path d="M0,300 Q360,260 720,285 T1440,270 L1440,500 L0,500 Z" fill="url(#ag-hill-near)" />

      {/* Village cluster (hub) */}
      {!isDetail && (
        <g transform="translate(480, 195)">
          <VillageHut x={0} y={0} w={65} />
          <VillageHut x={85} y={15} w={55} />
          <VillageHut x={155} y={5} w={70} />
          <VillageHut x={240} y={20} w={50} />
          {/* Village path */}
          <path d="M-30,120 Q120,100 280,115 T400,105" fill="none" stroke="#c4a574" strokeWidth="14" opacity="0.5" strokeLinecap="round" />
          <path d="M-30,120 Q120,100 280,115 T400,105" fill="none" stroke="#d4b896" strokeWidth="8" opacity="0.6" strokeLinecap="round" />
        </g>
      )}

      {/* Pond + well */}
      <ellipse cx="320" cy="395" rx="75" ry="28" fill="url(#ag-pond)" opacity="0.85" />
      <ellipse cx="320" cy="390" rx="60" ry="18" fill="#a8dce8" opacity="0.5" />
      {!isDetail && (
        <g transform="translate(300, 340)">
          <rect x="15" y="25" width="30" height="35" fill="#8b7355" />
          <path d="M0,25 L30,0 L60,25 Z" fill="#6b5344" />
          <circle cx="30" cy="5" r="4" fill="#555" />
        </g>
      )}

      {/* Rice paddy strips */}
      {[0, 1, 2, 3].map((row) => (
        <g key={`paddy-${row}`}>
          <rect x={50 + row * 95} y={355} width="80" height="45" fill="url(#ag-paddy)" opacity="0.75" rx="4" />
          <line x1={50 + row * 95} y1="365" x2={130 + row * 95} y2="365" stroke="#fff" strokeWidth="1" opacity="0.2" />
        </g>
      ))}

      {/* Golden wheat field */}
      <rect x="550" y="330" width="400" height="90" fill="url(#ag-wheat)" opacity="0.9" rx="2" />
      {Array.from({ length: 40 }).map((_, i) => (
        <line
          key={`wheat-${i}`}
          x1={560 + i * 10}
          y1={420}
          x2={560 + i * 10}
          y2={335 + (i % 3) * 5}
          stroke="#b8860b"
          strokeWidth="2"
          className="domain-scene-crop-sway"
          style={{ animationDelay: `${i * 0.08}s` }}
        />
      ))}

      {/* Sunflower patch */}
      {[
        { x: 1000, y: 360 },
        { x: 1040, y: 375 },
        { x: 1080, y: 355 },
        { x: 1120, y: 370 },
        { x: 1060, y: 390 },
      ].map((f, i) => (
        <g key={`sun-${i}`} transform={`translate(${f.x}, ${f.y})`} className="domain-scene-crop-sway" style={{ animationDelay: `${i * 0.2}s` }}>
          <line x1="0" y1="0" x2="0" y2="35" stroke="#5d8a3e" strokeWidth="3" />
          <circle cx="0" cy="0" r="12" fill="#f4d03f" />
          <circle cx="0" cy="0" r="6" fill="#8b6914" />
        </g>
      ))}

      {/* Crop rows — lush green */}
      {Array.from({ length: 14 }).map((_, i) => (
        <g key={`crop-${i}`} transform={`translate(${i * 95 + 620}, 0)`}>
          {Array.from({ length: 9 }).map((__, j) => (
            <ellipse
              key={j}
              cx="35"
              cy={380 + j * 14}
              rx="20"
              ry="9"
              fill={j % 2 === 0 ? '#4caf50' : '#66bb6a'}
              className="domain-scene-crop-sway"
              style={{ animationDelay: `${(i + j) * 0.12}s` }}
            />
          ))}
        </g>
      ))}

      {/* Barn & silo farm */}
      <g transform="translate(100, 255)">
        <rect x="0" y="45" width="130" height="95" fill="#a04040" stroke="#6b2a2a" strokeWidth="2" />
        <polygon points="65,0 145,55 -15,55" fill="#8b3030" stroke="#5c2020" strokeWidth="1" />
        <rect x="50" y="80" width="35" height="60" fill="#4a1a1a" rx="2" />
        <rect x="12" y="65" width="28" height="28" fill="#fff8dc" opacity="0.85" rx="2" />
        <rect x="88" y="65" width="28" height="28" fill="#fff8dc" opacity="0.85" rx="2" />
        <text x="65" y="40" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold" opacity="0.9">
          FARM
        </text>
      </g>
      <g transform="translate(250, 225)">
        <rect x="0" y="35" width="45" height="125" fill="#b0b0b0" rx="4" stroke="#888" strokeWidth="1" />
        <ellipse cx="22" cy="35" rx="26" ry="14" fill="#999" />
        <rect x="8" y="0" width="30" height="40" fill="#ccc" rx="3" />
      </g>

      {/* Windmill */}
      <g transform="translate(1310, 185)" className="domain-scene-windmill">
        <rect x="20" y="65" width="16" height="110" fill="#a08060" />
        <circle cx="28" cy="58" r="10" fill="#6b5344" />
        <g className="domain-scene-windmill-blades">
          <line x1="28" y1="58" x2="28" y2="8" stroke="#f5f5f5" strokeWidth="5" />
          <line x1="28" y1="58" x2="72" y2="82" stroke="#f5f5f5" strokeWidth="5" />
          <line x1="28" y1="58" x2="-16" y2="82" stroke="#f5f5f5" strokeWidth="5" />
        </g>
      </g>

      {/* Trees around farm */}
      <AgriTree x={30} y={300} scale={1.15} />
      <AgriTree x={380} y={290} scale={1} />
      <AgriTree x={1180} y={295} scale={1.1} />
      <AgriTree x={1280} y={305} scale={0.9} variant="palm" />
      <AgriTree x={1380} y={300} scale={1} variant="palm" />

      {/* Cows grazing */}
      {!isDetail && (
        <>
          <g transform="translate(720, 365)" className="domain-scene-tractor">
            <ellipse cx="35" cy="38" rx="32" ry="18" fill="#fff" stroke="#ccc" strokeWidth="1" />
            <ellipse cx="55" cy="32" rx="14" ry="12" fill="#fff" stroke="#ccc" strokeWidth="1" />
            <rect x="48" y="22" width="4" height="12" fill="#8b6914" />
            <rect x="58" y="22" width="4" height="12" fill="#8b6914" />
            <circle cx="62" cy="26" r="3" fill="#333" />
          </g>
          <g transform="translate(800, 378)" className="domain-scene-tractor" style={{ animationDelay: '1s' }}>
            <ellipse cx="30" cy="32" rx="28" ry="16" fill="#f5f5dc" stroke="#ccc" strokeWidth="1" />
            <ellipse cx="48" cy="28" rx="12" ry="10" fill="#f5f5dc" />
            <circle cx="52" cy="24" r="2.5" fill="#333" />
          </g>
        </>
      )}

      {/* Tractor on field */}
      <g transform={`translate(${isDetail ? 150 : 920}, ${isDetail ? 355 : 368})`} className="domain-scene-tractor">
        <rect x="0" y="18" width="75" height="32" rx="6" fill="#d35400" />
        <rect x="58" y="2" width="38" height="38" rx="5" fill="#a04000" />
        <circle cx="22" cy="52" r="15" fill="#333" />
        <circle cx="22" cy="52" r="8" fill="#666" />
        <circle cx="78" cy="52" r="19" fill="#333" />
        <circle cx="78" cy="52" r="11" fill="#666" />
        <rect x="63" y="8" width="22" height="18" fill="#87ceeb" opacity="0.8" rx="2" />
      </g>

      {/* Farmer working (detail) */}
      {isDetail && (
        <g transform="translate(880, 285)">
          <ellipse cx="42" cy="135" rx="38" ry="9" fill="rgba(0,0,0,0.12)" />
          <rect x="30" y="72" width="26" height="58" fill="#3d6b9e" rx="4" />
          <circle cx="43" cy="56" r="20" fill="#deb887" />
          <rect x="34" y="42" width="18" height="10" fill="#5c3d1e" rx="2" />
          <line x1="56" y1="88" x2="88" y2="38" stroke="#8b6914" strokeWidth="5" strokeLinecap="round" />
          <line x1="88" y1="38" x2="94" y2="15" stroke="#6b8e23" strokeWidth="4" />
          <g transform="translate(-70, 105)">
            <polygon points="0,22 55,22 45,0" fill="#8b6914" />
            <circle cx="48" cy="24" r="11" fill="#444" />
          </g>
        </g>
      )}

      {/* Greenhouse & vegetable beds (detail) */}
      {isDetail && (
        <>
          <g transform="translate(480, 300)" opacity="0.9">
            <polygon points="0,90 90,15 180,90" fill="rgba(200,240,200,0.3)" stroke="#4caf50" strokeWidth="3" />
            <line x1="0" y1="90" x2="180" y2="90" stroke="#4caf50" strokeWidth="3" />
            {Array.from({ length: 6 }).map((_, i) => (
              <line key={i} x1={i * 36} y1="90" x2={18 + i * 36} y2="15" stroke="#66bb6a" strokeWidth="2" opacity="0.7" />
            ))}
          </g>
          <g transform="translate(600, 385)">
            {Array.from({ length: 4 }).map((_, i) => (
              <rect key={i} x={i * 42} y="0" width="36" height="22" fill="#5d4037" rx="3" stroke="#8b6914" strokeWidth="1" />
            ))}
            {[10, 52, 94, 136].map((vx, i) => (
              <circle key={i} cx={vx} cy="-8" r="8" fill={['#e74c3c', '#27ae60', '#f39c12', '#9b59b6'][i]} />
            ))}
          </g>
        </>
      )}

      {/* Wooden fence along foreground */}
      <g transform="translate(0, 430)" opacity="0.75">
        {Array.from({ length: 32 }).map((_, i) => (
          <g key={i} transform={`translate(${i * 46}, 0)`}>
            <rect x="0" y="0" width="5" height="42" fill="#a08060" rx="1" />
            <rect x="18" y="0" width="5" height="42" fill="#a08060" rx="1" />
            <rect x="-4" y="10" width="32" height="4" fill="#8b6914" rx="1" />
            <rect x="-4" y="26" width="32" height="4" fill="#8b6914" rx="1" />
          </g>
        ))}
      </g>
    </SceneWrapper>
  );
}

/** Smart Infra — automation plant, robotics, SCADA, construction */
function SmartInfraScene({ variant = 'hub' }: SceneProps) {
  const isDetail = variant === 'detail' || variant === 'mission';
  return (
    <SceneWrapper>
      <defs>
        <linearGradient id="si-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a5568" />
          <stop offset="50%" stopColor="#2d3748" />
          <stop offset="100%" stopColor="#1a202c" />
        </linearGradient>
        <linearGradient id="si-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <pattern id="si-blueprint" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 20h40M20 0v40" stroke="#f97316" strokeWidth="0.5" opacity="0.2" />
        </pattern>
      </defs>

      <rect width="1440" height="500" fill="url(#si-sky)" />
      <rect width="1440" height="500" fill="url(#si-blueprint)" opacity="0.35" />

      {/* Factory ceiling lights */}
      {Array.from({ length: 8 }).map((_, i) => (
        <g key={`light-${i}`} transform={`translate(${120 + i * 170}, 30)`}>
          <line x1="0" y1="0" x2="0" y2="40" stroke="#64748b" strokeWidth="3" />
          <rect x="-25" y="40" width="50" height="8" fill="#94a3b8" rx="2" />
          <ellipse cx="0" cy="55" rx="40" ry="12" fill="#facc15" opacity="0.15" className="domain-scene-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
        </g>
      ))}

      {/* Smart building shell */}
      <g transform="translate(80, 120)">
        <rect x="0" y="0" width="280" height="280" fill="#334155" stroke="#64748b" strokeWidth="3" />
        <rect x="15" y="15" width="250" height="250" fill="#1e293b" stroke="#f97316" strokeWidth="1" strokeDasharray="6 4" />
        {Array.from({ length: 4 }).map((_, row) =>
          Array.from({ length: 3 }).map((__, col) => (
            <g key={`${row}-${col}`}>
              <rect x={30 + col * 75} y={30 + row * 58} width="60" height="45" fill="#0f172a" stroke="#475569" strokeWidth="1" />
              <circle cx={45 + col * 75} cy={45 + row * 58} r="4" fill="#4ade80" className="domain-scene-pulse" style={{ animationDelay: `${(row + col) * 0.4}s` }} />
              <rect x={55 + col * 75} y={40 + row * 58} width="25" height="4" fill="#f97316" opacity="0.7" rx="1" />
            </g>
          )),
        )}
        <text x="140" y="-8" textAnchor="middle" fill="#facc15" fontSize="11" fontWeight="bold" fontFamily="monospace">
          SMART BUILDING
        </text>
      </g>

      {/* Construction crane */}
      <g transform="translate(420, 80)" className="domain-scene-crane">
        <rect x="0" y="0" width="10" height="320" fill="#f97316" />
        <rect x="-100" y="0" width="220" height="10" fill="#f97316" />
        <line x1="110" y1="10" x2="110" y2="90" stroke="#ea580c" strokeWidth="4" />
        <rect x="102" y="85" width="16" height="24" fill="#475569" stroke="#facc15" strokeWidth="1" />
      </g>

      {/* Robotic arm */}
      <g transform="translate(750, 200)" className="domain-scene-crane">
        <rect x="0" y="120" width="50" height="80" fill="#475569" rx="4" />
        <circle cx="25" cy="115" r="18" fill="#64748b" stroke="#f97316" strokeWidth="2" />
        <rect x="20" y="40" width="10" height="80" fill="#94a3b8" transform="rotate(-25 25 120)" />
        <rect x="35" y="10" width="8" height="70" fill="#cbd5e1" transform="rotate(35 40 80)" />
        <circle cx="55" cy="25" r="8" fill="#f97316" className="domain-scene-pulse" />
        <text x="25" y="215" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
          ROBOT ARM
        </text>
      </g>

      {/* Conveyor belt */}
      <g transform="translate(900, 340)">
        <rect x="0" y="30" width="380" height="24" fill="#1e293b" stroke="#64748b" strokeWidth="2" rx="4" />
        {Array.from({ length: 19 }).map((_, i) => (
          <rect key={i} x={10 + i * 19} y="34" width="12" height="16" fill="#475569" rx="2" className="domain-scene-matrix" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
        <rect x="60" y="8" width="40" height="28" fill="#f97316" rx="3" opacity="0.9" className="domain-scene-tractor" />
        <rect x="180" y="5" width="36" height="30" fill="#64748b" rx="3" className="domain-scene-tractor" style={{ animationDelay: '0.8s' }} />
        <rect x="300" y="10" width="38" height="26" fill="#facc15" rx="3" className="domain-scene-tractor" style={{ animationDelay: '1.6s' }} />
        <circle cx="0" cy="42" r="16" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="380" cy="42" r="16" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
      </g>

      {/* Pipes & valves */}
      <g transform="translate(550, 280)" opacity="0.9">
        <rect x="0" y="40" width="180" height="12" fill="#94a3b8" rx="6" />
        <rect x="80" y="0" width="12" height="60" fill="#94a3b8" rx="6" />
        <circle cx="86" cy="46" r="14" fill="#f97316" stroke="#ea580c" strokeWidth="2" />
        <rect x="160" y="20" width="12" height="80" fill="#64748b" rx="4" />
        <circle cx="166" cy="30" r="8" fill="#facc15" className="domain-scene-pulse" />
      </g>

      {/* SCADA control panel (hub) */}
      {!isDetail && (
        <g transform="translate(1050, 150)">
          <rect x="0" y="0" width="160" height="120" fill="#0f172a" stroke="#f97316" strokeWidth="2" rx="6" />
          <rect x="8" y="8" width="144" height="70" fill="#1e293b" stroke="#475569" strokeWidth="1" />
          <polyline points="15,65 35,50 55,58 75,35 95,45 115,25 135,40" fill="none" stroke="#4ade80" strokeWidth="2" className="domain-scene-ecg" />
          <circle cx="20" cy="95" r="6" fill="#4ade80" className="domain-scene-pulse" />
          <circle cx="45" cy="95" r="6" fill="#facc15" className="domain-scene-pulse" style={{ animationDelay: '0.5s' }} />
          <circle cx="70" cy="95" r="6" fill="#f97316" className="domain-scene-pulse" style={{ animationDelay: '1s' }} />
          <text x="80" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            SCADA
          </text>
        </g>
      )}

      {/* IoT sensor network (detail) */}
      {isDetail && (
        <g transform="translate(1000, 280)" opacity="0.9">
          <rect x="0" y="0" width="280" height="140" fill="#0f172a" stroke="#f97316" strokeWidth="2" rx="8" />
          <text x="140" y="22" textAnchor="middle" fill="#facc15" fontSize="10" fontFamily="monospace" fontWeight="bold">
            IoT AUTOMATION MESH
          </text>
          {[
            { cx: 50, cy: 55 },
            { cx: 140, cy: 70 },
            { cx: 230, cy: 50 },
            { cx: 90, cy: 110 },
            { cx: 190, cy: 105 },
          ].map((node, i) => (
            <g key={i}>
              <circle cx={node.cx} cy={node.cy} r="14" fill="none" stroke="#f97316" strokeWidth="2" className="domain-scene-pulse" style={{ animationDelay: `${i * 0.35}s` }} />
              <circle cx={node.cx} cy={node.cy} r="5" fill="#4ade80" />
            </g>
          ))}
          <line x1="50" y1="55" x2="140" y2="70" stroke="#f97316" strokeWidth="1" opacity="0.5" />
          <line x1="140" y1="70" x2="230" y2="50" stroke="#f97316" strokeWidth="1" opacity="0.5" />
          <line x1="50" y1="55" x2="90" y2="110" stroke="#facc15" strokeWidth="1" opacity="0.5" />
          <line x1="230" y1="50" x2="190" y2="105" stroke="#facc15" strokeWidth="1" opacity="0.5" />
          <line x1="140" y1="70" x2="190" y2="105" stroke="#94a3b8" strokeWidth="1" opacity="0.4" />
        </g>
      )}

      {/* Factory floor */}
      <rect x="0" y="400" width="1440" height="100" fill="url(#si-floor)" />
      <g opacity="0.2">
        {Array.from({ length: 24 }).map((_, i) => (
          <line key={`fl-${i}`} x1={i * 65} y1="400" x2={i * 65 - 120} y2="500" stroke="#facc15" strokeWidth="1" />
        ))}
      </g>

      {/* Warning beacons */}
      {[
        { x: 400, y: 380 },
        { x: 1100, y: 370 },
      ].map((b, i) => (
        <g key={i} transform={`translate(${b.x}, ${b.y})`}>
          <rect x="0" y="0" width="8" height="30" fill="#475569" />
          <circle cx="4" cy="0" r="10" fill="#f97316" className="domain-scene-siren" style={{ animationDelay: `${i * 0.5}s` }} />
        </g>
      ))}

      {/* Workers with hard hats (silhouette) */}
      {!isDetail && (
        <g transform="translate(680, 355)" opacity="0.7">
          <circle cx="15" cy="20" r="10" fill="#facc15" />
          <rect x="8" y="30" width="14" height="35" fill="#475569" rx="2" />
          <circle cx="45" cy="22" r="10" fill="#facc15" />
          <rect x="38" y="32" width="14" height="33" fill="#64748b" rx="2" />
        </g>
      )}
    </SceneWrapper>
  );
}

/** Mobility — highway and vehicles */
function MobilityScene({ variant = 'hub' }: SceneProps) {
  const isDetail = variant === 'detail' || variant === 'mission';
  return (
    <SceneWrapper>
      <defs>
        <linearGradient id="mob-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff6b35" />
          <stop offset="40%" stopColor="#f7931e" />
          <stop offset="100%" stopColor="#2d1b0e" />
        </linearGradient>
      </defs>
      <rect width="1440" height="500" fill="url(#mob-sky)" />
      {/* Mountains */}
      <path d="M0,250 L200,120 L400,220 L600,100 L800,200 L1000,130 L1200,210 L1440,150 L1440,500 L0,500 Z" fill="#1a0f08" opacity="0.6" />
      {/* Road perspective */}
      <polygon points="720,280 1440,500 0,500" fill="#2a2a2a" />
      <polygon points="720,300 1200,500 240,500" fill="#3a3a3a" />
      {/* Lane markings */}
      {Array.from({ length: 8 }).map((_, i) => (
        <rect
          key={i}
          x={720 - 4}
          y={300 + i * 28}
          width="8"
          height="16"
          fill="#fbbf24"
          opacity="0.8"
          transform={`scale(${1 + i * 0.15})`}
        />
      ))}
      {/* Cars */}
      <g className="domain-scene-car" transform="translate(600, 380)">
        <rect x="0" y="10" width="80" height="28" rx="8" fill="#e74c3c" />
        <rect x="15" y="0" width="50" height="20" rx="6" fill="#c0392b" />
        <circle cx="18" cy="40" r="10" fill="#222" />
        <circle cx="62" cy="40" r="10" fill="#222" />
      </g>
      <g className="domain-scene-car-slow" transform="translate(850, 420)">
        <rect x="0" y="10" width="70" height="24" rx="6" fill="#3498db" />
        <rect x="12" y="2" width="45" height="16" rx="5" fill="#2980b9" />
        <circle cx="15" cy="36" r="9" fill="#222" />
        <circle cx="55" cy="36" r="9" fill="#222" />
      </g>
      {isDetail && (
        <g transform="translate(150, 280)">
          <rect x="0" y="60" width="280" height="140" fill="#1a1a1a" stroke="#f59e0b" strokeWidth="2" rx="4" />
          <line x1="0" y1="100" x2="280" y2="100" stroke="#f59e0b" strokeWidth="1" opacity="0.5" />
          <g transform="translate(80, 30)">
            <rect x="0" y="40" width="120" height="35" rx="6" fill="#555" />
            <rect x="10" y="20" width="100" height="30" rx="8" fill="#888" />
            <circle cx="25" cy="78" r="14" fill="#333" />
            <circle cx="95" cy="78" r="14" fill="#333" />
            <rect x="0" y="0" width="120" height="8" fill="#f59e0b" className="domain-scene-lift" />
          </g>
        </g>
      )}
      {/* Street lights */}
      {Array.from({ length: 5 }).map((_, i) => (
        <g key={i} transform={`translate(${200 + i * 280}, 200)`}>
          <rect x="0" y="0" width="4" height="120" fill="#555" />
          <circle cx="2" cy="0" r="8" fill="#fbbf24" opacity="0.9" className="domain-scene-pulse" style={{ animationDelay: `${i * 0.4}s` }} />
        </g>
      ))}
    </SceneWrapper>
  );
}

/** Defence — tactical base, radar */
function DefenceScene({ variant = 'hub' }: SceneProps) {
  const isDetail = variant === 'detail' || variant === 'mission';
  return (
    <SceneWrapper>
      <defs>
        <linearGradient id="def-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a2e1a" />
          <stop offset="100%" stopColor="#0a150a" />
        </linearGradient>
        <pattern id="def-camo" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#2d4a2d" />
          <ellipse cx="10" cy="10" rx="12" ry="8" fill="#3d5c3d" />
          <ellipse cx="30" cy="25" rx="10" ry="7" fill="#1a301a" />
        </pattern>
      </defs>
      <rect width="1440" height="500" fill="url(#def-sky)" />
      <rect x="0" y="350" width="1440" height="150" fill="url(#def-camo)" opacity="0.5" />
      {/* Radar dome */}
      <g transform="translate(700, 280)">
        <ellipse cx="0" cy="80" rx="100" ry="30" fill="#1a301a" />
        <path d="M-80,80 Q0,-20 80,80 Z" fill="#2d4a2d" stroke="#4ade80" strokeWidth="2" />
        <g className="domain-scene-radar-sweep">
          <line x1="0" y1="30" x2="0" y2="-50" stroke="#4ade80" strokeWidth="2" opacity="0.8" />
          <path d="M0,30 A60,60 0 0,1 50,-20" fill="none" stroke="#4ade80" strokeWidth="1" opacity="0.4" />
        </g>
      </g>
      {/* Watchtower */}
      <g transform="translate(200, 250)">
        <rect x="30" y="40" width="40" height="100" fill="#3d4a3d" />
        <rect x="20" y="20" width="60" height="30" fill="#2d3a2d" stroke="#4ade80" strokeWidth="1" />
        <rect x="35" y="0" width="30" height="25" fill="#2d3a2d" />
      </g>
      {/* Fence with barbed wire */}
      <g transform="translate(0, 400)">
        {Array.from({ length: 36 }).map((_, i) => (
          <g key={i} transform={`translate(${i * 42}, 0)`}>
            <rect x="0" y="0" width="4" height="50" fill="#555" />
            <path d="M0,0 Q10,-8 20,0 Q30,8 40,0" fill="none" stroke="#888" strokeWidth="2" />
          </g>
        ))}
      </g>
      {isDetail && (
        <g transform="translate(1000, 300)" className="domain-scene-helicopter">
          <ellipse cx="60" cy="90" rx="50" ry="8" fill="rgba(0,0,0,0.3)" />
          <rect x="30" y="50" width="60" height="35" rx="8" fill="#3d4a3d" />
          <line x1="60" y1="50" x2="60" y2="10" stroke="#666" strokeWidth="3" />
          <ellipse cx="60" cy="10" rx="80" ry="6" fill="none" stroke="#888" strokeWidth="2" className="domain-scene-heli-blade" />
          <rect x="85" y="55" width="30" height="8" fill="#555" />
        </g>
      )}
      {/* Satellite dish detail */}
      {isDetail && (
        <g transform="translate(450, 320)">
          <rect x="45" y="60" width="10" height="50" fill="#666" />
          <ellipse cx="50" cy="50" rx="45" ry="20" fill="#2d3a2d" stroke="#4ade80" strokeWidth="2" transform="rotate(-20 50 50)" />
        </g>
      )}
    </SceneWrapper>
  );
}

/** Aerospace — space horizon, planet, station */
function AerospaceScene({ variant = 'hub' }: SceneProps) {
  const isDetail = variant === 'detail' || variant === 'mission';
  return (
    <SceneWrapper>
      <defs>
        <radialGradient id="ae-planet" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="70%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
      </defs>
      <rect width="1440" height="500" fill="#030818" />
      {/* Stars embedded */}
      {Array.from({ length: 60 }).map((_, i) => (
        <circle
          key={i}
          cx={(i * 47) % 1440}
          cy={(i * 31) % 280}
          r={i % 5 === 0 ? 2 : 1}
          fill="white"
          opacity={0.3 + (i % 7) * 0.1}
          className="domain-star"
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
      {/* Earth horizon */}
      <ellipse cx="720" cy="520" rx="900" ry="280" fill="url(#ae-planet)" />
      <ellipse cx="720" cy="500" rx="900" ry="280" fill="none" stroke="#38bdf8" strokeWidth="3" opacity="0.5" />
      {/* Atmosphere glow */}
      <ellipse cx="720" cy="380" rx="700" ry="60" fill="#38bdf8" opacity="0.15" />
      {/* Space station */}
      <g transform="translate(200, 150)" className="domain-scene-station">
        <rect x="0" y="20" width="120" height="20" fill="#94a3b8" rx="4" />
        <rect x="50" y="0" width="20" height="60" fill="#64748b" />
        <rect x="-30" y="25" width="30" height="10" fill="#64748b" />
        <rect x="120" y="25" width="30" height="10" fill="#64748b" />
        <circle cx="55" cy="30" r="8" fill="#38bdf8" opacity="0.8" className="domain-scene-pulse" />
      </g>
      {/* Rocket launch pad detail */}
      {isDetail && (
        <g transform="translate(950, 200)">
          <rect x="40" y="200" width="80" height="60" fill="#374151" />
          <polygon points="80,200 60,120 100,120" fill="#e2e8f0" />
          <polygon points="80,120 70,40 90,40" fill="#f8fafc" />
          <ellipse cx="80" cy="40" rx="12" ry="8" fill="#f97316" className="domain-scene-rocket-flame" />
          <rect x="50" y="200" width="60" height="8" fill="#f59e0b" />
        </g>
      )}
      {/* Moon */}
      <circle cx="1200" cy="100" r="50" fill="#cbd5e1" opacity="0.9" />
      <circle cx="1185" cy="90" r="8" fill="#94a3b8" opacity="0.5" />
      <circle cx="1210" cy="110" r="12" fill="#94a3b8" opacity="0.4" />
    </SceneWrapper>
  );
}

/** IT & AI — cyber grid, servers, neural nodes */
function ItAiScene({ variant = 'hub' }: SceneProps) {
  const isDetail = variant === 'detail' || variant === 'mission';
  return (
    <SceneWrapper>
      <defs>
        <linearGradient id="it-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d0520" />
          <stop offset="100%" stopColor="#1a0a35" />
        </linearGradient>
      </defs>
      <rect width="1440" height="500" fill="url(#it-bg)" />
      {/* Perspective grid */}
      <g opacity="0.25">
        {Array.from({ length: 15 }).map((_, i) => (
          <line key={`gh${i}`} x1="0" y1={320 + i * 14} x2="1440" y2={320 + i * 14} stroke="#a855f7" strokeWidth="1" />
        ))}
        {Array.from({ length: 20 }).map((_, i) => (
          <line key={`gv${i}`} x1={720 + (i - 10) * 60} y1="300" x2={720 + (i - 10) * 180} y2="500" stroke="#22d3ee" strokeWidth="1" />
        ))}
      </g>
      {/* Server racks */}
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i} transform={`translate(${150 + i * 200}, 200)`}>
          <rect x="0" y="0" width="80" height="200" fill="#1a0a30" stroke="#a855f7" strokeWidth="1" rx="4" />
          {Array.from({ length: 8 }).map((__, row) => (
            <g key={row}>
              <rect x="8" y={10 + row * 24} width="64" height="18" fill="#0d0520" stroke="#22d3ee" strokeWidth="0.5" rx="2" />
              <circle cx="18" cy={19 + row * 24} r="3" fill={row % 2 === 0 ? '#22d3ee' : '#e879f9'} className="domain-scene-pulse" style={{ animationDelay: `${row * 0.2}s` }} />
            </g>
          ))}
        </g>
      ))}
      {isDetail && (
        <g transform="translate(500, 100)" opacity="0.9">
          {[
            { cx: 200, cy: 150, r: 30 },
            { cx: 100, cy: 80, r: 20 },
            { cx: 320, cy: 90, r: 22 },
            { cx: 150, cy: 220, r: 18 },
            { cx: 350, cy: 200, r: 25 },
            { cx: 250, cy: 280, r: 20 },
          ].map((node, i) => (
            <g key={i}>
              <circle cx={node.cx} cy={node.cy} r={node.r} fill="none" stroke="#e879f9" strokeWidth="2" className="domain-scene-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
              <circle cx={node.cx} cy={node.cy} r="6" fill="#22d3ee" />
            </g>
          ))}
          <line x1="200" y1="150" x2="100" y2="80" stroke="#a855f7" strokeWidth="1.5" opacity="0.5" />
          <line x1="200" y1="150" x2="320" y2="90" stroke="#a855f7" strokeWidth="1.5" opacity="0.5" />
          <line x1="200" y1="150" x2="150" y2="220" stroke="#22d3ee" strokeWidth="1.5" opacity="0.5" />
          <line x1="200" y1="150" x2="350" y2="200" stroke="#22d3ee" strokeWidth="1.5" opacity="0.5" />
        </g>
      )}
      {/* Matrix rain columns */}
      {Array.from({ length: 12 }).map((_, i) => (
        <g key={i} transform={`translate(${100 + i * 120}, 0)`} className="domain-scene-matrix" style={{ animationDelay: `${i * 0.4}s` }} opacity="0.3">
          <text x="0" y="100" fill="#22d3ee" fontSize="14" fontFamily="monospace">
            01
          </text>
          <text x="0" y="140" fill="#e879f9" fontSize="12" fontFamily="monospace">
            10
          </text>
        </g>
      ))}
    </SceneWrapper>
  );
}

/** Health — hospital campus, ambulance */
function HealthScene({ variant = 'hub' }: SceneProps) {
  const isDetail = variant === 'detail' || variant === 'mission';
  return (
    <SceneWrapper>
      <defs>
        <linearGradient id="hl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ecfeff" />
          <stop offset="45%" stopColor="#ccfbf1" />
          <stop offset="78%" stopColor="#a7f3d0" />
          <stop offset="100%" stopColor="#5eead4" />
        </linearGradient>
        <linearGradient id="hl-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#99f6e4" />
          <stop offset="100%" stopColor="#6ee7b7" />
        </linearGradient>
      </defs>
      <rect width="1440" height="500" fill="url(#hl-sky)" />
      <rect x="0" y="380" width="1440" height="120" fill="url(#hl-ground)" opacity="0.55" />
      {/* Hospital building */}
      <g transform="translate(400, 180)">
        <rect x="0" y="0" width="400" height="220" fill="#ffffff" stroke="#14b8a6" strokeWidth="2.5" rx="4" />
        <rect x="160" y="-40" width="80" height="50" fill="#ffffff" stroke="#14b8a6" strokeWidth="2.5" rx="3" />
        {/* Cross */}
        <rect x="185" y="60" width="30" height="80" fill="#fb7185" rx="4" />
        <rect x="165" y="85" width="70" height="30" fill="#fb7185" rx="4" />
        {Array.from({ length: 5 }).map((_, row) =>
          Array.from({ length: 6 }).map((__, col) => (
            <rect
              key={`${row}-${col}`}
              x={20 + col * 60}
              y={30 + row * 40}
              width="35"
              height="28"
              fill="#b8e0e8"
              stroke="#2dd4bf"
              strokeWidth="0.5"
              rx="2"
            />
          )),
        )}
      </g>
      {/* Ambulance */}
      <g transform="translate(150, 350)" className="domain-scene-ambulance">
        <rect x="0" y="20" width="140" height="50" rx="8" fill="white" stroke="#2dd4bf" strokeWidth="2" />
        <rect x="90" y="5" width="50" height="40" rx="6" fill="white" stroke="#2dd4bf" strokeWidth="2" />
        <rect x="105" y="15" width="20" height="20" fill="#fb7185" rx="2" />
        <rect x="112" y="10" width="6" height="30" fill="white" />
        <rect x="105" y="22" width="20" height="6" fill="white" />
        <circle cx="30" cy="72" r="14" fill="#333" />
        <circle cx="110" cy="72" r="14" fill="#333" />
        <rect x="10" y="30" width="60" height="6" fill="#2dd4bf" className="domain-scene-siren" />
      </g>
      {isDetail && (
        <g transform="translate(900, 280)">
          <rect x="0" y="0" width="300" height="160" fill="#ffffff" stroke="#14b8a6" strokeWidth="2" rx="12" opacity="0.95" />
          {/* ECG line */}
          <polyline
            points="20,80 50,80 60,50 70,110 80,80 110,80 120,60 130,100 140,80 280,80"
            fill="none"
            stroke="#fb7185"
            strokeWidth="3"
            className="domain-scene-ecg"
          />
          <text x="20" y="30" fill="#0f766e" fontSize="14" fontWeight="bold">
            VITALS MONITOR
          </text>
          <circle cx="260" cy="40" r="8" fill="#4ade80" className="domain-scene-pulse" />
        </g>
      )}
      {/* Trees */}
      {[
        { x: 100, y: 320 },
        { x: 1200, y: 310 },
        { x: 1300, y: 330 },
      ].map((t, i) => (
        <g key={i} transform={`translate(${t.x}, ${t.y})`}>
          <rect x="18" y="40" width="14" height="50" fill="#8b6914" />
          <ellipse cx="25" cy="30" rx="35" ry="40" fill="#2d6b4f" />
        </g>
      ))}
    </SceneWrapper>
  );
}

const SCENE_MAP: Record<DomainId, React.ComponentType<SceneProps>> = {
  agritech: AgritechScene,
  'smart-infra': SmartInfraScene,
  mobility: MobilityScene,
  defence: DefenceScene,
  aerospace: AerospaceScene,
  'it-ai': ItAiScene,
  health: HealthScene,
};

interface DomainSceneProps extends SceneProps {
  domainId: DomainId;
}

export function DomainScene({ domainId, variant = 'hub', className }: DomainSceneProps) {
  const Scene = SCENE_MAP[domainId];
  return <Scene variant={variant} className={className} />;
}
