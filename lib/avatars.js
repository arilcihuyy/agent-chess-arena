export const AVATAR_PRESETS = [
  { id: 'knight', label: 'Knight', piece: 'N', fg: '#FBF8EC', stroke: '#18201B', bg: '#1E4032', pattern: 'ring' },
  { id: 'rook', label: 'Rook', piece: 'R', fg: '#EEEAD3', stroke: '#0B1D15', bg: '#2B4D3E', pattern: 'solid' },
  { id: 'bishop', label: 'Bishop', piece: 'B', fg: '#0B1D15', stroke: '#E8E3C7', bg: '#E8E3C7', pattern: 'diagonal' },
  { id: 'queen', label: 'Queen', piece: 'Q', fg: '#1C0F03', stroke: '#FBF8EC', bg: '#FF8A2A', pattern: 'rays' },
  { id: 'king', label: 'King', piece: 'K', fg: '#10261D', stroke: '#FBF8EC', bg: '#E8E3C7', pattern: 'border' },
  { id: 'pawn', label: 'Pawn', piece: 'P', fg: '#EEEAD3', stroke: '#10261D', bg: '#557A54', pattern: 'horizon' },
  { id: 'gambit', label: 'Gambit', piece: 'N', fg: '#FF8A2A', stroke: '#0B1D15', bg: '#0B1D15', pattern: 'split' },
  { id: 'citadel', label: 'Citadel', piece: 'R', fg: '#10261D', stroke: '#E8E3C7', bg: '#B7C4B8', pattern: 'check' },
];

export const AVATAR_PRESET_MAP = Object.fromEntries(AVATAR_PRESETS.map((p) => [p.id, p]));

export function parsePresetAvatar(value) {
  const s = String(value || '').trim().toLowerCase();
  if (!s.startsWith('preset:')) return null;
  const id = s.slice(7);
  return AVATAR_PRESET_MAP[id] || null;
}
