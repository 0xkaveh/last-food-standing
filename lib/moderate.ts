import { REASON_MAX } from "./public";

export type Moderation = {
  show: boolean;
  text: string;
  code:
    | "ok"
    | "empty"
    | "too_long"
    | "link"
    | "script"
    | "slur"
    | "profanity"
    | "threat"
    | "people"
    | "group";
};

const SLURS = [
  "nigger", "nigga", "niggers", "niggas", "negro", "negros",
  "chink", "chinks", "gook", "gooks", "spic", "spics", "spick", "coon", "coons",
  "kike", "kikes", "wetback", "wetbacks", "beaner", "beaners",
  "raghead", "ragheads", "towelhead", "towelheads", "paki", "pakis",
  "jeet", "jeets", "pajeet", "pajeets", "redskin", "redskins",
  "tranny", "trannies", "faggot", "faggots", "fag", "fags",
  "retard", "retards", "retarded",
  "sudaca", "sudacas", "maricon", "maricones", "mayate",
  "viado", "macaco",
  "neger", "negers", "kanake", "kanaken",
  "youpin", "youpins", "bamboula",
  "terrone", "terroni", "froccio",
  "khokol", "zhid", "zhids",
  "kuffar",
  "chingchong",
];

const PROFANITY = [
  "fuck", "fucks", "fucking", "fucked", "fucker", "fuckers", "motherfucker", "motherfuckers",
  "shit", "shits", "shitty", "bullshit",
  "bitch", "bitches", "bastard", "bastards",
  "asshole", "assholes", "dick", "dicks", "dickhead",
  "cock", "cocks", "cunt", "cunts", "pussy", "twat", "wanker", "bollocks", "prick",
  "whore", "whores", "slut", "sluts",
  "wtf", "stfu",
  "puta", "puto", "putos", "putas", "mierda", "joder", "cono", "cabron", "pendejo", "pendeja", "gilipollas",
  "porra", "caralho", "buceta", "foda",
  "merde", "putain", "salope", "connard", "encule", "nique",
  "scheisse", "scheissekopf", "hurensohn", "fotze", "arschloch", "wichser", "missgeburt",
  "cazzo", "stronzo", "puttana", "vaffanculo",
  "siktir", "orospu", "yarrak", "amk",
  "suka", "blyat", "blyad", "khuy", "pizdec", "pidar", "pidor", "pidaras",
  "kurwa", "chuj", "pierdol",
  "hoer", "kanker",
  "fitta", "javla",
  "chutiya", "madarchod", "behenchod", "bhenchod",
  "sharmouta", "manyook",
];

const ALWAYS = [
  "go back",
  "deport",
  "subhuman",
  "master race",
  "invasive species",
  "dont belong",
  "do not belong",
  "kill yourself",
  "kys",
  "kill them",
  "kill all",
  "kill you",
  "should die",
  "go die",
  "hope you die",
  "bomb them",
  "lynch",
  "rape",
  "rapist",
  "genocide",
  "ethnic cleansing",
  "gas them",
  "gas the",
  "white power",
  "heil hitler",
  "hitler",
  "nazi",
  "nazis",
  "terrorist",
  "terrorists",
  "terrorism",
  "colonizer",
  "colonizers",
  "coloniser",
  "colonisers",
  "illegal alien",
  "illegal aliens",
  "did not exist",
  "dont exist",
  "should not exist",
  "shouldnt exist",
];

const PLURAL_GROUPS = [
  "americans", "indians", "greeks", "turks", "mexicans", "russians", "jews",
  "muslims", "arabs", "africans", "asians", "whites", "blacks", "hispanics",
  "latinos", "latinas", "chinese people", "europeans", "iranians", "iraqis",
  "israelis", "palestinians", "pakistanis", "nigerians", "ghanaians",
  "senegalese", "japanese people", "koreans", "italians", "french people",
  "germans", "brits", "british people", "canadians", "brazilians", "spaniards",
  "ukrainians", "poles", "swedes", "aussies", "australians", "refugees",
  "immigrants", "foreigners", "mullahs", "infidels",
];

const ADJECTIVE_GROUPS = [
  "american", "indian", "greek", "turkish", "mexican", "russian", "jewish",
  "muslim", "arab", "african", "asian", "hispanic", "latino", "latina",
  "chinese", "european", "iranian", "iraqi", "israeli", "palestinian",
  "pakistani", "nigerian", "ghanaian", "japanese", "korean", "italian",
  "french", "german", "british", "canadian", "brazilian", "spanish",
  "ukrainian", "polish", "swedish", "australian", "ethiopian", "lebanese",
  "syrian", "egyptian", "moroccan", "armenian", "georgian", "afghan",
  "uzbek", "filipino", "vietnamese", "thai", "malaysian", "indonesian",
  "peruvian", "argentine", "argentinian", "colombian", "cuban", "jamaican",
  "scottish", "english", "welsh", "irish", "hindu", "christian", "sikh",
  "buddhist",
];

const PERSON_WORDS = [
  "people", "folks", "they", "them", "citizens", "immigrants", "refugees",
  "foreigners", "people there", "those people", "these people", "you people",
  "everyone there", "their people", "nation", "country", "culture", "race",
  "population", "men", "women", "kids", "children",
];

const DEHUMANIZING = [
  "stink", "stinks", "stank", "stinky", "smelly", "smell", "smells",
  "dirty", "filthy", "greasy", "vermin", "rats", "roaches", "cockroach",
  "cockroaches", "monkeys", "monkey", "apes", "savage", "savages",
  "primitive", "parasite", "parasites", "infestation", "infested", "invasive",
  "invaders", "pigs", "dogs", "animals", "scum", "plague", "roaches",
];

