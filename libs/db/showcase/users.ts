// The showcase's fictional people and what they do. Ids are fixed so that captures can open a
// screen by deep link; dates are days before the seed runs, so the feed always looks recent.

// An hour, in days: the most recent activity is placed to the hour, so the feed mixes its kinds.
export const H = 1 / 24;

const userId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const M = {
  parasite: 496243,
  interstellar: 157336,
  inTheMoodForLove: 843,
  theOdyssey: 1368337,
  lifeIsBeautiful: 637,
  howlsMovingCastle: 4935,
  coraline: 14836,
  obsession: 1339713,
  toyStory3: 10193,
  babylon: 615777,
  anotherRound: 580175,
  conclave: 974576,
  theElephantMan: 1955,
  paul: 39513,
  shrek2: 809,
  souleymanesStory: 1158996,
  backToTheFuture: 105,
  acrossTheSpiderVerse: 569094,
  pussInBootsTheLastWish: 315162,
  theTrumanShow: 37165,
} as const;

export const T = {
  breakingBad: 1396,
  gameOfThrones: 1399,
  theWire: 1438,
  twinPeaks: 1920,
  freaksAndGeeks: 2382,
  theStudio: 247767,
  adolescence: 249042,
  fullmetalAlchemist: 31911,
  hunterXHunter: 46298,
  rickAndMorty: 60625,
  haikyu: 60863,
  tokyoGhoul: 61374,
  strangerThings: 66732,
  fleabag: 67070,
  dark: 70523,
  euphoria: 85552,
  chernobyl: 87108,
  normalPeople: 89905,
  arcane: 94605,
  severance: 95396,
} as const;

type MovieId = (typeof M)[keyof typeof M];
type TvSeriesId = (typeof T)[keyof typeof T];
export type Media = { movie: MovieId } | { tvSeries: TvSeriesId };

export interface ShowcaseUser {
  id: string;
  username: string;
  name: string;
  bio: string;
  isPremium?: boolean;
  isPrivate?: boolean;
  movies: MovieId[];
  tvSeries: TvSeriesId[];
}

export type Username =
  | 'alex'
  | 'maya'
  | 'theo'
  | 'jules'
  | 'sam'
  | 'nina'
  | 'leo'
  | 'iris'
  | 'omar'
  | 'chloe';

