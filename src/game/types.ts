import type { PlayableId, NetGameEvent } from '../net/protocol';

export type { PlayableId, NetGameEvent };

export type EnemyArchetype =
  | 'punk'
  | 'clipper_punk'
  | 'cabbie_thug'
  | 'bouncer'
  | 'burglar'
  | 'vigilante'
  | 'bar_regular'
  | 'art_freak'
  | 'boss_cabbie'
  | 'boss_neil'
  | 'boss_pepe'
  | 'boss_julie'
  | 'boss_kafka_doorman'
  | 'boss_alley_gunman'
  | 'boss_mohawk_queen'
  | 'boss_gail'
  | 'monster_marcy'
  | 'monster_kiki'
  | 'monster_julie'
  | 'monster_punk'
  | 'monster_gail'
  | 'monster_june';

export type FighterArchetype = PlayableId | EnemyArchetype;

export type FighterState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'attack4'
  | 'runAttack'
  | 'jump'
  | 'jumpKick'
  | 'grabHold'
  | 'grabbed'
  | 'throw'
  | 'special'
  | 'hadouken'
  | 'shoryuken'
  | 'tatsumaki'
  | 'pickup'
  | 'throwItem'
  | 'hurt'
  | 'knockdown'
  | 'getup'
  | 'ko'
  | 'victory'
  | 'windup';

export type PropKind =
  | 'plaster_bagel'
  | 'tropic_book'
  | 'scream_sculpture'
  | 'clippers'
  | 'bar_stool'
  | 'coaster_shuriken'
  | 'ice_bomb'
  | 'hadouken_orb'
  | 'trash_can'
  | 'phone_booth'
  | 'amp_stack'
  | 'flame_barrel'
  | 'coffee'
  | 'bagel_food'
  | 'diner_pie'
  | 'coin_nickel'
  | 'coin_quarter'
  | 'dollar_bill';

export type HazardKind =
  | 'checker_cab'
  | 'subway_steam'
  | 'gunshot_line'
  | 'mosh_rush'
  | 'mister_softee';

export type GameMode =
  | 'TITLE'
  | 'CHAR_SELECT'
  | 'PROLOGUE_TYPING'
  | 'CUTSCENE'
  | 'EGO_CHOICE'
  | 'PLAYING'
  | 'SHOP'
  | 'STAGE_CLEAR'
  | 'FINALE'
  | 'CONTINUE'
  | 'GAME_OVER'
  | 'ENDING';

export interface Fighter {
  id: string;
  team: 'player' | 'enemy';
  slot: number; // 0..3 for players, -1 for enemies
  archetype: FighterArchetype;
  name: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  panic: number;
  maxPanic: number;
  atk: number;
  speed: number;
  grit: number;
  lives: number;
  state: FighterState;
  stateTimer: number;
  animTime: number;
  comboStep: number;
  comboWindow: number;
  attackBuffered: boolean;
  hitIds: Set<string>;
  invulnTimer: number;
  flashTimer: number;
  heldPropId: string | null;
  grabTargetId: string | null;
  grabKneesLeft: number;
  grabTimer: number;
  isBoss: boolean;
  aiTimer: number;
  aiActionCooldown: number;
  aiRole: 'attacker' | 'flanker' | 'ranged';
  aiPhase: number;
  wearStage: 0 | 1 | 2 | 3; // Progressive movie deterioration on Paul
  mohawkCut: boolean;
  plasterCoat: number; // 0..1
  speedBuffTimer: number;
  lastTapDir: -1 | 0 | 1;
  lastTapTimer: number;
  speedTrailTimer: number;
  koFadeTimer: number;
  bufferedTurnDir?: -1 | 0 | 1;
  dirHistory?: Array<{ x: -1 | 0 | 1; y: -1 | 0 | 1 }>;
}

export interface Prop {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  hp: number;
  breakable: boolean;
  pickupable: boolean;
  consumable: boolean;
  thrown: boolean;
  ownerTeam: 'player' | 'enemy' | null;
  piercing: boolean;
  damage: number;
  rot: number;
  hitIds: Set<string>;
  dropKind?: PropKind;
  lifeTimer: number;
}

