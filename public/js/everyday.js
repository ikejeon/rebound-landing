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
// Gums made from seaweed.
const GUMS = ['agar', 'algin', 'alginate', 'alginic', 'carrageenan'];
const SEAWEED = [...RED_SEAWEED, ...BROWN_ALGAE, ...GREEN_SEAWEED, ...GUMS, 'algae'];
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
acerola = malpighia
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
balsam of peru, balsam peru, peru balsam, peruvian balsam = myroxylon pereirae
balsam of tolu, balsam tolu, tolu balsam = myroxylon balsamum
bamboo = bambusa | phyllostachys
banana = musa
baobab = adansonia
barley = hordeum | malt
basil = ocimum
bay laurel, bay leaf, laurel = laurus nobilis
bean = phaseolus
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
broccoli = brassica oleracea italica
buckwheat = fagopyrum | polygonum fagopyrum
burdock = arctium
buriti = mauritia flexuosa
cacao, chocolate = theobroma cacao | cocoa
cade = juniperus oxycedrus
cajeput, cajuput = melaleuca leucadendron | melaleuca cajaputi
calendula = calendula
camellia = camellia japonica | camellia oleifera
camomile, chamomile = chamomilla | matricaria recutita | anthemis nobilis
camphor oil = cinnamomum camphora oil
candlenut = aleurites moluccanus
canola = brassica campestris | brassica napus | rapeseed
caraway = carum carvi
cardamom = elettaria cardamomum
carrageen = chondrus crispus
carrageenan = chondrus crispus
carrot = daucus carota
cashew, cashew nuts = anacardium occidentale
cassava, tapioca = manihot | tapioca
cayenne, chili, chili pepper, chilli = capsicum
cedar, cedarwood = cedrus atlantica | cedrus deodara | cedrus libani | juniperus virginiana | juniperus mexicana | cupressus funebris
celery = apium graveolens
centella = centella
cherry = prunus avium | prunus cerasus | prunus serotina
cherry blossom, sakura = prunus serrulata | prunus yedoensis | prunus lannesiana | prunus speciosa
chestnut = castanea sativa | castanea crenata
chia = salvia hispanica
chickpea = cicer arietinum
cica, gotu kola, tiger grass = centella asiatica
cilantro, coriander = coriandrum sativum
cinnamon = cinnamomum cassia | cinnamomum zeylanicum | cinnamomum loureiroi | cinnamomum verum
citronella = cymbopogon nardus | cymbopogon winterianus
citrus = citrus
clary sage = salvia sclarea
clementine = citrus clementina
clove = eugenia caryophyllus | eugenia caryophyllata | syzygium aromaticum
coco oil = cocos nucifera oil
cocoa = theobroma cacao
cocoa bean = theobroma cacao seed
coconut = cocos nucifera
coconut milk = cocos nucifera fruit | cocos nucifera water
coconut nucifera = cocos nucifera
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
fenugreek = trigonella foenum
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
hyssop = hyssopus officinalis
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
kiwi, kiwifruit = actinidia
kokum = garcinia indica
kombu = laminaria | saccharina | kjellmaniella
kukui = aleurites moluccanus | aleurites moluccana
labdanum = cistus ladaniferus
lard = adeps suillus
lavandin = lavandula hybrida | lavandula intermedia
lavender = lavandula
lemon = citrus limon | citrus limonum
lemon balm = melissa officinalis
lemon eucalyptus = eucalyptus citriodora
lemon grass = cymbopogon citratus | cymbopogon schoenanthus | cymbopogon flexuosus | lemongrass
lemon myrtle = backhousia citriodora
lemon verbena = lippia citriodora | lippia citrodora
lemongrass = cymbopogon citratus | cymbopogon schoenanthus | cymbopogon flexuosus
lentil = lens esculenta | lens culinaris
licorice = glycyrrhiza
lily = lilium
lily of the valley = convallaria majalis
lime = citrus aurantifolia | citrus latifolia
linden = tilia
linseed = linum usitatissimum seed
liquorice = glycyrrhiza | licorice
lotus = nelumbo nucifera | nelumbium speciosum
lupin, lupine = lupinus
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
melon = cucumis melo
milk thistle = silybum marianum
mimosa = acacia dealbata | acacia decurrens
mint = mentha
monoi, tiare = gardenia taitensis
moringa = moringa
mugwort = artemisia vulgaris | artemisia princeps | artemisia argyi | artemisia montana
mulberry = morus
murumuru = astrocaryum
mushroom = ganoderma | lentinus | tremella | agaricus | grifola | inonotus | cordyceps | tricholoma | pleurotus | fomes | trametes | mushroom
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
orange blossom, orange flower = citrus aurantium flower | citrus sinensis flower
orange, sweet orange = citrus aurantium dulcis | citrus sinensis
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
pear = pyrus communis | pyrus pyrifolia | pyrus serotina
pecan = carya illinoinensis | carya illinoensis
pennyroyal = mentha pulegium | hedeoma pulegioides
peony = paeonia
pepper = piper | capsicum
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
rooibos = aspalathus linearis
rosa mosqueta, rose hip, rose hips, rosehip = rosa canina | rosa rubiginosa | rosa eglantaria | rosa moschata | rosa rugosa fruit | rosa rugosa seed | rosa multiflora fruit | rosa multiflora seed
rose = rosa damascena | rosa centifolia | rosa gallica | rosa alba | rosa hybrid | rosa borboniana | rosa chinensis | rosa indica | rosa floribunda | rosa odorata | rosa luciae | rosa rugosa flower | rosa rugosa bud | rosa multiflora flower | rosa canina flower | rosa eglantaria flower | rosa davurica bud
rose geranium = pelargonium graveolens | pelargonium roseum | pelargonium capitatum
rose petal = rosa damascena flower | rosa centifolia flower | rosa gallica flower | rosa alba flower | rosa hybrid flower | rosa rugosa flower | rosa multiflora flower
rosemary = rosmarinus officinalis | salvia rosmarinus
rosewater = rosa damascena flower water | rosa centifolia flower water | rosa gallica flower water | rosa alba flower water | rosa rugosa flower water | rosa hybrid flower water
rosewood = aniba rosaeodora | aniba rosodora
rue = ruta graveolens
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
crustacean, crustaceans, shell fish, shellfish = chitosan | chitin | glucosamine | shrimp | oyster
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
tarragon = artemisia dracunculus
tea seed = camellia seed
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
  'petroleum',
  'plant oil',
  'plant oils',
  'vegetable oils',
  'almond',
  'balsam of peru',
  'balsam peru',
  'peru balsam',
  'peruvian balsam',
  'barley',
  'bovine',
  'canola',
  'citrus',
  'coconut',
  'corn',
  'cottonseed',
  'cow milk',
  'crustacean',
  'crustaceans',
  'dairy',
  'egg',
  'eggs',
  'egg white',
  'fish',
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
  'rapeseed',
  'rice',
  'rye',
  'salmon',
  'sesame',
  'shell fish',
  'shellfish',
  'soy',
  'soya',
  'soybean',
  'soy bean',
  'soya bean',
  'sunflower',
  'tree nut',
  'tree nut oil',
  'tree nuts',
  'wheat',
  'yeast',
]);