// Alex is the account the captures sign in with.
export const USERS: Record<Username, ShowcaseUser> = {
  alex: {
    id: userId(1),
    username: 'alex',
    name: 'Alex Morgan',
    bio: 'Sci-fi first, anime second, everything else third.',
    isPremium: true,
    movies: [
      M.interstellar,
      M.parasite,
      M.acrossTheSpiderVerse,
      M.backToTheFuture,
      M.theTrumanShow,
      M.howlsMovingCastle,
      M.anotherRound,
      M.coraline,
      M.pussInBootsTheLastWish,
      M.toyStory3,
      M.paul,
    ],
    tvSeries: [
      T.dark,
      T.severance,
      T.arcane,
      T.fullmetalAlchemist,
      T.breakingBad,
      T.chernobyl,
      T.strangerThings,
      T.fleabag,
    ],
  },
  maya: {
    id: userId(2),
    username: 'maya',
    name: 'Maya Chen',
    bio: 'Slow cinema, fast opinions.',
    movies: [
      M.inTheMoodForLove,
      M.parasite,
      M.anotherRound,
      M.lifeIsBeautiful,
      M.souleymanesStory,
      M.howlsMovingCastle,
      M.theElephantMan,
      M.conclave,
      M.interstellar,
    ],
    tvSeries: [T.normalPeople, T.fleabag, T.adolescence, T.twinPeaks],
  },
  theo: {
    id: userId(3),
    username: 'theo',
    name: 'Théo Laurent',
    bio: 'Rewatching Twin Peaks until it makes sense.',
    movies: [M.theElephantMan, M.babylon, M.interstellar, M.theTrumanShow, M.parasite, M.conclave],
    tvSeries: [T.twinPeaks, T.dark, T.theWire, T.severance, T.theStudio],
  },
  jules: {
    id: userId(4),
    username: 'jules',
    name: 'Jules Bernard',
    bio: 'Animation is cinema.',
    movies: [
      M.acrossTheSpiderVerse,
      M.pussInBootsTheLastWish,
      M.coraline,
      M.howlsMovingCastle,
      M.toyStory3,
      M.shrek2,
    ],
    tvSeries: [T.arcane, T.rickAndMorty, T.fullmetalAlchemist],
  },
  sam: {
    id: userId(5),
    username: 'sam',
    name: 'Sam Rivera',
    bio: 'Prestige TV evangelist.',
    movies: [M.conclave, M.babylon, M.interstellar],
    tvSeries: [
      T.theWire,
      T.breakingBad,
      T.chernobyl,
      T.gameOfThrones,
      T.severance,
      T.adolescence,
      T.theStudio,
    ],
  },
  nina: {
    id: userId(6),
    username: 'nina',
    name: 'Nina Kowalski',
    bio: 'Horror, heists and anything with a twist.',
    movies: [M.parasite, M.coraline, M.obsession, M.theTrumanShow],
    tvSeries: [T.strangerThings, T.dark, T.euphoria, T.tokyoGhoul],
  },
  leo: {
    id: userId(7),
    username: 'leo',
    name: 'Leo Rossi',
    bio: 'Italian classics and Pixar tears.',
    movies: [M.lifeIsBeautiful, M.toyStory3, M.backToTheFuture, M.shrek2, M.paul],
    tvSeries: [T.freaksAndGeeks, T.strangerThings],
  },
  iris: {
    id: userId(8),
    username: 'iris',
    name: 'Iris Novak',
    bio: 'Shōnen apologist.',
    movies: [M.howlsMovingCastle, M.acrossTheSpiderVerse],
    tvSeries: [T.hunterXHunter, T.haikyu, T.fullmetalAlchemist, T.tokyoGhoul, T.arcane],
  },
  omar: {
    id: userId(9),
    username: 'omar',
    name: 'Omar Haddad',
    bio: 'Festival circuit regular.',
    movies: [M.souleymanesStory, M.anotherRound, M.inTheMoodForLove, M.conclave, M.babylon],
    tvSeries: [T.adolescence, T.normalPeople],
  },
  chloe: {
    id: userId(10),
    username: 'chloe',
    name: 'Chloé Martin',
    bio: 'Here for the soundtracks.',
    isPrivate: true,
    movies: [M.interstellar, M.babylon, M.theOdyssey],
    tvSeries: [T.euphoria, T.twinPeaks],
  },
};

// How each title tends to be rated; each person drifts a little from it.
export const TYPICAL_RATING: Record<number, number> = {
  [M.parasite]: 9,
  [M.interstellar]: 9,
  [M.inTheMoodForLove]: 9,
  [M.theOdyssey]: 8,
  [M.lifeIsBeautiful]: 9,
  [M.howlsMovingCastle]: 9,
  [M.coraline]: 8,
  [M.obsession]: 7,
  [M.toyStory3]: 8,
  [M.babylon]: 7,
  [M.anotherRound]: 8,
  [M.conclave]: 8,
  [M.theElephantMan]: 8,
  [M.paul]: 6,
  [M.shrek2]: 7,
  [M.souleymanesStory]: 8,
  [M.backToTheFuture]: 9,
  [M.acrossTheSpiderVerse]: 9,
  [M.pussInBootsTheLastWish]: 8,
  [M.theTrumanShow]: 8,
  [T.breakingBad]: 10,
  [T.gameOfThrones]: 7,
  [T.theWire]: 10,
  [T.twinPeaks]: 8,
  [T.freaksAndGeeks]: 9,
  [T.theStudio]: 8,
  [T.adolescence]: 9,
  [T.fullmetalAlchemist]: 10,
  [T.hunterXHunter]: 9,
  [T.rickAndMorty]: 7,
  [T.haikyu]: 9,
  [T.tokyoGhoul]: 6,
  [T.strangerThings]: 7,
  [T.fleabag]: 9,
  [T.dark]: 9,
  [T.euphoria]: 7,
  [T.chernobyl]: 10,
  [T.normalPeople]: 8,
  [T.arcane]: 10,
  [T.severance]: 9,
};

// Series still being watched: the season and episode reached.
export const WATCHING: { user: Username; tvSeries: TvSeriesId; season: number; episode: number }[] =
  [
    { user: 'alex', tvSeries: T.severance, season: 2, episode: 7 },
    { user: 'alex', tvSeries: T.strangerThings, season: 4, episode: 3 },
    { user: 'theo', tvSeries: T.twinPeaks, season: 3, episode: 12 },
    { user: 'iris', tvSeries: T.hunterXHunter, season: 3, episode: 40 },
    { user: 'sam', tvSeries: T.theStudio, season: 1, episode: 6 },
  ];

