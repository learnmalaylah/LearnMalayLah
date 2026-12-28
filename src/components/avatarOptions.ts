import type { AvatarId } from '../storage/types';

export interface AvatarOption {
  id: AvatarId;
  label: string;
  symbol: string;
  bg: string;
  ring: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: 'rimau-classic',
    label: 'Rimau Classic',
    symbol: '🐯',
    bg: 'linear-gradient(135deg, #0f6b4f, #1b9972)',
    ring: '#f2b705',
  },
  {
    id: 'rimau-scholar',
    label: 'Rimau Scholar',
    symbol: '📚',
    bg: 'linear-gradient(135deg, #1d4ed8, #0f6b4f)',
    ring: '#93c5fd',
  },
  {
    id: 'rimau-explorer',
    label: 'KL Explorer',
    symbol: '🧭',
    bg: 'linear-gradient(135deg, #0e7490, #059669)',
    ring: '#fcd34d',
  },
  {
    id: 'hibiscus',
    label: 'Bunga Raya',
    symbol: '🌺',
    bg: 'linear-gradient(135deg, #be123c, #e11d48)',
    ring: '#fda4af',
  },
  {
    id: 'wau-bulan',
    label: 'Wau Bulan',
    symbol: '🪁',
    bg: 'linear-gradient(135deg, #b45309, #d97706)',
    ring: '#fde68a',
  },
  {
    id: 'teh-tarik',
    label: 'Teh Tarik',
    symbol: '☕',
    bg: 'linear-gradient(135deg, #78350f, #b45309)',
    ring: '#fed7aa',
  },
];
