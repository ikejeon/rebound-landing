import { GROUPS, Group } from './avoid.js';

/**
 * Everyday and older names that people write on avoid lists, and what labels print in their place.
 *
 * They only widen what a list flags. They never identify an entry on a label, so a wrong pair can
 * flag too much, with its reason in view, but cannot hide an ingredient.
 */

const wordsOf = (text) => text.trim().split(/\s+/);

/** Reads lines such as "oat, oats = avena | oatmeal". */
const table = (text) =>
  Object.fromEntries(
    text
      .trim()
      .split('\n')
      .flatMap((line) => {
        const [names, stems] = line.split(' = ');
        return names.split(', ').map((name) => [name, stems.split(' | ')]);
      }),
  );

// Genera of algae that occur in ingredient names. Some are single cells, which nobody calls a seaweed.
const RED_SEAWEED = wordsOf(`
  agardhiella agarophyton ahnfeltia ahnfeltiopsis alsidium asparagopsis betaphycus botryocladia
  calliblepharis carpopeltis ceramium chondracanthus chondria chondrus corallina delesseria
  digenea dilsea eucheuma furcellaria galaxaura gelidiella gelidium gigartina gloiopeltis
  gracilaria gracilariopsis grateloupia haliptilon halymenia hydropuntia hypnea jania kappaphycus
  lithothamnion mazzaella meristotheca mesophyllum palmaria phymatolithon pikea polysiphonia
  porphyra pterocladia pyropia rhodophyceae rhodymenia rissoella sarcodia sarcodiotheca
  sarcothalia scinaia
`);
const BROWN_ALGAE = wordsOf(`
  agarum alaria ascophyllum bifurcaria cladosiphon cystoseira desmarestia dictyopteris dictyota
  distromium durvillaea ecklonia eisenia fucus halidrys halopteris himanthalia hizikia ishige
  kjellmaniella laminaria lessonia macrocystis myelophycus nemacystus nereocystis padina
  papenfussiella pelvetia phyllacantha postelsia pylaiella saccharina sargassum sphacelaria
  turbinaria undaria zonaria
`);
const GREEN_SEAWEED = wordsOf(`
  capsosiphon caulerpa chaetomorpha codium derbesia enteromorpha halimeda lola monostroma
  penicillus prasiola pseudochlorodesmis udotea ulva
`);
const SINGLE_RED = wordsOf(`
  porphyridium cyanidium galdieria rhodella rhodosorus
`);
const SINGLE_GREEN = wordsOf(`
  auxenochlorella botryococcus chlamydomonas chlorella chlorococcum coelastrella coenochloris
  desmodesmus dunaliella dysmorphococcus ettlia haematococcus hemichloris mucidosphaerium muriella
  neochloris parachlorella pseudochoricystis scenedesmus tetrabaena tetradesmus tetraselmis
  watanabea
`);
const BLUE_GREEN_ALGAE = wordsOf(`
  aphanizomenon aphanothece arthrospira calothrix chlorogloeopsis cyanobacterium nostoc
  nostochopsis phormidium pseudanabaena schizothrix spirulina synechococcus
`);
const OTHER_ALGAE = wordsOf(`
  asterionellopsis aurantiochytrium ceratoneis chaetoceros chromulina crypthecodinium
  cylindrotheca dactyliosolen detonula dicrateria ditylum emiliania euglena eutreptiella
  fragilaria gephyrocapsa haslea heterosigma isochrysis leptocylindrus mayamaea nannochloropsis
  odontella pavlova phaeocystis phaeodactylum pleurochrysis prorocentrum pyrocystis rhizosolenia
  ruttnera schizochytrium skeletonema symbiodinium thalassiosira thraustochytrium ulkenia
`);
const RED_ALGAE = [...RED_SEAWEED, ...SINGLE_RED, 'fucus crispus'];
const GREEN_ALGAE = [...GREEN_SEAWEED, ...SINGLE_GREEN];
const MICROALGAE = [...SINGLE_RED, ...SINGLE_GREEN, ...BLUE_GREEN_ALGAE, ...OTHER_ALGAE];
const SEAWEED = [...RED_SEAWEED, ...BROWN_ALGAE, ...GREEN_SEAWEED, 'algae'];
const ALGAE = [...SEAWEED, ...MICROALGAE];

