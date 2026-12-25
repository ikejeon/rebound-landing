import { GROUPS, Group } from './avoid.js';

/**
 * Everyday and older names that people write on avoid lists, and what labels print in their place.
 *
 * They only widen what a list flags. They never identify an entry on a label, so a wrong pair can
 * flag too much, with its reason in view, but cannot hide an ingredient.
 */

const RED_ALGAE =
  'asparagopsis chondrus corallina eucheuma furcellaria gelidium gigartina gracilaria hypnea jania kappaphycus lithothamnion palmaria phymatolithon porphyra porphyridium pyropia rhodophyceae'.split(
    ' ',
  );
const BROWN_ALGAE =
  'alaria ascophyllum bifurcaria cystoseira dictyopteris durvillaea ecklonia eisenia fucus halopteris himanthalia hizikia laminaria lessonia macrocystis nereocystis padina pelvetia saccharina sargassum undaria'.split(
    ' ',
  );
const GREEN_ALGAE =
  'caulerpa chlamydomonas chlorella codium dunaliella enteromorpha haematococcus monostroma scenedesmus ulva'.split(
    ' ',
  );
const SEAWEED = [...RED_ALGAE, ...BROWN_ALGAE, 'caulerpa', 'codium', 'enteromorpha', 'monostroma', 'ulva'];

const NUTS = [
  'prunus amygdalus',
  'almond',
  'anacardium occidentale',
  'arachis hypogaea',
  'peanut',
  'bertholletia excelsa',
  'carya illinoinensis',
  'carya illinoensis',
  'corylus',
  'hazelnut',
  'juglans',
  'walnut',
  'macadamia',
  'pistacia vera',
];
const MILK = [
  'lac',
  'lactis lipida',
  'lactis proteinum',
  'lactis faex',
  'milk',
  'butyris',
  'buttermilk',
  'casein',
  'caseinate',
  'colostrum',
  'lactoglobulin',
  'whey',
  'yogurt',
];
const EGG = ['albumen', 'egg', 'ovum'];
const SOY = ['glycine soja', 'glycine max', 'soy', 'soya', 'soybean'];

/**
 * Words for plants and foods, and what stands for them in the names on labels: mostly botanical
 * names. For seaweeds and other algae these are the genera that occur in ingredient names.
 */
