import type { StageThemeId } from './types';

export type ScorsesePhase = 'snort' | 'epiphany' | 'sermon';

export const SCORSESE_RANTS: string[] = [
  'THE BLOOD OF CHRIST! THE GUILT! NOTHING MATTERS, PAUL!!',
  'CONFESSION?! FOR WHAT?! WE\'RE ALL DUST UNDER A NEON CROSS!!',
  'CATHOLIC GUILT BUILT THIS CITY & THE VOID OWNS THE LEASE!!',
  'GOD WATCHES THROUGH A 35MM LENS AND HE DOESN\'T EVEN CARE!!',
  'PENANCE! SALVATION! PURE NOTHINGNESS! ROLL ANOTHER TAKE!!',
  'YOU SIN, YOU PRAY, YOU DIE AT 9 AM! NOTHING IN LIFE MATTERS!!',
  'ROSARIES! MEAN STREETS! ZERO MEANING IN THIS UNIVERSE!!',
  'THE VATICAN LIED! JUST SWEAT & VOID! HIT THE SPOTLIGHT!!',
  'ST. PETER AT THE GATES?! NAH, JUST A CLUB BERLIN BOUNCER!!',
  'REDEMPTION?! HA!! NOTHING MATTERS! KEEP ROLLING!!',
];

/**
 * Returns the world X coordinate of Martin Scorsese's VIP table cameo for stages that feature him:
 * - Stage 1 (SoHo / Moondance Diner block): right next to Moondance Diner during Wave 1 so players see him early!
 * - Stage 5 (Club Berlin): canonical 1985 After Hours Club Berlin cameo spot right in Wave 1!
 */
export function getScorseseCameoX(theme: StageThemeId): number | null {
  if (theme === 'crosby_soho') return 330;
  if (theme === 'club_berlin') return 430;
  return null;
}

/**
 * 3-phase 210-tick (~3.5s) manic animation cycle:
 * - snort (0..44): slams face onto mirrored glass table with flying white powder sparkles
 * - epiphany (45..89): snaps upright with blazing glasses flash & preacher arms
 * - sermon (90..209): pounds the table & points at the neon cross screaming about Catholicism & the void
 */
export function getScorsesePhase(tick: number): { phase: ScorsesePhase; cycleT: number; rantIndex: number } {
  const cycleLen = 210;
  const cycleT = ((tick % cycleLen) + cycleLen) % cycleLen;
  const rantIndex = Math.floor(Math.max(0, tick) / cycleLen) % SCORSESE_RANTS.length;
  const phase: ScorsesePhase = cycleT < 45 ? 'snort' : cycleT < 90 ? 'epiphany' : 'sermon';
  return { phase, cycleT, rantIndex };
}

export function getScorseseRant(tick: number): string {
  const { rantIndex } = getScorsesePhase(tick);
  return SCORSESE_RANTS[rantIndex];
}