export const REVIEWS: {
  user: Username;
  media: Media;
  daysAgo: number;
  title?: string;
  body: string;
}[] = [
  {
    user: 'alex',
    media: { movie: M.interstellar },
    daysAgo: 2,
    title: 'Still the one I rewatch',
    body: 'Every time the docking scene starts I forget I know how it ends. The organ, the silence in space, the bookshelf: it is a film about time that makes you feel time passing. Nolan at his most sincere.',
  },
  {
    user: 'maya',
    media: { movie: M.inTheMoodForLove },
    daysAgo: 1 * H,
    title: 'Corridors and cheongsams',
    body: 'Nothing happens and everything does. Every frame is a confession they never make out loud. Watch it on the biggest screen you can find, then go for noodles alone.',
  },
  {
    user: 'theo',
    media: { tvSeries: T.twinPeaks },
    daysAgo: 3,
    body: 'Part 8 broke my brain in the best way. No other show trusts its audience this much.',
  },
  {
    user: 'jules',
    media: { movie: M.acrossTheSpiderVerse },
    daysAgo: 4,
    title: 'Every frame a poster',
    body: 'Each universe gets its own animation language and somehow it never feels like a gimmick. The Gwen sequences alone are worth the ticket.',
  },
  {
    user: 'sam',
    media: { tvSeries: T.theWire },
    daysAgo: 6,
    title: 'All the pieces matter',
    body: 'Five seasons, five institutions, one city. It is less a crime show than a sociology lecture you cannot stop watching.',
  },
  {
    user: 'nina',
    media: { movie: M.parasite },
    daysAgo: 5,
    body: 'The staircase scene. That is the review.',
  },
  {
    user: 'iris',
    media: { tvSeries: T.fullmetalAlchemist },
    daysAgo: 8,
    title: 'Equivalent exchange',
    body: 'Sixty-four episodes and not a single filler arc. The best ending in anime, and I will not be taking questions.',
  },
  {
    user: 'omar',
    media: { movie: M.souleymanesStory },
    daysAgo: 9,
    body: 'Two days in the life of a delivery rider in Paris, shot like a thriller. Abou Sangaré is extraordinary.',
  },
  {
    user: 'alex',
    media: { tvSeries: T.dark },
    daysAgo: 12,
    title: 'Keep a notebook',
    body: 'Three timelines, four families and a cave. Somehow every twist is earned. The best ending of any series I have watched.',
  },
  {
    user: 'leo',
    media: { movie: M.toyStory3 },
    daysAgo: 15,
    body: 'The incinerator scene. Grown adults crying in a cinema, me included.',
  },
];

export const REVIEW_LIKES: {
  user: Username;
  review: { user: Username; media: Media };
  daysAgo: number;
}[] = [
  { user: 'nina', review: { user: 'alex', media: { tvSeries: T.dark } }, daysAgo: 12 * H },
  { user: 'maya', review: { user: 'alex', media: { movie: M.interstellar } }, daysAgo: 2.5 },
  { user: 'theo', review: { user: 'alex', media: { movie: M.interstellar } }, daysAgo: 5 },
  { user: 'chloe', review: { user: 'alex', media: { movie: M.interstellar } }, daysAgo: 1.8 },
  { user: 'sam', review: { user: 'theo', media: { tvSeries: T.twinPeaks } }, daysAgo: 3 },
  { user: 'alex', review: { user: 'maya', media: { movie: M.inTheMoodForLove } }, daysAgo: 9 },
  {
    user: 'alex',
    review: { user: 'jules', media: { movie: M.acrossTheSpiderVerse } },
    daysAgo: 10,
  },
  {
    user: 'alex',
    review: { user: 'iris', media: { tvSeries: T.fullmetalAlchemist } },
    daysAgo: 12,
  },
];

// Logs placed to the hour, on top of the feed: a plain watch (no rating), a rating, a series
// being watched. Every other log gets a date spread over the past weeks.
export const RECENT_LOGS: { user: Username; media: Media; daysAgo: number; rating?: null }[] = [
  { user: 'leo', media: { movie: M.paul }, daysAgo: 5 * H, rating: null },
  { user: 'omar', media: { movie: M.anotherRound }, daysAgo: 8 * H },
  { user: 'sam', media: { tvSeries: T.theStudio }, daysAgo: 20 * H },
];

