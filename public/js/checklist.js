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

/** "nut oils" as "nut oil", "strawberries" as "strawberry", and "soy products" as "soy". */
function simpler(list) {
  return list
    .filter((word) => !/^(?:products?|derivatives?|ingredients?|based|derived)$/.test(word))
    .map((word) =>
      word
        .replace(/^([a-z]{2}[^s])s$/, '$1')
        .replace(/^(.{3,})ie$/, '$1y')
        .replace(/^(.{3,}(?:o|ch|sh|x))e$/, '$1'),
    )
    .join(' ');
}

export class ListChecker extends Checker {
  constructor(names, groups = [...GROUPS, ...KINDS]) {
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
   * more that count only together ("Cetearyl Alcohol + Ceteareth-20"), or `unknown` when labels use
   * no such name. A `suggestion` is the known name that a misspelling is closest to. `broad` means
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
    if (found.length)
      return { ...item, kind: 'words', names: found.slice(0, EXAMPLES).map((i) => i.name) };
    const simple = simpler(literal);
    const other = simple && simple !== text ? this.describe(simple) : item;
    if (other.kind === 'group' || other.kind === 'ingredient' || other.kind === 'words')
      return other.plants ? { ...other, plants: [...other.plants, literal] } : other;
    // A run-on or cut-off entry gets a list of names, which is no single correction.
    const near = this.names.suggestion(name);
    const suggestion = near && !near.includes(', ') ? near : null;
    return { ...item, kind: 'unknown', names: [], suggestion };
  }

  /** Whether a fragrance blend can contain the ingredient without saying so. */
  isScent(ids) {
    const scents = GROUPS.find((group) => group.id === 'fragrance-allergens');
    return [...ids].some((id) => scents.includes(id) && !FRAGRANCE.test(id));
  }

  /** The names that labels print for an everyday, older or systematic one. */
  labelNames(name) {
    const literal = words(name);
    const text = literal.join(' ');
    const current = modern(literal);
    const listed = OTHER_NAMES.get(text) ?? OTHER_NAMES.get(current);
    if (listed) return [...listed];
    const renamed = current === text ? null : this.names.identify(current);
    return renamed ? [renamed.name] : [];
  }

  /** The ids of what a label entry can be: also for one that prints an everyday name. */
  meanings(entry) {
    if (!this.meant.has(entry.raw)) {
      if (this.meant.size >= MAX_ITEMS) this.meant.clear();
      const ids = this.labelNames(entry.raw).map((name) => this.names.identity(name));
      if (entry.id !== null) ids.push(entry.id);
      // "Vitellaria Paradoxa Butter" and "Corn Oil" are other names for what most labels print.
      else
        for (const name of botanicalNames(words(entry.raw))) {
          const found = this.names.identify(name.join(' '));
          if (found) ids.push(found.id);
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
    if (!found.length && item.broad)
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
