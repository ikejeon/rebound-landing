/**
 * Compares labels with lists that people wrote for themselves. The matching of the Rebound API
 * needs the names that labels print. Real lists also hold everyday names ("corn oil"), older ones
 * ("octyl palmitate") and words that stand for many ingredients ("Laminaria", "retinoids").
 *
 * The rule for all of it: a name on the list is only said to be absent when labels have no other
 * way to write it that this code knows of.
 */
import { Checker, GROUPS } from './avoid.js';
import {
  BROAD,
  COLOR_NUMBERS,
  FRAGRANCE,
  GROUP_NAMES,
  KINDS,
  modern,
  NAMES,
  NOT_SULFATES,
  ONLY_ON_LISTS,
  PLANTS,
  RELATIVES,
  WIDER,
} from './everyday.js';
import { indexOfSequence, key, usColor, words } from './engine.js';

const form = (text) => words(text).join(' ');
const PLANT_WORDS = Object.entries(PLANTS)
  .map(([plant, botanical]) => ({ plant: words(plant), botanical: botanical.map(words) }))
  .sort((a, b) => b.plant.length - a.plant.length);
const OTHER_NAMES = new Map(Object.entries(NAMES).map(([name, labels]) => [form(name), labels]));
const WHOLE_PLANTS = new Set(PLANT_WORDS.map(({ plant }) => plant.join(' ')));
const BROAD_WORDS = new Set([...BROAD].map(form));
const PATCH_NAMES = new Map(Object.entries(GROUP_NAMES).map(([name, id]) => [form(name), id]));
const WIDER_WORDS = new Map(
  Object.entries(WIDER).map(([name, stems]) => [form(name), stems.map(words)]),
);
const LIST_WORDS = new Set([...ONLY_ON_LISTS].map(form));
const LIST_GROUPS = [...GROUPS.filter(({ id }) => !KINDS.some((kind) => kind.id === id)), ...KINDS];
const EXAMPLES = 3;
const MAX_ITEMS = 5000;

/** Whether the words occur together. "Orange No. 5" is a color, not the fruit. */
function together(present, wanted, isPlant) {
  const at = indexOfSequence(present, wanted);
  return at >= 0 && !(isPlant && /^(?:no|\d+)$/.test(present[at + wanted.length]));
}

/** Whether the words occur in this order, with others between them. */
function inOrder(present, wanted) {
  let next = 0;
  for (const word of present) if (word === wanted[next]) next++;
  return next === wanted.length;
}

/** Whether a name of the ingredient begins with the words. */
const startsWith = ({ name, aliases }, wanted) =>
  [name, ...aliases].some((each) => indexOfSequence(words(each), wanted) === 0);

/** The color index number that a name is or stands for: "CI 45410" and "Red 27". */
function colorNumber(name) {
  return /^ci ?(\d{5})(?::\d)?$/.exec(key(name))?.[1] ?? COLOR_NUMBERS[usColor(name)] ?? null;
}

/** "coconut oil" as "cocos nucifera oil"; empty when no plant is named. */
function botanicalNames(list) {
  let best = null;
  for (const { plant, botanical } of PLANT_WORDS) {
    if (best && plant.length < best.plant.length) break;
    const at = indexOfSequence(list, plant);
    if (at >= 0 && (!best || at < best.at)) best = { plant, botanical, at };
  }
  if (!best) return [];
  let rest = list.slice(best.at + best.plant.length);
  // "Macadamia nut oil" is the oil of a plant whose botanical name has no "nut".
  if (rest[0] === 'nut') rest = rest.slice(1);
  return best.botanical.map((stem) => [...list.slice(0, best.at), ...stem, ...rest]);
}

const FAMILY = /^(?:products?|derivatives?|derived|ingredients?|compounds?|based|esters?|salts?)$/;
// "Unrefined shea butter", "any seaweed" and "red dye 40".
const REMARK =
  /^(?:un)?(?:refined|processed)$|^(?:raw|organic|natural|pure|virgin|extra|cold|pressed|expeller|certified|any|all|every|kinds?|types?|forms?|of|in|and|other|dye|artificial|synthetic)$/;

/**
 * "nut oils" as "nut oil", "strawberries" as "strawberry", and "soy products" as "soy". The last
 * is a `family`: a name for whatever is made from something.
 */
