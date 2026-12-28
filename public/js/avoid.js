/**
 * Compares a label with what someone avoids. The findings are those of AssessmentService in the
 * Rebound API, in the same words; tests/engine.test.mjs checks that they agree.
 */
import { containsNearly, key, splitIngredients } from './engine.js';

/** A group that people avoid by one name. Labels list only its members. */
export class Group {
  constructor({ id, title, one, many, name, member, typical, broad = false }) {
    this.id = id;
    this.title = title;
    this.one = one;
    this.many = many;
    this.name = name;
    this.member = member;
    this.typical = typical;
    // Whether an ingredient can belong to it without a name that says so.
    this.broad = broad;
  }

  includes(entry) {
    return this.member.test(key(entry));
  }

  /** Whether an unclear entry holds what may be a misread member. */
  resembles(entry) {
    return this.typical.some((name) => containsNearly(entry, name));
  }
}

/** The groups of IngredientGroup.java, where their members are explained. */
export const GROUPS = [
  new Group({
    id: 'parabens',
    title: 'Parabens',
    one: 'a paraben',
    many: 'parabens',
    name: /^parabens?$/,
    member: /paraben\b/,
    typical: ['paraben'],
  }),
  // The cleansing sulfates, so not mineral salts such as zinc sulfate.
  new Group({
    id: 'sulfates',
    title: 'Sulfates',
    one: 'a sulfate',
    many: 'sulfates',
    name: /^sul(?:f|ph)ates?$/,
    member:
      /(?:laur|myr|coc[oae]|alk(?:yl|eth)|pareth|cetyl|cetearyl|ole(?:yl|th)|stearyl|dec(?:yl|eth)).*\bsul(?:f|ph)ate\b/,
    typical: ['lauryl sulfate', 'laureth sulfate'],
  }),
  new Group({
    id: 'silicones',
    title: 'Silicones',
    one: 'a silicone',
    many: 'silicones',
    name: /^silicones?$/,
    member: /methicon(?:e|ol)\b|siloxanes?\b|silicone\b|siloxysilicate\b|silsesquioxane\b/,
    typical: ['methicone', 'siloxane'],
  }),
  // US labels name them together, others by the number of each color.
  new Group({
    id: 'iron-oxides',
    title: 'Iron oxides',
    one: 'an iron oxide',
    many: 'iron oxides',
    name: /^iron oxides?$/,
    member: /\biron oxides?\b|\bci ?77(?:489|491|492|499)\b/,
    typical: ['iron oxide'],
  }),
  new Group({
    id: 'formaldehyde-releasers',
    title: 'Formaldehyde releasers',
    one: 'a source of formaldehyde',
    many: 'sources of formaldehyde',
    name: /^(?:formaldehyde(?:[ -](?:releas(?:ers?|ing.*)|donors?))?|formalin)$/,
    member: new RegExp(
      '^formaldehyde$|\\b(?:formalin|paraformaldehyde|methylene glycol|d?mdm hydantoin' +
        '|(?:di|imid)azolidinyl urea|(?<!silicone )quaternium[ -]?15|bronopol' +
        '|2-bromo-2-nitropropane-1,3-diol|5-bromo-5-nitro-1,3-dioxane' +
        '|sodium hydroxymethylglycinate|methenamine|benzylhemiformal|polyoxymethylene' +
        '|(?:7-ethylbicyclo|dimethyl |polymethoxy bicyclic )oxazolidine' +
        '|tosylamide/formaldehyde resin)\\b|\\btris\\(hydroxymethyl\\)nitromethane',
    ),
    typical: [
      'formaldehyde',
      'hydantoin',
      'diazolidinyl urea',
      'imidazolidinyl urea',
      'hydroxymethylglycinate',
    ],
  }),
  new Group({
    id: 'isothiazolinones',
    title: 'Isothiazolinones',
    one: 'an isothiazolinone',
    many: 'isothiazolinones',
    name: /^(?:isothiazolinones?|mci\/mi|mi\/mci|cl ?\+ ?me-isothiazolinone)$/,
    member: /isothiazolinone\b/,
    typical: ['isothiazolinone'],
  }),
  new Group({
    id: 'fragrance-allergens',
    title: 'Fragrance allergens',
    one: 'a fragrance ingredient linked to allergies',
    many: 'fragrance ingredients linked to allergies',
    name: /^(?:eu )?(?:fragrance|perfume) allergens?$/,
    member: new RegExp(
      '^(?:fragrances?|parfum|perfume|aroma|alpha-isomethyl ionone|amyl cinnamal' +
        '|amylcinnamyl alcohol|anise alcohol|benzyl (?:alcohol|benzoate|cinnamate|salicylate)' +
        '|butylphenyl methylpropional|cinnamal|cinnamyl alcohol|citral|citronellol|coumarin' +
        '|eugenol|evernia (?:furfuracea|prunastri) extract|farnesol|geraniol|hexyl cinnamal' +
        '|hydroxycitronellal|hydroxyisohexyl 3-cyclohexene carboxaldehyde|isoeugenol' +
        '|limonene|linalool|methyl 2-octynoate)$',
    ),
    typical: [
      'fragrance',
      'limonene',
      'linalool',
      'citronellol',
      'geraniol',
      'cinnamal',
      'coumarin',
      'eugenol',
    ],
  }),
];

/** Checks labels against a list of avoided names. */
export class Checker {
  constructor(names, groups = GROUPS) {
    this.names = names;
    this.groups = groups;
  }

