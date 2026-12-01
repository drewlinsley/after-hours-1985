import { stepEnemyAI, stepHazards } from './ai';
import {
  addScore,
  applyPlayerInput,
  spawnSpeechBubble,
  stepCombatAndPhysics,
  type CombatContext,
} from './combat';
import {
  BTN_ATTACK,
  BTN_COIN,
  BTN_DOWN,
  BTN_JUMP,
  BTN_LEFT,
  BTN_RIGHT,
  BTN_SPECIAL,
  BTN_START,
  BTN_UP,
  INVULN_RESPAWN_FRAMES,
  START_CREDITS,
  START_LIVES,
  START_WALLET_CENTS,
  VIEW_W,
} from './constants';
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  type DifficultyConfig,
  type DifficultyId,
} from './difficulty';
import { EGO_ENCOUNTERS, getEgoLabel, PROLOGUE_BRAGS } from './egoChoices';
import { generateFeverDreamRun, type FeverDreamRun } from './feverDream';
import { applyLiveFeverScenario, type LiveFeverScenario } from './feverDreamApi';
import { createFinaleState, stepFinale, type FinaleState } from './finale';
import { getNycCameo, getNycCameoLine } from './nycCameos';
import { getScorseseCameoX, getScorseseRant } from './scorseseCameo';
import { SHOPS } from './shop';
import { STAGES } from './stages';
import { CUTSCENES, pickKoBark, PLAYABLE_HEROES } from './story';
import type {
  CutsceneDef,
  DamageNumber,
  EgoEncounterDef,
  EnemyArchetype,
  Fighter,
  GameMode,
  InputState,
  LightTrailPoint,
  NetGameEvent,
  Particle,
  PlayableId,
  Prop,
  PropKind,
  SpeechBubble,
  StageDef,
  VehicleHazard,
} from './types';
import type { NetSnapshot } from '../net/protocol';

const ENEMY_STATS: Record<
  EnemyArchetype,
  { name: string; hp: number; atk: number; speed: number; grit: number }
> = {
  punk: { name: 'SOHO PUNK', hp: 46, atk: 9, speed: 2.35, grit: 1 },
  clipper_punk: { name: 'CLIPPER PUNK', hp: 52, atk: 10, speed: 2.65, grit: 1 },
  cabbie_thug: { name: 'NIGHT CABBIE', hp: 54, atk: 11, speed: 2.3, grit: 2 },
  bouncer: { name: 'SOHO BOUNCER', hp: 78, atk: 14, speed: 1.9, grit: 4 },
  burglar: { name: 'LOOT BURGLAR', hp: 50, atk: 10, speed: 2.45, grit: 1 },
  vigilante: { name: 'MOB VIGILANTE', hp: 56, atk: 11, speed: 2.45, grit: 2 },
  bar_regular: { name: 'BAR REGULAR', hp: 52, atk: 10, speed: 2.25, grit: 2 },
  art_freak: { name: 'ART FREAK', hp: 48, atk: 10, speed: 2.6, grit: 1 },
  boss_cabbie: { name: 'MANIC CABBIE', hp: 220, atk: 15, speed: 2.8, grit: 3 },
  boss_neil: { name: 'NEIL (THIEF)', hp: 170, atk: 13, speed: 2.6, grit: 3 },
  boss_pepe: { name: 'PEPE (THIEF)', hp: 185, atk: 14, speed: 2.45, grit: 4 },
  boss_julie: { name: 'JULIE (UNHINGED)', hp: 240, atk: 14, speed: 2.9, grit: 3 },
  boss_kafka_doorman: { name: 'KAFKA DOORMAN', hp: 215, atk: 17, speed: 2.0, grit: 5 },
  boss_alley_gunman: { name: 'WINDOW GUNMAN', hp: 165, atk: 15, speed: 2.5, grit: 2 },
  boss_mohawk_queen: { name: 'MOHAWK QUEEN', hp: 270, atk: 16, speed: 3.15, grit: 3 },
  boss_gail: { name: 'GAIL (MISTER SOFTEE)', hp: 310, atk: 16, speed: 2.75, grit: 4 },
  monster_marcy: { name: 'SCAR-WRAITH MARCY', hp: 380, atk: 22, speed: 3.05, grit: 4 },
  monster_kiki: { name: 'PLASTER GORGON KIKI', hp: 420, atk: 24, speed: 2.95, grit: 5 },
  monster_julie: { name: 'BEEHIVE HYDRA JULIE', hp: 440, atk: 24, speed: 3.15, grit: 4 },
  monster_punk: { name: 'BUZZSAW BANSHEE', hp: 460, atk: 26, speed: 3.45, grit: 4 },
  monster_gail: { name: 'SOFTEE LEVIATHAN GAIL', hp: 490, atk: 26, speed: 3.0, grit: 5 },
  monster_june: { name: 'MATRIARCH JUNE', hp: 520, atk: 28, speed: 3.1, grit: 5 },
};

export interface PlayerSlotConfig {
  slot: number;
  charId: PlayableId;
  name?: string;
}

export class GameEngine {
  public tick = 0;
  public mode: GameMode = 'TITLE';
  public stageIndex = 0;
  public cameraX = 0;
  public lockMinX = 0;
  public lockMaxX = 1960;
  public locked = false;
  public activeWaveIndex = 0;
  public goPromptTimer = 0;
  public stageBannerTimer = 0;

  public score = 0;
  public highScore = 0;
  public walletCents = START_WALLET_CENTS;
  public credits = START_CREDITS;
  public egoMultiplier = 1.0;
  public crazyAggro = 0;
  public egoAuditLog: string[] = [];

  public hitStop = 0;
  public screenShake = 0;
  public comboHits = 0;
  public comboDecayTimer = 0;
  public screenFlashColor = '#ffffff';
  public screenFlashAlpha = 0;
  public windowMurderFlash = 0;
  public spotlightX = 320;
  public scorseseCooldown = 0;
  public monsterAmbush: {
    encounterId: string;
    archetype: EnemyArchetype;
    name: string;
    taunt: string;
    transformTimer: number; // > 32 = romantic bedroom intro beside bed; <= 32 = lightning mutation -> full monster fight!
  } | null = null;
  public paused = false;

  public fighters: Fighter[] = [];
  public props: Prop[] = [];
  public hazards: VehicleHazard[] = [];
  public particles: Particle[] = [];
  public lightTrails: LightTrailPoint[] = [];
  public bubbles: SpeechBubble[] = [];
  public damageNumbers: DamageNumber[] = [];
  public pendingEvents: NetGameEvent[] = [];

  // Screen sub-states
  public titleCursor = 0; // 0=SOLO/START, 1=CHAR SELECT, 2=ONLINE CO-OP
  public charSelectCursor: PlayableId = 'paul';
  public stageClearTimer = 0;
  public continueTimer = 600; // 10 seconds at 60Hz

  // Prologue Word-Processor Typing State
  public prologueChoiceIndex = 1;
  public prologuePicked = false;
  public prologueTypedChars = 0;
  public prologueDoneTimer = 0;

  // Cutscene State
  public cutsceneId: string | null = null;
  public cutscenePanelIndex = 0;
  public cutsceneCharReveal = 0;
  private afterCutsceneAction: (() => void) | null = null;

  // Ego Choice State
  public egoEncounterId: string | null = null;
  public egoCursor = 1;
  public egoTimer = 420;
  public egoVotes: Record<number, number> = {};
  public egoResolvedOption: number | null = null;
  public egoResultTimer = 0;

  // Shop State
  public activeShopId: string | null = null;
  public shopVisited = false;
  public shopCursor = 0;
  public shopMessage = '';
  public shopMessageTimer = 0;

  // Playable Stage 7 Finale
  public finale: FinaleState | null = null;

  // Difficulty Mode & On-Demand Live Fever Dream Story Run!
  public difficulty: DifficultyId = 'normal';
  public feverDream: FeverDreamRun | null = null;
  public feverAiStatus: 'idle' | 'generating' | 'live' | 'fallback' = 'idle';
  public feverAiModel = '';
  public onFeverStageNeeded: ((stageIndex: number) => void) | null = null;

  private idSeq = 1;
  private activeSlotConfigs: PlayerSlotConfig[] = [{ slot: 0, charId: 'paul' }];
  private currentMusic = 'title';

  public nextId = (): string => `e${this.idSeq++}`;

  public get difficultyConfig(): DifficultyConfig {
    return DIFFICULTIES[this.difficulty];
  }

  public setDifficulty(id: DifficultyId): void {
    this.difficulty = id;
    if (id !== 'fever_dream') {
      this.feverDream = null;
      this.feverAiStatus = 'idle';
      this.feverAiModel = '';
    }
  }

  public applyLiveFeverStage(stageIndex: number, scenario: LiveFeverScenario, modelLabel: string): boolean {
    if (!this.feverDream) return false;
    const ok = applyLiveFeverScenario(this.feverDream, stageIndex, scenario, modelLabel);
    if (ok) {
      this.feverAiStatus = 'live';
      this.feverAiModel = modelLabel;
      if (this.mode === 'CUTSCENE' && this.stageIndex === stageIndex && this.cutscenePanelIndex === 0) {
        this.cutsceneCharReveal = 0;
      }
    }
    return ok;
  }