function simpler(list) {
  const named = list.filter((word) => !REMARK.test(word));
  const kept = named.filter((word) => !FAMILY.test(word));
  const text = kept
    .map((word) =>
      word
        .replace(/^([a-z]{2}[^s])s$/, '$1')
        .replace(/^(.{3,})ie$/, '$1y')
        .replace(/^(.{3,}(?:o|ch|sh|x))e$/, '$1'),
    )
    .join(' ');
  return { text, family: kept.length < named.length };
}

/** "Vitamin E (tocopherol)" and "Phthalates (DBP, DEP)": the name, and what the brackets hold. */
function bracketed(name) {
  const [, first, inside] = /^([^()]+?)\s*\(([^()]+)\)$/.exec(name) ?? [];
  return first ? { first, inside: apart(inside, /\s*[,;/]\s*|\s+(?:and|or|&)\s+/) } : null;
}

/** The parts of "SLS/SLES", "SLS and SLES" and "Red 27 & 40". */
const joined = (name) => apart(name, /\s*\/\s*|\s+(?:and|or|&)\s+/);
const apart = (text, separator) => text.split(separator).map((part) => part.trim()).filter(Boolean);

export class ListChecker extends Checker {
  constructor(names, groups = LIST_GROUPS) {
    super(names, groups);
    this.items = new Map();
    this.meant = new Map();
  }

  group(text) {
    const id = PATCH_NAMES.get(form(text));
    return id ? this.groups.find((group) => group.id === id) : super.group(text);
  }

  /**
   * What a name on a list stands for. Its `kind` is a `group`, an `ingredient` that labels print
   * by one of `names`, `words` that occur in the names of `count` ingredients, `both` for two or
   * more that count only together ("Cetearyl Alcohol + Ceteareth-20"), `either` for several in one
   * line ("SLS/SLES"; `missing` are those that labels do not use), or `unknown` when labels use no
   * such name. A `suggestion` is the known name that a misspelling is closest to. `broad` means
   * that names alone cannot rule it out.
   */
  describe(name) {
    const text = key(name);
    if (!this.items.has(text)) {
      if (this.items.size >= MAX_ITEMS) this.items.clear();
      this.items.set(text, this.item(name));
    }
    return this.items.get(text);
  }

  item(name) {
    const group = this.group(name);
    if (group) return { kind: 'group', group, names: [], count: 0, broad: group.broad };
    const literal = words(name);
    const text = literal.join(' ');
    const color = usColor(name);
    const broad = BROAD_WORDS.has(text);
    const ingredient = WHOLE_PLANTS.has(text) ? null : this.names.identify(name);
    const labels = this.labelNames(name);
    // A name of its own, such as "Fragrance/Parfum" or "Salicylic acid (BHA)", is not taken apart.
    if (!OTHER_NAMES.has(text)) {
      const several = this.remarked(name) ?? this.several(name, literal, ingredient);
      if (several) return several;
    }
    if (ingredient && !labels.includes(ingredient.name)) labels.unshift(ingredient.name);
    // A color that the names data lacks is still found by its number.
    if (color && !labels.length) labels.push(name);

    const plants = [...botanicalNames(literal), ...(WIDER_WORDS.get(text) ?? [])];
    if (labels.length) {
      const ids = new Set(labels.map((label) => this.names.identity(label)));
      // "Soybean oil" is the oil of one species in the data, and of another on some labels.
      const others = this.known(null, plants).filter((other) => !ids.has(other.id));
      return {
        kind: 'ingredient',
        names: [...labels, ...others.map((other) => other.name)].slice(0, Math.max(labels.length, EXAMPLES)),
        count: labels.length + others.length,
        labels,
        ids,
        plants,
        literal,
        color,
        broad,
        relatives: RELATIVES.filter(({ of }) => of.some((each) => ids.has(this.names.identity(each)))),
        scent: this.isScent(ids),
      };
    }
    const parts = name.split(/\s\+\s/).map((part) => part.trim());
    if (parts.length > 1 && parts.every((part) => this.describe(part).kind !== 'unknown'))
      return { kind: 'both', parts, names: parts, count: parts.length };
    const found = this.known(literal, plants);
    const item = { literal, plants, broad, count: found.length };
    if (found.length) {
      // "Kiwi" when all that has the word is a ferment with it: labels mostly write the plant otherwise.
      const isAside = !plants.length && !found.some((i) => startsWith(i, literal));
      return {
        ...item,
        kind: 'words',
        names: found.slice(0, EXAMPLES).map((i) => i.name),
        broad: broad || isAside,
      };
    }
    const simple = simpler(literal);
    const other = simple.text && simple.text !== text ? this.describe(simple.text) : item;
    if (other.kind === 'group') return other;
    if (other.kind === 'ingredient' || other.kind === 'words') {
      // "Plant oils" and "lanolin derivatives" are more than the names that have these words.
      const family = simple.family || (other.kind === 'words' && !other.plants.length);
      return { ...other, broad: broad || other.broad || family };
    }
    // A run-on or cut-off entry gets a list of names, which is no single correction.
    const near = this.names.suggestion(name);
    const suggestion = near && !near.includes(', ') ? near : null;
    return { ...item, kind: 'unknown', names: [], suggestion };
  }