const TREE_NUTS = [
  'prunus amygdalus',
  'almond',
  'anacardium occidentale',
  'bertholletia excelsa',
  'carya illinoinensis',
  'carya illinoensis',
  'corylus',
  'hazelnut',
  'juglans',
  'walnut',
  'macadamia',
  'pistacia vera',
  'pistachio',
  'brazil nut',
  'pinus koraiensis seed',
  'pinus pinea',
  'pinus sibirica seed',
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
  'cream',
  'lactalbumin',
  'lactoferrin',
  'lactoglobulin',
  'lactose',
  'whey',
  'yogurt',
];
const EGG = ['albumen', 'egg', 'ovum'];
const SOY = ['glycine soja', 'glycine max', 'soy', 'soya', 'soybean', 'soymilk'];

/**
 * Words for plants and foods, and what stands for them in the names on labels: mostly botanical
 * names. A name matches when it has all words of one of these, in this order.
 */
export const PLANTS = {
  algae: ALGAE,
  'marine algae': ALGAE,
  microalgae: MICROALGAE,
  'red algae': RED_ALGAE,
  'brown algae': BROWN_ALGAE,
  'green algae': GREEN_ALGAE,
  'blue-green algae': BLUE_GREEN_ALGAE,
  cyanobacteria: BLUE_GREEN_ALGAE,
  seaweed: SEAWEED,
  nut: [...TREE_NUTS, 'arachis hypogaea', 'peanut'],
  nuts: [...TREE_NUTS, 'arachis hypogaea', 'peanut'],
  'tree nut': TREE_NUTS,
  'tree nuts': TREE_NUTS,
  milk: MILK,
  dairy: MILK,
  egg: EGG,
  eggs: EGG,
  soy: SOY,
  soya: SOY,
  soybean: SOY,
  'soy bean': SOY,
  'soya bean': SOY,
  gluten: ['triticum', 'wheat', 'hordeum', 'barley', 'malt', 'secale', 'rye'],
  ...table(`
abyssinian = crambe abyssinica
acai, açaí = euterpe oleracea
allspice = pimenta officinalis | pimenta dioica
almond = prunus amygdalus | prunus dulcis
aloe = aloe
aloe vera = aloe barbadensis | aloe vera
amla = phyllanthus emblica | emblica officinalis
andiroba = carapa guaianensis | carapa guianensis
angelica = angelica
anise, aniseed = pimpinella anisum
apple = pyrus malus | malus domestica | malus pumila | malus sylvestris
apricot = prunus armeniaca
arachis, groundnut = arachis hypogaea | peanut
argan = argania spinosa
arnica = arnica
ashwagandha = withania somnifera
avocado = persea gratissima | persea americana
babassu = orbignya oleifera | orbignya speciosa | orbignya phalerata | orbignya martiana | attalea speciosa
babchi, bakuchi = psoralea corylifolia
balsam of peru, balsam peru, peru balsam = myroxylon pereirae
balsam of tolu, balsam tolu, tolu balsam = myroxylon balsamum
bamboo = bambusa | phyllostachys
banana = musa
baobab = adansonia
barley = hordeum | malt
basil = ocimum
bay laurel, bay leaf, laurel = laurus nobilis
benzoin = styrax benzoin | styrax tonkinensis
bergamot = citrus aurantium bergamia | citrus bergamia
bilberry = vaccinium myrtillus
birch = betula
bitter almond = prunus amygdalus amara
bitter orange = citrus aurantium amara
black cumin, black seed = nigella sativa
black currant, blackcurrant = ribes nigrum | black currant
black pepper = piper nigrum
black tea, green tea, matcha, oolong tea, white tea = camellia sinensis
black walnut = juglans nigra
blackberry = rubus fruticosus
bladder wrack, bladderwrack = fucus vesiculosus
blue chamomile, german chamomile = chamomilla | matricaria recutita
blue tansy = tanacetum annuum
blueberry = vaccinium angustifolium | vaccinium corymbosum | vaccinium virgatum
borage = borago officinalis
brazil nut = bertholletia excelsa
brazil nuts = bertholletia excelsa | brazil nut
burdock = arctium
buriti = mauritia flexuosa
cacao, chocolate = theobroma cacao | cocoa
cade = juniperus oxycedrus
cajeput, cajuput = melaleuca leucadendron | melaleuca cajaputi
calendula = calendula
camellia = camellia japonica | camellia oleifera
camomile, chamomile = chamomilla | matricaria recutita | anthemis nobilis
candlenut = aleurites moluccanus
canola = brassica campestris | brassica napus | rapeseed
caraway = carum carvi
cardamom = elettaria cardamomum
carrageenan = chondrus crispus
carrot = daucus carota
cashew, cashew nuts = anacardium occidentale
cassava, tapioca = manihot utilissima | manihot esculenta
cayenne, chili, chili pepper, chilli = capsicum
cedar, cedarwood = cedrus atlantica | cedrus deodara | cedrus libani | juniperus virginiana | juniperus mexicana | cupressus funebris
celery = apium graveolens
centella = centella
cherry = prunus avium | prunus cerasus | prunus serotina
cherry blossom, sakura = prunus serrulata | prunus yedoensis | prunus lannesiana | prunus speciosa
chia = salvia hispanica
cica, gotu kola, tiger grass = centella asiatica
cilantro, coriander = coriandrum sativum
cinnamon = cinnamomum cassia | cinnamomum zeylanicum | cinnamomum loureiroi | cinnamomum verum
citronella = cymbopogon nardus | cymbopogon winterianus
citrus = citrus
clary sage = salvia sclarea
clementine = citrus clementina
clove = eugenia caryophyllus | eugenia caryophyllata | syzygium aromaticum
cocoa = theobroma cacao
cocoa bean = theobroma cacao seed
coconut = cocos nucifera
coffee = coffea
coffee bean = coffea seed
colloidal oatmeal, oat, oatmeal, oats = avena | oatmeal | oats
comfrey = symphytum officinale
copaiba = copaifera
corn = zea mays
corn mint, cornmint = mentha arvensis
cornflower = centaurea cyanus
cotton = gossypium | cottonseed
cotton seed = gossypium seed | cottonseed
cottonseed = gossypium seed
cow milk = lac | milk | lactis lipida | lactis proteinum | butyris
cranberry = vaccinium macrocarpon | vaccinium oxycoccos
cucumber = cucumis sativus
cumin = cuminum cyminum
cupuacu, cupuaçu = theobroma grandiflorum
cypress = cupressus sempervirens
dandelion = taraxacum
dill = anethum graveolens
dulse = palmaria palmata | rhodymenia palmata
echinacea = echinacea
egg white = albumen
elderberry = sambucus nigra fruit
elderflower = sambucus nigra flower
eucalyptus = eucalyptus
evening primrose = oenothera biennis
fennel = foeniculum vulgare
feverfew = chrysanthemum parthenium
fig = ficus carica
filbert = corylus | hazelnut
fir = abies alba | abies balsamea | abies pectinata | abies sachalinensis | abies sibirica | abies grandis | abies koreana
flax = linum usitatissimum | linseed
flax seed, flaxseed = linum usitatissimum seed | linseed
frankincense, olibanum = boswellia | olibanum
gardenia = gardenia
garlic = allium sativum
geranium = pelargonium
ginger = zingiber officinale
gingko, ginkgo = ginkgo
goji = lycium barbarum | lycium chinense
grape = vitis vinifera | vitis labrusca | vitis rotundifolia | grapeseed
grape seed = vitis vinifera seed | grapeseed
grapefruit = citrus paradisi | citrus grandis
grapeseed = vitis vinifera seed | grape seed
guava = psidium guajava
hazelnut = corylus
hemp = cannabis | hempseed
hemp seed, hempseed = cannabis seed | hemp seed | hempseed
henna = lawsonia inermis
hibiscus = hibiscus
hijiki = hizikia | sargassum fusiforme
hinoki = chamaecyparis obtusa
holy basil, tulsi = ocimum sanctum | ocimum tenuiflorum
honeysuckle = lonicera
horse chestnut = aesculus hippocastanum
horsetail = equisetum
illipe = shorea stenoptera
immortelle = helichrysum
irish moss, irish sea moss, sea moss = chondrus crispus | fucus crispus
jasmine = jasminum
jojoba = simmondsia chinensis
juniper = juniperus communis
juniper berry = juniperus communis fruit
kaffir lime = citrus hystrix
karanja, pongamia = pongamia
karite, vitellaria paradoxa = butyrospermum parkii | shea
kelp, sea kelp = laminaria | macrocystis | saccharina | ecklonia | nereocystis | lessonia | agarum | alaria | eisenia | kjellmaniella | postelsia
kokum = garcinia indica
kombu = laminaria | saccharina | kjellmaniella
kukui = aleurites moluccanus | aleurites moluccana
labdanum = cistus ladaniferus
lavandin = lavandula hybrida | lavandula intermedia
lavender = lavandula
lemon = citrus limon | citrus limonum
lemon balm = melissa officinalis
lemon eucalyptus = eucalyptus citriodora
lemon grass = cymbopogon citratus | cymbopogon schoenanthus | cymbopogon flexuosus | lemongrass
lemon myrtle = backhousia citriodora
lemon verbena = lippia citriodora | lippia citrodora
lemongrass = cymbopogon citratus | cymbopogon schoenanthus | cymbopogon flexuosus
licorice = glycyrrhiza
lily = lilium
lily of the valley = convallaria majalis
lime = citrus aurantifolia | citrus latifolia
linden = tilia
linseed = linum usitatissimum seed
liquorice = glycyrrhiza | licorice
lotus = nelumbo nucifera | nelumbium speciosum
macadamia, macadamia nuts = macadamia
mace, nutmeg = myristica fragrans
magnolia = magnolia
maize = zea mays | corn
mandarin = citrus reticulata | citrus nobilis | citrus deliciosa | citrus tangerina | citrus unshiu | citrus clementina
mango = mangifera indica
mangosteen = garcinia mangostana
manuka = leptospermum scoparium
maracuja, passion fruit, passionfruit = passiflora edulis | passiflora incarnata
marigold = calendula officinalis | tagetes
marjoram = origanum majorana
marshmallow = althaea officinalis
marula = sclerocarya birrea
may chang = litsea cubeba
meadowfoam = limnanthes alba
meadowsweet = spiraea ulmaria
melissa = melissa
milk thistle = silybum marianum
mimosa = acacia dealbata | acacia decurrens
mint = mentha
monoi, tiare = gardenia taitensis
moringa = moringa
mugwort = artemisia vulgaris | artemisia princeps | artemisia argyi | artemisia montana
mulberry = morus
mustard = brassica alba | brassica nigra | brassica juncea
myrrh = commiphora myrrha | commiphora abyssinica
myrtle = myrtus communis
neem = melia azadirachta | azadirachta indica
neroli = citrus aurantium flower
nettle = urtica
niaouli = melaleuca viridiflora | melaleuca quinquenervia
noni = morinda citrifolia
nori = porphyra | pyropia
oak moss, oakmoss = evernia prunastri
olive = olea europaea
onion = allium cepa
opopanax, opoponax = opopanax chironium | commiphora erythrea
orange, sweet orange = citrus aurantium dulcis | citrus sinensis
orange blossom, orange flower = citrus aurantium flower | citrus sinensis flower
oregano = origanum vulgare | origanum compactum | origanum heracleoticum
orris = iris florentina | iris germanica | iris pallida
palm = elaeis
palmarosa = cymbopogon martini
papaya = carica papaya
paprika = capsicum annuum
parsley = petroselinum
patchouli = pogostemon cablin
pea, peas = pisum sativum
peach = prunus persica
peanut = arachis hypogaea
pecan = carya illinoinensis | carya illinoensis
pennyroyal = mentha pulegium | hedeoma pulegioides
peony = paeonia
peppermint = mentha piperita
perilla = perilla
petitgrain = citrus aurantium amara leaf | citrus aurantium leaf
pine = pinus
pine nut, pine nuts = pinus koraiensis seed | pinus pinea | pinus sibirica seed
pineapple = ananas sativus
pistachio = pistacia vera
plantain = plantago major | plantago lanceolata | plantago asiatica
plum = prunus domestica | prunus salicina
pomegranate = punica granatum
pomelo = citrus grandis | citrus maxima
potato = solanum tuberosum
prickly pear = opuntia ficus indica | opuntia tuna | opuntia vulgaris | opuntia humifusa | opuntia streptacantha | opuntia stricta
pumpkin = cucurbita pepo | cucurbita maxima
rapeseed = brassica campestris | brassica napus | canola
raspberry = rubus idaeus
rice = oryza sativa
rock rose, rockrose = cistus
rockweed = ascophyllum | fucus
roman chamomile = anthemis nobilis
rosa mosqueta, rose hip, rose hips, rosehip = rosa canina | rosa rubiginosa | rosa eglantaria | rosa moschata | rosa rugosa fruit | rosa rugosa seed | rosa multiflora fruit | rosa multiflora seed
rose = rosa damascena | rosa centifolia | rosa gallica | rosa alba | rosa hybrid | rosa borboniana | rosa chinensis | rosa indica | rosa floribunda | rosa odorata | rosa luciae | rosa rugosa flower | rosa rugosa bud | rosa multiflora flower | rosa canina flower | rosa eglantaria flower | rosa davurica bud
rose geranium = pelargonium graveolens | pelargonium roseum | pelargonium capitatum
rose petal = rosa damascena flower | rosa centifolia flower | rosa gallica flower | rosa alba flower | rosa hybrid flower | rosa rugosa flower | rosa multiflora flower
rosemary = rosmarinus officinalis | salvia rosmarinus
rosewater = rosa damascena flower water | rosa centifolia flower water | rosa gallica flower water | rosa alba flower water | rosa rugosa flower water | rosa hybrid flower water
rosewood = aniba rosaeodora | aniba rosodora
rye = secale cereale
sacha inchi = plukenetia volubilis
safflower = carthamus tinctorius
sage = salvia officinalis | salvia lavandulifolia | salvia triloba
sandalwood = santalum album | santalum austrocaledonicum | santalum spicatum | santalum spicata | santalum paniculatum | fusanus spicatus
saw palmetto = serenoa serrulata
sea buckthorn, seabuckthorn = hippophae rhamnoides
sea lettuce = ulva
sesame = sesamum indicum
shea = butyrospermum parkii
spearmint = mentha viridis | mentha spicata
spirulina = arthrospira
spruce = picea
st john's wort, st johns wort = hypericum perforatum
star anise = illicium verum
storax = liquidambar
strawberry = fragaria
sugar cane, sugarcane = saccharum officinarum | sugar cane
sunflower = helianthus annuus
sweet almond = prunus dulcis | prunus amygdalus sativa
sweet potato = ipomoea batatas
tamanu = calophyllum inophyllum | calophyllum tacamahaca
tangerine = citrus tangerina | citrus reticulata | citrus nobilis
tansy = tanacetum vulgare
tea tree = melaleuca alternifolia
thyme = thymus vulgaris | thymus zygis | thymus serpyllum | thymus serpillum | thymus citriodorus | thymus capitatus | thymus mastichina | thymus quinquecostatus
tomato = solanum lycopersicum | lycopersicon esculentum
tonka = dipteryx odorata
tree moss, treemoss = evernia furfuracea
tsubaki = camellia japonica
turmeric = curcuma longa
valerian = valeriana
vanilla = vanilla
vetiver = vetiveria
violet = viola odorata
wakame = undaria pinnatifida
walnut = juglans
watermelon = citrullus lanatus
wheat = triticum
willow = salix
wintergreen = gaultheria
witch hazel, witchhazel = hamamelis virginiana
wormwood = artemisia absinthium
yarrow = achillea millefolium
yeast = saccharomyces | faex
ylang, ylang ylang = cananga odorata
yuzu = citrus junos
`),
};