  public cycleDifficulty(delta: 1 | -1): void {
    const idx = DIFFICULTY_ORDER.indexOf(this.difficulty);
    const nextIdx = (idx + delta + DIFFICULTY_ORDER.length) % DIFFICULTY_ORDER.length;
    this.difficulty = DIFFICULTY_ORDER[nextIdx];
    this.pendingEvents.push({ type: 'sfx', sfx: this.difficulty === 'fever_dream' ? 'ego_unhinged' : 'pickup' });
  }

  public get activeStages(): StageDef[] {
    return this.feverDream ? this.feverDream.stages : STAGES;
  }

  public get currentStage(): StageDef {
    const list = this.activeStages;
    return list[Math.min(this.stageIndex, list.length - 1)];
  }

  public getCutsceneDef(id: string | null): CutsceneDef | null {
    if (!id) return null;
    return this.feverDream?.cutscenes[id] ?? CUTSCENES[id] ?? null;
  }

  public getEgoEncounterDef(id: string | null): EgoEncounterDef | null {
    if (!id) return null;
    return this.feverDream?.egoEncounters[id] ?? EGO_ENCOUNTERS[id] ?? null;
  }

  public getClockText(): string {
    if (this.mode === 'PROLOGUE_TYPING') return '9:00 PM';
    if (this.mode === 'FINALE' && this.finale) {
      if (this.finale.phase === 'basement_freeze') return '5:45 AM';
      if (this.finale.phase === 'van_escape') return '7:30 AM';
      return '9:00 AM';
    }
    if (this.mode === 'ENDING') return '9:00 AM';
    return this.currentStage.clock;
  }

  public emitMusic(track: string): void {
    if (this.currentMusic === track) return;
    this.currentMusic = track;
    this.pendingEvents.push({ type: 'music', music: track });
  }

  public consumeEvents(): NetGameEvent[] {
    const out = this.pendingEvents;
    this.pendingEvents = [];
    return out;
  }

  public startNewCampaign(
    slots: PlayerSlotConfig[],
    startStageIndex = 0,
    skipPrologue = false,
    feverSeed?: number
  ): void {
    const diff = this.difficultyConfig;
    this.feverDream = diff.randomizeStory ? generateFeverDreamRun(STAGES, feverSeed) : null;
    this.feverAiStatus = this.feverDream ? 'idle' : 'idle';
    this.feverAiModel = '';

    this.activeSlotConfigs = slots.length > 0 ? slots : [{ slot: 0, charId: 'paul' }];
    this.score = 0;
    this.walletCents = diff.startWalletCents ?? START_WALLET_CENTS;
    this.credits = START_CREDITS;
    this.egoMultiplier = 1.0;
    this.crazyAggro = Math.max(0, diff.aggroBonus);
    this.egoAuditLog = [];
    this.stageIndex = startStageIndex;
    this.finale = null;

    this.fighters = this.activeSlotConfigs.map((cfg, idx) =>
      this.createPlayerFighter(cfg.slot, cfg.charId, 120 + idx * 44, 252 + (idx % 2) * 34, cfg.name)
    );

    if (skipPrologue || startStageIndex > 0) {
      this.beginStage(startStageIndex, true);
    } else {
      this.mode = 'PROLOGUE_TYPING';
      this.prologueChoiceIndex = 1;
      this.prologuePicked = false;
      this.prologueTypedChars = 0;
      this.prologueDoneTimer = 0;
      this.emitMusic(diff.randomizeStory ? 'once_in_a_lifetime' : 'mozart');
      // Kick off Stage 1's on-demand AI Fever Dream generation while player types their 9:00 PM prologue!
      if (this.feverDream && this.onFeverStageNeeded) {
        this.feverAiStatus = 'generating';
        this.onFeverStageNeeded(0);
      }
    }
  }

  public dropInPlayer(slot: number, charId: PlayableId, name?: string): Fighter | null {
    if (this.fighters.some((f) => f.team === 'player' && f.slot === slot)) {
      return null;
    }
    if (!this.activeSlotConfigs.some((c) => c.slot === slot)) {
      this.activeSlotConfigs.push({ slot, charId, name });
    }
    const lead = this.fighters.find((f) => f.team === 'player');
    const spawnX = lead ? lead.x - 36 : this.cameraX + 140;
    const spawnY = lead ? Math.min(325, lead.y + 24) : 275;
    const f = this.createPlayerFighter(slot, charId, spawnX, spawnY, name);
    f.invulnTimer = INVULN_RESPAWN_FRAMES;
    this.fighters.push(f);
    this.pendingEvents.push({ type: 'sfx', sfx: 'coin' });
    this.bubbles.push({
      id: this.nextId(),
      x: f.x,
      y: f.y - 78,
      text: `${f.name} DROPPED IN!!`,
      timer: 80,
      maxTimer: 80,
      color: '#2cf2ff',
    });
    return f;
  }

  public createPlayerFighter(
    slot: number,
    charId: PlayableId,
    x: number,
    y: number,
    customName?: string
  ): Fighter {
    const def = PLAYABLE_HEROES[charId];
    return {
      id: `player_${slot}`,
      team: 'player',
      slot,
      archetype: charId,
      name: customName || def.name,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: 1,
      hp: def.maxHp,
      maxHp: def.maxHp,
      panic: 30,
      maxPanic: 100,
      atk: def.atk,
      speed: def.speed,
      grit: def.grit,
      lives: this.difficultyConfig.startLives ?? START_LIVES,
      state: 'idle',
      stateTimer: 0,
      animTime: 0,
      comboStep: 0,
      comboWindow: 0,
      attackBuffered: false,
      hitIds: new Set(),
      invulnTimer: 45,
      flashTimer: 0,
      heldPropId: null,
      grabTargetId: null,
      grabKneesLeft: 0,
      grabTimer: 0,
      isBoss: false,
      aiTimer: 0,
      aiActionCooldown: 0,
      aiRole: 'attacker',
      aiPhase: 1,
      wearStage: 0,
      mohawkCut: false,
      plasterCoat: 0,
      speedBuffTimer: 0,
      lastTapDir: 0,
      lastTapTimer: 0,
      speedTrailTimer: 0,
      koFadeTimer: 0,
    };
  }

  public createEnemyFighter(
    archetype: EnemyArchetype,
    x: number,
    y: number,
    isBoss = false,
    customName?: string
  ): Fighter {
    const base = ENEMY_STATS[archetype];
    const diff = this.difficultyConfig;
    const playerCount = Math.max(1, this.fighters.filter((f) => f.team === 'player').length);
    // Scale boss & enemy HP cleanly for 2-4P online co-op + selected Difficulty Mode!
    const coopScale = 1 + (playerCount - 1) * (isBoss ? 0.55 : 0.22);
    const aggroScale = 1 + this.crazyAggro * 0.04;
    const scaledHp = Math.max(12, Math.round(base.hp * coopScale * aggroScale * diff.enemyHpMult));
    const scaledAtk = Math.max(4, Math.round(base.atk * diff.enemyDmgMult));

    return {
      id: this.nextId(),
      team: 'enemy',
      slot: -1,
      archetype,
      name: customName || base.name,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: -1,
      hp: scaledHp,
      maxHp: scaledHp,
      panic: 0,
      maxPanic: 100,
      atk: scaledAtk,
      speed: base.speed * (diff.aggroBonus > 0 ? 1.08 : diff.aggroBonus < 0 ? 0.92 : 1.0),
      grit: base.grit,
      lives: 1,
      state: 'idle',
      stateTimer: 0,
      animTime: Math.random() * 10,
      comboStep: 0,
      comboWindow: 0,
      attackBuffered: false,
      hitIds: new Set(),
      invulnTimer: 0,
      flashTimer: 0,
      heldPropId: null,
      grabTargetId: null,
      grabKneesLeft: 0,
      grabTimer: 0,
      isBoss,
      aiTimer: Math.random() * 100,
      aiActionCooldown: 28 + Math.floor(Math.random() * 24),
      aiRole: 'flanker',
      aiPhase: 1,
      wearStage: 0,
      mohawkCut: false,
      plasterCoat: 0,
      speedBuffTimer: 0,
      lastTapDir: 0,
      lastTapTimer: 0,
      speedTrailTimer: 0,
      koFadeTimer: 0,
    };
  }

  public beginStage(stageIndex: number, playIntroCutscene = true): void {
    this.stageIndex = stageIndex;
    const st = this.currentStage;
    this.cameraX = 0;
    this.lockMinX = 0;
    this.lockMaxX = st.length;
    this.locked = false;
    this.activeWaveIndex = 0;
    this.goPromptTimer = 95;
    this.stageBannerTimer = 220;
    this.shopVisited = false;
    this.windowMurderFlash = 0;
    this.scorseseCooldown = 0;
    this.monsterAmbush = null;
    this.comboHits = 0;
    this.comboDecayTimer = 0;
    this.hazards = [];
    this.particles = [];
    this.lightTrails = [];
    this.bubbles = [];
    this.damageNumbers = [];

    // Keep players, clear old enemies, apply progressive wear to Paul!
    const players = this.fighters.filter((f) => f.team === 'player');
    players.forEach((p, idx) => {
      p.x = 110 + idx * 42;
      p.y = 252 + (idx % 2) * 34;
      p.z = 0;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.facing = 1;
      p.state = 'idle';
      p.stateTimer = 0;
      p.heldPropId = null;
      p.grabTargetId = null;
      p.hp = Math.min(p.maxHp, Math.max(p.hp, Math.round(p.maxHp * 0.55)));
      if (p.archetype === 'paul') {
        p.wearStage = stageIndex >= 4 ? 3 : stageIndex >= 2 ? 2 : stageIndex >= 1 ? 1 : 0;
        if (stageIndex >= 5) p.mohawkCut = true;
      }
    });
    this.fighters = players;

    // Spawn stage props
    this.props = st.props.map((sp) => this.createProp(sp.kind, sp.x, sp.y, sp.dropKind));

    // In FEVER DREAM mode, request a fresh on-demand AI scenario for this stage!
    if (this.feverDream && this.onFeverStageNeeded) {
      this.feverAiStatus = 'generating';
      this.onFeverStageNeeded(stageIndex);
    }

    if (playIntroCutscene && this.getCutsceneDef(st.introCutsceneId)) {
      this.startCutscene(st.introCutsceneId, () => {
        if (st.egoEncounterId && this.getEgoEncounterDef(st.egoEncounterId) && stageIndex === 0) {
          this.startEgoEncounter(st.egoEncounterId);
        } else {
          this.mode = 'PLAYING';
          this.emitMusic(st.musicTrack);
        }
      });
    } else {
      this.mode = 'PLAYING';
      this.emitMusic(st.musicTrack);
    }
  }

