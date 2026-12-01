import type {
  CutsceneDef,
  CutscenePanel,
  EgoChoiceOption,
  EgoEncounterDef,
  EnemyArchetype,
  StageDef,
} from './types';

/**
 * FEVER DREAM MODE — Live Procedural "LLM-Riff on After Hours (1985)" Generator!
 * Every single Fever Dream run generates a brand-new, unhinged, Kafkaesque-Scorsese
 * remix of cutscenes, Ego choices, impossible clocks, swapped movie cast roles,
 * chaotic enemy waves, and surreal speech barks—deterministic from a 4-digit run seed!
 */

class SeededRng {
  private s: number;
  constructor(seed: number) {
    this.s = (seed >>> 0) || 1985;
  }
  next(): number {
    this.s = (this.s * 1664525 + 1013904223) >>> 0;
    return this.s / 0x100000000;
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  shuffle<T>(arr: readonly T[]): T[] {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}

export interface FeverDreamRun {
  seed: number;
  tagline: string;
  stages: StageDef[];
  cutscenes: Record<string, CutsceneDef>;
  egoEncounters: Record<string, EgoEncounterDef>;
  koBarks: string[];
  stressBarks: string[];
}

const FEVER_SPEAKERS = [
  'MARCY (FROM A PARALLEL TIMELINE)',
  'KIKI (SCULPTING REALITY)',
  'HORST (PHILOSOPHICAL BRAWLER)',
  'JULIE (XEROX PROPHET)',
  'GAIL (ICE-CREAM COMMANDER)',
  'MOHAWK QUEEN (CYBER-PUNK)',
  'KAFKA DOORMAN (TIME COP)',
  'JUNE (PLASTER ORACLE)',
  'LLOYD (HALLUCINATION)',
  'CABBIE (88 MPH MYSTIC)',
  'NEIL & PEPE (ART CRITICS)',
  'TOM (THE ELECTRIC BARTENDER)',
] as const;

const FEVER_PORTRAITS: EgoEncounterDef['portrait'][] = [
  'marcy',
  'kiki',
  'julie',
  'punk_girl',
  'gail',
  'june',
  'lloyd',
];

const FEVER_ILLUSTRATIONS: CutscenePanel['illustration'][] = [
  'office_wordproc',
  'moondance_diner',
  'cab_twenty',
  'kiki_loft',
  'subway_fare',
  'marcy_overdose',
  'terminal_bar',
  'wanted_posters',
  'window_murder',
  'kafka_door',
  'club_berlin_mohawk',
  'gail_mob',
  'june_basement',
  'sunrise_gates',
];

const FEVER_ACCENTS = ['#ff2e88', '#2cf2ff', '#ffae34', '#46ff8a', '#c466ff', '#ff5252'];

const FEVER_CLOCKS = [
  '10:67 PM',
  '12:00.5 AM',
  '1:99 AM',
  '2:45? AM',
  '3:33 AM',
  '4:88 AM',
  '25:15 PM',
  '5:99 AM',
  '8:59.9 AM',
];

const FEVER_INCITING_DISASTERS = [
  'A SENTIENT PIGEON SNATCHES PAUL\'S LAST $20 AND ENTERS AN AVANT-GARDE GALLERY ON HOWARD ST!',
  'THE CHECKER CAB HITS 88 MPH AND EJECTS PAUL INTO A MIDNIGHT CREAM-CHEESE BAGEL CULT!',
  'PAUL\'S IBM WORD PROCESSOR PRINTS A CURSED PROPHECY SIGNED BY FRANZ KAFKA & MARTIN SCORSESE!',
  'MARCY SWAPS PAUL\'S LAST $20 FOR AN INVISIBLE CONCEPTUAL SUBWAY TOKEN WORTH -$0.53!',
  'THE SPRING ST. TURNSTILE DEMANDS EITHER $1.50 OR A CONFESSION OF EVERY EMBARRASSING THOUGHT!',
  'LLOYD APPEARS IN SOHO WEARING A NEON MOHAWK DEMANDING TOMORROW\'S SPREADSHEETS AT 2 AM!',
];

const FEVER_LOCATIONS = [
  'MOONDANCE DINER (UPSIDE-DOWN DIMENSION)',
  '28 HOWARD ST · PLASTER SINGULARITY LOFT',
  'SPRING ST. SUBWAY · PLATFORM 6.66',
  'TERMINAL BAR · SPARKING JUKEBOX NEXUS',
  'MERCER ST · INFINITE WANTED-POSTER ALLEY',
  'CLUB BERLIN · 220 BPM MOHAWK VORTEX',
  'CROSBY ST · MISTER SOFTEE WAR ZONE',
  'JUNE\'S BASEMENT · THE GEORGE SEGAL SANCTUM',
];

const FEVER_PLOT_TWISTS = [
  '"LISTEN PAUL—EVERYONE IN SOHO THINKS YOU STOLE A MUNCH SCREAM STATUE MADE OF PURE CREAM CHEESE!"',
  '"THE SUBWAY FARE JUST JUMPED TO $1.50, PLUS ONE ORIGINAL POEM BY HENRY MILLER! YOU ONLY HAVE 97 CENTS!"',
  '"JULIE XEROXED YOUR FACE ONTO EVERY PIGEON, FIRE HYDRANT, AND ICE CREAM TRUCK BELOW 14TH STREET!"',
  '"BEFORE THE LAW STANDS A DOORMAN—AND HE SAYS YOUR WORD-PROCESSING SKILLS AREN\'T EVEN ON THE GUEST LIST!"',
  '"SURRENDER, DOROTHY!! WAIT—WHY IS LLOYD FROM ACCOUNTING DJING HARDCORE PUNK AT CLUB BERLIN?!"',
  '"THE UGLIER THE ART, THE MORE IT\'S WORTH! STAND STILL SO JUNE CAN TURN YOU INTO A $40,000 STATUE!"',
  '"MY CASH REGISTER IS JAMMED WITH PURE EXISTENTIAL DREAD! FIGHT YOUR WAY EAST BEFORE 9:00 AM!"',
  '"STOP!! THAT CHECKER CAB JUST DROVE THROUGH A WORMHOLE STRAIGHT INTO AN ANGRY MISTER SOFTEE PARADE!"',
];

const FEVER_MISSIONS = [
  'BRAWL THROUGH THE FEVER-DREAM MOB & RECLAIM YOUR GRIP ON REALITY!',
  'SMASH THE PLASTER BAGEL CARTEL & FIND $1.50 BEFORE TIME FOLDS IN HALF!',
  'SURVIVE THE HALLUCINATION WAVE & REACH THE NEXT SURREAL LANDMARK!',
  'OUTFIGHT THE REMIXED SOHO CAST & ESCAPE BACK TO 25 MADISON AVE!',
];

const FEVER_STAGE_TITLES = [
  'FEVER 1: THE BAGEL SINGULARITY',
  'FEVER 2: KAFKA\'S SUBWAY VORTEX',
  'FEVER 3: JUKEBOX OF LOST $20S',
  'FEVER 4: THE XEROX CONSPIRACY',
  'FEVER 5: MOHAWK TIME-LOOP RAVE',
  'FEVER 6: MISTER SOFTEE APOCALYPSE',
];

const FEVER_EGO_PROMPTS = [
  'THE ROOM FREEZES AS A NEON SPOTLIGHT HITS YOU: "WHO EVEN ARE YOU, WORD PROCESSOR? PROVE YOU BELONG IN THIS FEVER DREAM!"',
  'A MYSTERIOUS SOHO ARTIST HANDS YOU A GLOWING PLASTER BAGEL: "TELL ME YOUR WILDEST 3 AM FANTASY OR I CALL THE MISTER SOFTEE MOB!"',
  'THE JUKEBOX PLAYS ONCE IN A LIFETIME BACKWARDS AS THEY LEAN IN: "HOW DID YOU EVEN GET HERE, PAUL? SAY SOMETHING LEGENDARY!"',
  'REALITY GLITCHES INTO 16-BIT NEON: "SAFE ANSWER TO HEAL YOUR SANITY, OR GO COMPLETELY UNHINGED FOR CASH & FULL PANIC?!"',
];

const FEVER_SAFE_LINES = [
  ['POLITE: "I JUST PROCESS WORDS AND RESPECT LOCAL ZONING LAWS."', '"EXCUSE ME, I JUST WANT A NORMAL SUBWAY RIDE HOME."', '"BORING... BUT RESPECTABLE. TAKE A BREATHER, PAUL."'],
  ['CAUTIOUS: "I\'M JUST HERE FOR A REAL BAGEL AND QUIET LITERATURE."', '"HONESTLY I\'M JUST TIRED AND HAVE WORK AT 9 AM."', '"A RARE SANE MAN IN SOHO! CATCH YOUR BREATH."'],
];

const FEVER_SPICY_LINES = [
  ['SPICY: "I\'M THE HENRY MILLER OF MIDTOWN—AND THIS NIGHT IS MINE!"', '"THEY CALL ME THE CASANOVA OF METROPOLITAN LIFE!"', '"OH, BOLD TALK FOR A GUY WITH 97 CENTS! HERE\'S A TIP!"'],
  ['CHEEKY: "TEAR UP THE WANTED POSTERS—MY FACE BELONGS IN THE MoMA!"', '"FORGET GEORGE SEGAL, SCULPT ME IN SOLID GOLD!"', '"HAHAHA! THE CROWD LOVES YOUR NERVE—AND WANTS TO FIGHT YOU!"'],
];

const FEVER_WILD_LINES = [
  ['UNHINGED: "I AM THE $20 BILL!! BOW TO THE WORD-PROCESSOR GOD!!"', '"THE SUBWAY FARE IS A CONSTRUCT! I RUN ALL OF SOHO NOW!!"', '"OH NO—HE\'S LOST HIS MIND!! EVERY MOB ON THE BLOCK IS COMING!!"'],
  ['FEVER GOD: "SHAVE MY HAIR, ENCASE ME IN PLASTER, I STILL WON\'T MISS 9 AM!!"', '"BRING ON THE MISTER SOFTEE TRUCK! SAME AS IT EVER WAS!!"', '"ABSOLUTE MADMAN!! FULL PANIC POWER—SOHO JUST WENT FERAL!!"'],
  ['COSMIC EGO: "MARRY ME AT CLUB BERLIN WHILE SCORSESE RUNS THE SPOTLIGHT!!"', '"I\'LL PAY THE $1.50 FARE IN PURE UNFILTERED CHARISMA!!"', '"REALITY JUST CRACKED!! HERE\'S $0.75—NOW RUN FOR YOUR LIFE!!"'],
];

const FEVER_STANDARD_ENEMIES: EnemyArchetype[] = [
  'punk',
  'clipper_punk',
  'cabbie_thug',
  'bouncer',
  'burglar',
  'vigilante',
  'bar_regular',
  'art_freak',
];

const FEVER_TRACKS = [
  'once_in_a_lifetime',
  'noir_streets',
  'club_berlin',
  'terminal_bar',
  'softee_boss',
  'mozart',
];

export function generateFeverDreamRun(baseStages: StageDef[], seedInput?: number): FeverDreamRun {
  const seed = seedInput ?? Math.floor(1000 + Math.random() * 8999);
  const rng = new SeededRng(seed);

  const inciting = rng.pick(FEVER_INCITING_DISASTERS);
  const shuffledThemes = rng.shuffle(baseStages.map((s) => s.theme));
  const shuffledTracks = rng.shuffle(FEVER_TRACKS);

  const stages: StageDef[] = [];
  const cutscenes: Record<string, CutsceneDef> = {};
  const egoEncounters: Record<string, EgoEncounterDef> = {};

  for (let i = 0; i < baseStages.length; i++) {
    const src = baseStages[i];
    const clock = FEVER_CLOCKS[i % FEVER_CLOCKS.length];
    const location = rng.pick(FEVER_LOCATIONS);
    const mission = rng.pick(FEVER_MISSIONS);
    const introId = `fever_intro_${i + 1}`;
    const egoId = `fever_ego_${i + 1}`;

    // Remix wave enemies wildly (keeping bosses intact so stage progression stays epic!)
    const remixedWaves = src.waves.map((w) => ({
      ...w,
      enemies: w.enemies.map((e) =>
        e.isBoss
          ? { ...e, name: `${e.name ?? 'BOSS'} (FEVER)` }
          : {
              ...e,
              archetype: rng.pick(FEVER_STANDARD_ENEMIES),
            }
      ),
    }));

    stages.push({
      ...src,
      clock,
      title: FEVER_STAGE_TITLES[i] ?? `FEVER ${i + 1}: SOHO GLITCH`,
      subtitle: `DREAM SEED #${seed} · ${location}`,
      objective: mission,
      landmark: location,
      theme: i === 5 ? 'softee_riot' : shuffledThemes[i], // Keep Stage 6 Mister Softee climax playable!
      musicTrack: shuffledTracks[i % shuffledTracks.length],
      introCutsceneId: introId,
      egoEncounterId: egoId,
      waves: remixedWaves,
    });

    // Generate a 2-panel surreal LLM-riff cutscene for every stage!
    const speakerA = i === 0 ? 'PAUL (FEVER DREAM)' : rng.pick(FEVER_SPEAKERS);
    const speakerB = rng.pick(FEVER_SPEAKERS);
    const illA = i === 0 ? rng.pick(['cab_twenty', 'office_wordproc', 'moondance_diner'] as const) : rng.pick(FEVER_ILLUSTRATIONS);
    const illB = rng.pick(FEVER_ILLUSTRATIONS);
    const accentA = rng.pick(FEVER_ACCENTS);
    const accentB = rng.pick(FEVER_ACCENTS);

    cutscenes[introId] = {
      id: introId,
      musicTrack: rng.pick(['once_in_a_lifetime', 'mozart', 'junes_basement', 'terminal_bar']),
      panels: [
        {
          illustration: illA,
          speaker: speakerA,
          clock,
          location,
          text: i === 0 ? `${inciting} PAUL STARES AT HIS HANDS: "HOW DID I GET HERE?!"` : rng.pick(FEVER_PLOT_TWISTS),
          accentColor: accentA,
          sfx: i === 0 ? 'cab_horn' : 'go_chime',
        },
        {
          illustration: illB,
          speaker: speakerB,
          clock,
          location,
          text: `${rng.pick(FEVER_PLOT_TWISTS)} MISSION: ${mission}`,
          accentColor: accentB,
        },
      ],
    };

    // Generate a fresh randomized Yuppie Ego Choice encounter for this stage!
    const safePick = rng.pick(FEVER_SAFE_LINES);
    const spicyPick = rng.pick(FEVER_SPICY_LINES);
    const wildPick = rng.pick(FEVER_WILD_LINES);
    const encSpeaker = rng.pick(FEVER_SPEAKERS);
    const encPortrait = rng.pick(FEVER_PORTRAITS);

    const monsterPool = [
      { arch: 'monster_marcy' as const, name: 'SCAR-WRAITH MARCY', taunt: 'TOUCH THE BURNS, PAUL!!' },
      { arch: 'monster_kiki' as const, name: 'PLASTER GORGON KIKI', taunt: 'CASTING YOUR SKULL!!' },
      { arch: 'monster_julie' as const, name: 'BEEHIVE HYDRA JULIE', taunt: 'NOBODY EVER LEAVES ME!!' },
      { arch: 'monster_punk' as const, name: 'BUZZSAW BANSHEE', taunt: 'TAKING YOUR HEAD OFF!!' },
      { arch: 'monster_gail' as const, name: 'SOFTEE LEVIATHAN GAIL', taunt: 'SOFT-SERVE DECAPITATION!!' },
      { arch: 'monster_june' as const, name: 'MATRIARCH JUNE', taunt: 'STAY IN MY ART FOREVER!!' },
    ];
    const mPick = monsterPool[i % monsterPool.length];

    const options: EgoChoiceOption[] = [
      {
        label: safePick[0],
        quote: safePick[1],
        responseSpeaker: encSpeaker,
        responseText: safePick[2],
        points: 350,
        egoBoost: 0.1,
        crazyBoost: 0,
        tier: 'safe',
        auditLine: `DREAM #${seed}: KEPT CALM AT ${location.slice(0, 22)}`,
      },
      {
        label: spicyPick[0],
        quote: spicyPick[1],
        responseSpeaker: encSpeaker,
        responseText: spicyPick[2],
        points: 1600,
        egoBoost: 0.5,
        crazyBoost: 1,
        tier: 'spicy',
        auditLine: `DREAM #${seed}: FLEXED ON ${encSpeaker.split(' ')[0]}`,
      },
      {
        label: wildPick[0],
        quote: wildPick[1],
        responseSpeaker: encSpeaker,
        responseText: wildPick[2],
        points: 3800,
        egoBoost: 1.0,
        crazyBoost: 2,
        tier: 'unhinged',
        auditLine: `DREAM #${seed}: BROKE REALITY AT ${clock}!`,
      },
      {
        label: `KISS ${encSpeaker.split(' ')[0]}!! Lean in for a fever-dream kiss...`,
        quote: `PAUL: *Kisses ${encSpeaker.split(' ')[0]} in the neon haze...* "WAIT—HER JAW JUST UNHINGED!!"`,
        responseSpeaker: mPick.name,
        responseText: `"FOOLISH YUPPIE!! *MUTATES INTO ${mPick.name}* LET ME BITE YOUR HEAD OFF!!"`,
        points: 6000,
        egoBoost: 1.0,
        crazyBoost: 2,
        tier: 'seduce',
        auditLine: `DREAM #${seed}: KISSED ${encSpeaker.split(' ')[0]} -> ${mPick.name}!!`,
        monsterArchetype: mPick.arch,
        monsterName: mPick.name,
        monsterTaunt: mPick.taunt,
      },
    ];

    egoEncounters[egoId] = {
      id: egoId,
      stageIndex: i,
      character: encSpeaker,
      portrait: encPortrait,
      location,
      prompt: rng.pick(FEVER_EGO_PROMPTS),
      options,
    };
  }

  // Also remix the Stage 7 Finale intro cutscene!
  cutscenes['intro_stage7'] = {
    id: 'intro_stage7',
    musicTrack: 'junes_basement',
    panels: [
      {
        illustration: 'june_basement',
        speaker: 'JUNE (FEVER ORACLE)',
        clock: '5:99 AM',
        location: `JUNE'S BASEMENT · DREAM #${seed}`,
        text: '"SAME AS IT EVER WAS, PAUL..." AS CABARET WALTZ PLAYS, JUNE SEALS YOU IN WHITE GEORGE SEGAL PLASTER! FREEZE IN THE FLASHLIGHT & ESCAPE TO 9:00 AM!',
        accentColor: '#ff2e88',
        sfx: 'plaster_shatter',
      },
    ],
  };

  return {
    seed,
    tagline: inciting,
    stages,
    cutscenes,
    egoEncounters,
    koBarks: [
      'TIME IS A FLAT BAGEL!!',
      'SAME AS IT EVER WAS!!',
      'IS THIS EVEN 1985?!',
      'MY $20 JUST BECAME ART!!',
      'LLOYD SENT ME!!',
      'SURRENDER, DOROTHY!!',
      'HOW DID I GET HERE?!',
      'PURE CONCEPTUAL PAIN!!',
    ],
    stressBarks: [
      'WAIT—AM I STILL AT MY DESK?!',
      'THE BAGELS ARE WATCHING!!',
      'SUBWAY FARE IS NOW $99.50?!',
      'HOW DID I GET HERE?!',
      'IS THAT LLOYD IN A MOHAWK?!',
      'SAME AS IT EVER WAS!!',
    ],
  };
}
