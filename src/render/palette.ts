import type { StageThemeId } from '../game/types';

export interface StagePalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  ambientShadow: string; // Multiply pass tint
  streetTop: string;
  streetBottom: string;
  curbColor: string;
  neonPrimary: string;
  neonSecondary: string;
  lampColor: string;
  fogColor: string;
  rimTint: string;
}

export const STAGE_PALETTES: Record<StageThemeId, StagePalette> = {
  crosby_soho: {
    skyTop: '#050714',
    skyMid: '#0e132c',
    skyHorizon: '#23193b',
    ambientShadow: 'rgba(130, 148, 205, 1)',
    streetTop: '#161a2c',
    streetBottom: '#0b0e18',
    curbColor: '#363c58',
    neonPrimary: '#ff2e88',
    neonSecondary: '#2cf2ff',
    lampColor: '#ffaa3b',
    fogColor: 'rgba(42, 34, 78, 0.28)',
    rimTint: '#48e6ff',
  },
  spring_subway: {
    skyTop: '#06110e',
    skyMid: '#0c201a',
    skyHorizon: '#143025',
    ambientShadow: 'rgba(145, 200, 175, 1)',
    streetTop: '#1c2624',
    streetBottom: '#0d1413',
    curbColor: '#485b54',
    neonPrimary: '#46ff8a',
    neonSecondary: '#ffe55c',
    lampColor: '#8affb7',
    fogColor: 'rgba(30, 74, 52, 0.25)',
    rimTint: '#6cffab',
  },
  terminal_bar: {
    skyTop: '#14080e',
    skyMid: '#26101c',
    skyHorizon: '#3c1824',
    ambientShadow: 'rgba(195, 142, 138, 1)',
    streetTop: '#24151a',
    streetBottom: '#11090d',
    curbColor: '#56343d',
    neonPrimary: '#ff3864',
    neonSecondary: '#ffae34',
    lampColor: '#ffc252',
    fogColor: 'rgba(72, 22, 36, 0.25)',
    rimTint: '#ffba52',
  },
  murder_alley: {
    skyTop: '#06050e',
    skyMid: '#120a1e',
    skyHorizon: '#280d1e',
    ambientShadow: 'rgba(118, 122, 178, 1)',
    streetTop: '#141320',
    streetBottom: '#090811',
    curbColor: '#35314d',
    neonPrimary: '#ff284b',
    neonSecondary: '#3be8ff',
    lampColor: '#ff8a36',
    fogColor: 'rgba(64, 16, 36, 0.30)',
    rimTint: '#ff4f73',
  },
  club_berlin: {
    skyTop: '#0c0416',
    skyMid: '#1b072e',
    skyHorizon: '#320a3d',
    ambientShadow: 'rgba(142, 118, 198, 1)',
    streetTop: '#191124',
    streetBottom: '#0c0713',
    curbColor: '#442862',
    neonPrimary: '#ff1f9b',
    neonSecondary: '#00f0ff',
    lampColor: '#ff42c6',
    fogColor: 'rgba(84, 18, 108, 0.28)',
    rimTint: '#ff47c2',
  },
  softee_riot: {
    skyTop: '#0e0712',
    skyMid: '#24101e',
    skyHorizon: '#4d1b18',
    ambientShadow: 'rgba(158, 134, 168, 1)',
    streetTop: '#191522',
    streetBottom: '#0c0912',
    curbColor: '#4a3952',
    neonPrimary: '#2cf2ff',
    neonSecondary: '#ff5228',
    lampColor: '#ff9030',
    fogColor: 'rgba(90, 26, 20, 0.30)',
    rimTint: '#59ecff',
  },
};