  public startFinaleStage(playIntroCutscene = true): void {
    this.finale = createFinaleState();
    this.hazards = [];
    this.props = [];
    this.particles = [];
    this.lightTrails = [];
    this.bubbles = [];
    this.damageNumbers = [];
    this.cameraX = 0;

    const players = this.fighters.filter((f) => f.team === 'player');
    players.forEach((p, idx) => {
      p.x = 240 + idx * 54;
      p.y = 278 + (idx % 2) * 18;
      p.z = 0;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.state = 'idle';
      p.plasterCoat = 1;
      p.heldPropId = null;
      p.grabTargetId = null;
    });
    this.fighters = players;

    const enterFinale = () => {
      this.mode = 'FINALE';
      this.emitMusic('junes_basement');
    };

    if (playIntroCutscene) {
      this.startCutscene('intro_finale', enterFinale);
    } else {
      enterFinale();
    }
  }

  private createProp(kind: PropKind, x: number, y: number, dropKind?: PropKind): Prop {
    const breakable =
      kind === 'trash_can' || kind === 'phone_booth' || kind === 'amp_stack' || kind === 'flame_barrel';
    const consumable =
      kind === 'coffee' ||
      kind === 'bagel_food' ||
      kind === 'diner_pie' ||
      kind === 'coin_nickel' ||
      kind === 'coin_quarter' ||
      kind === 'dollar_bill';

    return {
      id: this.nextId(),
      kind,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      hp: breakable ? 24 : 1,
      breakable,
      pickupable: !breakable,
      consumable,
      thrown: false,
      ownerTeam: null,
      piercing: kind === 'scream_sculpture',
      damage:
        kind === 'scream_sculpture'
          ? 36
          : kind === 'bar_stool'
          ? 28
          : kind === 'clippers'
          ? 24
          : 22,
      rot: 0,
      hitIds: new Set(),
      dropKind,
      lifeTimer: 99999,
    };
  }

  public startCutscene(cutsceneId: string, onDone: () => void): void {
    const cs = this.getCutsceneDef(cutsceneId);
    if (!cs) {
      onDone();
      return;
    }
    this.mode = 'CUTSCENE';
    this.cutsceneId = cutsceneId;
    this.cutscenePanelIndex = 0;
    this.cutsceneCharReveal = 0;
    this.afterCutsceneAction = onDone;
    this.emitMusic(cs.musicTrack);
    if (cs.panels[0]?.sfx) {
      this.pendingEvents.push({ type: 'sfx', sfx: cs.panels[0].sfx });
    }
  }

  public startEgoEncounter(encounterId: string): void {
    if (!this.getEgoEncounterDef(encounterId)) {
      this.mode = 'PLAYING';
      this.emitMusic(this.currentStage.musicTrack);
      return;
    }
    this.mode = 'EGO_CHOICE';
    this.egoEncounterId = encounterId;
    this.egoCursor = 1;
    // Generous 25-second timer for multi-player voting; solo play NEVER auto-expires!
    this.egoTimer = 1500;
    this.egoVotes = {};
    this.egoResolvedOption = null;
    this.egoResultTimer = 0;
    this.pendingEvents.push({ type: 'sfx', sfx: 'go_chime' });
  }

  public registerEgoVote(slot: number, optionIndex: number): void {
    if (this.mode !== 'EGO_CHOICE' || this.egoResolvedOption !== null) return;
    const enc = this.getEgoEncounterDef(this.egoEncounterId);
    const maxIdx = Math.max(0, (enc?.options.length ?? 4) - 1);
    this.egoVotes[slot] = Math.max(0, Math.min(maxIdx, optionIndex));
  }

  public startMonsterAmbush(
    encounterId: string,
    archetype: EnemyArchetype,
    name: string,
    taunt: string
  ): void {
    this.monsterAmbush = { encounterId, archetype, name, taunt, transformTimer: 75 };
    this.mode = 'PLAYING';
    this.locked = true;
    this.cameraX = 0;
    this.lockMinX = 0;
    this.lockMaxX = VIEW_W;
    this.stageBannerTimer = 0;
    this.hazards = [];
    this.particles = [];
    this.bubbles = [];

    const players = this.fighters.filter((f) => f.team === 'player');
    players.forEach((p, idx) => {
      p.x = 240 + idx * 38;
      p.y = 266 + (idx % 2) * 20;
      p.z = 0;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.facing = 1;
      p.state = 'idle';
      p.stateTimer = 0;
      p.invulnTimer = 85;
    });
    const boss = this.createEnemyFighter(archetype, 400, 268, true, name);
    boss.aiActionCooldown = 78;
    this.fighters = [...players, boss];

    this.screenFlashColor = '#ff4d94';
    this.screenFlashAlpha = 0.28;
    this.screenShake = 4;
    this.emitMusic('junes_basement');
    this.pendingEvents.push({ type: 'sfx', sfx: 'ego_spicy' });
    this.bubbles.push({
      id: this.nextId(),
      x: 256,
      y: 196,
      text: 'PAUL: "WHOA... THIS NIGHT IS FINALLY TURNING AROUND..."',
      timer: 55,
      maxTimer: 55,
      color: '#ff77b7',
    });
  }

  public openShop(shopId: string): void {
    if (!SHOPS[shopId]) return;
    this.mode = 'SHOP';
    this.activeShopId = shopId;
    this.shopVisited = true;
    this.shopCursor = 0;
    this.shopMessage = SHOPS[shopId].greeting;
    this.shopMessageTimer = 180;
    this.pendingEvents.push({ type: 'sfx', sfx: 'register' });
  }

  public buyShopItem(itemIndex: number): boolean {
    if (!this.activeShopId) return false;
    const shop = SHOPS[this.activeShopId];
    const item = shop?.items[itemIndex];
    if (!item) return false;

    if (this.walletCents < item.priceCents) {
      this.shopMessage = `NEED $${(item.priceCents / 100).toFixed(2)}! YOU ONLY HAVE $${(
        this.walletCents / 100
      ).toFixed(2)}!`;
      this.shopMessageTimer = 140;
      this.pendingEvents.push({ type: 'sfx', sfx: 'turnstile' });
      return false;
    }

    if (item.isSubwayGag) {
      this.shopMessage = '"SORRY PAL—FARE JUST JUMPED TO $2.00! HAVE FREE PANIC!"';
      this.shopMessageTimer = 180;
      for (const p of this.fighters) {
        if (p.team === 'player') p.panic = p.maxPanic;
      }
      this.score += Math.round(750 * this.egoMultiplier);
      this.pendingEvents.push({ type: 'sfx', sfx: 'turnstile' });
      return true;
    }

    this.walletCents -= item.priceCents;
    for (const p of this.fighters) {
      if (p.team !== 'player') continue;
      if (item.bonusMaxHp) {
        p.maxHp += item.bonusMaxHp;
        p.hp += item.bonusMaxHp;
      }
      if (item.healHp) {
        p.hp = Math.min(p.maxHp, p.hp + item.healHp);
      }
      if (item.bonusAtk) p.atk += item.bonusAtk;
      if (item.bonusSpeed) p.speed += item.bonusSpeed;
      if (item.bonusGrit) p.grit += item.bonusGrit;
      if (item.speedBuff) p.speedBuffTimer = Math.max(p.speedBuffTimer, item.speedBuff);
    }

    this.shopMessage = `BOUGHT ${item.name}! ${item.description}`;
    this.shopMessageTimer = 160;
    this.pendingEvents.push({ type: 'sfx', sfx: 'register' });
    return true;
  }

  public insertCoin(): void {
    this.credits = Math.min(9, this.credits + 1);
    this.pendingEvents.push({ type: 'sfx', sfx: 'coin' });
  }