export const REVIEW_COMMENTS: {
  user: Username;
  review: { user: Username; media: Media };
  daysAgo: number;
  body: string;
}[] = [
  {
    user: 'maya',
    review: { user: 'alex', media: { movie: M.interstellar } },
    daysAgo: 1,
    body: 'The bookshelf scene gets me every single time.',
  },
  {
    user: 'theo',
    review: { user: 'alex', media: { movie: M.interstellar } },
    daysAgo: 1,
    body: 'Have you seen The Odyssey yet? Same feeling.',
  },
];

// Recommendations sent to someone, with a word from the sender.
export const RECOS: {
  from: Username;
  to: Username;
  media: Media;
  daysAgo: number;
  comment?: string;
}[] = [
  {
    from: 'maya',
    to: 'alex',
    media: { movie: M.inTheMoodForLove },
    daysAgo: 0,
    comment: 'You said you wanted something slower. This is it.',
  },
  {
    from: 'theo',
    to: 'alex',
    media: { tvSeries: T.twinPeaks },
    daysAgo: 1,
    comment: 'Start with the original two seasons, trust me.',
  },
  {
    from: 'sam',
    to: 'alex',
    media: { tvSeries: T.theWire },
    daysAgo: 2,
    comment: 'Give it four episodes.',
  },
  { from: 'omar', to: 'alex', media: { movie: M.souleymanesStory }, daysAgo: 3 },
  {
    from: 'iris',
    to: 'alex',
    media: { tvSeries: T.hunterXHunter },
    daysAgo: 4,
    comment: 'The Chimera Ant arc will ruin you.',
  },
  { from: 'nina', to: 'alex', media: { movie: M.obsession }, daysAgo: 5, comment: 'Go in blind.' },
  {
    from: 'alex',
    to: 'jules',
    media: { tvSeries: T.dark },
    daysAgo: 6,
    comment: 'You will love the time loops.',
  },
  { from: 'alex', to: 'maya', media: { movie: M.acrossTheSpiderVerse }, daysAgo: 7 },
];

export const WATCHLIST: { user: Username; media: Media; daysAgo: number }[] = [
  { user: 'alex', media: { movie: M.theOdyssey }, daysAgo: 1 },
  { user: 'alex', media: { movie: M.conclave }, daysAgo: 3 },
  { user: 'alex', media: { tvSeries: T.normalPeople }, daysAgo: 4 },
  { user: 'alex', media: { movie: M.babylon }, daysAgo: 6 },
  { user: 'alex', media: { tvSeries: T.theStudio }, daysAgo: 8 },
  { user: 'alex', media: { movie: M.obsession }, daysAgo: 10 },
  { user: 'maya', media: { movie: M.theOdyssey }, daysAgo: 2 },
  { user: 'jules', media: { tvSeries: T.dark }, daysAgo: 5 },
];

export interface ShowcasePlaylist {
  // Fixed, so that a capture can open it by deep link.
  id: number;
  key: string;
  owner: Username;
  title: string;
  description?: string;
  visibility: 'public' | 'private' | 'followers';
  items: Media[];
  // A mosaic of the first four titles' posters, or one title's backdrop. None keeps the placeholder.
  cover?: 'mosaic' | { backdrop: Media };
  members?: { user: Username; role: 'viewer' | 'editor' | 'admin' }[];
  likedBy?: (Username | { user: Username; daysAgo: number })[];
  savedBy?: Username[];
  daysAgo: number;
}