export interface VehicleHazard {
  id: string;
  kind: HazardKind;
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  telegraphTimer: number;
  active: boolean;
  facing: 1 | -1;
  damage: number;
  hp: number;
  maxHp: number;
  windowOpen: boolean;
  phaseTimer: number;
  passCount: number;
  hitIds: Set<string>;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'plaster' | 'blood_flash' | 'smoke' | 'coin_glint' | 'paper' | 'ring' | 'dust' | 'ember';
  rot?: number;
}

export interface LightTrailPoint {
  x: number;
  y: number;
  z: number;
  color: string;
  width: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface SpeechBubble {
  id: string;
  x: number;
  y: number;
  text: string;
  timer: number;
  maxTimer: number;
  color: string;
  stressBouncing?: boolean;
  vx?: number;
  vy?: number;
}

export interface DamageNumber {
  x: number;
  y: number;
  text: string;
  color: string;
  timer: number;
  vy: number;
}

export interface WaveEnemySpawn {
  archetype: EnemyArchetype;
  offsetX: number; // relative to lockMinX or screen edge
  y: number;
  side: 'left' | 'right' | 'center';
  isBoss?: boolean;
  name?: string;
  delay?: number;
}

export interface StageWave {
  triggerX: number;
  lockMinX: number;
  lockMaxX: number;
  enemies: WaveEnemySpawn[];
  isBossWave?: boolean;
  hazardKind?: HazardKind;
  specialEvent?: 'window_murder' | 'mohawk_ambush' | 'mister_softee_boss';
}

export interface StagePropSpawn {
  kind: PropKind;
  x: number;
  y: number;
  dropKind?: PropKind;
}

export type StageThemeId =
  | 'crosby_soho'
  | 'spring_subway'
  | 'terminal_bar'
  | 'murder_alley'
  | 'club_berlin'
  | 'softee_riot';

export interface StageDef {
  id: string;
  index: number;
  clock: string;
  title: string;
  subtitle: string;
  objective: string;
  landmark: string;
  theme: StageThemeId;
  musicTrack: string;
  bossMusicTrack: string;
  length: number;
  rainIntensity: number; // 0..1
  introCutsceneId: string;
  egoEncounterId: string;
  shopId: string | null;
  shopTriggerX: number | null;
  waves: StageWave[];
  props: StagePropSpawn[];
}

export interface CutscenePanel {
  illustration:
    | 'office_wordproc'
    | 'moondance_diner'
    | 'cab_twenty'
    | 'kiki_loft'
    | 'subway_fare'
    | 'burglars_alley'
    | 'marcy_overdose'
    | 'terminal_bar'
    | 'wanted_posters'
    | 'window_murder'
    | 'kafka_door'
    | 'club_berlin_mohawk'
    | 'gail_mob'
    | 'june_basement'
    | 'sunrise_gates';
  speaker: string;
  clock: string;
  location: string;
  text: string;
  accentColor: string;
  sfx?: string;
}

export interface CutsceneDef {
  id: string;
  musicTrack: string;
  panels: CutscenePanel[];
}

export interface EgoChoiceOption {
  label: string;
  quote: string;
  responseSpeaker: string;
  responseText: string;
  points: number;
  egoBoost: number; // multiplier addition e.g. 0, 0.5, 1.0
  crazyBoost: number; // 0, 1, 2
  tier: 'safe' | 'spicy' | 'unhinged' | 'seduce';
  auditLine: string;
  monsterArchetype?: EnemyArchetype;
  monsterName?: string;
  monsterTaunt?: string;
}

export interface EgoEncounterDef {
  id: string;
  stageIndex: number;
  character: string;
  portrait: 'marcy' | 'kiki' | 'julie' | 'punk_girl' | 'gail' | 'june' | 'lloyd';
  location: string;
  prompt: string;
  options: EgoChoiceOption[];
}

export interface ShopItemDef {
  id: string;
  name: string;
  priceCents: number;
  description: string;
  healHp?: number;
  bonusMaxHp?: number;
  bonusAtk?: number;
  bonusSpeed?: number;
  bonusGrit?: number;
  speedBuff?: number;
  isSubwayGag?: boolean;
}

export interface ShopDef {
  id: string;
  name: string;
  keeper: string;
  greeting: string;
  items: ShopItemDef[];
}

export interface InputState {
  mask: number;
  pressed: number;
}