/**
 * Words that a label can't rule out: what is made from them often goes by a name that does not say
 * so. The names that do say so are found, but a label without them is never called clear.
 */
export const BROAD = new Set([
  'almond',
  'balsam of peru',
  'balsam peru',
  'peru balsam',
  'barley',
  'citrus',
  'coconut',
  'corn',
  'cow milk',
  'dairy',
  'egg',
  'eggs',
  'egg white',
  'gluten',
  'groundnut',
  'maize',
  'milk',
  'nickel',
  'nut',
  'nut oil',
  'nuts',
  'oat',
  'oats',
  'oatmeal',
  'palm',
  'peanut',
  'rye',
  'sesame',
  'soy',
  'soya',
  'soybean',
  'soy bean',
  'soya bean',
  'tree nut',
  'tree nut oil',
  'tree nuts',
  'wheat',
  'yeast',
]);

/** Other names of ingredients, by the names that labels print. */
export const NAMES = {
  'acetylated wool fat': ['Acetylated Lanolin'],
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
  'soy lecithin': ['Lecithin'],
  'soya lecithin': ['Lecithin'],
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

/** Salts and other names with the word that nobody who avoids the cleansing sulfates means. */
export const NOT_SULFATES =
  /^(?:(?:aluminum|ammonium|barium|calcium|copper|ferric|ferrous|magnesium|manganese|potassium|sodium|zinc|glucosamine|dextran|(?:hydrolyzed )?sodium chondroitin) )+sulfate(?: hydrate)?$/;

/** A blend that the label need not take apart, so it can contain any of the scent ingredients. */
export const FRAGRANCE = /^(?:fragrances?|parfum|perfume|aroma)$/;