/** Other names of ingredients, by the names that labels print. */
export const NAMES = table(`
isopropyl esters = Isopropyl Myristate | Isopropyl Palmitate | Isopropyl Stearate | Isopropyl Isostearate | Isopropyl Linoleate | Isopropyl Oleate | Isopropyl Lanolate
1,3-butanediol = Butylene Glycol
1,3-propanediol = Propanediol
2-hydroxybenzoic acid, beta hydroxy acid, beta hydroxy acid (bha), beta hydroxy acids, betahydroxy acid, bha (beta hydroxy acid), bha (salicylic acid), salicylic acid (bha) = Salicylic Acid
2-phenoxyethanol = Phenoxyethanol
4-mbc = 4-Methylbenzylidene Camphor
acetic acid hexadecyl ester, hexadecanol acetate = Cetyl Acetate
acetylated wool alcohols, lanolin alcohol acetate = Acetylated Lanolin Alcohol
acetylated wool fat, acetylated wool wax, lanolin acetate = Acetylated Lanolin
adeps lanae, anhydrous lanolin, hydrous lanolin, wool grease, wool wax = Lanolin
agar agar = Agar
ales = Ammonium Laureth Sulfate
all-trans retinoic acid, tretinoin, vitamin a acid = Retinoic Acid
alpha tocopherol, d-alpha tocopherol, dl-alpha tocopherol, mixed tocopherols = Tocopherol
alpha-linolenic acid = Linolenic Acid
als = Ammonium Lauryl Sulfate
aluminum chloride hexahydrate = Aluminum Chloride
amiloxate = Isoamyl P-Methoxycinnamate
amyl cinnamaldehyde = Amyl Cinnamal
artificial fragrance, synthetic fragrance = Fragrance
beef tallow, tallow = Tallow | Adeps Bovis
bemotrizinol, tinosorb s = Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine
bentonite clay = Bentonite
beta-carotene = Beta-Carotene | CI 40800 | CI 75130
bha (butylated hydroxyanisole), butylated hydroxyanisole (bha) = BHA
bisoctrizole, tinosorb m = Methylene Bis-Benzotriazolyl Tetramethylbutylphenol
bmhca, lilial = Butylphenyl Methylpropional
borax, sodium tetraborate = Sodium Borate
bp-3 = Benzophenone-3
c12-15 alcohols benzoate = C12-15 Alkyl Benzoate
c12-15 alkyl octanoate = C12-15 Alkyl Ethylhexanoate
candelilla wax = Euphorbia Cerifera Cera | Candelilla Cera
capb = Cocamidopropyl Betaine
capric/caprylic triglyceride, fractionated coconut oil, mct oil, medium chain triglycerides = Caprylic/Capric Triglyceride
carbomer 940, carbopol = Carbomer
carmine = CI 75470 | Cochineal
carrageenan gum = Carrageenan
carrageenan moss = Chondrus Crispus | Chondrus Crispus Extract | Chondrus Crispus Powder | Carrageenan
castor seed oil = Ricinus Communis Seed Oil
cera flava, white wax, yellow wax = Beeswax
cetanol, n-hexadecanol, n-hexadecyl alcohol = Cetyl Alcohol
cetearyl octanoate = Cetearyl Ethylhexanoate
cetyl esters wax = Cetyl Esters
cetyl octanoate = Cetyl Ethylhexanoate | Cetyl Caprylate
cetyl stearyl alcohol, cetylstearyl alcohol = Cetearyl Alcohol
china clay, kaolin clay = Kaolin
ci 77718, hydrous magnesium silicate, talcum, talcum powder = Talc
cinnamaldehyde, cinnamic aldehyde = Cinnamal
cinnamic alcohol = Cinnamyl Alcohol
cmit, mci = Methylchloroisothiazolinone
cmit/mit, kathon, kathon cg = Methylchloroisothiazolinone | Methylisothiazolinone
coal tar solution, liquor carbonis detergens = Coal Tar
cochineal = Cochineal | CI 75470
cocoa seed butter, theobroma butter, theobroma oil = Theobroma Cacao Seed Butter
cod liver oil = Cod Liver Oil | Gadi Iecur Oil
colophonium, colophony = Rosin
cyclomethicone = Cyclomethicone | Cyclotetrasiloxane | Cyclopentasiloxane | Cyclohexasiloxane
d-panthenol, dexpanthenol, pro-vitamin b5, provitamin b5 = Panthenol
d4 = Cyclotetrasiloxane
d5 = Cyclopentasiloxane
d6 = Cyclohexasiloxane
dbp = Dibutyl Phthalate
dehp = Diethylhexyl Phthalate
dep = Diethyl Phthalate
dioctyl sodium sulfosuccinate, docusate, docusate sodium, sodium dioctyl sulfosuccinate, sodium docusate = Diethylhexyl Sodium Sulfosuccinate
dioxybenzone = Benzophenone-8
disodium monooleamido, disodium monooleamido peg 2 sulfosuccinate = Disodium Oleamido PEG-2 Sulfosuccinate
dmp = Dimethyl Phthalate
dodecoic acid, laurostearic acid = Lauric Acid
ecamsule, mexoryl sx = Terephthalylidene Dicamphor Sulfonic Acid
emu oil = Emu Oil | Dromiceius Oil
ethoxylated lanolin = PEG-5 Lanolin | PEG-10 Lanolin | PEG-20 Lanolin | PEG-24 Lanolin | PEG-27 Lanolin | PEG-30 Lanolin | PEG-35 Lanolin | PEG-40 Lanolin | PEG-50 Lanolin | PEG-55 Lanolin | PEG-60 Lanolin | PEG-70 Lanolin | PEG-75 Lanolin | PEG-85 Lanolin | PEG-100 Lanolin | PEG-150 Lanolin
ethylene glycol distearate = Glycol Distearate
ethylene glycol monostearate = Glycol Stearate
extra virgin coconut oil, virgin coconut oil = Cocos Nucifera Oil
extra virgin olive oil = Olea Europaea Fruit Oil
ferric ammonium ferrocyanide, ferric ferrocyanide, prussian blue = CI 77510
fish liver oil = Fish Liver Oil | Piscum Iecur Oil
fuller's earth = Solum Fullonum
galaxolide = Hexamethylindanopyran
germall 115 = Imidazolidinyl Urea
germall ii = Diazolidinyl Urea
germall plus = Diazolidinyl Urea | Iodopropynyl Butylcarbamate
glycerin monostearate, glyceryl stearate, gms = Glyceryl Stearate | Glyceryl Stearate SE
glyceryl stearate nse = Glyceryl Stearate
glyceryl trioleate = Triolein
glyceryl tristearate = Tristearin
glyceryl-3 diisostearate, triglyceryl diisostearate = Polyglyceryl-3 Diisostearate
goat milk = Goat Milk | Caprae Lac
grain alcohol = Alcohol
granactive retinoid, hpr = Hydroxypinacolone Retinoate
guanine = Guanine | CI 75170
hexanoic acid = Caproic Acid
hexyl cinnamaldehyde = Hexyl Cinnamal
hicc, lyral = Hydroxyisohexyl 3-Cyclohexene Carboxaldehyde
homomenthyl salicylate = Homosalate
honey extract = Honey Extract | Mel Extract
hq = Hydroquinone
hydrolyzed animal protein = Hydrolyzed Collagen
hydroxyacetic acid = Glycolic Acid
ipbc = Iodopropynyl Butylcarbamate
isocetyl octanoate = Isocetyl Ethylhexanoate
isohexadecanol, isopalmityl alcohol = Isocetyl Alcohol
isopropyl linolate = Isopropyl Linoleate
isotretinoin = Cis-Retinoic Acid
kaolin = Kaolin | CI 77004
l-ascorbic acid = Ascorbic Acid
lanolin fatty acids = Lanolin Acid
lanolin wax = Lanolin Wax | Lanolin Cera
light mineral oil, liquid petrolatum, paraffin oil, white mineral oil = Paraffinum Liquidum
liquid lanolin = Lanolin Oil
mdbgn = Methyldibromo Glutaronitrile
meradimate = Menthyl Anthranilate
mercaptoacetic acid = Thioglycolic Acid
mercury = Thimerosal | Mercuric Oxide | Phenyl Mercuric Acetate | Phenyl Mercuric Benzoate | Phenyl Mercuric Borate | Phenyl Mercuric Bromide | Phenyl Mercuric Chloride
methylbenzene, toluol = Toluene
mexoryl xl = Drometrizole Trisiloxane
mi, mit = Methylisothiazolinone
microcrystalline wax = Microcrystalline Wax | Cera Microcristallina
mink oil = Mink Oil | Mustela Oil
monoethanolamine = Ethanolamine
n-butyl stearate = Butyl Stearate
natural red 4 = CI 75470
neopentyl glycol dioctanoate = Neopentyl Glycol Diethylhexanoate
nicotinic acid = Niacin
nonanoic acid = Pelargonic Acid
octyl octanoate = Ethylhexyl Ethylhexanoate
omc = Ethylhexyl Methoxycinnamate
p-aminobenzoic acid, para-aminobenzoic acid = PABA
padimate o = Ethylhexyl Dimethyl PABA
para-phenylenediamine, paraphenylenediamine, ppd = P-Phenylenediamine | P-Phenylenediamine HCL | P-Phenylenediamine Sulfate
parsol 1789 = Butyl Methoxydibenzoylmethane
peg 200 = PEG-4 | PEG-200
peg 200 dilaurate = PEG-4 Dilaurate
peg 300 = PEG-6
peg 400 = PEG-8 | PEG-400
peg 400 monostearate = PEG-8 Stearate
pentaerythrityl tetraoctanoate = Pentaerythrityl Tetraethylhexanoate
petroleum = Petrolatum | Paraffinum Liquidum | Paraffin | Microcrystalline Wax | Cera Microcristallina
pg dicaprylate/caprate, pg dicaprylate/dicaprate, propylene glycol dicaprylate/caprate = Propylene Glycol Dicaprylate/Dicaprate
pg dipelargonate = Propylene Glycol Dipelargonate
pg laurate = Propylene Glycol Laurate
pg monostearate, pg stearate, pgms, propylene glycol stearate = Propylene Glycol Stearate | Propylene Glycol Stearate SE
pitera = Galactomyces Ferment Filtrate
polyoxyl 40 stearate = PEG-40 Stearate
polytetrafluoroethylene, teflon = PTFE
ppg myristyl propionate, ppg-2 myristyl propionate = PPG-2 Myristyl Ether Propionate
precipitated sulfur = Sulfur
propylene glycol dioctanoate = Propylene Glycol Diethylhexanoate | Propylene Glycol Dicaprylate
retinaldehyde = Retinal
retinol acetate = Retinyl Acetate
retinol palmitate = Retinyl Palmitate
rice bran wax = Oryza Sativa Bran Cera | Oryza Sativa Bran Wax
rubbing alcohol = Isopropyl Alcohol
sci = Sodium Cocoyl Isethionate
sea salt = Sea Salt | Maris Sal
sea water = Sea Water | Maris Aqua
silk = Silk | Serica
sles = Sodium Laureth Sulfate
sls = Sodium Lauryl Sulfate
sls/sles, sodium lauryl/laureth sulfate = Sodium Lauryl Sulfate | Sodium Laureth Sulfate
slsa = Sodium Lauryl Sulfoacetate
snail mucin = Snail Secretion Filtrate
sodium alginate = Algin
soft paraffin, vaseline, white soft paraffin, yellow soft paraffin = Petrolatum
solulan 16 = Laneth-16 | Ceteth-16 | Oleth-16 | Steareth-16
soy lecithin, soya lecithin = Lecithin
span 20 = Sorbitan Laurate
span 40 = Sorbitan Palmitate
span 60 = Sorbitan Stearate
span 80 = Sorbitan Oleate
stearic acid tea, triethanolamine stearate = TEA-Stearate
stearyl octanoate = Stearyl Ethylhexanoate | Stearyl Caprylate
sunflower wax = Helianthus Annuus Seed Cera | Helianthus Annuus Seed Wax
tert-butylhydroquinone = TBHQ
tonalide = Acetyl Hexamethyl Tetralin
tridecyl octanoate = Tridecyl Ethylhexanoate
trioctanoin = Triethylhexanoin | Tricaprylin
trolamine salicylate = TEA-Salicylate
turkey red oil = Sulfated Castor Oil
tween 40 = Polysorbate 40
tween 60 = Polysorbate 60
tween 80 = Polysorbate 80
tweens = Polysorbate 20 | Polysorbate 21 | Polysorbate 40 | Polysorbate 60 | Polysorbate 61 | Polysorbate 65 | Polysorbate 80 | Polysorbate 81 | Polysorbate 85
ultramarine violet = CI 77007
undecenoic acid = Undecylenic Acid
undecylic acid = Undecanoic Acid
vegetable oil = Vegetable Oil | Olus Oil
vitamin b3 = Niacinamide | Niacin
vitamin b5 = Panthenol | Pantothenic Acid | Calcium Pantothenate | Sodium Pantothenate
vitamin c palmitate = Ascorbyl Palmitate
vitamin d = Cholecalciferol | Ergocalciferol
vitamin d3 = Cholecalciferol
vitamin e, vitamin e oil = Tocopherol | Tocopheryl Acetate
vitamin e acetate = Tocopheryl Acetate
vitamin f = Linoleic Acid | Linolenic Acid
vitamin k = Phytonadione | Phytonadione Epoxide | Menadione | Menaquinone-7
wool alcohols, wool wax alcohols = Lanolin Alcohol
xylol = Xylene
`);