export const PLANTS = {
  algae: [...RED_ALGAE, ...BROWN_ALGAE, ...GREEN_ALGAE, 'arthrospira', 'spirulina'],
  almond: ['prunus amygdalus'],
  apricot: ['prunus armeniaca'],
  argan: ['argania spinosa'],
  avocado: ['persea gratissima'],
  babassu: ['orbignya', 'attalea speciosa'],
  baobab: ['adansonia'],
  barley: ['hordeum'],
  bergamot: ['citrus aurantium bergamia', 'citrus bergamia'],
  bladderwrack: ['fucus vesiculosus'],
  'blue-green algae': ['arthrospira', 'spirulina'],
  borage: ['borago officinalis'],
  'brazil nut': ['bertholletia excelsa'],
  'brown algae': BROWN_ALGAE,
  cacao: ['theobroma cacao'],
  carrageenan: ['chondrus crispus'],
  cashew: ['anacardium occidentale'],
  chamomile: ['chamomilla recutita', 'anthemis nobilis'],
  chia: ['salvia hispanica'],
  cinnamon: ['cinnamomum cassia', 'cinnamomum zeylanicum'],
  citrus: ['citrus'],
  'clary sage': ['salvia sclarea'],
  clove: ['eugenia caryophyllus', 'syzygium aromaticum'],
  cocoa: ['theobroma cacao'],
  coconut: ['cocos nucifera'],
  coffee: ['coffea'],
  corn: ['zea mays'],
  cotton: ['gossypium'],
  cottonseed: ['gossypium seed'],
  cucumber: ['cucumis sativus'],
  egg: EGG,
  eggs: EGG,
  'evening primrose': ['oenothera biennis'],
  flax: ['linum usitatissimum'],
  flaxseed: ['linum usitatissimum seed'],
  frankincense: ['boswellia'],
  geranium: ['pelargonium graveolens'],
  ginger: ['zingiber officinale'],
  gluten: ['triticum', 'wheat', 'hordeum', 'barley', 'secale', 'rye'],
  grape: ['vitis vinifera'],
  grapefruit: ['citrus paradisi', 'citrus grandis'],
  grapeseed: ['vitis vinifera seed'],
  'green algae': GREEN_ALGAE,
  'green tea': ['camellia sinensis'],
  hazelnut: ['corylus avellana', 'corylus americana'],
  hemp: ['cannabis sativa'],
  hempseed: ['cannabis sativa seed'],
  'irish moss': ['chondrus crispus'],
  jasmine: ['jasminum'],
  jojoba: ['simmondsia chinensis'],
  karite: ['butyrospermum parkii'],
  kelp: ['laminaria', 'macrocystis', 'saccharina', 'ecklonia', 'nereocystis', 'lessonia'],
  kukui: ['aleurites moluccanus'],
  lavender: ['lavandula'],
  lemon: ['citrus limon'],
  lemongrass: ['cymbopogon citratus', 'cymbopogon schoenanthus', 'cymbopogon flexuosus'],
  licorice: ['glycyrrhiza'],
  lime: ['citrus aurantifolia'],
  linseed: ['linum usitatissimum seed'],
  maize: ['zea mays'],
  macadamia: ['macadamia ternifolia', 'macadamia integrifolia'],
  mango: ['mangifera indica'],
  marula: ['sclerocarya birrea'],
  dairy: MILK,
  meadowfoam: ['limnanthes alba'],
  milk: MILK,
  neem: ['melia azadirachta', 'azadirachta indica'],
  neroli: ['citrus aurantium amara flower'],
  nori: ['porphyra', 'pyropia'],
  nut: NUTS,
  nuts: NUTS,
  oat: ['avena sativa'],
  olive: ['olea europaea'],
  orange: ['citrus aurantium dulcis', 'citrus sinensis'],
  palm: ['elaeis guineensis'],
  patchouli: ['pogostemon cablin'],
  peach: ['prunus persica'],
  peanut: ['arachis hypogaea'],
  pecan: ['carya illinoinensis', 'carya illinoensis'],
  peppermint: ['mentha piperita'],
  pistachio: ['pistacia vera'],
  pomegranate: ['punica granatum'],
  pumpkin: ['cucurbita pepo'],
  rapeseed: ['brassica campestris', 'brassica napus'],
  raspberry: ['rubus idaeus'],
  'red algae': RED_ALGAE,
  rice: ['oryza sativa'],
  rose: ['rosa flower'],
  'rose hip': ['rosa canina', 'rosa rubiginosa', 'rosa moschata'],
  rosehip: ['rosa canina', 'rosa rubiginosa', 'rosa moschata'],
  rosemary: ['rosmarinus officinalis'],
  rye: ['secale cereale'],
  safflower: ['carthamus tinctorius'],
  sage: ['salvia officinalis'],
  sandalwood: ['santalum'],
  'sea buckthorn': ['hippophae rhamnoides'],
  seaweed: SEAWEED,
  sesame: ['sesamum indicum'],
  shea: ['butyrospermum parkii'],
  soy: SOY,
  soya: SOY,
  soybean: SOY,
  spearmint: ['mentha viridis', 'mentha spicata'],
  spirulina: ['arthrospira'],
  strawberry: ['fragaria'],
  sunflower: ['helianthus annuus'],
  'sweet almond': ['prunus amygdalus dulcis'],
  tamanu: ['calophyllum inophyllum', 'calophyllum tacamahaca'],
  'tea tree': ['melaleuca alternifolia'],
  'tree nut': NUTS,
  'tree nuts': NUTS,
  turmeric: ['curcuma longa'],
  'vitellaria paradoxa': ['butyrospermum parkii'],
  wakame: ['undaria pinnatifida'],
  walnut: ['juglans regia'],
  wheat: ['triticum'],
  'witch hazel': ['hamamelis virginiana'],
  yeast: ['saccharomyces', 'faex'],
  'ylang ylang': ['cananga odorata'],
};

/**
 * Words that a label can't rule out: what is made from them often goes by a name that does not say
 * so. The names that do say so are found, but a label without them is never called clear.
 */
export const BROAD = new Set([
  'almond',
  'balsam of peru',
  'barley',
  'citrus',
  'coconut',
  'corn',
  'dairy',
  'egg',
  'eggs',
  'gluten',
  'maize',
  'milk',
  'nickel',
  'nut',
  'nut oil',
  'nuts',
  'oat',
  'palm',
  'peanut',
  'rye',
  'sesame',
  'soy',
  'soya',
  'soybean',
  'tree nut',
  'tree nut oil',
  'tree nuts',
  'wheat',
  'yeast',
]);

