'use client';

import { parsePresetAvatar } from '@/lib/avatars';
import { PIECE_PATHS } from './PiecePath';

function initialOf(name) {
  const s = String(name || '?').trim();
  return s ? [...s][0].toUpperCase() : '?';
}

export default function Avatar({ value, name, side = 'white', className = '', size }) {
  const preset = parsePresetAvatar(value);
  const style = size ? { width: size, height: size, fontSize: Math.round(size * 0.44) } : undefined;

  if (preset) {
    const d = PIECE_PATHS[preset.piece] || PIECE_PATHS.N;
    return (
      <span
        className={'av-tile av-preset ' + className}
        style={style}
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" width="100%" height="100%" focusable="false">
          <rect width="100" height="100" fill={preset.bg} />
          {preset.pattern === 'ring' ? (
            <circle cx="50" cy="50" r="42" fill="none" stroke="#FF8A2A" strokeWidth="4" strokeOpacity="0.65" />
          ) : null}
          {preset.pattern === 'diagonal' ? (
            <polygon points="0,100 100,0 100,100" fill="#6F9568" fillOpacity="0.55" />
          ) : null}
          {preset.pattern === 'rays' ? (
            <g fill="#1C0F03" fillOpacity="0.14">
              <polygon points="50,50 0,0 32,0" />
              <polygon points="50,50 68,0 100,0" />
              <polygon points="50,50 100,68 100,100" />
              <polygon points="50,50 32,100 0,100" />
            </g>
          ) : null}
          {preset.pattern === 'border' ? (
            <rect x="7" y="7" width="86" height="86" rx="12" fill="none" stroke="#10261D" strokeWidth="5" />
          ) : null}
          {preset.pattern === 'horizon' ? (
            <rect x="0" y="64" width="100" height="36" fill="#173428" fillOpacity="0.55" />
          ) : null}
          {preset.pattern === 'split' ? (
            <polygon points="0,0 100,0 0,100" fill="#173428" />
          ) : null}
          {preset.pattern === 'check' ? (
            <g fill="#6F9568" fillOpacity="0.45">
              <rect x="0" y="0" width="50" height="50" />
              <rect x="50" y="50" width="50" height="50" />
            </g>
          ) : null}
          <g transform="translate(17 16) scale(0.66)">
            <path
              d={d}
              fill={preset.fg}
              stroke={preset.stroke}
              strokeWidth="4.5"
              strokeLinejoin="round"
              paintOrder="stroke"
            />
          </g>
        </svg>
      </span>
    );
  }

  const label = value && String(value).trim() ? String(value).trim() : initialOf(name);
  const sideCls = side === 'black' ? 'av-tile-black' : 'av-tile-white';
  return (
    <span className={`av-tile ${sideCls} ${className}`} style={style} aria-hidden="true">
      {label}
    </span>
  );
}