  public step(inputs: Map<number, InputState>): void {
    this.tick++;

    // Global Insert Coin button
    for (const inp of inputs.values()) {
      if (inp.pressed & BTN_COIN) {
        this.insertCoin();
      }
    }

    if (this.paused) return;

    if (this.screenShake > 0) {
      this.screenShake *= 0.82;
      if (this.screenShake < 0.25) this.screenShake = 0;
    }
    if (this.screenFlashAlpha > 0) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - 0.045);
    }
    if (this.windowMurderFlash > 0) {
      this.windowMurderFlash = Math.max(0, this.windowMurderFlash - 0.03);
    }
    if (this.goPromptTimer > 0) this.goPromptTimer--;
    if (this.stageBannerTimer > 0 && this.mode === 'PLAYING') this.stageBannerTimer--;
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer--;
      if (this.comboDecayTimer === 0) this.comboHits = 0;
    }

    // Scorsese's sweeping Club Berlin spotlight beam
    this.spotlightX = 320 + Math.sin(this.tick * 0.025) * 230;

    const p0 = inputs.get(0) || { mask: 0, pressed: 0 };

    switch (this.mode) {
      case 'TITLE': {
        this.emitMusic('title');
        if (p0.pressed & BTN_LEFT) {
          this.cycleDifficulty(-1);
        } else if (p0.pressed & BTN_RIGHT) {
          this.cycleDifficulty(1);
        } else if (p0.pressed & BTN_UP) {
          this.titleCursor = (this.titleCursor + 3) % 4;
          this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
        } else if (p0.pressed & BTN_DOWN) {
          this.titleCursor = (this.titleCursor + 1) % 4;
          this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
        } else if (p0.pressed & (BTN_START | BTN_ATTACK | BTN_JUMP)) {
          if (this.titleCursor === 1) {
            // Confirming on Difficulty row cycles difficulty cleanly!
            this.cycleDifficulty(1);
            return;
          }
          this.pendingEvents.push({ type: 'sfx', sfx: 'coin' });
          if (this.titleCursor === 0) {
            this.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, false);
          } else if (this.titleCursor === 2) {
            this.mode = 'CHAR_SELECT';
          } else {
            this.pendingEvents.push({ type: 'bubble', text: 'OPEN_ONLINE_MODAL' });
          }
        }
        return;
      }

      case 'CHAR_SELECT': {
        const order: PlayableId[] = ['paul', 'kiki', 'horst', 'pepe'];
        const curIdx = order.indexOf(this.charSelectCursor);
        if (p0.pressed & BTN_LEFT) {
          this.charSelectCursor = order[(curIdx + order.length - 1) % order.length];
          this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
        } else if (p0.pressed & BTN_RIGHT) {
          this.charSelectCursor = order[(curIdx + 1) % order.length];
          this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
        } else if (p0.pressed & (BTN_START | BTN_ATTACK)) {
          this.pendingEvents.push({ type: 'sfx', sfx: 'coin' });
          this.startNewCampaign([{ slot: 0, charId: this.charSelectCursor }], 0, false);
        }
        return;
      }

      case 'PROLOGUE_TYPING': {
        this.stepPrologueTyping(inputs);
        return;
      }

      case 'CUTSCENE': {
        this.stepCutscene(inputs);
        return;
      }

      case 'EGO_CHOICE': {
        this.stepEgoChoice(inputs);
        return;
      }

      case 'SHOP': {
        this.stepShop(p0);
        return;
      }

      case 'STAGE_CLEAR': {
        this.stageClearTimer--;
        if (this.stageClearTimer <= 0 || (p0.pressed & (BTN_START | BTN_ATTACK))) {
          const finishedStage = this.currentStage;
          const stages = this.activeStages;
          if (this.stageIndex + 1 < stages.length) {
            const nextIdx = this.stageIndex + 1;
            const egoId = stages[nextIdx].egoEncounterId;
            if (egoId && this.getEgoEncounterDef(egoId) && finishedStage.index < stages.length - 1) {
              this.beginStage(nextIdx, true);
              const prevAfter = this.afterCutsceneAction;
              this.afterCutsceneAction = () => {
                if (egoId && this.getEgoEncounterDef(egoId)) {
                  this.startEgoEncounter(egoId);
                } else {
                  prevAfter?.();
                }
              };
            } else {
              this.beginStage(nextIdx, true);
            }
          } else {
            this.startCutscene(this.feverDream ? 'intro_stage7' : 'intro_finale', () => {
              this.startEgoEncounter('ego_june');
            });
          }
        }
        return;
      }

      case 'FINALE': {
        if (!this.finale) {
          this.finale = createFinaleState();
        }
        const players = this.fighters.filter((f) => f.team === 'player');
        const res = stepFinale(
          this.finale,
          players,
          inputs,
          this.pendingEvents,
          this.particles,
          this.bubbles,
          this.nextId
        );
        if (res.bonusScore > 0) {
          this.score += Math.round(res.bonusScore * this.egoMultiplier);
        }
        // Step particles & bubbles inside finale too
        for (const pt of this.particles) {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.z += pt.vz;
          if (pt.kind === 'plaster' || pt.kind === 'spark') {
            pt.vz -= 0.25;
            if (pt.z < 0) {
              pt.z = 0;
              pt.vz *= -0.35;
              pt.vx *= 0.6;
            }
          }
          pt.life--;
          pt.alpha = Math.max(0, pt.life / pt.maxLife);
        }
        this.particles = this.particles.filter((pt) => pt.life > 0);
        for (const b of this.bubbles) b.timer--;
        this.bubbles = this.bubbles.filter((b) => b.timer > 0);

        if (res.completed) {
          this.highScore = Math.max(this.highScore, this.score);
          this.mode = 'ENDING';
          this.emitMusic('mozart');
        }
        return;
      }

      case 'CONTINUE': {
        this.continueTimer--;
        const anyStart = Array.from(inputs.values()).some((i) => (i.pressed & (BTN_START | BTN_ATTACK)) !== 0);
        if (anyStart && this.credits > 0) {
          this.credits--;
          for (const p of this.fighters) {
            if (p.team === 'player') {
              p.lives = START_LIVES;
              p.hp = p.maxHp;
              p.panic = 50;
              p.state = 'idle';
              p.invulnTimer = INVULN_RESPAWN_FRAMES;
            }
          }
          this.mode = 'PLAYING';
          this.pendingEvents.push({ type: 'sfx', sfx: 'coin' });
          return;
        }
        if (this.continueTimer <= 0 || this.credits <= 0) {
          this.highScore = Math.max(this.highScore, this.score);
          this.mode = 'GAME_OVER';
        }
        return;
      }

      case 'GAME_OVER':
      case 'ENDING': {
        if (p0.pressed & (BTN_START | BTN_ATTACK)) {
          this.mode = 'TITLE';
          this.titleCursor = 0;
        }
        return;
      }

      case 'PLAYING': {
        this.stepPlaying(inputs);
        return;
      }
    }
  }

  private stepPrologueTyping(inputs: Map<number, InputState>): void {
    const p0 = inputs.get(0) || { mask: 0, pressed: 0 };
    if (!this.prologuePicked) {
      if (p0.pressed & BTN_UP) {
        this.prologueChoiceIndex = (this.prologueChoiceIndex + 2) % 3;
        this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
      } else if (p0.pressed & BTN_DOWN) {
        this.prologueChoiceIndex = (this.prologueChoiceIndex + 1) % 3;
        this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
      } else if (p0.pressed & (BTN_ATTACK | BTN_START | BTN_JUMP)) {
        const chosen = PROLOGUE_BRAGS[this.prologueChoiceIndex];
        this.prologuePicked = true;
        this.prologueTypedChars = 0;
        this.prologueDoneTimer = 540; // Plenty of time (9s) to mash & read the full rant!
        this.egoMultiplier = Math.min(5, this.egoMultiplier + chosen.egoBoost);
        this.crazyAggro += chosen.crazyBoost;
        this.score += chosen.points;
        this.egoAuditLog.push(chosen.auditBrag);
        this.pendingEvents.push({ type: 'sfx', sfx: chosen.tier === 'unhinged' ? 'ego_unhinged' : 'ego_spicy' });
      }
    } else {
      const target = PROLOGUE_BRAGS[this.prologueChoiceIndex].typingText;
      // Mash any button across all players to type faster and rack up extra word-processor points!
      for (const inp of inputs.values()) {
        if (inp.pressed !== 0) {
          this.prologueTypedChars = Math.min(target.length, this.prologueTypedChars + 6);
          this.score += Math.round(75 * this.egoMultiplier);
          this.pendingEvents.push({ type: 'sfx', sfx: 'typewriter' });
        }
      }
      if (this.tick % 2 === 0) {
        this.prologueTypedChars = Math.min(target.length, this.prologueTypedChars + 1);
      }
      this.prologueDoneTimer--;
      if (
        (this.prologueTypedChars >= target.length && (p0.pressed & (BTN_START | BTN_ATTACK))) ||
        this.prologueDoneTimer <= 0
      ) {
        this.beginStage(0, true);
      }
    }
  }

  private stepCutscene(inputs: Map<number, InputState>): void {
    const cs = this.getCutsceneDef(this.cutsceneId);
    if (!cs) {
      this.afterCutsceneAction?.();
      return;
    }
    const panel = cs.panels[this.cutscenePanelIndex];
    const p0 = inputs.get(0) || { mask: 0, pressed: 0 };

    if (this.cutsceneCharReveal < panel.text.length) {
      this.cutsceneCharReveal += 2;
      if (this.tick % 4 === 0) {
        this.pendingEvents.push({ type: 'sfx', sfx: 'typewriter' });
      }
      if (p0.pressed & (BTN_ATTACK | BTN_JUMP | BTN_START)) {
        this.cutsceneCharReveal = panel.text.length;
      }
    } else if (p0.pressed & (BTN_ATTACK | BTN_JUMP | BTN_START)) {
      if (this.cutscenePanelIndex + 1 < cs.panels.length) {
        this.cutscenePanelIndex++;
        this.cutsceneCharReveal = 0;
        const nextPanel = cs.panels[this.cutscenePanelIndex];
        if (nextPanel.sfx) {
          this.pendingEvents.push({ type: 'sfx', sfx: nextPanel.sfx });
        }
      } else {
        const cb = this.afterCutsceneAction;
        this.afterCutsceneAction = null;
        this.cutsceneId = null;
        cb?.();
      }
    }
  }

  private stepEgoChoice(inputs: Map<number, InputState>): void {
    const enc = this.getEgoEncounterDef(this.egoEncounterId);
    if (!enc) {
      this.mode = 'PLAYING';
      return;
    }
    const p0 = inputs.get(0) || { mask: 0, pressed: 0 };
    const isMultiPlayer = this.fighters.filter((f) => f.team === 'player').length > 1;

    if (this.egoResolvedOption !== null) {
      // Wait for player press in solo (or generous 12s auto-advance in co-op) so you can always finish reading the comeback!
      if (isMultiPlayer) this.egoResultTimer--;
      if ((isMultiPlayer && this.egoResultTimer <= 0) || (p0.pressed & (BTN_ATTACK | BTN_START | BTN_JUMP))) {
        const finishedId = this.egoEncounterId;
        const resolvedOpt = enc.options[this.egoResolvedOption];
        this.egoEncounterId = null;
        this.egoResolvedOption = null;
        if (resolvedOpt?.tier === 'seduce' && resolvedOpt.monsterArchetype) {
          this.startMonsterAmbush(
            finishedId || 'ego_marcy',
            resolvedOpt.monsterArchetype,
            resolvedOpt.monsterName || 'SOHO SUPER-MONSTER',
            resolvedOpt.monsterTaunt || 'I WILL BITE YOUR HEAD OFF!!'
          );
        } else if (finishedId === 'ego_june') {
          this.startFinaleStage(false);
        } else {
          this.mode = 'PLAYING';
          this.stageBannerTimer = 220;
          this.emitMusic(this.currentStage.musicTrack);
        }
      }
      return;
    }

    const optCount = enc.options.length;
    // Only count down automatically in multiplayer co-op; solo play gives you unlimited reading time!
    if (isMultiPlayer && this.egoTimer > 0) {
      this.egoTimer--;
    }
    if (p0.pressed & BTN_UP) {
      this.egoCursor = (this.egoCursor + optCount - 1) % optCount;
      this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
    } else if (p0.pressed & BTN_DOWN) {
      this.egoCursor = (this.egoCursor + 1) % optCount;
      this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
    } else if (p0.pressed & BTN_LEFT) {
      this.egoCursor = this.egoCursor % 2 === 1 ? this.egoCursor - 1 : (this.egoCursor + optCount - 1) % optCount;
      this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
    } else if (p0.pressed & BTN_RIGHT) {
      this.egoCursor = this.egoCursor % 2 === 0 && this.egoCursor + 1 < optCount ? this.egoCursor + 1 : (this.egoCursor + 1) % optCount;
      this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
    }

    // Until Dawn 1-press PANIC / L shortcut: jump straight into KISS -> BEDROOM HORROR LEVEL!
    let quickConfirm = false;
    if ((p0.pressed & BTN_SPECIAL) && optCount >= 4) {
      this.egoCursor = 3;
      quickConfirm = true;
    }

    // Remote players can vote via Up/Down/Attack as well
    for (const [slot, inp] of inputs.entries()) {
      if (slot === 0) continue;
      if (inp.pressed & BTN_UP) {
        this.egoVotes[slot] = ((this.egoVotes[slot] ?? 1) + optCount - 1) % optCount;
      } else if (inp.pressed & BTN_DOWN) {
        this.egoVotes[slot] = ((this.egoVotes[slot] ?? 1) + 1) % optCount;
      }
    }

    if (quickConfirm || (p0.pressed & (BTN_ATTACK | BTN_START | BTN_JUMP)) || (isMultiPlayer && this.egoTimer <= 0)) {
      this.egoVotes[0] = this.egoCursor;
      const counts = new Array<number>(optCount).fill(0);
      for (const v of Object.values(this.egoVotes)) {
        if (v >= 0 && v < optCount) counts[v]++;
      }
      let chosenIdx = this.egoCursor;
      let bestCount = -1;
      for (let i = 0; i < optCount; i++) {
        if (counts[i] >= bestCount) {
          bestCount = counts[i];
          chosenIdx = i;
        }
      }

      const opt = enc.options[chosenIdx];
      this.egoResolvedOption = chosenIdx;
      this.egoResultTimer = 720; // 12 seconds in co-op; unlimited in solo!
      this.egoMultiplier = Math.min(5.0, +(this.egoMultiplier + opt.egoBoost).toFixed(1));
      this.crazyAggro += opt.crazyBoost;
      this.score += Math.round(opt.points * this.egoMultiplier);
      this.egoAuditLog.push(opt.auditLine);

      // Clear tangible stakes for every tier!
      const activePlayers = this.fighters.filter((f) => f.team === 'player');
      if (opt.tier === 'safe') {
        for (const p of activePlayers) p.hp = Math.min(p.maxHp, p.hp + 15);
      } else if (opt.tier === 'spicy') {
        this.walletCents += 35;
        for (const p of activePlayers) p.panic = Math.min(p.maxPanic, p.panic + 35);
      } else if (opt.tier === 'unhinged') {
        this.walletCents += 75;
        for (const p of activePlayers) p.panic = p.maxPanic;
      } else if (opt.tier === 'seduce') {
        // Kissing her grants full adrenaline Panic for the terrifying Super-Monster fight ahead!
        for (const p of activePlayers) p.panic = p.maxPanic;
        this.screenFlashColor = '#ff1744';
        this.screenFlashAlpha = 0.45;
        this.screenShake = 8;
      }

      this.pendingEvents.push({
        type: 'sfx',
        sfx: opt.tier === 'unhinged' ? 'ego_unhinged' : opt.tier === 'spicy' ? 'ego_spicy' : 'pickup',
      });
      if (opt.tier === 'unhinged') {
        this.screenShake = 6;
      }
    }
  }

  private stepShop(p0: InputState): void {
    const shop = this.activeShopId ? SHOPS[this.activeShopId] : null;
    if (!shop) {
      this.mode = 'PLAYING';
      return;
    }
    if (this.shopMessageTimer > 0) this.shopMessageTimer--;
    const totalRows = shop.items.length + 1; // last row = EXIT TO SOHO
    if (p0.pressed & BTN_UP) {
      this.shopCursor = (this.shopCursor + totalRows - 1) % totalRows;
      this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
    } else if (p0.pressed & BTN_DOWN) {
      this.shopCursor = (this.shopCursor + 1) % totalRows;
      this.pendingEvents.push({ type: 'sfx', sfx: 'pickup' });
    } else if (p0.pressed & (BTN_ATTACK | BTN_START)) {
      if (this.shopCursor === shop.items.length) {
        this.activeShopId = null;
        this.mode = 'PLAYING';
        this.pendingEvents.push({ type: 'sfx', sfx: 'go_chime' });
      } else {
        this.buyShopItem(this.shopCursor);
      }
    } else if (p0.pressed & BTN_JUMP) {
      this.activeShopId = null;
      this.mode = 'PLAYING';
    }
  }

  private stepPlaying(inputs: Map<number, InputState>): void {
    // Hitstop freeze frames for ultra-punchy Konami/Streets of Rage arcade impact!
    if (this.hitStop > 0) {
      this.hitStop--;
      return;
    }

    const st = this.currentStage;
    const feverBarks = this.feverDream?.koBarks;
    const combatCtx: CombatContext = {
      fighters: this.fighters,
      props: this.props,
      hazards: this.hazards,
      particles: this.particles,
      lightTrails: this.lightTrails,
      bubbles: this.bubbles,
      damageNumbers: this.damageNumbers,
      events: this.pendingEvents,
      lockMinX: this.lockMinX,
      lockMaxX: this.lockMaxX,
      egoMultiplier: this.egoMultiplier * this.difficultyConfig.scoreMult,
      walletCents: this.walletCents,
      score: this.score,
      hitStop: this.hitStop,
      screenShake: this.screenShake,
      comboHits: this.comboHits,
      comboDecayTimer: this.comboDecayTimer,
      nextId: this.nextId,
      pickKoBark: (arch: string) =>
        feverBarks && feverBarks.length > 0
          ? feverBarks[Math.floor(Math.random() * feverBarks.length)]
          : pickKoBark(arch),
    };

    // 1. Apply player inputs & check player lives/respawns
    const players = this.fighters.filter((f) => f.team === 'player');
    for (const p of players) {
      if (p.state === 'ko') {
        if (p.stateTimer > 0) {
          p.stateTimer--;
        } else if (p.lives > 1) {
          p.lives--;
          p.hp = p.maxHp;
          p.panic = Math.max(p.panic, 40);
          p.state = 'idle';
          p.z = 90;
          p.vz = 0;
          p.invulnTimer = INVULN_RESPAWN_FRAMES;
          this.pendingEvents.push({ type: 'sfx', sfx: 'go_chime' });
        }
        continue;
      }
      const inp = inputs.get(p.slot) || { mask: 0, pressed: 0 };
      applyPlayerInput(combatCtx, p, inp);
    }

    // Bedroom Horror Level Transformation Sequence (75 -> 0): romantic beat beside bed -> lightning mutation!
    if (this.monsterAmbush && this.monsterAmbush.transformTimer > 0) {
      this.monsterAmbush.transformTimer--;
      const boss = this.fighters.find((f) => f.team === 'enemy');
      if (boss) {
        boss.animTime += 1 / 60;
        boss.vx = 0;
        boss.vy = 0;
        boss.state = 'idle';
      }
      for (const p of players) {
        p.animTime += 1 / 60;
      }
      if (this.monsterAmbush.transformTimer === 32) {
        this.screenFlashColor = '#ff1744';
        this.screenFlashAlpha = 0.65;
        this.screenShake = 12;
        this.emitMusic('softee_boss');
        this.pendingEvents.push({ type: 'sfx', sfx: 'ego_unhinged' });
        if (boss) {
          boss.x = 468;
          boss.state = 'windup';
          boss.stateTimer = 20;
        }
        for (const p of players) {
          p.x = Math.min(p.x, 180);
        }
        this.bubbles.push({
          id: this.nextId(),
          x: boss?.x ?? 450,
          y: 174,
          text: `${this.monsterAmbush.name}: ${this.monsterAmbush.taunt}`,
          timer: 145,
          maxTimer: 145,
          color: '#ff2e88',
        });
      }
      return;
    }

    // 2. Enemy AI, Combat Physics, Hazards
    stepEnemyAI(combatCtx, this.crazyAggro);
    stepCombatAndPhysics(combatCtx);
    stepHazards(combatCtx);

    // Sync mutated arrays & primitives back from combatCtx
    this.fighters = combatCtx.fighters;
    this.props = combatCtx.props;
    this.hazards = combatCtx.hazards;
    this.particles = combatCtx.particles;
    this.lightTrails = combatCtx.lightTrails;
    this.bubbles = combatCtx.bubbles;
    this.damageNumbers = combatCtx.damageNumbers;
    this.walletCents = combatCtx.walletCents;
    this.score = combatCtx.score;
    this.hitStop = combatCtx.hitStop;
    this.screenShake = combatCtx.screenShake;

    // Responsive wet/dry footsteps synced to lead player walk/run stride + low-HP tension heartbeat!
    const leadPlayer = this.fighters.find((f) => f.team === 'player' && f.state !== 'ko');
    if (leadPlayer) {
      if (leadPlayer.z === 0 && (leadPlayer.state === 'walk' || leadPlayer.state === 'run')) {
        const stepEvery = leadPlayer.state === 'run' ? 11 : 17;
        if (this.tick % stepEvery === 0) {
          const wet = this.currentStage.rainIntensity > 0.35;
          this.pendingEvents.push({ type: 'sfx', sfx: wet ? 'footstep_wet' : 'footstep' });
        }
      }
      if (leadPlayer.hp > 0 && leadPlayer.hp <= leadPlayer.maxHp * 0.25 && this.tick % 56 === 0) {
        this.pendingEvents.push({ type: 'sfx', sfx: 'heartbeat' });
      }
      // Periodic surreal hallucination whisper in FEVER DREAM mode!
      if (this.feverDream && this.tick % 320 === 160 && this.bubbles.length < 5) {
        const line = this.feverDream.stressBarks[Math.floor((this.tick / 320) % this.feverDream.stressBarks.length)];
        this.bubbles.push({
          id: this.nextId(),
          x: leadPlayer.x,
          y: leadPlayer.y - 78,
          text: line,
          timer: 88,
          maxTimer: 88,
          color: '#ff2e88',
        });
      }
    }

    // Martin Scorsese & 1980s NYC Background Cameo Interactions ("DIRECTOR / CAMEO BLESSING")!
    if (this.scorseseCooldown > 0) this.scorseseCooldown--;
    const scorseseX = getScorseseCameoX(st.theme);
    const nycCameo = scorseseX === null ? getNycCameo(st.theme) : null;
    const activeCameoX = scorseseX ?? nycCameo?.worldX ?? null;
    if (!this.monsterAmbush && activeCameoX !== null && this.scorseseCooldown <= 0) {
      const nearCameo = players.filter(
        (p) => p.state !== 'ko' && Math.abs(p.x - activeCameoX) < 88 && p.y <= 240
      );
      if (nearCameo.length > 0) {
        this.scorseseCooldown = 540;
        this.screenShake = Math.max(this.screenShake, 5);
        this.screenFlashColor = '#ffffff';
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.22);
        this.pendingEvents.push({ type: 'sfx', sfx: 'ego_unhinged' });
        for (const p of nearCameo) {
          p.panic = Math.min(100, p.panic + 35);
          this.score += Math.round(500 * this.egoMultiplier);
        }
        for (const enemy of this.fighters) {
          if (enemy.team === 'enemy' && enemy.state !== 'ko' && Math.abs(enemy.x - activeCameoX) < 165) {
            enemy.flashTimer = 12;
            enemy.vx += enemy.x >= activeCameoX ? 3.5 : -3.5;
          }
        }
        for (let i = 0; i < 14; i++) {
          const ang = (Math.PI * 2 * i) / 14;
          this.particles.push({
            x: activeCameoX + (Math.random() - 0.5) * 28,
            y: 196,
            z: 22 + Math.random() * 14,
            vx: Math.cos(ang) * (1.8 + Math.random() * 2.2),
            vy: (Math.random() - 0.5) * 0.8,
            vz: 2.2 + Math.random() * 2.4,
            color: i % 3 === 0 ? '#2cf2ff' : i % 3 === 1 ? '#ffae34' : '#ffffff',
            size: 3,
            alpha: 1,
            life: 24 + Math.floor(Math.random() * 14),
            maxLife: 38,
            kind: 'spark',
          });
        }
        const cameoText = scorseseX !== null
          ? `MARTY: ${getScorseseRant(this.tick)} (+35 PANIC!)`
          : `${nycCameo!.speaker.split(' ')[0]}: ${getNycCameoLine(nycCameo!, this.tick)} (+35 PANIC!)`;
        this.bubbles.push({
          id: this.nextId(),
          x: activeCameoX,
          y: 162,
          text: cameoText,
          timer: 130,
          maxTimer: 130,
          color: nycCameo?.accentColor ?? '#ffae34',
        });
      }
    }
    this.comboHits = combatCtx.comboHits;
    this.comboDecayTimer = combatCtx.comboDecayTimer;

    // 3. CYOA Super-Monster Ambush Outcomes (Head-Bite Nightmare Snapback vs. Secret Shortcut Victory!)
    if (this.monsterAmbush) {
      const ambush = this.monsterAmbush;
      const anyPlayerStanding = players.some((p) => p.state !== 'ko');
      if (!anyPlayerStanding) {
        // SHE BIT YOUR HEAD OFF!! Surreal Kafka Nightmare Snapback right back to the SAME street!
        this.monsterAmbush = null;
        this.locked = false;
        this.hazards = [];
        this.fighters = players;
        this.walletCents = Math.max(0, this.walletCents - 25);
        this.screenFlashColor = '#ff1744';
        this.screenFlashAlpha = 0.65;
        this.screenShake = 14;
        this.egoAuditLog.push(`HEAD BITTEN OFF BY ${ambush.name} -> WOKE UP IN SAME SPOT!`);
        this.pendingEvents.push({ type: 'sfx', sfx: 'ego_unhinged' });

        players.forEach((p, idx) => {
          p.hp = Math.max(20, Math.round(p.maxHp * 0.55));
          p.state = 'idle';
          p.stateTimer = 0;
          p.z = 0;
          p.vx = 0;
          p.vy = 0;
          p.vz = 0;
          p.x = 120 + idx * 42;
          p.y = 266 + (idx % 2) * 24;
          p.invulnTimer = 95;
        });

        this.bubbles.push({
          id: this.nextId(),
          x: players[0]?.x ?? 160,
          y: 196,
          text: `CHOMP!! ${ambush.name} BIT YOUR HEAD OFF!!`,
          timer: 135,
          maxTimer: 135,
          color: '#ff2e88',
        });
        this.bubbles.push({
          id: this.nextId(),
          x: (players[0]?.x ?? 160) + 12,
          y: 226,
          text: 'PAUL: *GASP!!* WAS THAT A NIGHTMARE?! STILL IN THE SAME SPOT (-$0.25)!',
          timer: 175,
          maxTimer: 175,
          color: '#2cf2ff',
        });

        if (ambush.encounterId === 'ego_june') {
          this.startFinaleStage(false);
        } else {
          this.emitMusic(st.musicTrack);
        }
        return;
      }

      const livingMonsters = this.fighters.filter((f) => f.team === 'enemy' && f.state !== 'ko');
      if (livingMonsters.length === 0) {
        // BEDROOM HORROR SURVIVED!! KICK OPEN THE DOOR & GO BACK OUT INTO THE SOHO STREET!
        this.monsterAmbush = null;
        this.locked = false;
        this.hazards = [];
        this.fighters = players;
        this.walletCents += 150;
        this.egoMultiplier = Math.min(5.0, +(this.egoMultiplier + 1.0).toFixed(1));
        this.score += Math.round(10000 * this.egoMultiplier);
        this.egoAuditLog.push(`SURVIVED ${ambush.name}'S BEDROOM -> ESCAPED TO STREET!!`);
        this.screenFlashColor = '#46ff8a';
        this.screenFlashAlpha = 0.45;
        this.screenShake = 10;
        this.pendingEvents.push({ type: 'sfx', sfx: 'stage_clear' });

        players.forEach((p, idx) => {
          p.hp = p.maxHp;
          p.panic = p.maxPanic;
          p.state = 'idle';
          p.stateTimer = 0;
          p.x = 128 + idx * 42;
          p.y = 266 + (idx % 2) * 24;
          p.invulnTimer = 70;
        });
        this.bubbles.push({
          id: this.nextId(),
          x: players[0]?.x ?? 200,
          y: 190,
          text: `ESCAPED ${ambush.name}'S BEDROOM!! +$1.50 & FULL HP -> OUT TO THE STREET!!`,
          timer: 190,
          maxTimer: 190,
          color: '#46ff8a',
        });

        if (ambush.encounterId === 'ego_june') {
          this.startFinaleStage(false);
          if (this.finale) this.finale.plasterArmor = 4;
        } else {
          // Go straight back out into the SoHo street level!
          this.mode = 'PLAYING';
          this.stageBannerTimer = 180;
          this.emitMusic(st.musicTrack);
        }
        return;
      }
    }

    // 3b. Check if all players are KO'd with 0 extra lives
    const alivePlayers = this.fighters.filter((f) => f.team === 'player' && (f.state !== 'ko' || f.lives > 1));
    if (alivePlayers.length === 0) {
      this.mode = 'CONTINUE';
      this.continueTimer = 600;
      return;
    }

    // 4. Camera scrolling & Shop doorway trigger
    const leadX = Math.max(...players.map((p) => p.x));
    const avgX = players.reduce((acc, p) => acc + p.x, 0) / Math.max(1, players.length);

    if (!this.locked) {
      const targetCam = Math.max(0, Math.min(st.length - VIEW_W, avgX - VIEW_W * 0.4));
      this.cameraX += (targetCam - this.cameraX) * 0.14;
      this.lockMinX = this.cameraX;
      this.lockMaxX = st.length;

      // Optional mid-stage River City Ransom Diner / Bar / Coat-Check Shop!
      if (st.shopId && st.shopTriggerX && !this.shopVisited && Math.abs(leadX - st.shopTriggerX) < 38) {
        const nearTopDoor = players.some((p) => p.y < 226);
        if (nearTopDoor) {
          this.openShop(st.shopId);
          return;
        }
      }

      // Check wave lock trigger
      const nextWave = st.waves[this.activeWaveIndex];
      if (nextWave && leadX >= nextWave.triggerX) {
        this.triggerWave(nextWave);
      }
    } else {
      // Smoothly center camera into locked wave arena
      const targetCam = this.lockMinX;
      this.cameraX += (targetCam - this.cameraX) * 0.12;

      // Check if all living enemies in this wave (plus Mister Softee truck if active) are cleared!
      const livingEnemies = this.fighters.filter((f) => f.team === 'enemy' && f.state !== 'ko');
      const livingSoftee = this.hazards.some((h) => h.kind === 'mister_softee' && h.hp > 0);
      if (livingEnemies.length === 0 && !livingSoftee) {
        this.locked = false;
        this.hazards = [];
        this.activeWaveIndex++;
        this.goPromptTimer = 115;
        this.pendingEvents.push({ type: 'sfx', sfx: 'go_chime' });

        if (this.activeWaveIndex >= st.waves.length) {
          // Stage Complete!!
          this.mode = 'STAGE_CLEAR';
          this.stageClearTimer = 190;
          addScore(combatCtx, 2500);
          this.score = combatCtx.score;
          this.pendingEvents.push({ type: 'sfx', sfx: 'stage_clear' });
          for (const p of players) {
            if (p.state !== 'ko') p.state = 'victory';
          }
        }
      }
    }
  }

  private triggerWave(wave: StageDef['waves'][number]): void {
    this.locked = true;
    this.lockMinX = wave.lockMinX;
    this.lockMaxX = wave.lockMaxX;

    // Spawn wave enemies
    for (const sp of wave.enemies) {
      const spawnX =
        sp.side === 'left'
          ? wave.lockMinX - 24
          : sp.side === 'right'
          ? wave.lockMaxX + 24
          : wave.lockMinX + sp.offsetX;
      const e = this.createEnemyFighter(sp.archetype, spawnX, sp.y, Boolean(sp.isBoss), sp.name);
      this.fighters.push(e);
    }

    // Extra Crazy-Aggro bonus enforcer if player talked extra dirty in Ego Choices!
    if (this.crazyAggro >= 3 && !wave.isBossWave) {
      const bonus = this.createEnemyFighter('vigilante', wave.lockMaxX + 40, 275, false, 'JEALOUS EX-RIVAL');
      this.fighters.push(bonus);
    }

    // Stage-specific environmental hazards & dramatic movie events!
    if (wave.hazardKind === 'checker_cab') {
      this.hazards.push({
        id: this.nextId(),
        kind: 'checker_cab',
        x: wave.lockMaxX + 140,
        y: 268,
        vx: -9.6,
        width: 118,
        height: 46,
        telegraphTimer: 110,
        active: false,
        facing: -1,
        damage: 20,
        hp: 9999,
        maxHp: 9999,
        windowOpen: false,
        phaseTimer: 0,
        passCount: 0,
        hitIds: new Set(),
      });
    } else if (wave.hazardKind === 'subway_steam') {
      this.hazards.push({
        id: this.nextId(),
        kind: 'subway_steam',
        x: (wave.lockMinX + wave.lockMaxX) * 0.5,
        y: 266,
        vx: 0,
        width: 48,
        height: 70,
        telegraphTimer: 0,
        active: false,
        facing: 1,
        damage: 12,
        hp: 9999,
        maxHp: 9999,
        windowOpen: false,
        phaseTimer: 40,
        passCount: 0,
        hitIds: new Set(),
      });
    } else if (wave.hazardKind === 'mister_softee') {
      this.hazards.push({
        id: this.nextId(),
        kind: 'mister_softee',
        x: wave.lockMaxX + 150,
        y: 256,
        vx: -6.8,
        width: 148,
        height: 68,
        telegraphTimer: 95,
        active: false,
        facing: -1,
        damage: 24,
        hp: 240,
        maxHp: 240,
        windowOpen: false,
        phaseTimer: 0,
        passCount: 0,
        hitIds: new Set(),
      });
    }

    if (wave.specialEvent === 'window_murder') {
      // Live Window Murder muzzle flash illuminating the alley in blood-red!!
      this.windowMurderFlash = 1.0;
      this.screenShake = 8;
      this.pendingEvents.push({ type: 'sfx', sfx: 'gunshot' });
      this.pendingEvents.push({ type: 'window_murder' });
      this.bubbles.push({
        id: this.nextId(),
        x: wave.lockMinX + 320,
        y: 165,
        text: 'BLAM!! SOMEONE JUST GOT SHOT IN THAT WINDOW!!',
        timer: 130,
        maxTimer: 130,
        color: '#ff3b3b',
      });
    }

    if (wave.isBossWave) {
      this.emitMusic(this.currentStage.bossMusicTrack);
      this.pendingEvents.push({ type: 'sfx', sfx: 'boss_alarm' });
    } else {
      this.pendingEvents.push({ type: 'sfx', sfx: 'wave_ambush' });
    }
  }

  public exportSnapshot(): NetSnapshot {
    const boss = this.fighters.find((f) => f.team === 'enemy' && f.isBoss && f.state !== 'ko');
    return {
      tick: this.tick,
      mode: this.mode,
      stageIndex: this.stageIndex,
      cameraX: Math.round(this.cameraX),
      lockMinX: Math.round(this.lockMinX),
      lockMaxX: Math.round(this.lockMaxX),
      locked: this.locked,
      goPromptTimer: this.goPromptTimer,
      score: this.score,
      walletCents: this.walletCents,
      credits: this.credits,
      egoMultiplier: this.egoMultiplier,
      egoLabel: getEgoLabel(this.egoMultiplier),
      crazyAggro: this.crazyAggro,
      clockText: this.getClockText(),
      hitStop: this.hitStop,
      screenShake: this.screenShake,
      windowMurderFlash: this.windowMurderFlash,
      spotlightX: Math.round(this.spotlightX),
      bossId: boss ? boss.id : null,
      fighters: this.fighters.map((f) => ({
        id: f.id,
        team: f.team,
        slot: f.slot,
        archetype: f.archetype,
        name: f.name,
        x: Math.round(f.x * 10) / 10,
        y: Math.round(f.y * 10) / 10,
        z: Math.round(f.z * 10) / 10,
        vx: f.vx,
        vy: f.vy,
        vz: f.vz,
        facing: f.facing,
        hp: f.hp,
        maxHp: f.maxHp,
        panic: Math.round(f.panic),
        lives: f.lives,
        state: f.state,
        stateTimer: f.stateTimer,
        animTime: Math.round(f.animTime * 100) / 100,
        invulnTimer: f.invulnTimer,
        flashTimer: f.flashTimer,
        wearStage: f.wearStage,
        mohawkCut: f.mohawkCut,
        plasterCoat: f.plasterCoat,
        heldPropKind: f.heldPropId ? this.props.find((p) => p.id === f.heldPropId)?.kind ?? null : null,
        isBoss: f.isBoss,
      })),
      props: this.props.map((p) => ({
        id: p.id,
        kind: p.kind,
        x: Math.round(p.x),
        y: Math.round(p.y),
        z: Math.round(p.z),
        vx: p.vx,
        vy: p.vy,
        vz: p.vz,
        hp: p.hp,
        thrown: p.thrown,
        rot: Math.round(p.rot * 100) / 100,
      })),
      hazards: this.hazards.map((h) => ({
        id: h.id,
        kind: h.kind,
        x: Math.round(h.x),
        y: Math.round(h.y),
        vx: h.vx,
        width: h.width,
        height: h.height,
        telegraphTimer: h.telegraphTimer,
        active: h.active,
        facing: h.facing,
        hp: h.hp,
        maxHp: h.maxHp,
        windowOpen: h.windowOpen,
      })),
      bubbles: this.bubbles.map((b) => ({
        id: b.id,
        x: Math.round(b.x),
        y: Math.round(b.y),
        text: b.text,
        timer: b.timer,
        color: b.color,
      })),
      cutscene:
        this.mode === 'CUTSCENE' && this.cutsceneId
          ? {
              id: this.cutsceneId,
              panelIndex: this.cutscenePanelIndex,
              charReveal: this.cutsceneCharReveal,
            }
          : undefined,
      egoChoice:
        this.mode === 'EGO_CHOICE' && this.egoEncounterId
          ? {
              encounterId: this.egoEncounterId,
              selectedIndex: this.egoCursor,
              timer: this.egoTimer,
              votes: { ...this.egoVotes },
              resolvedOption: this.egoResolvedOption,
              resultTimer: this.egoResultTimer,
              typingChars: this.prologueTypedChars,
              typingTarget: '',
            }
          : undefined,
      shop:
        this.mode === 'SHOP' && this.activeShopId
          ? {
              shopId: this.activeShopId,
              cursor: this.shopCursor,
              message: this.shopMessage,
              messageTimer: this.shopMessageTimer,
            }
          : undefined,
      finale: this.finale
        ? {
            phase: this.finale.phase,
            timer: this.finale.timer,
            airMeter: Math.round(this.finale.airMeter),
            flashlightX: Math.round(this.finale.flashlightX),
            flashlightDir: this.finale.flashlightDir,
            flashlightWidth: this.finale.flashlightWidth,
            caughtTimer: this.finale.caughtTimer,
            plasterArmor: this.finale.plasterArmor,
            doorHp: this.finale.doorHp,
            doorMaxHp: this.finale.doorMaxHp,
            potholeTimer: this.finale.potholeTimer,
            shattered: this.finale.shattered,
            gateOpen: this.finale.gateOpen,
            officeProgress: this.finale.officeProgress,
            seated: this.finale.seated,
            typedChars: this.finale.typedChars,
            cameraZoom: this.finale.cameraZoom,
            vanObstacles: this.finale.vanObstacles.map((o) => ({ ...o })),
          }
        : undefined,
    };
  }

  public applyRemoteSnapshot(snap: NetSnapshot): void {
    this.tick = snap.tick;
    this.mode = snap.mode as GameMode;
    this.stageIndex = snap.stageIndex;
    this.cameraX = this.cameraX + (snap.cameraX - this.cameraX) * 0.45;
    this.lockMinX = snap.lockMinX;
    this.lockMaxX = snap.lockMaxX;
    this.locked = snap.locked;
    this.goPromptTimer = snap.goPromptTimer;
    this.score = snap.score;
    this.walletCents = snap.walletCents;
    this.credits = snap.credits;
    this.egoMultiplier = snap.egoMultiplier;
    this.crazyAggro = snap.crazyAggro;
    this.screenShake = snap.screenShake;
    this.windowMurderFlash = snap.windowMurderFlash;
    this.spotlightX = snap.spotlightX;

    // Smooth position interpolation for online guest fluidity!
    const prevById = new Map(this.fighters.map((f) => [f.id, f]));
    this.fighters = snap.fighters.map((sf) => {
      const prev = prevById.get(sf.id);
      const lerpX = prev && Math.abs(prev.x - sf.x) < 120 ? prev.x + (sf.x - prev.x) * 0.55 : sf.x;
      const lerpY = prev && Math.abs(prev.y - sf.y) < 80 ? prev.y + (sf.y - prev.y) * 0.55 : sf.y;
      const lerpZ = prev ? prev.z + (sf.z - prev.z) * 0.6 : sf.z;
      return {
        id: sf.id,
        team: sf.team,
        slot: sf.slot,
        archetype: sf.archetype as Fighter['archetype'],
        name: sf.name,
        x: lerpX,
        y: lerpY,
        z: lerpZ,
        vx: sf.vx,
        vy: sf.vy,
        vz: sf.vz,
        facing: sf.facing,
        hp: sf.hp,
        maxHp: sf.maxHp,
        panic: sf.panic,
        maxPanic: 100,
        atk: 12,
        speed: 3,
        grit: 2,
        lives: sf.lives,
        state: sf.state as Fighter['state'],
        stateTimer: sf.stateTimer,
        animTime: sf.animTime,
        comboStep: 0,
        comboWindow: 0,
        attackBuffered: false,
        hitIds: new Set(),
        invulnTimer: sf.invulnTimer,
        flashTimer: sf.flashTimer,
        heldPropId: sf.heldPropKind ? `held_${sf.id}` : null,
        grabTargetId: null,
        grabKneesLeft: 0,
        grabTimer: 0,
        isBoss: sf.isBoss,
        aiTimer: 0,
        aiActionCooldown: 0,
        aiRole: 'attacker',
        aiPhase: 1,
        wearStage: sf.wearStage as 0 | 1 | 2 | 3,
        mohawkCut: sf.mohawkCut,
        plasterCoat: sf.plasterCoat,
        speedBuffTimer: 0,
        lastTapDir: 0,
        lastTapTimer: 0,
        speedTrailTimer: 0,
        koFadeTimer: 0,
      };
    });

    this.props = snap.props.map((sp) => ({
      id: sp.id,
      kind: sp.kind as PropKind,
      x: sp.x,
      y: sp.y,
      z: sp.z,
      vx: sp.vx,
      vy: sp.vy,
      vz: sp.vz,
      hp: sp.hp,
      breakable: false,
      pickupable: true,
      consumable: false,
      thrown: sp.thrown,
      ownerTeam: null,
      piercing: false,
      damage: 20,
      rot: sp.rot,
      hitIds: new Set(),
      lifeTimer: 100,
    }));

    this.hazards = snap.hazards.map((sh) => ({
      id: sh.id,
      kind: sh.kind as VehicleHazard['kind'],
      x: sh.x,
      y: sh.y,
      vx: sh.vx,
      width: sh.width,
      height: sh.height,
      telegraphTimer: sh.telegraphTimer,
      active: sh.active,
      facing: sh.facing,
      damage: 20,
      hp: sh.hp,
      maxHp: sh.maxHp,
      windowOpen: sh.windowOpen,
      phaseTimer: 0,
      passCount: 0,
      hitIds: new Set(),
    }));

    this.bubbles = snap.bubbles.map((b) => ({
      id: b.id,
      x: b.x,
      y: b.y,
      text: b.text,
      timer: b.timer,
      maxTimer: 90,
      color: b.color,
    }));

    if (snap.cutscene) {
      this.cutsceneId = snap.cutscene.id;
      this.cutscenePanelIndex = snap.cutscene.panelIndex;
      this.cutsceneCharReveal = snap.cutscene.charReveal;
    }
    if (snap.egoChoice) {
      this.egoEncounterId = snap.egoChoice.encounterId;
      this.egoCursor = snap.egoChoice.selectedIndex;
      this.egoTimer = snap.egoChoice.timer;
      this.egoVotes = snap.egoChoice.votes;
      this.egoResolvedOption = snap.egoChoice.resolvedOption;
      this.egoResultTimer = snap.egoChoice.resultTimer;
    }
    if (snap.shop) {
      this.activeShopId = snap.shop.shopId;
      this.shopCursor = snap.shop.cursor;
      this.shopMessage = snap.shop.message;
      this.shopMessageTimer = snap.shop.messageTimer;
    }
    if (snap.finale) {
      if (!this.finale) this.finale = createFinaleState();
      this.finale.phase = snap.finale.phase;
      this.finale.timer = snap.finale.timer;
      this.finale.airMeter = snap.finale.airMeter;
      this.finale.flashlightX = snap.finale.flashlightX;
      this.finale.flashlightDir = snap.finale.flashlightDir;
      this.finale.flashlightWidth = snap.finale.flashlightWidth;
      this.finale.caughtTimer = snap.finale.caughtTimer;
      this.finale.plasterArmor = snap.finale.plasterArmor;
      this.finale.doorHp = snap.finale.doorHp;
      this.finale.doorMaxHp = snap.finale.doorMaxHp;
      this.finale.potholeTimer = snap.finale.potholeTimer;
      this.finale.shattered = snap.finale.shattered;
      this.finale.gateOpen = snap.finale.gateOpen;
      this.finale.officeProgress = snap.finale.officeProgress;
      this.finale.seated = snap.finale.seated;
      this.finale.typedChars = snap.finale.typedChars;
      this.finale.cameraZoom = snap.finale.cameraZoom;
      this.finale.vanObstacles = snap.finale.vanObstacles.map((o) => ({
        x: o.x,
        y: o.y,
        vx: o.vx,
        kind: o.kind as 'tv' | 'scream' | 'paint',
      }));
    }
  }
}
