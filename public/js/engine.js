/**
 * Reads cosmetic ingredient lists in the browser.
 *
 * This is the matching of the Rebound API (Normalizer, NearNames, RunOnNames, IngredientGroup and
 * the avoidance findings of AssessmentService) so that a label never has to leave the device. The
 * two must agree: tests/engine.test.mjs compares this file with results recorded from the Java
 * code. Change both together, and record the results again.
 */

// Java's \s is ASCII; the names are normalized before other spaces can matter.
const SPACES = /[ \t\n\v\f\r]+/g;

// What a label adds around a name: footnote marks, "organic", an amount or a drug standard.
const ANNOTATION =
  /[*†‡°¹²³]|^\s*organic\s|(?:^|\s)\d+(\.\d+)?\s*%(?:\s*w\/[wv])?(?=\s|\(|$)|,?\s(?:usp|nf)(?=\s*(?:\(|\d|$))/gi;
// The closing bracket can be missing, as in "Water (Aqua".
const PARENTHETICAL = /[([]([^()[\]]*)(?:[)\]]|$)/g;
// "CI 77891" is a color index number; small print is often read as "Cl" or without the space.
const COLOR_INDEX = /\bc[il1]\s?(\d{5})\b/g;
const COLOR_INDEX_ONLY = /^c[il1]\s?\d{5}$/;
// US labels write a certified color as "FD&C Yellow No. 5", "Yellow #5" or "Yellow 5 Lake".
const US_COLOR =
  /^(ext\.? )?(?:f?d ?(?:&|and) ?c )?(black|blue|brown|green|orange|red|violet|yellow) ?(?:no\.? ?|number |# ?)?(\d{1,2})(?: (?:(?:aluminum|barium|calcium) )?lake)?$/;
// A comma between digits is part of a name, as in 1,2-Hexanediol.
const FORM_SEPARATOR = /[/\\]|,(?!\d)|(?<!\d),/;
const KNOWN_FORM_SEPARATOR = /[/\\]|,(?!\d)|(?<!\d),|[()[\]]|:\s/;
const NOT_IN_A_WORD = /[^\p{L}\p{N}]+/u;
const LETTER_OR_DIGIT = /[\p{L}\p{Nd}]/u;
const DIGIT = /\p{Nd}/u;

const MAX_SUGGESTIONS = 8;
// Unclear entries to look into, and pairs of words in them that can begin and end a name.
const MAX_CORRECTIONS = 60;
const MAX_EFFORT = 3000;
const MAX_NAME_LINES = 3;
const MAX_COLOR_WORDS = 6;
const MAX_REMEMBERED = 5000;
export const MAX_LABEL = 12000;
export const MAX_NAMES = 300;

// Between names. Some brands use bullets, which are also read as a raised dot.
const SEPARATORS = ',;\n•·∙●|';
const SPACED_DASH = /\s[-–—]\s/g;
// Words between the names of one label: "Inactive ingredients", "[+/- May Contain: ...".
const HEADING =
  /(?:^|(?<![\p{L}]))(?:(?:in|non-)?active |non-medicinal |other )?ingr[eé]dient(?:s|es)?(?:\s*\/\s*ingr[eé]dient(?:s|es)?){0,5}\s*:\s*|^\s*ingredients\s|\b(?:inactive|other) ingredients\b/giu;
const MAY_CONTAIN =
  /[.\s]{0,9}[[(]?\s{0,3}(?:\+\s?\/\s?-|±)?\s{0,3}[[(]?\b(?:may contain|peut contenir)(?:\s*\/\s*peut contenir)?\s*[[(]?(?:\+\s?\/\s?-|±)?[)\]:\s]*|[[(]\s*(?:\+\s?\/\s?-|±)[)\]:\s]*/gi;
// The start of "1,2-Hexanediol", which cameras also read as "1, 2-" or "l,2-".
const LEADING_NUMBERS = /(?<=^|[,;•\n]\s{0,3})([\dlI]),\s?(\d-)/g;

/** The form of a name in which two spellings are compared. */
export function key(text) {
  return text.normalize('NFKC').toLowerCase().trim().replace(SPACES, ' ');
}

/** Like Java's String.split: without empty strings at the end. */
function split(text, separator) {
  const parts = text.split(separator);
  if (parts.length === 1) return parts;
  while (parts.length && parts[parts.length - 1] === '') parts.pop();
  return parts;
}

/**
 * The letters and digits of a name. Labels vary the rest, as in "Propyl Paraben", "PEG 100
 * Stearate" and "Coco Glucoside", and the British spelling of sulfate and aluminum.
 */
export function spelling(name) {
  let result = '';
  let gap = false;
  const text = key(name);
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (!LETTER_OR_DIGIT.test(c)) {
      gap = true;
      continue;
    }
    // "1,2" is not "12".
    if (gap && result && DIGIT.test(c) && DIGIT.test(result[result.length - 1])) result += ' ';
    result += c;
    gap = false;
  }
  return result.replaceAll('sulph', 'sulf').replaceAll('aluminium', 'aluminum');
}

function outer(entry) {
  return entry.replace(PARENTHETICAL, ' ');
}

/** The entry without what labels add to names, and with color index numbers written one way. */
function plain(text) {
  return key(text.replace(ANNOTATION, ' ')).replace(COLOR_INDEX, 'ci $1');
}

/** "D&C Red No. 7" and "Red 7 Lake" as "red 7"; null when a name is not that of a US color. */
export function usColor(name) {
  const color = US_COLOR.exec(key(name));
  return color && (color[1] === undefined ? '' : 'ext. ') + color[2] + ' ' + color[3];
}

function only(found) {
  return found.size === 1 ? found.values().next().value : null;
}

function rank(name, query) {
  const at = name.indexOf(query);
  if (at <= 0) return at;
  return name.includes(' ' + query) ? 1 : 2;
}

/** Lower-case words without a plural ending. */
export function words(text) {
  return key(text)
    .split(NOT_IN_A_WORD)
    .filter(Boolean)
    .map((word) => (word.length > 4 && word.endsWith('s') ? word.slice(0, -1) : word));
}

export function indexOfSequence(list, wanted) {
  outerLoop: for (let i = 0; i + wanted.length <= list.length; i++) {
    for (let j = 0; j < wanted.length; j++) if (list[i + j] !== wanted[j]) continue outerLoop;
    return i;
  }
  return -1;
}

// ---------------------------------------------------------------------------------------------
// Near names: the one known name that a misspelled or misread entry is closest to.

const MAX_DISTANCE = 6;

/** Letters and digits only, with those that look alike in small print made the same. */
function letters(text) {
  return key(text)
    .replace(/[^\p{L}\p{N}|]+/gu, '')
    .replace(/[i1|]/g, 'l')
    .replaceAll('0', 'o')
    .replaceAll('rn', 'm')
    .replaceAll('vv', 'w');
}

/** The words that are long enough to be misspelled. */
function longWords(text) {
  return key(text)
    .split(/[^\p{L}]+/u)
    .filter((word) => word.length > 2);
}

function numbers(text) {
  return text.replace(/\D+/g, ' ').trim();
}

/** How often each letter occurs, to rule out most names without comparing them in full. */
function countLetters(text) {
  const counts = new Uint8Array(32);
  for (let i = 0; i < text.length; i++) counts[text.charCodeAt(i) & 31]++;
  return counts;
}

function leastDistance(a, b) {
  let more = 0;
  let fewer = 0;
  for (let i = 0; i < 32; i++) {
    const difference = a[i] - b[i];
    if (difference > 0) more += difference;
    else fewer -= difference;
  }
  return Math.max(more, fewer);
}

/** The number of letters to add, remove or replace; more than `limit` once it exceeds it. */
function editDistance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let previous = new Int32Array(b.length + 1);
  let current = new Int32Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) previous[j] = j;
  for (let i = 1; i <= a.length; i++) {
    const from = Math.max(1, i - limit);
    const to = Math.min(b.length, i + limit);
    current.fill(limit + 1);
    if (i <= limit) current[0] = i;
    let least = current[0];
    for (let j = from; j <= to; j++) {
      const changed = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current[j] = Math.min(changed, Math.min(previous[j], current[j - 1]) + 1);
      least = Math.min(least, current[j]);
    }
    if (least > limit) return limit + 1;
    [previous, current] = [current, previous];
  }
  return previous[b.length];
}

/**
 * Whether an entry holds a name with at most one wrong letter in five, wherever it starts. Words
 * run together or cut off around it make no difference.
 */
export function containsNearly(entry, name) {
  const text = letters(entry);
  const wanted = letters(name);
  const limit = Math.trunc((wanted.length - 1) / 5);
  if (limit <= 0) return false;
  const row = Array.from({ length: wanted.length + 1 }, (_, i) => i);
  for (let j = 0; j < text.length; j++) {
    let diagonal = 0;
    for (let i = 1; i < row.length; i++) {
      const changed = diagonal + (wanted[i - 1] === text[j] ? 0 : 1);
      diagonal = row[i];
      row[i] = Math.min(changed, Math.min(row[i], row[i - 1]) + 1);
    }
    if (row[wanted.length] <= limit) return true;
  }
  return false;
}

class NearNames {
  constructor(ingredients) {
    this.byLength = new Map();
    this.words = new Set();
    for (const ingredient of ingredients) {
      const seen = new Set();
      for (const text of [ingredient.name, ...ingredient.aliases]) {
        const form = letters(text);
        const parts = new Set(longWords(text));
        for (const word of parts) this.words.add(word);
        if (seen.has(form)) continue;
        seen.add(form);
        if (!this.byLength.has(form.length)) this.byLength.set(form.length, []);
        this.byLength.get(form.length).push({
          letters: form,
          counts: countLetters(form),
          numbers: numbers(text),
          words: parts,
          text,
          id: ingredient.id,
        });
      }
    }
  }

  /** Null when no name is close, or when different ingredients are equally close. */
  find(entry) {
    const form = letters(entry);
    if (form.length < 5) return null;
    const counts = countLetters(form);
    const digits = numbers(entry);
    let limit = Math.min(MAX_DISTANCE, Math.trunc((form.length - 1) / 4));
    if (form.length < 11) limit = Math.min(limit, Math.trunc((form.length - 1) / 5));
    // "Silk" is one letter from "milk", but it is not a misspelling of it: known words stay.
    const printed = longWords(entry);
    const clear = printed.filter((word) => this.words.has(word));
    const misspelled = clear.length < printed.length;
    let best = null;
    let tied = false;
    let distance = limit + 1;
    for (let length = form.length - limit; length <= form.length + limit; length++)
      for (const name of this.byLength.get(length) ?? []) {
        if (leastDistance(counts, name.counts) > Math.min(distance, limit)) continue;
        const found = editDistance(form, name.letters, distance);
        // Numbers tell PEG-8 from PEG-6, so they must agree unless only their shapes differ.
        if (found > distance || found > limit) continue;
        if (
          found > 0 &&
          (!misspelled || digits !== name.numbers || !clear.every((word) => name.words.has(word)))
        )
          continue;
        if (found < distance) {
          distance = found;
          best = name;
          tied = false;
        } else if (name.id !== best.id) tied = true;
      }
    return best === null || tied ? null : { name: best.text, distance };
  }
}

// ---------------------------------------------------------------------------------------------
// Names that run together, as in "Sodium Benzoate Citric Acid".

const MAX_WORDS = 60;
const LONGEST_NAME = 12;
// Ingredient names that are also parts of other names or everyday words.
const VAGUE = new Set(
  'beer butter clay collagen cream egg glass glycol gold milk peat salt sand silk sugar tin wine wool zinc'.split(
    ' ',
  ),
);
// What can stand between two names, or follow one, but not begin one.
const NO_START = /^(?:[([&+/*]|and\b|\d+(?:\.\d+)?\s*%)/;
const LINK = /\s(?:and|&|\+|\(and\))(?=\s)/gi;

const isVague = (text) => VAGUE.has(key(text));
const count = (text, wanted) => text.split(wanted).length - 1;
const join = (list, start, end) => list.slice(start, end).join(' ');

function entryWords(entry) {
  return split(entry.replace(LINK, '').trim(), /\s+/);
}

class RunOnNames {
  constructor(known, nearest) {
    this.known = known;
    this.nearest = nearest;
  }

  /** The names in the entry, or none unless every word belongs to a known name. */
  split(entry) {
    const list = entryWords(entry);
    if (list.length < 2 || list.length > MAX_WORDS) return [];
    const parts = this.parts(list);
    if (parts.length < 2 || !parts.every((part) => part.known)) return [];
    return parts.map((part) => part.text);
  }

  /**
   * A corrected list to offer when the entry holds several names and some are misread, or null
   * when most of it is still unclear.
   */
  correct(entry) {
    const list = entryWords(entry);
    if (list.length < 2 || list.length > MAX_WORDS) return null;
    const found = [];
    for (const part of this.parts(list)) {
      if (part.known) {
        found.push(part);
        continue;
      }
      let text = part.text;
      // One word can be the start of a longer name whose rest is misread: "Shea Buter".
      const last = found[found.length - 1];
      if (last?.known && !/\s/.test(last.text)) text = found.pop().text + ' ' + text;
      found.push(...this.misread(text.split(/\s+/)));
    }
    const names = [];
    let clear = 0;
    let total = 0;
    for (const part of found) {
      const text = part.known ? part.text : part.text.replace(/[()[\]]/g, '');
      // What is left of a name that was cut off tells nothing.
      if (!part.known && text.replace(/[^\p{L}\p{N}]/gu, '').length < 3) continue;
      names.push(text);
      total += text.length;
      if (part.known) clear += text.length;
    }
    return names.length > 1 && clear >= total * 0.5 ? names.join(', ') : null;
  }

  /** The words between known names, as the names they are closest to and what remains. */
  misread(list) {
    if (list.length > LONGEST_NAME) return [{ text: list.join(' '), known: false }];
    const score = new Array(list.length + 1).fill(0);
    const from = new Array(list.length + 1).fill(0);
    const name = new Array(list.length + 1).fill(null);
    for (let end = 1; end <= list.length; end++) {
      score[end] = score[end - 1];
      from[end] = end - 1;
      for (let start = 0; start < end; start++) {
        const text = join(list, start, end);
        if (score[start] + text.length - 2 <= score[end]) continue;
        const near = this.isName(text) ? { name: text, distance: 0 } : this.nearest(text);
        if (near === null) continue;
        const found = score[start] + text.length - 2 - 2 * near.distance;
        if (found > score[end]) {
          score[end] = found;
          from[end] = start;
          name[end] = near.name;
        }
      }
    }
    const parts = [];
    for (let end = list.length; end > 0; end = from[end]) {
      if (name[end] !== null) parts.unshift({ text: name[end], known: true });
      else if (parts.length && !parts[0].known)
        parts.unshift({ text: list[end - 1] + ' ' + parts.shift().text, known: false });
      else parts.unshift({ text: list[end - 1], known: false });
    }
    return parts;
  }

  /** The words as known names and what is between them, with as many letters known as possible. */
  parts(list) {
    const score = new Array(list.length + 1).fill(0);
    const from = new Array(list.length + 1).fill(0);
    for (let end = 1; end <= list.length; end++) {
      score[end] = score[end - 1];
      from[end] = -1;
      for (let start = Math.max(0, end - LONGEST_NAME); start < end; start++) {
        const name = join(list, start, end);
        // Longer names win: "Sodium Hyaluronate" is not sodium and something else.
        const found = score[start] + name.length - 2;
        if (found > score[end] && this.isName(name)) {
          score[end] = found;
          from[end] = start;
        }
      }
    }
    const parts = [];
    let unclear = list.length;
    for (let end = list.length; end > 0; ) {
      if (from[end] < 0) {
        end--;
        continue;
      }
      if (end < unclear) parts.unshift({ text: join(list, end, unclear), known: false });
      parts.unshift({ text: join(list, from[end], end), known: true });
      end = from[end];
      unclear = end;
    }
    if (unclear > 0) parts.unshift({ text: join(list, 0, unclear), known: false });
    return parts;
  }

  isName(text) {
    const name = key(text);
    return (
      name.length > 2 &&
      !NO_START.test(name) &&
      !isVague(name) &&
      count(name, '(') === count(name, ')') &&
      this.known(text)
    );
  }
}

// ---------------------------------------------------------------------------------------------
// The names on a label.

/** A comma between digits belongs to a name, as in 1,2-Hexanediol. */
function isSeparator(text, at) {
  const c = text[at];
  const insideNumber =
    c === ',' &&
    at > 0 &&
    at + 1 < text.length &&
    DIGIT.test(text[at - 1]) &&
    DIGIT.test(text[at + 1]);
  return SEPARATORS.includes(c) && !insideNumber;
}

/** Each name, and whether only the end of a line separates it from the one before. */
function entries(label) {
  let text = label
    .replace(HEADING, '; ')
    .replace(MAY_CONTAIN, '; ')
    .replace(LEADING_NUMBERS, (_, first, rest) => first.replace(/[lI]/g, '1') + ',' + rest);
  let separators = 0;
  for (const c of text) if (SEPARATORS.includes(c)) separators++;
  const dashes = (text.match(SPACED_DASH) ?? []).length;
  if (dashes > 2 && dashes > separators) text = text.replace(SPACED_DASH, ', ');

  // A bracket without its partner, which cameras often miss, is an ordinary character: otherwise
  // it would hide every name after it.
  const inBrackets = new Uint8Array(text.length + 1);
  const open = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(' || c === '[') open.push(i);
    if ((c === ')' || c === ']') && open.length) inBrackets.fill(1, open.pop(), i);
  }
  const result = [];
  let start = 0;
  let newLine = true;
  for (let i = 0; i <= text.length; i++) {
    if (i < text.length && (inBrackets[i] || !isSeparator(text, i))) continue;
    let name = text.slice(start, i).trim();
    if (i === text.length) name = name.replace(/\.$/, '');
    if (LETTER_OR_DIGIT.test(name)) {
      result.push({ text: name, newLine });
      newLine = true;
    }
    // Cameras can see the edge of a column as a bar.
    if (i < text.length) newLine &&= text[i] === '\n' || text[i] === '|';
    start = i + 1;
  }
  return result;
}

/** Separates the names on a label. Separators inside brackets belong to a name. */
export function splitIngredients(label) {
  return entries(label).map((entry) => entry.text);
}

/** Recognizes ingredient names. `ingredients` holds `{id, name, aliases}` for each ingredient. */
export class Names {
  constructor(ingredients, version = '') {
    this.version = version;
    this.ingredients = ingredients;
    this.dictionary = new Map();
    // By letters and digits alone; null when these are the same for different ingredients.
    this.spellings = new Map();
    for (const ingredient of ingredients)
      for (const name of [...ingredient.aliases, ingredient.name, ingredient.id]) {
        this.dictionary.set(key(name), ingredient);
        const form = spelling(name);
        const other = this.spellings.get(form);
        this.spellings.set(
          form,
          other === undefined || other === ingredient ? ingredient : null,
        );
      }
    this.remembered = new Map();
    this.near = new NearNames(ingredients);
    this.runOn = new RunOnNames(
      (name) => this.named(name) !== null,
      (name) => this.nearest(name),
    );
  }

  /** Reads the names file: a version line, then one ingredient per line with its other names. */
  static parse(file) {
    const [version, ...lines] = file.trimEnd().split('\n');
    return new Names(
      lines.map((line) => {
        const [name, ...rest] = line.split('\t');
        const id = rest[0]?.startsWith('=') ? rest.shift().slice(1) : key(name);
        return { id, name, aliases: rest };
      }),
      version,
    );
  }

  lookup(name) {
    const form = key(name);
    const exact = this.dictionary.get(form);
    if (exact) return exact;
    const color = usColor(form);
    if (color) return this.dictionary.get(color) ?? null;
    return this.spellings.get(spelling(name)) ?? null;
  }

  /** What each alternative in "Aqua/Water" or "Aqua, Eau" names; null when it is unknown. */
  forms(names) {
    return split(names, FORM_SEPARATOR).map((name) => this.lookup(name));
  }

  /**
   * Finds the ingredient that a label entry names. Labels repeat a name in other forms, such as
   * "Water (Aqua)", "Parfum/Fragrance" or "Cocos Nucifera (Coconut) Oil". Every form that is
   * recognized must mean the same ingredient; otherwise the entry stays unidentified. A color
   * index number only repeats which color is meant, as in "Mica (CI 77019)".
   */
  identify(text) {
    const named = this.named(text);
    if (named !== null) return named;
    // "Red Lake (CI 15850)" is not a known name, but its number is.
    const entry = plain(text);
    if (
      split(entry, ' ').length > MAX_COLOR_WORDS ||
      this.forms(outer(entry)).some((form) => form !== null)
    )
      return null;
    const colors = new Set();
    for (const match of entry.matchAll(COLOR_INDEX)) colors.add(this.lookup(match[0]));
    return only(colors);
  }

  /** The ingredient that the words of an entry name, leaving out color index numbers. */
  named(text) {
    const exact = this.lookup(text);
    if (exact !== null) return exact;
    const entry = plain(text);
    const meant = new Set(this.forms(outer(entry)));
    if (meant.has(null)) return null;
    for (const match of entry.matchAll(PARENTHETICAL))
      // One inside a name explains a part of it: "Aloe Barbadensis (Aloe Vera) Leaf Juice".
      if (outer(entry.slice(match.index + match[0].length)).trim() === '')
        for (const form of this.forms(match[1])) meant.add(form);
    meant.delete(null);
    if (meant.size > 1)
      for (const ingredient of [...meant])
        if (COLOR_INDEX_ONLY.test(ingredient.id)) meant.delete(ingredient);
    return only(meant);
  }

  /**
   * What to offer for an entry that is not identified: the known name it is closest to, the only
   * known name in it, as in "Beeswax/Cire d'abeille", or the names that run together in it.
   */
  suggestion(entry) {
    const close = this.nearest(entry);
    if (close !== null) return close.name;
    const found = only(this.knownForms(entry));
    return found === null ? this.runOn.correct(entry) : found.name;
  }

  /**
   * The known name closest to an entry. Labels add everyday names that a known name lacks, as in
   * "Butyrospermum Parkii (Shea) Butter", but one in brackets can also be a second ingredient.
   */
  nearest(entry) {
    const whole = this.near.find(entry);
    if (whole !== null) return whole;
    const without = outer(entry);
    const second = [...entry.matchAll(PARENTHETICAL)].some(
      (match) => this.knownForms(match[1]).size > 0,
    );
    return second || without === entry ? null : this.near.find(without);
  }

  knownForms(entry) {
    const found = new Set();
    for (const form of split(plain(entry), KNOWN_FORM_SEPARATOR)) {
      if (isVague(form)) continue;
      const ingredient = this.lookup(form);
      if (ingredient !== null) found.add(ingredient);
    }
    return found;
  }

  /** The ingredient's ID, or the comparable form of a name that is not in this version. */
  identity(text) {
    return this.identify(text)?.id ?? key(text);
  }

  /** Names to offer while someone types: those starting with the text first, then by length. */
  suggest(typed) {
    const query = key(typed);
    if (query.length < 2 || query.length > 100) return [];
    const better = (a, b) =>
      a.rank - b.rank ||
      a.name.length - b.name.length ||
      (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    const matches = [];
    for (const ingredient of this.ingredients) {
      let best = null;
      for (const name of [ingredient.name, ...ingredient.aliases]) {
        const match = { name, rank: rank(key(name), query) };
        if (match.rank >= 0 && (best === null || better(match, best) < 0)) best = match;
      }
      if (best !== null) matches.push(best);
    }
    return matches
      .sort(better)
      .slice(0, MAX_SUGGESTIONS)
      .map((match) => match.name);
  }

  /** The names an ingredient goes by; an unidentified one has only the given name. */
  namesFor(text) {
    const ingredient = this.identify(text);
    return new Set(
      ingredient === null ? [text] : [text, ingredient.name, ...ingredient.aliases],
    );
  }

  /**
   * Whether a label entry contains the words of an avoided name, as "Natural Fragrance" contains
   * "fragrance". This finds entries to check, not matches: they can be different ingredients.
   */
  mentions(entry, avoided) {
    const forms = this.wordForms(entry);
    return this.wordForms(avoided).some(
      (wanted) =>
        wanted.length > 0 && forms.some((present) => indexOfSequence(present, wanted) >= 0),
    );
  }

  /** The words of each name that an ingredient goes by. A long list is compared with every entry. */
  wordForms(text) {
    let forms = this.remembered.get(text);
    if (!forms) {
      if (this.remembered.size >= MAX_REMEMBERED) this.remembered.clear();
      forms = [...this.namesFor(text)].map(words);
      this.remembered.set(text, forms);
    }
    return forms;
  }

  /** Whether an unclear entry holds what may be a misread name of an avoided ingredient. */
  resembles(entry, avoided) {
    return [...this.namesFor(avoided)].some((name) => containsNearly(entry, name));
  }

  /**
   * Joins the names that a narrow label prints on several lines, as in "Cocamidopropyl" above
   * "Betaine". Only a break inside a known name is removed.
   */
  rejoin(list) {
    const names = [];
    for (let i = 0; i < list.length; ) {
      let end = i + 1;
      while (end < list.length && end - i < MAX_NAME_LINES && list[end].newLine) end++;
      for (; end > i + 1; end--) {
        const parts = list.slice(i, end).map((entry) => entry.text);
        if (this.named(parts.join(' ')) !== null && parts.some((part) => this.named(part) === null))
          break;
      }
      names.push(
        list
          .slice(i, end)
          .map((entry) => entry.text)
          .join(' '),
      );
      i = end;
    }
    return names;
  }

  /**
   * Reads a label: its `ingredients` in order as `{raw, id, name}`, the `unresolved` entries, and
   * `suggestions` for them. An unclear name stays unknown; only the user can accept a suggestion.
   */
  read(label) {
    const ingredients = [];
    const unresolved = [];
    const suggestions = [];
    let effort = 0;
    for (const raw of this.rejoin(entries(label))) {
      const found = this.identify(raw);
      const together = found === null ? this.runOn.split(raw) : [];
      for (const name of together) {
        const part = this.named(name);
        ingredients.push({ raw: name, id: part.id, name: part.name });
      }
      if (together.length) continue;
      ingredients.push({ raw, id: found?.id ?? null, name: found?.name ?? raw });
      if (found !== null) continue;
      unresolved.push(raw);
      const length = split(raw, /\s+/).length;
      effort += length * Math.min(length, LONGEST_NAME);
      const name =
        unresolved.length <= MAX_CORRECTIONS && effort <= MAX_EFFORT ? this.suggestion(raw) : null;
      if (name !== null) suggestions.push({ index: ingredients.length - 1, raw, name });
    }
    return { ingredients, unresolved, suggestions };
  }
}