/** Names that say less on a list than on a label, where they are one ingredient of their own. */
export const ONLY_ON_LISTS = [
  'glyceryl stearate',
  'peg 200',
  'peg 400',
  'propylene glycol stearate',
];

/** Words in the names of further ingredients that a name covers, such as US alcohol grades. */
export const WIDER = {
  aluminium: ['aluminum'],
  'dimethicone copolyol': ['peg dimethicone', 'ppg dimethicone'],
  dea: ['dea', 'diethanolamine'],
  mea: ['mea', 'ethanolamine'],
  pg: ['pg', 'propylene glycol'],
  ppg: ['ppg'],
  ppgs: ['ppg'],
  tea: ['tea', 'triethanolamine'],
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
  eicosanol: 'arachidyl alcohol',
  docosanol: 'behenyl alcohol',
  octadecenol: 'oleyl alcohol',
  glycerol: 'glyceryl',
  aluminium: 'aluminum',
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
const ACID = new RegExp(`^(di|(?:tri|tetra)(?!dec))?(${Object.keys(ACIDS).join('|')})o(ate|ic)$`);
const MONO = /^mono(?=(?:caprate|caprylate|laurate|myristate|palmitate|stearate|isostearate|oleate|linoleate|behenate|ricinoleate)$)/;

/**
 * "Isopropyl tetradecanoate" as "isopropyl myristate"; the words as they are if nothing applies. An
 * "octanoate" can be either of two: older names mostly mean the ethylhexanoate, chemists the caprylate.
 */
export function modern(list) {
  const names = [rename(list)];
  const isEster = /octanoate$/.test(list.at(-1)) && !/^(?:sodium|potassium|calcium|magnesium|zinc)$/.test(list[0]);
  if (isEster) names.push(rename(list.with(-1, list.at(-1).replace('octanoate', 'ethylhexanoate'))));
  return names;
}

function rename(list) {
  const start = /^[1n]$/.test(list[0]) && list.length > 1 ? 1 : 0;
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

// Regulation (EU) 2023/1545 adds these to the fragrance allergens that labels in the EU must name.
const NEWER_ALLERGENS = new RegExp(
  '^(?:acetyl cedrene|amyl salicylate|anethole|benzaldehyde|camphor|beta-caryophyllene|carvone' +
    '|dimethyl phenethyl acetate|hexadecanolactone|hexamethylindanopyran|linalyl acetate|menthol' +
    '|trimethylcyclopentenyl methylisopentenol|salicylaldehyde|santalol|sclareol|terpineol' +
    '|tetramethyl acetyloctahydronaphthalenes|trimethylbenzenepropanol|vanillin|eugenyl acetate' +
    '|geranyl acetate|isoeugenyl acetate|(?:alpha-|beta-)?pinene|terpinolene|alpha-terpinene' +
    '|rose ketones|turpentine|methyl salicylate|3-propylidenephthalide|propylidene phthalide' +
    '|6-methyl coumarin)$' +
    '|^(?=.*\\boil\\b)(?:cinnamomum (?:cassia|zeylanicum)|citrus (?:aurantium|limon|sinensis)' +
    '|cymbopogon|eucalyptus globulus|eugenia caryophyllus|juniperus virginiana|laurus nobilis' +
    '|mentha (?:piperita|spicata|viridis)|pelargonium graveolens|pogostemon cablin' +
    '|santalum album|pinus (?:mugo|pumila)|lemongrass|clove|peppermint|spearmint)\\b(?!.*\\bseed oil\\b)' +
    '|^(?:cananga odorata|cedrus atlantica|jasminum|lavandula|myroxylon|narcissus' +
    '|rosa (?:alba|canina|centifolia|damascena|gallica|moschata|rugosa) flower)\\b.*\\b(?:oil|extract|resin)\\b',
);
const allergens = GROUPS.find(({ id }) => id === 'fragrance-allergens');

/**
 * Kinds of ingredients that people avoid by one word, beside the groups in avoid.js. One of the
 * same id takes the place of the group there.
 */
export const KINDS = [
  new Group({
    ...allergens,
    member: { test: (name) => allergens.member.test(name) || NEWER_ALLERGENS.test(name) },
    // Any plant extract can hold some, and labels outside the EU need not name them.
    broad: true,
  }),
  new Group({
    id: 'essential-oils',
    title: 'Essential oils',
    one: 'an essential oil',
    many: 'essential oils',
    name: /^(?:natural )?essential oils?$/,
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
    name: /^(?:retinoids?|retinols|vitamin a(?: derivatives?)?|retin[- ]?a)$/,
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
  new Group({
    id: 'synthetic-dyes',
    title: 'Synthetic dyes',
    one: 'a synthetic dye',
    many: 'synthetic dyes',
    name: /^(?:(?:artificial|synthetic) (?:dyes?|colou?rs?|colou?rants?|food dyes?)|(?:fd&c|d&c|fd ?& ?c|d ?& ?c) (?:dyes?|colou?rs?)|coal tar dyes?)$/,
    member:
      /^ci ?(?!7[57])\d{5}\b|^(?:(?:ext\. )?f?d&c )?(?:red|yellow|blue|green|orange|violet|brown|black) (?:no\.? ?)?\d+\b/,
    typical: [],
  }),
  new Group({
    id: 'fatty-alcohols',
    title: 'Fatty alcohols',
    one: 'a fatty alcohol',
    many: 'fatty alcohols',
    name: /^fatty alcohols?$/,
    member:
      /^(?:arachidyl|behenyl|cetearyl|cetyl|coconut|decyl|isocetyl|isostearyl|lauryl|lignoceryl|myristyl|oleyl|palm|stearyl|tridecyl) alcohol$|^(?:decyltetradecanol|hexyldecanol|octyldodecanol)$|^c\d+-\d+ alcohols$/,
    typical: ['cetyl alcohol', 'cetearyl alcohol', 'stearyl alcohol'],
  }),
  new Group({
    id: 'fatty-acids',
    title: 'Fatty acids',
    one: 'a fatty acid',
    many: 'fatty acids',
    name: /^(?:free )?fatty acids?$/,
    member:
      /^(?:arachidic|behenic|capric|caprylic|coconut|erucic|isostearic|lauric|linoleic|linolenic|myristic|oleic|palmitic|palmitoleic|ricinoleic|stearic|tallow|undecylenic) acid$/,
    typical: ['lauric acid', 'myristic acid', 'stearic acid'],
    broad: true,
  }),
  new Group({
    id: 'chemical-sunscreens',
    title: 'Chemical sunscreens',
    one: 'a chemical sunscreen filter',
    many: 'chemical sunscreens',
    name: /^(?:chemical|organic|synthetic) (?:sunscreens?|spf|uv filters?|filters?|sunscreen filters?)$/,
    member:
      /^(?:avobenzone|butyl methoxydibenzoylmethane|homosalate|octisalate|ethylhexyl salicylate|octocrylene|oxybenzone|benzophenone-\d+|octinoxate|ethylhexyl methoxycinnamate|menthyl anthranilate|paba|ethylhexyl dimethyl paba|phenylbenzimidazole sulfonic acid|ensulizole|cinoxate|isoamyl p-methoxycinnamate|4-methylbenzylidene camphor|ethylhexyl triazone|diethylhexyl butamido triazone|diethylamino hydroxybenzoyl hexyl benzoate|bis-ethylhexyloxyphenol methoxyphenyl triazine|methylene bis-benzotriazolyl tetramethylbutylphenol|drometrizole trisiloxane|terephthalylidene dicamphor sulfonic acid|polysilicone-15|tea-salicylate)$/,
    typical: ['butyl methoxydibenzoylmethane', 'homosalate', 'octocrylene'],
  }),
  new Group({
    id: 'pegs',
    title: 'PEGs',
    one: 'a PEG or an ethoxylated ingredient',
    many: 'PEGs',
    name: /^(?:pegs?|peg (?:compounds?|derivatives?|ingredients?)|polyethylene glycols?|ethoxylated ingredients?)$/,
    member:
      /\bpeg\b|\bpolyethylene glycol\b|\b(?:[a-z]{2,}(?:eth|oxynol)|poloxamer|polysorbate)[ -]\d|\b(?:alk|capryl|cete?ar|laur|myr|ole|par|tridec)eth\b|\bethoxylated\b/,
    typical: ['polysorbate 20', 'ceteareth-20'],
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

const member = (id) => [...KINDS, ...GROUPS].find((group) => group.id === id).member;
const either = (...tests) => ({ test: (name) => tests.some((each) => each.test(name)) });

/**
 * Ingredients close to one that is avoided: not the same, but people who avoid one often mean the
 * others too, so they are pointed out. `of` holds names in lower case.
 */
export const RELATIVES = [
  // Labels mean butylated hydroxyanisole, an antioxidant. Skincare lists often mean the exfoliant.
  { of: ['bha'], one: 'also called BHA, for beta hydroxy acid', member: /^salicylic acid$/ },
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
  {
    of: ['alcohol', 'alcohol denat.', 'isopropyl alcohol'],
    one: 'also a simple alcohol',
    member: member('drying-alcohols'),
  },
  { of: ['ascorbic acid'], one: 'also a form of vitamin C', member: /ascorb/ },
  { of: ['tocopherol'], one: 'also a form of vitamin E', member: /\btocop|\btocotri/ },
];

/** Salts and other names with the word that nobody who avoids the cleansing sulfates means. */
export const NOT_SULFATES =
  /^(?:(?:aluminum|ammonium|barium|calcium|copper|ferric|ferrous|magnesium|manganese|potassium|sodium|zinc|glucosamine|dextran|(?:hydrolyzed )?sodium chondroitin) )+sulfate(?: hydrate)?$/;

/** A blend that the label need not take apart, so it can contain any of the scent ingredients. */
export const FRAGRANCE = /^(?:fragrances?|parfum|perfume|aroma)$/;
