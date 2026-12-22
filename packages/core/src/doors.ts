// The six doors of the site, and the kinds of work under each: a volunteer may ask for a whole door («في باب الشعر»)
// and take whatever kind of it comes. The site's own list is apps/site/src/doors.js; a test keeps the two the same.
export const DOOR_KINDS: Record<string, { name: [ar: string, en: string]; kinds: string[] }> = {
  quran: { name: ["القرآن الكريم", "the Quran"], kinds: ["irab", "books", "nuzul", "qiraa", "waqf", "tajwid", "tafsir", "wujuh"] },
  hadith: { name: ["الحديث", "hadith"], kinds: ["isnad", "said", "takhrij", "nihaya"] },
  poetry: { name: ["الشعر", "poetry"], kinds: ["meter", "purpose", "occasion", "sharh", "wit", "lost", "sariqa", "riddle", "recited", "best"] },
  books: { name: ["الكتب", "books"], kinds: ["translate", "compare", "terms", "scan", "harakat", "titlepage", "author", "record", "place", "difev", "source", "third", "citation", "structure", "gist", "verse", "saj", "quotedby", "proverb", "pacross", "letter", "saying", "works", "kutub", "maxim", "fiqh", "drug", "mathal", "tale", "awail", "hand", "colophon", "variant"] },
  lang: { name: ["اللغة", "the language"], kinds: ["gloss", "lemma", "rhetoric", "dictionary", "sense", "morph", "evidence", "first", "spell", "oss", "lahn", "dialect", "loan", "dabt", "plural", "derive", "naming", "farq", "term", "nahw", "khatt", "creature", "opposite", "wazn", "gender", "taadi", "measure", "coined", "star", "amiya", "synonym", "idiom", "usage", "shadh", "ibdal", "voice", "sort", "group", "modern"] },
  people: { name: ["الناس والأماكن", "people and places"], kinds: ["names", "bio", "wd", "across", "rijal", "person", "nasab", "event", "town", "distance", "building", "teacher", "laqab", "office", "journey"] },
};
/** A kind of a door at random: each kind as likely as another, so the small ones are not lost behind the millions. */
export const kindOfDoor = (door: string, open: (kind: string) => boolean = () => true, roll = Math.random()): string | null => {
  const L = (DOOR_KINDS[door]?.kinds ?? []).filter(open);
  return L.length ? L[Math.min(L.length - 1, Math.floor(roll * L.length))] : null;
};
