export type OriginDTO = {
  code: string;
  name: string;
  flag: string;
};

export type FoodDTO = {
  id: string;
  name: string;
  emoji: string;
  region: string;
  tagline: string;
  contested: boolean;
  origins: OriginDTO[];
  alive: boolean;
  eliminatedDay: number | null;
};

export type FeedItem = {
  id: number;
  kind: "kick" | "save";
  countryCode: string | null;
  countryName: string | null;
  flag: string | null;
  foodId: string;
  foodName: string;
  emoji: string;
  at: number;
};

export type ReasonItem = {
  id: number;
  kind: "kick" | "save";
  countryCode: string | null;
  countryName: string | null;
  flag: string | null;
  foodName: string;
  emoji: string;
  text: string;
  at: number;
};

export type CountryScore = {
  code: string;
  name: string;
  flag: string;
  alive: number;
  total: number;
};

export type CountryHighlight = {
  code: string;
  name: string;
  flag: string;
  count: number;
};

export type Rivalry = {
  foodId: string;
  foodName: string;
  emoji: string;
  text: string;
  hot: boolean;
};

export type RankedFood = {
  food: FoodDTO;
  count: number;
};

export type RevealDTO = {
  day: number;
  spared: boolean;
  food: FoodDTO | null;
  foodsLeft: number;
  eliminatedKicks: number;
  eliminatedSaves: number;
  topKicks: RankedFood[];
  mostSaved: RankedFood | null;
  totalKicks: number;
  totalSaves: number;
  totalGuesses: number;
  correctGuesses: number;
  percentCorrect: number | null;
};

export type YouDTO = {
  registered: boolean;
  kickId: string | null;
  saveId: string | null;
  guessId: string | null;
  streak: number;
  lastGuessCorrect: boolean | null;
  guessedLastReveal: boolean;
  shareCode: string | null;
  countryCode: string | null;
  countryName: string | null;
  flag: string | null;
};

export type GameState = {
  day: number;
  startedAt: number;
  revealAt: number;
  revealHourUtc: number;
  serverNow: number;
  foodsLeft: number;
  roster: number;
  totalSecretVotes: number;
  online: number;
  menu: FoodDTO[];
  graveyard: FoodDTO[];
  feed: FeedItem[];
  reasons: ReasonItem[];
  countries: CountryScore[];
  mostAggressive: CountryHighlight | null;
  mostLoyal: CountryHighlight | null;
  rivalries: Rivalry[];
  lastReveal: RevealDTO | null;
  you: YouDTO;
  ballot: string | null;
  deviceToken: string | null;
  blocked: "ip_cap" | "busy" | null;
  previewEnabled: boolean;
  previewCountries: OriginDTO[];
};

export const EMPTY_YOU: YouDTO = {
  registered: false,
  kickId: null,
  saveId: null,
  guessId: null,
  streak: 0,
  lastGuessCorrect: null,
  guessedLastReveal: false,
  shareCode: null,
  countryCode: null,
  countryName: null,
  flag: null,
};