  /** The group that a name on a list or a label means, or null if it is a single ingredient. */
  group(text) {
    const name = key(text);
    return this.groups.find((group) => group.name.test(name)) ?? null;
  }

  /**
   * Reads `label` and compares it with the names in `avoided`. A finding is a `conflict`, a
   * `possible` one to look at, or an avoided name that is `unknown` and could not be checked. Its
   * `entries` are the places in `ingredients` that it is about, and `how` says why:
   *
   * - `same`: the label prints the avoided name; `alias`: it prints another name for it
   * - `group`: it lists members of an avoided group
   * - `related`: an entry only contains the words; `misread`: it may be a misspelling
   *
   * `also` has the later names in `avoided` that mean the same ingredient.
   */
  check(label, avoided) {
    const result = this.names.read(label);
    const findings = [];
    const seen = new Map();
    for (const text of avoided) {
      const identity = this.names.identity(text);
      if (seen.has(identity)) {
        for (const finding of seen.get(identity)) finding.also = [...(finding.also ?? []), text.trim()];
        continue;
      }
      const found = this.findings(text.trim(), result).map((finding) => ({ avoided: text.trim(), ...finding }));
      seen.set(identity, found);
      findings.push(...found);
    }
    return { ...result, findings, verdict: verdict(result, findings, avoided) };
  }

  findings(avoided, label) {
    const finding = this.finding(avoided, label);
    return finding ? [finding] : [];
  }

  /** Null when the ingredient is recognized and nothing on the label resembles it. */
  finding(avoided, label) {
    const group = this.group(avoided);
    if (group) {
      const found = this.groupFinding(group, label);
      if (found) return found;
    }
    const ingredient = this.names.identify(avoided);
    const id = ingredient?.id ?? null;
    const name = key(avoided);
    const mentions = [];
    for (const [index, entry] of label.ingredients.entries()) {
      const sameName = key(entry.raw) === name;
      if (sameName || (id !== null && id === entry.id))
        return {
          kind: 'conflict',
          how: sameName ? 'same' : 'alias',
          detail: sameName
            ? `“${entry.raw}” is on this label, and you asked to avoid it.`
            : `“${entry.raw}” is on this label. It is another way to write “${avoided}”, which you asked to avoid.`,
          entries: label.ingredients.flatMap((other, i) =>
            key(other.raw) === name || (id !== null && id === other.id) ? [i] : [],
          ),
        };
      const listed = this.group(entry.raw);
      if (
        this.names.mentions(entry.raw, avoided) ||
        (listed &&
          [...this.names.namesFor(avoided)].some((other) => listed.includes(other)))
      )
        mentions.push(index);
    }
    if (mentions.length)
      return {
        kind: 'possible',
        how: 'related',
        detail:
          `You avoid “${avoided}”. This label lists ` +
          mentions.map((i) => `“${label.ingredients[i].raw}”`).join(', ') +
          ', which may be related or may be a different ingredient.',
        entries: mentions,
      };
    const misread = this.misreadFinding(avoided, id, group, label);
    if (misread) return misread;
    if (ingredient || group) return null;
    return {
      kind: 'unknown',
      how: 'unknown',
      detail:
        `“${avoided}” isn't an ingredient name we recognize, so we can't say whether it is on` +
        ' this label. Try the name printed on product labels.',
      entries: [],
    };
  }

  /**
   * Null when no unrecognized entry is close to a name of the avoided ingredient or group. An
   * entry can hold several names that a camera ran together, so each part of it counts.
   */
  misreadFinding(avoided, id, group, label) {
    const found = new Map();
    for (const suggestion of label.suggestions)
      for (const name of splitIngredients(suggestion.name))
        if (
          (id !== null && id === this.names.identity(name)) ||
          group?.includes(name)
        )
          if (!found.has(suggestion.raw)) found.set(suggestion.raw, `which may be “${name}”`);
    for (const entry of label.unresolved)
      if (group ? group.resembles(entry) : this.names.resembles(entry, avoided))
        if (!found.has(entry)) found.set(entry, `which may include “${avoided}”`);
    if (!found.size) return null;
    return {
      kind: 'possible',
      how: 'misread',
      detail:
        `You avoid “${avoided}”. This label lists ` +
        [...found].map(([entry, what]) => `“${entry}”, ${what}`).join(', and ') +
        '. Check the spelling on your product.',
      entries: label.ingredients.flatMap((entry, i) => (found.has(entry.raw) ? [i] : [])),
    };
  }

  /** Null when the label lists no member of the group. */
  groupFinding(group, label) {
    const entries = label.ingredients.flatMap((entry, i) =>
      group.includes(entry.raw) || group.includes(entry.name) ? [i] : [],
    );
    const members = [...new Set(entries.map((i) => `“${label.ingredients[i].raw}”`))];
    if (!members.length) return null;
    return {
      kind: 'conflict',
      how: 'group',
      group,
      detail:
        members.join(', ') +
        (members.length === 1
          ? ` is on this label. It is ${group.one}`
          : ` are on this label. They are ${group.many}`) +
        ', and you asked to avoid those.',
      entries,
    };
  }
}

/**
 * What the findings mean for someone checking a product: `avoid`, `check` when something resembles
 * an avoided ingredient, `partial` when names could not be checked, `clear`, or `none` without a
 * list to compare with.
 */
function verdict(label, findings, avoided) {
  const has = (kind) => findings.some((finding) => finding.kind === kind);
  if (has('conflict')) return 'avoid';
  if (has('possible')) return 'check';
  if (!avoided.length) return 'none';
  return label.unresolved.length || has('unknown') ? 'partial' : 'clear';
}