export const PLAYLISTS: ShowcasePlaylist[] = [
  {
    id: 101,
    key: 'mind-bending',
    owner: 'alex',
    title: 'Mind-bending',
    description: 'Things that rewired my brain.',
    visibility: 'public',
    cover: { backdrop: { movie: M.interstellar } },
    items: [
      { movie: M.interstellar },
      { tvSeries: T.dark },
      { tvSeries: T.severance },
      { movie: M.theTrumanShow },
      { movie: M.parasite },
      { movie: M.theOdyssey },
    ],
    likedBy: [{ user: 'theo', daysAgo: 3 * H }, 'maya', 'nina', 'chloe'],
    savedBy: ['theo', 'nina'],
    daysAgo: 20,
  },
  {
    id: 102,
    key: 'movie-night',
    owner: 'alex',
    title: 'Movie night with Maya',
    description: 'Our shared queue.',
    visibility: 'followers',
    items: [
      { movie: M.anotherRound },
      { movie: M.howlsMovingCastle },
      { movie: M.conclave },
      { movie: M.lifeIsBeautiful },
    ],
    members: [{ user: 'maya', role: 'editor' }],
    daysAgo: 14,
  },
  {
    id: 103,
    key: 'comfort',
    owner: 'alex',
    title: 'Comfort rewatches',
    visibility: 'public',
    cover: 'mosaic',
    items: [
      { movie: M.backToTheFuture },
      { movie: M.paul },
      { movie: M.toyStory3 },
      { tvSeries: T.fleabag },
    ],
    likedBy: ['leo'],
    daysAgo: 30,
  },
  {
    id: 104,
    key: 'world-cinema',
    owner: 'maya',
    title: 'Best of world cinema',
    description: 'Subtitles are a door, not a wall.',
    visibility: 'public',
    cover: 'mosaic',
    items: [
      { movie: M.parasite },
      { movie: M.inTheMoodForLove },
      { movie: M.anotherRound },
      { movie: M.lifeIsBeautiful },
      { movie: M.souleymanesStory },
      { movie: M.howlsMovingCastle },
    ],
    likedBy: ['alex', 'omar', 'theo'],
    savedBy: ['alex'],
    daysAgo: 25,
  },
  {
    id: 105,
    key: 'animation',
    owner: 'jules',
    title: 'Animation masterpieces',
    visibility: 'public',
    cover: 'mosaic',
    items: [
      { movie: M.acrossTheSpiderVerse },
      { tvSeries: T.arcane },
      { movie: M.pussInBootsTheLastWish },
      { movie: M.coraline },
      { movie: M.howlsMovingCastle },
      { movie: M.toyStory3 },
    ],
    likedBy: ['alex', 'iris'],
    daysAgo: 18,
  },
  {
    id: 106,
    key: 'anime-starter',
    owner: 'iris',
    title: 'Anime starter pack',
    visibility: 'public',
    cover: 'mosaic',
    items: [
      { tvSeries: T.fullmetalAlchemist },
      { tvSeries: T.hunterXHunter },
      { tvSeries: T.haikyu },
      { tvSeries: T.arcane },
    ],
    likedBy: ['alex', 'jules'],
    savedBy: ['alex'],
    daysAgo: 22,
  },
  {
    id: 107,
    key: 'prestige-tv',
    owner: 'sam',
    title: 'Prestige TV essentials',
    visibility: 'public',
    cover: { backdrop: { tvSeries: T.theWire } },
    items: [
      { tvSeries: T.theWire },
      { tvSeries: T.breakingBad },
      { tvSeries: T.chernobyl },
      { tvSeries: T.severance },
      { tvSeries: T.adolescence },
    ],
    likedBy: ['theo', 'alex'],
    daysAgo: 16,
  },
];

// Shown at the top of Alex's profile.
export const PINNED: { user: Username; item: Media | { playlist: string } }[] = [
  { user: 'alex', item: { movie: M.interstellar } },
  { user: 'alex', item: { tvSeries: T.dark } },
  { user: 'alex', item: { playlist: 'mind-bending' } },
];

// Alex follows the directors of these films.
export const FOLLOWED_DIRECTORS: { user: Username; movie: MovieId }[] = [
  { user: 'alex', movie: M.interstellar },
  { user: 'alex', movie: M.parasite },
  { user: 'alex', movie: M.howlsMovingCastle },
  { user: 'alex', movie: M.inTheMoodForLove },
];

// Everyone follows Alex; Alex follows everyone, Chloé (private) not having answered yet.
export const FOLLOWS: { follower: Username; following: Username; pending?: boolean }[] = [
  ...(Object.keys(USERS) as Username[])
    .filter((name) => name !== 'alex')
    .flatMap((name) => [
      { follower: name, following: 'alex' as const },
      { follower: 'alex' as const, following: name, pending: name === 'chloe' },
    ]),
  { follower: 'maya', following: 'omar' },
  { follower: 'omar', following: 'maya' },
  { follower: 'theo', following: 'sam' },
  { follower: 'sam', following: 'theo' },
  { follower: 'jules', following: 'iris' },
  { follower: 'iris', following: 'jules' },
  { follower: 'nina', following: 'leo' },
];
