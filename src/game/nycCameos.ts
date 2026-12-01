import type { StageThemeId } from './types';

export type NycCameoKind = 'breakdance' | 'travis_bickle' | 'warhol_basquiat' | 'cbgb_band';

export interface NycCameoDef {
  kind: NycCameoKind;
  worldX: number;
  speaker: string;
  accentColor: string;
  lines: string[];
}

export const NYC_CAMEOS: Partial<Record<StageThemeId, NycCameoDef>> = {
  spring_subway: {
    kind: 'breakdance',
    worldX: 480,
    speaker: '85 B-BOY CREW',
    accentColor: '#2cf2ff',
    lines: [
      'FRESH 1985 SPRING ST. BEATS!! WATCH THE HEADSPIN!!',
      'KEITH HARING CHALKED THAT RADIANT BABY 5 MINS AGO!!',
      'FARE JUMPED TO $1.50?! SPIN THROUGH THE TURNSTILE!!',
      'CRANK THAT BOOMBOX! SOHO NEVER SLEEPS!!',
    ],
  },
  terminal_bar: {
    kind: 'travis_bickle',
    worldX: 470,
    speaker: 'TRAVIS BICKLE (TAXI DRIVER)',
    accentColor: '#46ff8a',
    lines: [
      'YOU TALKIN\' TO ME?! WELL I\'M THE ONLY ONE HERE!!',
      'SOMEDAY A REAL RAIN WILL COME & WASH SOHO CLEAN!!',
      'LISTEN YOU SCREWHEADS—PAUL JUST WANTS HIS $1.50!!',
      'YOU TALKIN\' TO ME, YUPPIE?! NICE MOHAWK IDEA!!',
    ],
  },
  murder_alley: {
    kind: 'warhol_basquiat',
    worldX: 460,
    speaker: 'WARHOL & BASQUIAT',
    accentColor: '#ffae34',
    lines: [
      'ANDY: *FLASH!* 15 MINUTES OF PAIN, PAUL!!',
      'BASQUIAT: SAMO(C) AS AN ESCAPE FROM SOHO!!',
      'ANDY: SOHO MURDER MYSTERIES ARE SO POP ART!',
      'BASQUIAT: PAINT A CROWN ON THAT PLASTER BAGEL!!',
    ],
  },
  softee_riot: {
    kind: 'cbgb_band',
    worldX: 460,
    speaker: 'CBGB 1985 PUNK BAND',
    accentColor: '#ff2e88',
    lines: [
      'CBGB & OMFUG NEVER CLOSES!! 1-2-3-4!!',
      'MISTER SOFTEE LYNCH MOB?! SOUNDTRACK IT AT 185 BPM!!',
      'BOWERY TO SOHO — PURE 1985 NYHC CHAOS!!',
      'THROW A PLASTER BAGEL IN THE PIT, PAUL!!',
    ],
  },
};

export function getNycCameo(theme: StageThemeId): NycCameoDef | null {
  return NYC_CAMEOS[theme] ?? null;
}

export function getNycCameoLine(cameo: NycCameoDef, tick: number): string {
  const idx = Math.floor(Math.max(0, tick) / 200) % cameo.lines.length;
  return cameo.lines[idx];
}