  /** A name with a remark in brackets, which can hold further names, or null. */
  remarked(name) {
    const { first, inside } = bracketed(name) ?? {};
    if (!first) return null;
    const main = this.describe(first);
    const others = inside.filter((part) => {
      const { kind } = this.describe(part);
      // "DMDM Hydantoin (formaldehyde releaser)" says what it is, not that all of them count.
      if (kind === 'group') return main.kind !== 'ingredient';
      return kind === 'ingredient' || (kind === 'words' && (main.kind === 'unknown' || this.isSure(part)));
    });
    if (main.kind === 'unknown') return others.length ? this.either(others) : null;
    return others.length ? this.either([first, ...others]) : main;
  }

  /** The names in a line such as "Wheat/gluten", or null when it is one name. */
  several(name, literal, ingredient) {
    const parts = joined(name);
    if (parts.length < 2 || /^\s*(?:f\s*)?d\s*&\s*c\b/i.test(name)) return null;
    // "Caprylic/Capric" is one name on labels, unlike "soy/milk".
    const isPrinted = this.known(literal, []).some((i) =>
      [i.name, ...i.aliases].some((each) => key(each).includes(key(name))),
    );
    const isSame = ingredient && parts.every((part) => this.names.identify(part) === ingredient);
    if (isSame || (ingredient && isPrinted)) return null;
    // Beside AHAs, it is not the antioxidant that labels call BHA.
    const hasAcids = parts.some((part) => /^ahas?$/i.test(part));
    const all = parts.map((part) =>
      hasAcids && /^bhas?$/i.test(part) ? 'Beta hydroxy acid' : this.completed(part, parts),
    );
    const known = all.filter((part) => this.describe(part).kind !== 'unknown');
    if (!known.length || (isPrinted && !all.every((part) => this.isSure(part)))) return null;
    return this.either(known, all.filter((part) => !known.includes(part)));
  }

  /** "40" in "Red 27 and 40" as "Red 40", and "alpha" in "alpha/beta hydroxy acids" with its acids. */
  completed(part, parts) {
    if (this.isSure(part)) return part;
    const start = parts[0].split(/\s+/).slice(0, -1).join(' ');
    const end = parts.at(-1).split(/\s+/).slice(1).join(' ');
    return [`${start} ${part}`, `${part} ${end}`].find((name) => this.isSure(name.trim())) ?? part;
  }

  /** Whether a name stands for something certain, not only for words that some names contain. */
  isSure(name) {
    const { kind, plants, color } = this.describe(name);
    return kind === 'group' || kind === 'ingredient' || Boolean(color) || (kind === 'words' && plants.length > 0);
  }

  either(parts, missing = []) {
    return {
      kind: 'either',
      parts,
      names: parts,
      missing,
      count: parts.length,
      broad: parts.some((part) => this.describe(part).broad),
    };
  }

  /** Whether a fragrance blend can contain the ingredient without saying so. */
  isScent(ids) {
    const scents = KINDS.find((group) => group.id === 'fragrance-allergens');
    return [...ids].some((id) => scents.includes(id) && !FRAGRANCE.test(id));
  }

  /** The names that labels print for an everyday, older or systematic one. */
  labelNames(name) {
    const literal = words(name);
    const text = literal.join(' ');
    const current = modern(literal).filter((each) => each !== text);
    const listed = [text, ...current].map((each) => OTHER_NAMES.get(each)).find(Boolean);
    if (listed) return [...listed];
    const renamed = current.map((each) => this.names.identify(each)).filter(Boolean);
    return [...new Set(renamed.map((ingredient) => ingredient.name))];
  }

