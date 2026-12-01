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
        speaker: 'NARRATOR',
        clock: '9:15 PM',
        location: 'METROPOLITAN LIFE BLDG · 25 MADISON AVE',
        text: 'Manhattan, 1985. Paul Hackett escapes his humming green word processor dreaming of wild downtown romance...',
        accentColor: '#46ff8a',
      },
      {
        illustration: 'moondance_diner',
        speaker: 'MARCY',
        clock: '10:10 PM',
        location: 'MOONDANCE DINER · 80 SIXTH AVE',
        text: '"My roommate Kiki makes plaster-of-Paris cream cheese bagel paperweights on Howard St. Call me if you dare."',
        accentColor: '#ffae34',
      },
      {
        illustration: 'cab_twenty',
        speaker: 'PAUL',
        clock: '10:30 PM',
        location: 'CROSBY & HOWARD ST · SOHO',
        text: 'The maniac cabbie floors it at 70 MPH—WHIP! Paul\'s ONLY $20 bill rockets out the window into the neon rain! Left in pocket: $0.97.',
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
        speaker: 'PAUL',
        clock: '11:45 PM',
        location: '28 HOWARD ST. LOFT · SOHO',
        text: 'Inside the loft: Kiki\'s screaming-man statue, Horst in leather, burn-ward textbooks, and Marcy\'s chilling breakdown. Paul bolts into the rain!',
        accentColor: '#2cf2ff',
      },
      {
        illustration: 'subway_fare',
        speaker: 'SUBWAY CLERK',
        clock: '12:01 AM',
        location: 'SPRING ST. STATION (6 TRAIN)',
        text: '"Midnight, pal—fare just jumped to $1.50! You got 97 cents? BEAT IT!" Down the alley, two stoners haul Kiki\'s Scream sculpture...',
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
        speaker: 'PAUL',
        clock: '1:15 AM',
        location: '28 HOWARD ST. · BEDROOM',
        text: 'Returning for cab fare, Paul freezes in horror—Marcy lies lifeless beside an empty Seconal bottle. No burns... just tragedy. Kiki & Horst coldly leave for Club Berlin.',
        accentColor: '#ff2e88',
      },
      {
        illustration: 'terminal_bar',
        speaker: 'JULIE',
        clock: '1:35 AM',
        location: 'TERMINAL BAR · 308 SPRING ST',
        text: 'Bartender Tom\'s register jams! Waitress Julie sketches Paul\'s face on a beer coaster—her eyes burning with obsessive 1960s mania...',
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
        speaker: 'JULIE (OFF-SCREEN)',
        clock: '2:30 AM',
        location: 'SPRING & MERCER ST · SOHO',
        text: 'Spurned and furious, Julie xeroxes her coaster portrait onto EVERY lamppost: "WANTED: SOHO BURGLAR!" The streets turn hostile.',
        accentColor: '#ff2e88',
      },
      {
        illustration: 'window_murder',
        speaker: 'PAUL',
        clock: '2:45 AM',
        location: 'FIRE-ESCAPE ALLEY · SOHO',
        text: 'Ducking down a dark alley, Paul glances up at a lit 2nd-floor window—BLAM!! A revolver flash silhouettes a fatal shooting! "Great... they\'ll pin THIS on me too!"',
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
        text: '"Before the law stands a doorkeeper..." Paul smashes past the towering guard and slips inside the roaring subterranean punk club!',
        accentColor: '#2cf2ff',
      },
      {
        illustration: 'club_berlin_mohawk',
        speaker: 'MOHAWK QUEEN',
        clock: '3:30 AM',
        location: 'CLUB BERLIN · DANCEFLOOR',
        text: 'Up in the catwalk booth, a bearded director swings a blinding spotlight beam as 185 BPM hardcore punk erupts. BZZZZT!! "WELCOME TO MOHAWK NIGHT!!"',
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
        speaker: 'GAIL',
        clock: '4:30 AM',
        location: 'SOHO STREETS · RIOT HOUR',
        text: 'Gail spots Julie\'s Wanted flyer, locks Paul out, and rallies an armed vigilante lynch mob! Her Mister Softee ice-cream truck roars down the wet cobblestones—its jingle twisted into a nightmare!',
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
        text: 'Cornered by the lynch mob, Paul drops into June\'s basement. As smoky cabaret music plays, June wraps him head-to-toe in wet papier-mache! DON\'T MOVE WHEN THE FLASHLIGHTS SWEEP!',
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
};

export function pickKoBark(archetype: string): string {
  const pool = KO_BARKS[archetype] || ['BARF!!', 'MY $20!!', '$1.50 FARE!'];
  return pool[Math.floor(Math.random() * pool.length)];
}
