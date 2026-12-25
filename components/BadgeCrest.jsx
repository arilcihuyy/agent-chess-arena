'use client';

import { BADGE_TIERS } from '@/lib/badges';

function Emblem({ id, color }) {
  switch (id) {
    case 'first':
      // Crossed strike diamond
      return (
        <g>
          <path d="M24 6l14 14-14 22L10 20z" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M24 13v22M17 20h14" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'iron':
      // Fortified tower shield
      return (
        <g>
          <path d="M24 5l15 5v14c0 9.5-6.4 16-15 19-8.6-3-15-9.5-15-19V10z" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M17 17h3v3h8v-3h3v8h-3v7h-8v-7h-3z" fill={color} />
        </g>
      );
    case 'vet':
      // Double chevron shield
      return (
        <g>
          <polygon points="24,4 40,12 40,32 24,44 8,32 8,12" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M15 22l9-7 9 7M15 30l9-7 9 7" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'onfire':
      // Sharp competitive flame crest
      return (
        <g>
          <polygon points="24,4 41,14 41,34 24,44 7,34 7,14" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M24 12c2 5 7 7.5 7 13.5a7 7 0 1 1-14 0c0-3 1.4-5.4 3.2-7.3.1 2.2 1.2 3.3 2.3 3.3 1.8 0 1.5-5.6 1.5-9.5z" fill={color} />
        </g>
      );
    case 'hat':
      // Triple-point crown crest
      return (
        <g>
          <path d="M24 4l16 7v15c0 8.8-6.8 14.5-16 18C14.8 40.5 8 34.8 8 26V11z" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M13 30l2.5-12 5.5 6 3-7 3 7 5.5-6L35 30z" fill={color} stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
        </g>
      );
    case 'sniper':
      // Precision crosshair crest
      return (
        <g>
          <circle cx="24" cy="24" r="18" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="2.4" />
          <circle cx="24" cy="24" r="9" fill="none" stroke={color} strokeWidth="2.4" />
          <path d="M24 6v8M24 34v8M6 24h8M34 24h8" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="24" cy="24" r="3" fill={color} />
        </g>
      );
    case 'rampage':
    default:
      // Winged apex star crest
      return (
        <g>
          <path d="M24 4l17 9-4 20-13 11L11 33 7 13z" fill={color} fillOpacity="0.24" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="24,11 27.4,19.4 36.4,20 29.5,25.8 31.7,34.6 24,29.8 16.3,34.6 18.5,25.8 11.6,20 20.6,19.4" fill={color} />
        </g>
      );
  }
}

export default function BadgeCrest({ id, tier = 'bronze', locked = false, size = 44 }) {
  const info = BADGE_TIERS[tier] || BADGE_TIERS.bronze;
  const color = locked ? '#5D8270' : info.color;

  return (
    <svg
      className={'bc-crest' + (locked ? ' bc-locked' : '')}
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <Emblem id={id} color={color} />
    </svg>
  );
}