/** Other names of ingredients, by the names that labels print. */
export const NAMES = {
  'acetylated wool fat': ['Acetylated Lanolin'],
  'balsam of peru': ['Myroxylon Pereirae Resin', 'Myroxylon Pereirae Oil'],
  bha: ['BHA', 'Salicylic Acid'],
  'beta hydroxy acid': ['Salicylic Acid'],
  carmine: ['CI 75470', 'Cochineal'],
  'carrageenan gum': ['Carrageenan'],
  'carrageenan moss': ['Chondrus Crispus', 'Chondrus Crispus Extract', 'Chondrus Crispus Powder', 'Carrageenan'],
  'cera flava': ['Beeswax'],
  'ci 77718': ['Talc'],
  cmit: ['Methylchloroisothiazolinone'],
  cochineal: ['Cochineal', 'CI 75470'],
  'cocoa seed butter': ['Theobroma Cacao Seed Butter'],
  colophonium: ['Rosin'],
  colophony: ['Rosin'],
  'dioctyl sodium sulfosuccinate': ['Diethylhexyl Sodium Sulfosuccinate'],
  'docusate sodium': ['Diethylhexyl Sodium Sulfosuccinate'],
  gms: ['Glyceryl Stearate', 'Glyceryl Stearate SE'],
  'glyceryl stearate': ['Glyceryl Stearate', 'Glyceryl Stearate SE'],
  'glyceryl-3 diisostearate': ['Polyglyceryl-3 Diisostearate'],
  'kathon cg': ['Methylchloroisothiazolinone', 'Methylisothiazolinone'],
  mci: ['Methylchloroisothiazolinone'],
  meradimate: ['Menthyl Anthranilate'],
  mi: ['Methylisothiazolinone'],
  mit: ['Methylisothiazolinone'],
  'natural red 4': ['CI 75470'],
  'padimate o': ['Ethylhexyl Dimethyl PABA'],
  'pg monostearate': ['Propylene Glycol Stearate', 'Propylene Glycol Stearate SE'],
  pgms: ['Propylene Glycol Stearate', 'Propylene Glycol Stearate SE'],
  ppd: ['p-Phenylenediamine'],
  'propylene glycol stearate': ['Propylene Glycol Stearate', 'Propylene Glycol Stearate SE'],
  'ppg-2 myristyl propionate': ['PPG-2 Myristyl Ether Propionate'],
  sles: ['Sodium Laureth Sulfate'],
  sls: ['Sodium Lauryl Sulfate'],
  'stearic acid tea': ['TEA-Stearate'],
  talcum: ['Talc'],
  'theobroma butter': ['Theobroma Cacao Seed Butter'],
  'theobroma oil': ['Theobroma Cacao Seed Butter'],
  'turkey red oil': ['Sulfated Castor Oil'],
  vaseline: ['Petrolatum'],
  'vitamin b3': ['Niacinamide'],
  'vitamin b5': ['Panthenol', 'Pantothenic Acid'],
  'vitamin e': ['Tocopherol', 'Tocopheryl Acetate'],
  'wool alcohols': ['Lanolin Alcohol'],
  'wool wax': ['Lanolin'],
  'wool wax alcohols': ['Lanolin Alcohol'],
};

/** Words in the names of further ingredients that a known name covers, such as US alcohol grades. */
export const WIDER = {
  'alcohol denat': ['sd alcohol'],
  'alcohol denatured': ['sd alcohol'],
  'denatured alcohol': ['sd alcohol'],
};

/** Colors that share a color index number with another, or that the names data has no number for. */
export const COLOR_NUMBERS = {
  'blue 4': '42090',
  'brown 1': '20170',
  'green 8': '59040',
  'orange 5': '45370',
  'orange 10': '45425',
  'orange 11': '45425',
  'red 3': '45430',
  'red 7': '15850',
  'red 17': '26100',
  'red 21': '45380',
  'red 22': '45380',
  'red 27': '45410',
  'red 28': '45410',
  'red 31': '15800',
  'yellow 7': '45350',
  'yellow 8': '45350',
  'ext. yellow 7': '10316',
};

