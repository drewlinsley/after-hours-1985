import type { CutsceneDef, PlayableId } from './types';

export interface PlayableHeroDef {
  id: PlayableId;
  name: string;
  tagline: string;
  maxHp: number;
  atk: number;
  speed: number;
  grit: number;
  specialName: string;
  accent: string;
}

export const PLAYABLE_HEROES: Record<PlayableId, PlayableHeroDef> = {
  paul: {
    id: 'paul',
    name: 'PAUL HACKETT',
    tagline: 'UPTOWN WORD PROCESSOR · $0.97 IN POCKET',
    maxHp: 130,
    atk: 13,
    speed: 3.35,
    grit: 4,
    specialName: 'KAFKA PANIC FLURRY',
    accent: '#ff2e88',
  },
  kiki: {
    id: 'kiki',
    name: 'KIKI BRIDGES',
    tagline: 'SOHO SCULPTOR · PLASTER BAGEL QUEEN',
    maxHp: 120,
    atk: 15,
    speed: 3.65,
    grit: 3,
    specialName: 'PLASTER STORM',
    accent: '#2cf2ff',
  },
  horst: {
    id: 'horst',
    name: 'HORST',
    tagline: 'LEATHER TRENCH BRAWLER · CLUB REGULAR',
    maxHp: 140,
    atk: 14,
    speed: 3.45,
    grit: 5,
    specialName: 'SOHO ROUNDHOUSE',
    accent: '#ffae34',
  },
  pepe: {
    id: 'pepe',
    name: 'PEPE (ART THIEF)',
    tagline: 'HEAVY LOOT BRUISER · GEORGE SEGAL FAN',
    maxHp: 155,
    atk: 16,
    speed: 3.05,
    grit: 6,
    specialName: 'MODERN ART SMASH',
    accent: '#46ff8a',
  },
};

export const CUTSCENES: Record<string, CutsceneDef> = {
  intro_stage1: {
    id: 'intro_stage1',
    musicTrack: 'mozart',
    panels: [
      {
        illustration: 'office_wordproc',
        speaker: 'PAUL HACKETT',
        clock: '9:15 PM',
        location: 'METROPOLITAN LIFE · 25 MADISON AVE',
        text: '"I sit at a word processor all day, Lloyd. Tonight I\'m going out into the real city and meeting some nice people!"',
        accentColor: '#46ff8a',
      },
      {
        illustration: 'moondance_diner',
        speaker: 'MARCY FRANKLIN',
        clock: '10:10 PM',
        location: 'MOONDANCE DINER · 80 SIXTH AVE',
        text: '"You\'re reading Tropic of Cancer? My roommate Kiki makes plaster-of-Paris cream cheese bagel paperweights on Howard St. Call me!"',
        accentColor: '#ffae34',
      },
      {
        illustration: 'cab_twenty',
        speaker: 'PAUL HACKETT',
        clock: '10:30 PM',
        location: 'CROSBY & HOWARD ST · SOHO',
        text: '70 MPH down Sixth Ave—WHOOSH! Paul\'s ONLY $20 bill rips out the Checker Cab window! "STOP!! I ONLY HAVE 97 CENTS!" MISSION: FIGHT EAST & GET HOME!',
        accentColor: '#ff2e88',
        sfx: 'cab_horn',
      },
    ],
  },
  intro_stage2: {
    id: 'intro_stage2',
    musicTrack: 'noir_streets',
    panels: [
      {
        illustration: 'kiki_loft',
        speaker: 'KIKI BRIDGES',
        clock: '11:45 PM',
        location: '28 HOWARD ST. LOFT · SOHO',
        text: '"My ex-husband screamed \'SURRENDER, DOROTHY!\' in bed!" Between Kiki\'s Scream statue, Horst\'s leather straps & Marcy\'s burn books, Paul bolts into the storm!',
        accentColor: '#2cf2ff',
      },
      {
        illustration: 'subway_fare',
        speaker: 'SUBWAY CLERK',
        clock: '12:01 AM',
        location: 'SPRING ST. STATION (6 TRAIN)',
        text: '12:00 AM STRIKES! Fare jumps $0.90 -> $1.50! "Ninety-seven cents? BEAT IT, PAL!" Outside, burglars Neil & Pepe haul Kiki\'s Scream sculpture down the alley!',
        accentColor: '#46ff8a',
        sfx: 'turnstile',
      },
    ],
  },
  intro_stage3: {
    id: 'intro_stage3',
    musicTrack: 'terminal_bar',
    panels: [
      {
        illustration: 'marcy_overdose',
        speaker: 'PAUL HACKETT',
        clock: '1:15 AM',
        location: '28 HOWARD ST. · BEDROOM',
        text: 'Returning for cab fare, Paul freezes—Marcy lies lifeless beside an empty SECONAL bottle. No burns... just tragedy. Kiki & Horst coldly leave for Club Berlin.',
        accentColor: '#ff2e88',
      },
      {
        illustration: 'terminal_bar',
        speaker: 'JULIE (WAITRESS)',
        clock: '1:35 AM',
        location: 'TERMINAL BAR · 308 SPRING ST',
        text: 'Tom\'s cash register jams! Beehive waitress Julie sketches Paul on a beer coaster: "Don\'t leave me, Paul—nobody ever stays!"',
        accentColor: '#ffae34',
        sfx: 'register',
      },
    ],
  },
  intro_stage4: {
    id: 'intro_stage4',
    musicTrack: 'noir_streets',
    panels: [
      {
        illustration: 'wanted_posters',
        speaker: 'JULIE (VENGEFUL)',
        clock: '2:30 AM',
        location: 'SPRING & MERCER ST · SOHO',
        text: 'Spurned and furious, Julie xeroxes her coaster portrait onto EVERY lamppost: "HAVE YOU SEEN THIS SOHO BURGLAR?!" The neighborhood turns hostile!',
        accentColor: '#ff2e88',
      },
      {
        illustration: 'window_murder',
        speaker: 'PAUL HACKETT',
        clock: '2:45 AM',
        location: 'FIRE-ESCAPE ALLEY · SOHO',
        text: 'Looking up at a lit 2nd-floor window—BLAM!! A woman shoots her lover dead in silhouette! "Great... they\'ll pin THIS on me too!"',
        accentColor: '#ff3333',
        sfx: 'gunshot',
      },
    ],
  },
  intro_stage5: {
    id: 'intro_stage5',
    musicTrack: 'club_berlin',
    panels: [
      {
        illustration: 'kafka_door',
        speaker: 'KAFKA DOORMAN',
        clock: '3:20 AM',
        location: 'CLUB BERLIN · FREIGHT ENTRANCE',
        text: '"Before the Law stands a doorkeeper. You may not enter now." Paul fights past the hulking guardian straight into the subterranean punk club!',
        accentColor: '#2cf2ff',
      },
      {
        illustration: 'club_berlin_mohawk',
        speaker: 'MOHAWK QUEEN',
        clock: '3:30 AM',
        location: 'CLUB BERLIN · DANCEFLOOR',
        text: 'Inside, Martin Scorsese slams rails off a mirrored VIP table screaming about Catholic guilt & the void under a blinding spotlight as 180 BPM hardcore erupts! BZZZZZT!! "WELCOME TO MOHAWK NIGHT, YUPPIE!!"',
        accentColor: '#ff2e88',
        sfx: 'clippers',
      },
    ],
  },
  intro_stage6: {
    id: 'intro_stage6',
    musicTrack: 'softee_boss',
    panels: [
      {
        illustration: 'gail_mob',
        speaker: 'GAIL (MISTER SOFTEE)',
        clock: '4:30 AM',
        location: 'SOHO STREETS · RIOT HOUR',
        text: 'Gail spots Julie\'s Wanted flyer and rallies an armed lynch mob! "HE\'S THE BURGLAR!!" Her Mister Softee truck roars down SoHo blaring its twisted jingle!',
        accentColor: '#2cf2ff',
        sfx: 'softee_bell',
      },
    ],
  },
  intro_finale: {
    id: 'intro_finale',
    musicTrack: 'junes_basement',
    panels: [
      {
        illustration: 'june_basement',
        speaker: 'JUNE',
        clock: '5:45 AM',
        location: 'JUNE\'S CELLAR BENEATH CLUB BERLIN',
        text: 'To a smoky cabaret waltz ("Is That All There Is?"), June seals Paul inside wet papier-mache! MISSION: FREEZE IN GAIL\'S FLASHLIGHT & SURVIVE TIL 9:00 AM!',
        accentColor: '#ffae34',
      },
    ],
  },
};

