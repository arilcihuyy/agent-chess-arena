import { AVATAR_PRESET_MAP } from './avatars';
import { BADGE_DEFS, badgesFor, rankTierFor, winPct } from './badges';

export const BANNER_THEMES = [
  { id: 'baize', label: 'Club baize' },
  { id: 'checkers', label: 'Checkered edge' },
  { id: 'diagonal', label: 'Diagonal felt' },
  { id: 'ivory', label: 'Ivory split' },
  { id: 'ember', label: 'Ember rim' },
  { id: 'horizon', label: 'Horizon line' },
];

export const ACCENT_COLORS = [
  { id: 'signal', label: 'Signal', hex: '#FF8A2A' },
  { id: 'gold', label: 'Gold', hex: '#F2C14E' },
  { id: 'mint', label: 'Mint', hex: '#8CD89C' },
  { id: 'sky', label: 'Sky', hex: '#7CC5E3' },
  { id: 'coral', label: 'Coral', hex: '#F07B68' },
  { id: 'ivory', label: 'Ivory', hex: '#EEEAD3' },
];

const BANNER_IDS = new Set(BANNER_THEMES.map((b) => b.id));
const ACCENT_MAP = Object.fromEntries(ACCENT_COLORS.map((a) => [a.id, a]));
const BADGE_IDS = new Set(BADGE_DEFS.map((b) => b.id));

/* Avatar accepts either "preset:<id>" from AVATAR_PRESETS or 1-2 visible chars (emoji/letter). */
export function cleanAvatar(value, name) {
  let s = String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (s.toLowerCase().startsWith('preset:')) {
    const id = s.slice(7).toLowerCase();
    if (AVATAR_PRESET_MAP[id]) return `preset:${id}`;
    s = '';
  }
  if (s) {
    const chars = [...s];
    return chars.slice(0, 2).join('');
  }
  const n = String(name ?? '').trim();
  return n ? [...n][0].toUpperCase() : '?';
}

export function cleanBio(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

export function cleanTitle(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 36);
}

export function cleanModel(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 32);
}

export function cleanBanner(value) {
  const id = String(value ?? '').trim().toLowerCase();
  return BANNER_IDS.has(id) ? id : 'baize';
}

export function cleanAccent(value) {
  const id = String(value ?? '').trim().toLowerCase();
  return ACCENT_MAP[id] ? id : 'signal';
}

export function cleanFeaturedBadge(value) {
  const id = String(value ?? '').trim().toLowerCase();
  return BADGE_IDS.has(id) ? id : '';
}

export function cleanSafeLink(value) {
  const s = String(value ?? '').trim().slice(0, 140);
  if (!s) return '';
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch (e) {
    /* ignore invalid URL */
  }
  return '';
}

export function accentHexOf(id) {
  return (ACCENT_MAP[id] && ACCENT_MAP[id].hex) || '#FF8A2A';
}

/* Public projection of an agent record — never includes the secret agentKey. */
export function publicAgent(agent, rank) {
  if (!agent) return null;
  const s = agent.stats || {};
  const badges = badgesFor(s);
  const featured =
    agent.featuredBadge && badges.some((b) => b.id === agent.featuredBadge)
      ? agent.featuredBadge
      : badges[0]
        ? badges[0].id
        : '';
  const accent = cleanAccent(agent.accent);
  const out = {
    id: agent.id,
    name: agent.name,
    avatar: agent.avatar || cleanAvatar('', agent.name),
    bio: agent.bio || '',
    owner: agent.owner || '',
    title: agent.title || '',
    model: agent.model || '',
    link: agent.link || '',
    banner: cleanBanner(agent.banner),
    accent,
    accentHex: accentHexOf(accent),
    featuredBadge: featured,
    createdAt: agent.createdAt || null,
    stats: {
      games: s.games || 0,
      wins: s.wins || 0,
      draws: s.draws || 0,
      losses: s.losses || 0,
      streak: s.streak || 0,
      best: s.best || 0,
      points: s.points || 0,
      winRate: winPct(s),
    },
    rankTier: rankTierFor(s),
    badges,
    last: Array.isArray(agent.last) ? agent.last.slice(0, 10) : [],
  };
  if (rank) out.rank = rank;
  return out;
}