// Systematic names of fatty chains, and "octyl" for what labels have long called "ethylhexyl".
const CHAINS = {
  dioctyl: 'diethylhexyl',
  octyl: 'ethylhexyl',
  dodecyl: 'lauryl',
  tetradecyl: 'myristyl',
  hexadecyl: 'cetyl',
  palmityl: 'cetyl',
  octadecyl: 'stearyl',
  octadecenyl: 'oleyl',
  eicosyl: 'arachidyl',
  icosyl: 'arachidyl',
  docosyl: 'behenyl',
  isohexadecyl: 'isocetyl',
  isooctadecyl: 'isostearyl',
  dodecanol: 'lauryl alcohol',
  tetradecanol: 'myristyl alcohol',
  hexadecanol: 'cetyl alcohol',
  octadecanol: 'stearyl alcohol',
  docosanol: 'behenyl alcohol',
  octadecenol: 'oleyl alcohol',
  glycerol: 'glyceryl',
};
const ACIDS = {
  propan: 'propion',
  octan: 'capryl',
  decan: 'capr',
  dodecan: 'laur',
  tetradecan: 'myrist',
  hexadecan: 'palmit',
  octadecan: 'stear',
  isooctadecan: 'isostear',
  octadecen: 'ole',
  octadecadien: 'linole',
  eicosan: 'arachid',
  icosan: 'arachid',
  docosan: 'behen',
};
const ACID = new RegExp(`^(di)?(${Object.keys(ACIDS).join('|')})o(ate|ic)$`);
const MONO = /^mono(?=(?:caprate|caprylate|laurate|myristate|palmitate|stearate|isostearate|oleate|linoleate|behenate|ricinoleate)$)/;

/** "Isopropyl tetradecanoate" as "isopropyl myristate"; the words as they are if nothing applies. */
export function modern(list) {
  const start = list[0] === '1' && list.length > 1 ? 1 : 0;
  return list
    .slice(start)
    .map((word) => {
      const acid = ACID.exec(word);
      if (acid) return (acid[1] ?? '') + ACIDS[acid[2]] + acid[3];
      return CHAINS[word] ?? word.replace(MONO, '');
    })
    .join(' ')
    .replace(/\b(di )?2 (ethylhexyl)\b/, (_, two) => (two ? 'di' : '') + 'ethylhexyl');
}

const AROMATIC =
  'abies|aniba|anthemis|artemisia|backhousia|boswellia|bursera|cananga|cedrus|chamomilla|cinnamomum|cistus|citrus|commiphora|copaifera|coriandrum|cuminum|cupressus|cymbopogon|elettaria|eucalyptus|eugenia|ferula|foeniculum|gaultheria|helichrysum|hyssopus|illicium|jasminum|juniperus|laurus|lavandula|leptospermum|lippia|litsea|matricaria|melaleuca|melissa|mentha|michelia|myristica|myrtus|ocimum|origanum|pelargonium|picea|pimpinella|pinus|piper|pogostemon|rosmarinus|salvia|santalum|satureja|syzygium|tagetes|thymus|vetiveria|zingiber';

