export type DifficultyId = 'easy' | 'normal' | 'hard' | 'fever_dream';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  shortLabel: string;
  tagline: string;
  color: string;
  enemyHpMult: number;
  enemyDmgMult: number;
  aggroBonus: number;
  startLives: number;
  startWalletCents: number;
  scoreMult: number;
  randomizeStory: boolean;
}

export const DIFFICULTY_ORDER: DifficultyId[] = ['easy', 'normal', 'hard', 'fever_dream'];

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'TOURIST (EASY)',
    shortLabel: 'TOURIST',
    tagline: 'CHILL SOHO · 5 LIVES · $1.25 START · SOFTER MOBS',
    color: '#46ff8a',
    enemyHpMult: 0.72,
    enemyDmgMult: 0.68,
    aggroBonus: -2,
    startLives: 5,
    startWalletCents: 125,
    scoreMult: 0.85,
    randomizeStory: false,
  },
  normal: {
    id: 'normal',
    label: '1985 CLASSIC (NORMAL)',
    shortLabel: 'CLASSIC',
    tagline: 'TRUE SCORSESE · 3 LIVES · $0.97 POCKET · BALANCED CHAOS',
    color: '#2cf2ff',
    enemyHpMult: 1.0,
    enemyDmgMult: 1.0,
    aggroBonus: 0,
    startLives: 3,
    startWalletCents: 97,
    scoreMult: 1.0,
    randomizeStory: false,
  },
  hard: {
    id: 'hard',
    label: 'MANHATTAN HELL (HARD)',
    shortLabel: 'HARD',
    tagline: 'BRUTAL SOHO · 2 LIVES · ENRAGED MOBS · 1.5X SCORE',
    color: '#ffae34',
    enemyHpMult: 1.35,
    enemyDmgMult: 1.4,
    aggroBonus: 3,
    startLives: 2,
    startWalletCents: 97,
    scoreMult: 1.5,
    randomizeStory: false,
  },
  fever_dream: {
    id: 'fever_dream',
    label: 'FEVER DREAM (HARD + RANDOM STORY)',
    shortLabel: 'FEVER DREAM',
    tagline: 'HARD + LIVE LLM-RIFF RANDOM STORY · 2.0X SCORE!!',
    color: '#ff2e88',
    enemyHpMult: 1.32,
    enemyDmgMult: 1.38,
    aggroBonus: 3,
    startLives: 2,
    startWalletCents: 97,
    scoreMult: 2.0,
    randomizeStory: true,
  },
};