const KO_BARKS: Record<string, string[]> = {
  punk: ['BARF!!', 'MY MOHAWK!', 'SOHO RULES!', 'OUCH MAN!'],
  clipper_punk: ['MY CLIPPERS!', 'NEED A TRIM?!', 'BZZZZT!!'],
  cabbie_thug: ['NO TIP?!', 'MY $20!!', 'OFF DUTY!'],
  bouncer: ['BEFORE THE LAW...', 'VIP ONLY!', 'UGH!!'],
  burglar: ['UGLIER THE ART!', 'MY LOOT!!', 'GEORGE SEGAL?!'],
  vigilante: ['HE\'S THE BURGLAR!', 'CALL GAIL!', 'MY PITCHFORK!'],
  bar_regular: ['MY SCOTCH!', 'JULIE SAID SO!', 'BARF!!'],
  art_freak: ['AVANT-GARDE!', 'PURE KAFKA!', 'MY GALLERY!'],
  boss_cabbie: ['KEEP THE CHANGE!!', 'NO REFUNDS!!'],
  boss_neil: ['WORTH A FORTUNE MAN!'],
  boss_pepe: ['WAS THAT GEORGE SEGAL?!'],
  boss_julie: ['YOU\'LL BE SORRY, PAUL!!'],
  boss_kafka_doorman: ['THE DOOR WAS ONLY FOR YOU...'],
  boss_alley_gunman: ['WRONG ALLEY!!'],
  boss_mohawk_queen: ['STILL GOT A PIECE OF YOUR HAIR!!'],
  boss_gail: ['MY MISTER SOFTEE TRUCK!!'],
  monster_marcy: ['THE BURNS... FADING...!!'],
  monster_kiki: ['MY PLASTER MASTERPIECE!!'],
  monster_julie: ['YOU ALWAYS LEAVE ME, PAUL!!'],
  monster_punk: ['BZZZZT... OUT OF JUICE!!'],
  monster_gail: ['MY SOFT-SERVE EMPIRE... MELTING!!'],
  monster_june: ['IS THAT... ALL THERE IS...?!'],
};

export function pickKoBark(archetype: string): string {
  const pool = KO_BARKS[archetype] || ['BARF!!', 'MY $20!!', '$1.50 FARE!'];
  return pool[Math.floor(Math.random() * pool.length)];
}