const GENERIC_HATE = [
  "hate", "hates", "hated", "stupid", "dumb", "idiots", "idiot", "evil",
  "gross", "nasty", "disgusting", "trash", "garbage", "worthless", "inferior",
];

const HOMOGLYPHS: Record<string, string> = {
  а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", і: "i", ї: "i",
  κ: "k", ο: "o",
};

const LEET: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s",
};

function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function cleanReason(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function fold(input: string): { spaced: string; words: string[] } {
  let text = input.normalize("NFKD").toLowerCase();
  text = text.replace(/[\u0300-\u036f]/g, "");
  text = [...text].map((char) => HOMOGLYPHS[char] || LEET[char] || char).join("");
  text = text.replace(/[^a-z0-9\s]/g, " ");
  text = text.replace(/\s+/g, " ").trim();
  const words = text.split(" ").filter(Boolean).map((word) => word.replace(/(.)\1{2,}/g, "$1$1"));
  const squashed = words.map((word) => word.replace(/([a-z0-9])\1+/g, "$1"));
  return { spaced: words.join(" "), words: squashed };
}

function hasWord(spaced: string, word: string): boolean {
  return new RegExp(`(?:^|\\s)${escapeReg(word)}(?:\\s|$)`).test(spaced);
}

function hasPhrase(spaced: string, phrase: string): boolean {
  if (!phrase.includes(" ")) return hasWord(spaced, phrase);
  return ` ${spaced} `.includes(` ${phrase} `);
}

function looksEvasive(original: string): boolean {
  return /\b(?:[a-z0-9]\s+){2,}[a-z0-9]\b/i.test(original) || /[a-z0-9][._*\-][a-z0-9]/i.test(original);
}

function tight(spaced: string): string {
  return spaced.replace(/[^a-z0-9]/g, "");
}

function containsListed(spaced: string, words: string[], list: string[]): string | null {
  const set = new Set(words);
  for (const item of list) {
    const squashed = item.replace(/([a-z])\1+/g, "");
    const foldedItem = fold(item).words.join("");
    if (item.includes(" ")) {
      if (hasPhrase(spaced, fold(item).spaced)) return item;
      continue;
    }
    if (set.has(foldedItem) || set.has(squashed) || hasWord(spaced, item)) return item;
  }
  return null;
}

function groupSignals(spaced: string): { plural: boolean; adjective: boolean; person: boolean } {
  const plural = PLURAL_GROUPS.some((group) => hasPhrase(spaced, group));
  const adjective = ADJECTIVE_GROUPS.some((group) => hasWord(spaced, group));
  const person = PERSON_WORDS.some((group) => hasPhrase(spaced, group));
  return { plural, adjective, person };
}

export function moderate(input: string): Moderation {
  const text = cleanReason(input);
  if (!text) return { show: false, text: "", code: "empty" };
  if ([...text].length > REASON_MAX) return { show: false, text, code: "too_long" };

  if (/\p{Script=Cyrillic}|\p{Script=Arabic}|\p{Script=Hebrew}|\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}|\p{Script=Devanagari}|\p{Script=Greek}|\p{Script=Thai}/u.test(text)) {
    return { show: false, text, code: "script" };
  }

  if (/(https?:\/\/|www\.)/i.test(text) || /\b[a-z0-9-]+\.(com|net|org|io|gg|xyz|ru|cn|ly|me|co|tv|info)\b/i.test(text)) {
    return { show: false, text, code: "link" };
  }

  const { spaced, words } = fold(text);
  if (!spaced) {
    if (/\p{Regional_Indicator}/u.test(text)) return { show: false, text, code: "group" };
    if (/\p{Extended_Pictographic}/u.test(text)) return { show: true, text, code: "ok" };
    return { show: false, text: "", code: "empty" };
  }

  for (const phrase of ALWAYS) {
    if (hasPhrase(spaced, phrase)) return { show: false, text, code: "threat" };
  }

  if (containsListed(spaced, words, SLURS)) return { show: false, text, code: "slur" };
  if (containsListed(spaced, words, PROFANITY)) return { show: false, text, code: "profanity" };

  if (looksEvasive(text)) {
    const compact = tight(spaced);
    const bad = [...SLURS, ...PROFANITY, "fuck", "shit", "nigger", "faggot"].filter((word) => word.length >= 4);
    if (bad.some((word) => compact.includes(word.replace(/[^a-z]/g, "")))) {
      return { show: false, text, code: "slur" };
    }
  }

  const groups = groupSignals(spaced);
  const smell = ["stink", "stinks", "stank", "stinky", "smelly", "smell", "smells"].some((word) => hasWord(spaced, word));
  const foodSmell = /\b(smell|smells|stank|stink|stinks)\s+(like|of|so)\b/.test(spaced);
  const hardDehuman = DEHUMANIZING.filter((word) => !["stink", "stinks", "stank", "stinky", "smelly", "smell", "smells"].includes(word)).some((word) =>
    hasWord(spaced, word),
  );
  const generic = GENERIC_HATE.some((word) => hasWord(spaced, word));
  const peopleTarget = groups.plural || groups.person;
  const smellAttack = smell && (peopleTarget || (groups.adjective && !foodSmell));
  const dirtyAttack = hardDehuman && (peopleTarget || groups.adjective);

  if (smellAttack || dirtyAttack || (generic && peopleTarget)) {
    return { show: false, text, code: "people" };
  }

  const only = spaced;
  if (
    PLURAL_GROUPS.includes(only) ||
    ADJECTIVE_GROUPS.includes(only) ||
    ["usa", "america", "india", "china", "mexico", "russia", "israel", "palestine"].includes(only)
  ) {
    return { show: false, text, code: "group" };
  }

  return { show: true, text, code: "ok" };
}