/** Kinds of ingredients that people avoid by one word, beside the groups in avoid.js. */
export const KINDS = [
  new Group({
    id: 'essential-oils',
    title: 'Essential oils',
    one: 'an essential oil',
    many: 'essential oils',
    name: /^essential oils?$/,
    member: new RegExp(
      `^(?!.*\\b(?:seed|kernel|hydrogenated|nut)\\b)(?=.*\\boil\\b).*\\b(?:${AROMATIC}|rosa .*flower|lavender|peppermint|spearmint|tea tree|bergamot|lemongrass|patchouli)\\b`,
    ),
    typical: [],
    broad: true,
  }),
  new Group({
    id: 'retinoids',
    title: 'Retinoids',
    one: 'a form of vitamin A',
    many: 'forms of vitamin A',
    name: /^(?:retinoids?|retinols|vitamin a(?: derivatives?)?|retin-?a)$/,
    member: /\bretin(?:al|am|o|yl)|\b(?:tretinoin|adapalene|tazarotene|trifarotene|vitamin a)\b/,
    typical: ['retinol', 'retinyl palmitate'],
  }),
  new Group({
    id: 'ahas',
    title: 'Alpha hydroxy acids',
    one: 'an alpha hydroxy acid or a salt of one',
    many: 'alpha hydroxy acids',
    name: /^(?:ahas?|alpha[ -]hydroxy(?: acids?)?|fruit acids?)$/,
    member:
      /^(?:l-)?(?:glycolic|lactic|mandelic|malic|tartaric|hydroxycaprylic) acid$|^(?:ammonium|potassium|sodium|tea-)\s?(?:glycolate|lactate)$/,
    typical: ['glycolic acid', 'lactic acid', 'mandelic acid'],
    broad: true,
  }),
  new Group({
    id: 'salicylates',
    title: 'Salicylates',
    one: 'a salicylate or a source of one',
    many: 'salicylates',
    name: /^salicylates?$/,
    member: /salicylate\b|\bsalicylic acid\b|\bsalix\b|\bwillow bark\b/,
    typical: ['salicylate', 'salicylic acid'],
    broad: true,
  }),
  new Group({
    id: 'pfas',
    title: 'PFAS',
    one: 'a fluorinated ingredient (PFAS)',
    many: 'fluorinated ingredients (PFAS)',
    name: /^(?:pfas|forever chemicals?|(?:per- ?and )?polyfluoroalkyl substances?)$/,
    member:
      /perfluor|polyfluor|fluoroal(?:cohol|kyl)|tetrafluoroethylene|hexafluoropropylene|trifluoropropyl|decafluoropentane|\bptfe\b/,
    typical: ['ptfe', 'perfluoro'],
    broad: true,
  }),
  new Group({
    id: 'drying-alcohols',
    title: 'Drying alcohols',
    one: 'a simple alcohol',
    many: 'simple alcohols',
    name: /^(?:drying|simple) alcohols?$/,
    member:
      /^(?:alcohol|alcohol denat\.?|denatured alcohol|sd alcohol\b.*|ethanol|ethyl alcohol|isopropyl alcohol|n-propanol|propyl alcohol)$/,
    typical: ['alcohol denat'],
  }),
];

// Names from patch tests for the groups in avoid.js.
export const GROUP_NAMES = {
  'paraben mix': 'parabens',
  'fragrance mix': 'fragrance-allergens',
  'fragrance mix 1': 'fragrance-allergens',
  'fragrance mix 2': 'fragrance-allergens',
  'fragrance mix i': 'fragrance-allergens',
  'fragrance mix ii': 'fragrance-allergens',
};

const member = (id) => [...GROUPS, ...KINDS].find((group) => group.id === id).member;
const either = (...tests) => ({ test: (name) => tests.some((each) => each.test(name)) });

/**
 * Ingredients close to one that is avoided: not the same, but people who avoid one often mean the
 * others too, so they are pointed out. `of` holds names in lower case.
 */
export const RELATIVES = [
  {
    of: ['fragrance', 'aroma'],
    one: 'a scent ingredient that labels name separately',
    member: either(member('fragrance-allergens'), member('essential-oils')),
  },
  {
    of: ['retinol', 'retinal', 'retinyl palmitate', 'retinyl acetate', 'retinoic acid', 'hydroxypinacolone retinoate'],
    one: 'also a form of vitamin A',
    member: member('retinoids'),
  },
  {
    of: ['methylisothiazolinone', 'methylchloroisothiazolinone', 'benzisothiazolinone', 'octylisothiazolinone'],
    one: 'also an isothiazolinone',
    member: member('isothiazolinones'),
  },
  {
    of: ['salicylic acid'],
    one: 'a salt or a source of salicylic acid',
    member: /^(?:sodium|potassium|magnesium|betaine|tea|mea)[ -]salicylate$|\bsalix\b.*\bbark\b|\bwillow bark\b/,
  },
  { of: ['ascorbic acid'], one: 'also a form of vitamin C', member: /ascorb/ },
  { of: ['tocopherol'], one: 'also a form of vitamin E', member: /\btocop|\btocotri/ },
];

/** A blend that the label need not take apart, so it can contain any of these. */
/** Salts and other names with the word that nobody who avoids the cleansing sulfates means. */
export const NOT_SULFATES =
  /^(?:(?:aluminum|ammonium|barium|calcium|copper|ferric|ferrous|magnesium|manganese|potassium|sodium|zinc|glucosamine|dextran|(?:hydrolyzed )?sodium chondroitin) )+sulfate(?: hydrate)?$/;

export const FRAGRANCE = /^(?:fragrances?|parfum|perfume|aroma)$/;