  /** The ids of what a label entry can be: also for one that prints an everyday name. */
  meanings(entry) {
    if (!this.meant.has(entry.raw)) {
      if (this.meant.size >= MAX_ITEMS) this.meant.clear();
      const labels = LIST_WORDS.has(form(entry.raw)) ? [] : this.labelNames(entry.raw);
      const ids = labels.map((name) => this.names.identity(name));
      if (entry.id !== null) ids.push(entry.id);
      // "Vitellaria Paradoxa Butter" and "Corn Oil" are other names for what most labels print.
      else {
        const others = botanicalNames(words(entry.raw)).map((name) => name.join(' '));
        // "Vitamin E (Tocopherol)" names it twice.
        const { first, inside = [] } = bracketed(entry.raw) ?? {};
        if (first) others.push(first, ...inside);
        for (const name of others) {
          const found = this.names.identify(name);
          if (found) ids.push(found.id);
        }
      }
      this.meant.set(entry.raw, new Set(ids));
    }
    return this.meant.get(entry.raw);
  }

  /** The ingredients whose names contain the words, or the plant that they stand for. */
  known(literal, plants) {
    this.index ??= this.buildIndex();
    const found = new Set();
    const collect = (wanted, matches) => {
      if (!wanted.length) return;
      const lists = wanted.map((word) => this.index.get(word) ?? []);
      const rarest = lists.reduce((a, b) => (b.length < a.length ? b : a));
      for (const entry of rarest) if (matches(entry.words, wanted)) found.add(entry.ingredient);
    };
    if (literal) collect(literal, (present, wanted) => together(present, wanted, plants.length > 0));
    for (const plant of plants) collect(plant, inOrder);
    return [...found].sort((a, b) => a.name.length - b.name.length);
  }

  buildIndex() {
    const index = new Map();
    for (const ingredient of this.names.ingredients)
      for (const name of [ingredient.name, ...ingredient.aliases]) {
        const entry = { ingredient, words: words(name) };
        for (const word of new Set(entry.words)) {
          if (!index.has(word)) index.set(word, []);
          index.get(word).push(entry);
        }
      }
    return index;
  }

  /**
   * As in `Checker`, with further reasons:
   *
   * - `words`: the entry is one of several ingredients that the name on the list covers
   * - `relative`: it is close to an avoided ingredient; `one` says what it is
   * - `blend`: a fragrance can contain it without saying so
   * - `broad`: nothing was found, but names alone cannot rule it out
   *
   * `meant` is the label name for an everyday one.
   */
  findings(avoided, label) {
    const item = this.describe(avoided);
    const found = this.conflicts(item, avoided, label);
    const seen = new Set(found.flatMap((finding) => finding.entries));
    for (const finding of this.possible(item, avoided, label)) {
      const entries = finding.entries.filter((i) => !seen.has(i));
      for (const i of entries) seen.add(i);
      if (entries.length || finding.kind === 'unknown') found.push({ ...finding, entries });
    }
    if (!found.length && item.missing?.length)
      found.push({ kind: 'unknown', how: 'unknown', detail: `Labels don’t use ${item.missing.join(', ')}.`, entries: [] });
    else if (!found.length && item.broad)
      found.push({
        kind: 'unknown',
        how: 'broad',
        detail: `Names alone can’t rule out “${avoided}”: ingredients made from it can be called something else.`,
        entries: [],
      });
    return found;
  }

  conflicts(item, avoided, label) {
    if (item.kind === 'both') {
      const entries = item.parts.map((part) =>
        this.conflicts(this.describe(part), part, label).flatMap((finding) => finding.entries),
      );
      return entries.every((each) => each.length)
        ? [this.conflict('words', avoided, label, [...new Set(entries.flat())].sort((a, b) => a - b))]
        : [];
    }
    if (item.kind === 'either') {
      const found = item.parts.flatMap((part) => this.conflicts(this.describe(part), part, label));
      const printed = label.ingredients.flatMap(({ raw }, i) => (key(raw) === key(avoided) ? [i] : []));
      if (printed.length) found.unshift({ how: 'same', entries: printed });
      return found.map(({ how, group, entries }) => ({
        ...this.conflict(how, avoided, label, entries),
        ...(group && { group }),
      }));
    }
    if (item.group) {
      const { group } = item;
      const members = label.ingredients.flatMap((entry, i) => {
        const names = [entry.raw, entry.name, ...this.meanings(entry)];
        return names.some((name) => group.includes(name)) ? [i] : [];
      });
      if (members.length) return [{ ...this.conflict('group', avoided, label, members), group }];
    }
    const entries = { same: [], alias: [], words: [] };
    label.ingredients.forEach((entry, i) => {
      const how = this.covers(item, avoided, entry);
      if (how) entries[how].push(i);
    });
    if (item.kind === 'unknown') entries.same.push(...this.apart(item.literal, label));
    return Object.entries(entries).flatMap(([how, found]) =>
      found.length ? [this.conflict(how, avoided, label, found)] : [],
    );
  }

