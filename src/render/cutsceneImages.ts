/**
 * Preloader & cache for our 16-bit SNES / 1988 Akira Anime cutscene illustrations
 * and key art thumbnail located in /public/cutscenes/*.jpg & /public/og-thumbnail.jpg.
 */

export type CutsceneArtKey =
  | 'cab_twenty'
  | 'kiki_loft'
  | 'subway_fare'
  | 'marcy_overdose'
  | 'terminal_bar'
  | 'window_murder'
  | 'club_berlin'
  | 'gail_mob'
  | 'june_basement'
  | 'sunrise_office'
  | 'og_thumbnail';

const ART_PATHS: Record<CutsceneArtKey, string> = {
  cab_twenty: '/cutscenes/cab_twenty.jpg',
  kiki_loft: '/cutscenes/kiki_loft.jpg',
  subway_fare: '/cutscenes/subway_fare.jpg',
  marcy_overdose: '/cutscenes/marcy_overdose.jpg',
  terminal_bar: '/cutscenes/terminal_bar.jpg',
  window_murder: '/cutscenes/window_murder.jpg',
  club_berlin: '/cutscenes/club_berlin.jpg',
  gail_mob: '/cutscenes/gail_mob.jpg',
  june_basement: '/cutscenes/june_basement.jpg',
  sunrise_office: '/cutscenes/sunrise_office.jpg',
  og_thumbnail: '/og-thumbnail.jpg',
};

const imageCache = new Map<CutsceneArtKey, HTMLImageElement>();

export function getCutsceneImage(key: CutsceneArtKey): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = imageCache.get(key);
  if (!img) {
    img = new Image();
    img.src = ART_PATHS[key];
    imageCache.set(key, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Kick off eager background preload on client boot so every cutscene loads instantaneously! */
export function preloadCutsceneArt(): void {
  if (typeof Image === 'undefined') return;
  for (const key of Object.keys(ART_PATHS) as CutsceneArtKey[]) {
    if (!imageCache.has(key)) {
      const img = new Image();
      img.src = ART_PATHS[key];
      imageCache.set(key, img);
    }
  }
}

/**
 * Draw a SNES/Akira anime artwork fitted seamlessly into a target rectangle with
 * smooth Ken Burns cinematic pan & subtle zoom!
 */
export function drawCinematicArtwork(
  ctx: CanvasRenderingContext2D,
  key: CutsceneArtKey,
  x: number,
  y: number,
  w: number,
  h: number,
  tick: number,
  options?: { zoom?: number; panSpeed?: number; verticalBias?: number }
): boolean {
  const img = getCutsceneImage(key);
  if (!img) return false;

  const zoom = (options?.zoom ?? 1.07) + Math.sin(tick * 0.012) * 0.025;
  const panSpeed = options?.panSpeed ?? 0.015;
  const vBias = options?.verticalBias ?? 0.45;

  const imgAspect = img.naturalWidth / img.naturalHeight;
  const boxAspect = w / h;

  let drawW: number;
  let drawH: number;
  if (imgAspect > boxAspect) {
    drawH = h * zoom;
    drawW = drawH * imgAspect;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgAspect;
  }

  const maxShiftX = Math.max(0, (drawW - w) * 0.5);
  const shiftX = Math.sin(tick * panSpeed) * maxShiftX * 0.65;
  const dx = x + (w - drawW) * 0.5 + shiftX;
  const dy = y + (h - drawH) * vBias;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const prev = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.imageSmoothingEnabled = prev;
  ctx.restore();
  return true;
}