  /** The entries that spell an unknown name together: "PEG-16 Lanolin" is read as two names. */
  apart(literal, label) {
    const parts = label.ingredients.map((entry) => words(entry.raw));
    for (let start = 0; start < parts.length; start++)
      for (let end = start, length = 0; end < parts.length && length < literal.length; end++) {
        length += parts[end].length;
        if (end > start && parts.slice(start, end + 1).flat().join(' ') === literal.join(' '))
          return parts.slice(start, end + 1).map((_, i) => start + i);
      }
    return [];
  }

  conflict(how, avoided, label, entries) {
    const names = [...new Set(entries.map((i) => `“${label.ingredients[i].raw}”`))];
    return {
      kind: 'conflict',
      how,
      detail: `${names.join(', ')} ${names.length === 1 ? 'is' : 'are'} on this label, and you asked to avoid “${avoided}”.`,
      entries,
    };
  }

  /** How a name on a list covers a label entry: `same`, `alias`, `words`, or null. */
  covers(item, avoided, entry) {
    if (key(entry.raw) === key(avoided)) return 'same';
    if (item.group) return null;
    if (item.color && usColor(entry.raw) === item.color) return 'alias';
    const number = colorNumber(avoided);
    // Two US colors with one number stay apart; the number alone can mean either.
    if (number && number === colorNumber(entry.raw) && !(item.color && usColor(entry.raw)))
      return 'alias';
    if (item.ids && [...this.meanings(entry)].some((id) => item.ids.has(id))) return 'alias';
    if (!item.literal?.length) return null;
    const forms = this.names.wordForms(entry.raw);
    if (forms[0].join(' ') === item.literal.join(' ')) return 'same';
    const isPlant = item.plants.length > 0;
    return forms.some(
      (present) =>
        (item.kind === 'words' && together(present, item.literal, isPlant)) ||
        item.plants.some((plant) => inOrder(present, plant)),
    )
      ? 'words'
      : null;
  }

  /** What to look at: relatives, blends, names that contain the words, and misspellings. */
  possible(item, avoided, label) {
    if (item.kind === 'both') return [];
    if (item.kind === 'either')
      return item.parts.flatMap((part) => this.possible(this.describe(part), part, label));
    const found = [];
    const point = (how, matches, more) => {
      const entries = label.ingredients.flatMap((entry, i) => (matches(entry) ? [i] : []));
      if (entries.length)
        found.push({ kind: 'possible', how, detail: `Look at this for “${avoided}”.`, entries, ...more });
    };
    for (const { member, one } of item.relatives ?? [])
      point('relative', (entry) => [entry.raw, entry.name].some((name) => member.test(key(name))), { one });
    if (item.scent)
      point('blend', (entry) => FRAGRANCE.test(entry.id ?? '') || FRAGRANCE.test(key(entry.raw)));
    for (const name of item.labels ?? [avoided]) {
      let other = this.finding(name, label);
      if (!other || other.kind === 'conflict') continue;
      if (item.group?.id === 'sulfates' && other.how === 'related') {
        const entries = other.entries.filter(
          (i) => !NOT_SULFATES.test(key(label.ingredients[i].name ?? label.ingredients[i].raw)),
        );
        if (!entries.length) continue;
        other = { ...other, entries };
      }
      // The number of a color is never a misspelling, and words have been compared already.
      if (item.color && other.how === 'misread') continue;
      if (item.kind === 'words' && other.how !== 'misread') continue;
      if (item.kind !== 'unknown' && other.kind === 'unknown') continue;
      found.push(name === avoided ? other : { ...other, meant: name });
    }
    return found;
  }
}
