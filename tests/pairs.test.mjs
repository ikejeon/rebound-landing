/**
 * What people write on avoid lists, and what labels print for it. A miss here is the worst thing
 * the checker can do: it says that something is not there although it is.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GROUPS } from '../public/js/avoid.js';
import { ListChecker } from '../public/js/checklist.js';
import { Names } from '../public/js/engine.js';
import { KINDS, NAMES, PLANTS } from '../public/js/everyday.js';
import { headline, verdictOf } from '../public/js/result-view.js';
import { summarize } from '../public/js/summary.js';

const names = Names.parse(readFileSync(new URL('../public/data/names.txt', import.meta.url), 'utf8'));
const checker = new ListChecker(names);
const verdict = (avoided, entry) =>
  checker.check(`Caprylyl Glycol, ${entry}, Sodium Chloride`, [avoided]).verdict;

const table = (text) =>
  text
    .trim()
    .split('\n')
    .flatMap((line) => {
      const [avoided, entries] = line.split(' = ');
      return entries.split(' | ').map((entry) => [avoided.trim(), entry.trim()]);
    });

const SAME = table(`
Acetylated lanolin = Acetylated Lanolin
Acetylated wool fat = Acetylated Lanolin
AHA = Glycolic Acid | Lactic Acid | Mandelic Acid | Sodium Lactate
Alcohol denat = Alcohol Denat. | SD Alcohol 40-B | Denatured Alcohol
Algae = Nannochloropsis Oculata Extract | Tetraselmis Suecica Extract | Euglena Gracilis Extract | Laminaria Digitata Extract | Chlorella Vulgaris Extract | Spirulina Platensis Extract | Algae Extract
Algae extract = Laminaria Digitata Extract | Fucus Vesiculosus Extract | Ascophyllum Nodosum Extract | Chondrus Crispus (Carrageenan) Extract | Macrocystis Pyrifera (Kelp) Extract
Almond oil = Prunus Amygdalus Dulcis (Sweet Almond) Oil | Prunus Amygdalus Dulcis Oil
Apricot kernel oil = Prunus Armeniaca (Apricot) Kernel Oil
Argan oil = Argania Spinosa Kernel Oil | Argania Spinosa (Argan) Kernel Oil
Avocado oil = Persea Gratissima (Avocado) Oil | Persea Gratissima Oil
Baobab oil = Adansonia Digitata Seed Oil
Beeswax = Beeswax | Cera Alba | Cera Flava
Benzophenone-3 = Oxybenzone
BHA = BHA
BHT = BHT | Butylated Hydroxytoluene
Balsam of Peru = Myroxylon Pereirae Resin | Myroxylon Pereirae Oil
Bergamot oil = Citrus Aurantium Bergamia (Bergamot) Fruit Oil
Bismuth oxychloride = Bismuth Oxychloride | CI 77163
Bladderwrack = Fucus Vesiculosus Extract
Borage oil = Borago Officinalis Seed Oil
Brazil nut oil = Bertholletia Excelsa Seed Oil
Butyl stearate = Butyl Stearate | Butyl Octadecanoate
Carmine = Carmine | CI 75470 | Carmines (CI 75470)
Cashew oil = Anacardium Occidentale Seed Oil
Carrageenan = Carrageenan | Chondrus Crispus Powder | Chondrus Crispus (Carrageenan)
Castor oil = Ricinus Communis (Castor) Seed Oil | Ricinus Communis Seed Oil
Ceteareth-20 = Ceteareth-20 | Ceteareth 20
Cetearyl alcohol = Cetearyl Alcohol | Cetostearyl Alcohol
Cetyl alcohol = Cetyl Alcohol | Hexadecyl Alcohol | 1-Hexadecanol
Cetyl acetate = Cetyl Acetate | Hexadecyl Acetate
Chamomile = Chamomilla Recutita (Matricaria) Flower Extract | Anthemis Nobilis Flower Oil
Chlorella = Chlorella Vulgaris Extract
Cinnamon = Cinnamomum Cassia Leaf Oil | Cinnamomum Zeylanicum Bark Extract
Citrus = Citrus Limon Peel Oil | Citrus Aurantium Dulcis (Orange) Peel Oil
Cochineal = CI 75470
Cocoa butter = Theobroma Cacao (Cocoa) Seed Butter | Theobroma Cacao Seed Butter
Coconut = Cocos Nucifera (Coconut) Fruit Extract | Cocos Nucifera Oil | Hydrogenated Coconut Oil
Coconut butter = Cocos Nucifera (Coconut) Seed Butter
Coconut oil = Cocos Nucifera (Coconut) Oil | Cocos Nucifera Oil | Coconut Oil
Colophony = Rosin
Corn = Zea Mays Starch | Zea Mays (Corn) Oil
Corn oil = Zea Mays (Corn) Oil | Zea Mays Oil | Zea Mays Germ Oil
Cornstarch = Zea Mays (Corn) Starch
Cotton seed oil = Gossypium Herbaceum (Cotton) Seed Oil
Cottonseed oil = Gossypium Herbaceum (Cotton) Seed Oil | Gossypium Hirsutum Seed Oil
D&C Red 27 = D&C Red No. 27 | Red 27 Lake | CI 45410
D&C Red 7 = CI 15850 | Red 7 Lake
CI 45410 = D&C Red No. 27 | D&C Red No. 28
Zea mays oil = Corn Oil
D & C Red # 30 = Red 30 Lake | D&C Red No. 30 | CI 73360
Decyl oleate = Decyl Oleate | Decyl Octadecenoate
Dioctyl succinate = Diethylhexyl Succinate
DMDM hydantoin = DMDM Hydantoin
Docusate sodium = Diethylhexyl Sodium Sulfosuccinate
Drying alcohol = Alcohol Denat. | SD Alcohol 40-B | Isopropyl Alcohol
Dodecanoic acid = Lauric Acid
Egg = Egg Yolk Extract | Hydrolyzed Egg Protein | Albumen | Ovum Powder
Essential oils = Lavandula Angustifolia (Lavender) Oil | Mentha Piperita (Peppermint) Oil | Citrus Limon (Lemon) Peel Oil | Melaleuca Alternifolia (Tea Tree) Leaf Oil | Eucalyptus Globulus Leaf Oil | Rosa Damascena Flower Oil
Ethylhexyl palmitate = Ethylhexyl Palmitate | Octyl Palmitate | 2-Ethylhexyl Palmitate
Evening primrose oil = Oenothera Biennis (Evening Primrose) Oil
Flax seed oil = Linum Usitatissimum (Linseed) Seed Oil
Flaxseed oil = Linum Usitatissimum (Linseed) Seed Oil | Linum Usitatissimum Seed Oil
Formaldehyde = DMDM Hydantoin | Quaternium-15 | Imidazolidinyl Urea | Diazolidinyl Urea | Bronopol | 2-Bromo-2-Nitropropane-1,3-Diol | Sodium Hydroxymethylglycinate | Formaldehyde
Formaldehyde releasers = DMDM Hydantoin | Quaternium-15 | Diazolidinyl Urea
Fragrance = Fragrance | Parfum | Perfume | Parfum (Fragrance) | Fragrance/Parfum | Parfum/Fragrance
Fragrance allergens = Limonene | Linalool | Citronellol | Geraniol | Fragrance | Benzyl Benzoate | Hexyl Cinnamal | Citral
Fragrance mix I = Eugenol | Geraniol | Cinnamal
Gluten = Hydrolyzed Wheat Protein | Triticum Vulgare (Wheat) Germ Oil | Hordeum Vulgare Extract | Secale Cereale (Rye) Seed Extract
Glycerin = Glycerin | Glycerol | Glycerine
Glyceryl monostearate = Glyceryl Stearate | Glyceryl Stearate SE
Glyceryl stearate = Glyceryl Stearate SE | Glyceryl Monostearate
Glyceryl stearate SE = Glyceryl Stearate SE
Grape seed oil = Vitis Vinifera (Grape) Seed Oil
Grapeseed oil = Vitis Vinifera (Grape) Seed Oil
Green tea = Camellia Sinensis Leaf Extract
Hazelnut oil = Corylus Avellana (Hazel) Seed Oil | Corylus Americana (Hazel) Seed Oil
Hemp seed oil = Cannabis Sativa Seed Oil
Hexadecyl alcohol = Cetyl Alcohol
Honey = Honey | Mel
Imidazolidinyl urea = Imidazolidinyl Urea
Irish moss = Chondrus Crispus Extract | Chondrus Crispus (Carrageenan)
Isocetyl alcohol = Isocetyl Alcohol | Isohexadecyl Alcohol
Isocetyl stearate = Isocetyl Stearate | Isohexadecyl Stearate
Isodecyl oleate = Isodecyl Oleate
Isopropyl isostearate = Isopropyl Isostearate
Isopropyl linoleate = Isopropyl Linoleate
Isopropyl myristate = Isopropyl Myristate | Isopropyl Tetradecanoate
Isopropyl palmitate = Isopropyl Palmitate | Isopropyl Hexadecanoate
Isostearyl isostearate = Isostearyl Isostearate | Isooctadecyl Isooctadecanoate
Isostearyl neopentanoate = Isostearyl Neopentanoate
Isothiazolinones = Methylisothiazolinone | Benzisothiazolinone | Methylchloroisothiazolinone
Jojoba oil = Simmondsia Chinensis (Jojoba) Seed Oil
Karite butter = Butyrospermum Parkii Butter
Kathon CG = Methylchloroisothiazolinone | Methylisothiazolinone
Kelp = Laminaria Digitata Extract | Macrocystis Pyrifera Extract | Saccharina Latissima Extract
Kukui nut oil = Aleurites Moluccanus Seed Oil
Laminaria = Laminaria Digitata Extract | Laminaria Saccharina Extract
Lanolin = Lanolin | Wool Wax
Laureth-4 = Laureth-4 | Laureth 4
Lauric acid = Lauric Acid | Dodecanoic Acid
Lavender = Lavandula Angustifolia (Lavender) Oil | Lavandula Angustifolia Flower Extract | Lavandula Hybrida Oil
Lavender oil = Lavandula Angustifolia Oil | Lavandula Hybrida Oil
Lemon oil = Citrus Limon (Lemon) Peel Oil
Macadamia nut oil = Macadamia Ternifolia Seed Oil | Macadamia Integrifolia Seed Oil
Mango butter = Mangifera Indica (Mango) Seed Butter
Marula oil = Sclerocarya Birrea Seed Oil
MCI/MI = Methylisothiazolinone | Methylchloroisothiazolinone
MI = Methylisothiazolinone
Milk = Milk | Lac | Lactis Proteinum (Whey Protein) | Casein | Goat Milk | Hydrolyzed Milk Protein | Sodium Caseinate
Mineral oil = Mineral Oil | Paraffinum Liquidum | Mineral Oil (Paraffinum Liquidum)
Myristic acid = Myristic Acid | Tetradecanoic Acid
Myristyl lactate = Myristyl Lactate | Tetradecyl Lactate
Myristyl myristate = Myristyl Myristate | Tetradecyl Tetradecanoate
Myristyl propionate = Myristyl Propionate | Tetradecyl Propanoate
Niacinamide = Niacinamide | Nicotinamide
Nut oil = Prunus Amygdalus Dulcis Oil | Juglans Regia (Walnut) Seed Oil | Macadamia Ternifolia Seed Oil | Arachis Hypogaea (Peanut) Oil
Nuts = Prunus Amygdalus Dulcis (Sweet Almond) Oil | Corylus Avellana Seed Oil | Pistacia Vera Seed Oil | Anacardium Occidentale Seed Oil
Octinoxate = Ethylhexyl Methoxycinnamate | Octinoxate
Octisalate = Ethylhexyl Salicylate | Octyl Salicylate
Octyl palmitate = Ethylhexyl Palmitate | Octyl Palmitate
Octyl salicylate = Ethylhexyl Salicylate
Octyl stearate = Ethylhexyl Stearate
Oleic acid = Oleic Acid | Octadecenoic Acid
Oleth-3 = Oleth-3
Oleyl alcohol = Oleyl Alcohol
Olive oil = Olea Europaea (Olive) Fruit Oil | Olea Europaea Fruit Oil
Orange oil = Citrus Aurantium Dulcis (Orange) Peel Oil
Oxybenzone = Benzophenone-3
Palm oil = Elaeis Guineensis (Palm) Oil
Palm kernel oil = Elaeis Guineensis (Palm) Kernel Oil
Palmitic acid = Palmitic Acid | Hexadecanoic Acid
Paraben mix = Methylparaben | Propylparaben
Parabens = Methylparaben | Ethylparaben | Butylparaben | Sodium Methylparaben | Isobutylparaben
Peach kernel oil = Prunus Persica (Peach) Kernel Oil
Peanut oil = Arachis Hypogaea (Peanut) Oil
PEG-16 lanolin = PEG-16 Lanolin
Peppermint oil = Mentha Piperita (Peppermint) Oil
Petrolatum = Petrolatum | Petroleum Jelly | Vaseline
PFAS = PTFE | Perfluorodecalin | Perfluorooctyl Triethoxysilane
Phthalates = Diethyl Phthalate | Dibutyl Phthalate
Pistachio oil = Pistacia Vera Seed Oil
Polyglyceryl-3 diisostearate = Polyglyceryl-3 Diisostearate
Potassium chloride = Potassium Chloride
PPD = p-Phenylenediamine
PPG-2 myristyl propionate = PPG-2 Myristyl Ether Propionate
Propylene glycol = Propylene Glycol | 1,2-Propanediol
Propylene glycol monostearate = Propylene Glycol Stearate | Propylene Glycol Stearate SE
Pumpkin seed oil = Cucurbita Pepo (Pumpkin) Seed Oil
Red 40 = CI 16035 | FD&C Red No. 40 | Red 40 Lake
Red algae = Chondrus Crispus Extract | Porphyra Umbilicalis Extract | Gigartina Stellata Extract
Retinoids = Retinol | Retinal | Retinyl Palmitate | Hydroxypinacolone Retinoate | Tretinoin
Rice bran oil = Oryza Sativa (Rice) Bran Oil
Rose hip oil = Rosa Canina Fruit Oil | Rosa Rubiginosa Seed Oil
Rosehip oil = Rosa Canina Fruit Oil | Rosa Canina Seed Oil
Rosemary = Rosmarinus Officinalis (Rosemary) Leaf Extract
Safflower oil = Carthamus Tinctorius (Safflower) Seed Oil
Salicylates = Salicylic Acid | Ethylhexyl Salicylate | Salix Alba (Willow) Bark Extract
Sandalwood oil = Santalum Album (Sandalwood) Oil
Sandalwood seed oil = Santalum Album Seed Oil
Sea buckthorn oil = Hippophae Rhamnoides Oil
Seaweed = Fucus Vesiculosus Extract | Ulva Lactuca Extract | Ecklonia Cava Extract | Undaria Pinnatifida Extract
Sesame oil = Sesamum Indicum (Sesame) Seed Oil
Shark liver oil = Shark Liver Oil
Shea butter = Butyrospermum Parkii (Shea) Butter | Butyrospermum Parkii Butter | Vitellaria Paradoxa Butter
Silicones = Dimethicone | Cyclopentasiloxane | Amodimethicone | Phenyl Trimethicone | Dimethiconol | Cyclomethicone
SLES = Sodium Laureth Sulfate | SLES
SLS = Sodium Lauryl Sulfate | SLS
Sodium chloride = Maris Sal
Sodium laureth sulfate = Sodium Laureth Sulfate | Sodium Laureth Sulphate
Sodium lauryl sulfate = Sodium Lauryl Sulfate | SLS | Sodium Lauryl Sulphate
Sorbitan monooleate = Sorbitan Oleate
Sorbitan oleate = Sorbitan Oleate | Sorbitan Monooleate
Soy = Glycine Soja (Soybean) Oil | Hydrolyzed Soy Protein | Soybean Glycerides
Soybean oil = Glycine Soja (Soybean) Oil | Glycine Max Oil | Soybean Oil
Spirulina = Spirulina Platensis Extract | Arthrospira Platensis Extract
Steareth-10 = Steareth-10
Stearic acid = Stearic Acid | Octadecanoic Acid
Stearyl alcohol = Stearyl Alcohol | Octadecyl Alcohol
Stearyl heptanoate = Stearyl Heptanoate | Octadecyl Heptanoate
Sulfated castor oil = Sulfated Castor Oil | Turkey Red Oil
Sulfated jojoba oil = Sulfated Jojoba Oil
Sulfates = Sodium Lauryl Sulfate | Sodium Laureth Sulfate | Ammonium Laureth Sulfate | Sodium Coco-Sulfate | SLS
Sunflower oil = Helianthus Annuus (Sunflower) Seed Oil
Sweet almond oil = Prunus Amygdalus Dulcis (Sweet Almond) Oil
Talc = Talc | Talcum | CI 77718
Tea tree oil = Melaleuca Alternifolia (Tea Tree) Leaf Oil
Titanium dioxide = Titanium Dioxide | CI 77891
Tocopherol = Tocopherol | Vitamin E
Tree nuts = Juglans Regia (Walnut) Seed Oil | Carya Illinoinensis (Pecan) Seed Oil
Triclosan = Triclosan
Triethanolamine = Triethanolamine | Trolamine
Vitamin A = Retinol | Retinyl Palmitate | Retinyl Acetate
Vitamin C = Ascorbic Acid
Vitamin E = Tocopherol | Tocopheryl Acetate | Vitamin E
Walnut oil = Juglans Regia (Walnut) Seed Oil
Wheat = Triticum Vulgare (Wheat) Germ Extract | Hydrolyzed Wheat Protein | Wheat Amino Acids
Wheat germ oil = Triticum Vulgare (Wheat) Germ Oil
Witch hazel = Hamamelis Virginiana (Witch Hazel) Water
Wool alcohols = Lanolin Alcohol
Xylene = Xylene
Yeast = Yeast Extract | Saccharomyces Cerevisiae Extract | Faex Extract
Zinc oxide = Zinc Oxide | CI 77947
Aloe vera = Aloe Barbadensis Extract | Aloe Barbadensis Leaf Juice
Apple = Pyrus Malus (Apple) Fruit Extract | Malus Domestica Fruit Cell Culture Extract
Balsam of Peru = Myroxylon Pereirae Resin | Myroxylon Pereirae Resin Extract
Blue-green algae = Aphanizomenon Flosaquae Extract | Nostoc Commune Extract
Cacao = Sodium Cocoa Butterate
Canola oil = Brassica Napus Seed Oil | Canola Oil
Carrot = Daucus Carota Sativa Root Extract
Carrot seed oil = Daucus Carota Sativa Seed Oil
Cedarwood oil = Cedrus Atlantica Wood Oil | Juniperus Virginiana Oil
Chamomile = Matricaria Recutita Flower Oil | Chamomilla Vulgaris Extract | Anthemis Nobilis Flower Oil
Coconut derivatives = Cocos Nucifera Oil
Coffee bean = Coffea Arabica Seed Extract
Cotton seed oil = Hydrogenated Cottonseed Oil
Cow milk = Lac
Egg white = Albumen
Eucalyptus oil = Eucalyptus Globulus Leaf Oil | Eucalyptus Citriodora Oil
Flaxseed = Hydrolyzed Linseed Extract
Frankincense = Olibanum
Grapeseed = Palmitoyl Grape Seed Extract
Groundnut oil = Arachis Hypogaea (Peanut) Oil
Karite = Shea Butter Glycerides
Maize = Hydrolyzed Corn Protein
Milk = Lactose | Lactoferrin | Hydrolyzed Lactalbumin
Neroli oil = Citrus Aurantium Flower Oil
Nut oils = Prunus Amygdalus Dulcis Oil
Oatmeal = Avena Sativa (Oat) Kernel Flour
Oats = Colloidal Oatmeal | Avena Sativa Kernel Extract | Avena Strigosa Seed Extract
Peru balsam = Myroxylon Pereirae Oil
Rapeseed oil = Canola Oil
Rose = Rosa Damascena Extract | Rosa Centifolia Bud Extract | Rosa Damascena Flower Water
Rose flower oil = Rosa Damascena Flower Oil
Rose hips = Rosa Canina Fruit Oil | Rosa Eglantaria Seed Oil
Seaweed = Algae Extract | Chondracanthus Tenellus Extract | Cladosiphon Okamuranus Extract
Soy lecithin = Lecithin
Soy products = Glycine Soja Oil
Strawberries = Fragaria Vesca Fruit Extract
Sweet orange oil = Citrus Aurantium Dulcis (Orange) Peel Oil
Tree nuts = Hydrogenated Pistachio Seed Oil | Pinus Koraiensis Seed Oil | Hydrolyzed Brazil Nut Protein
Walnut = Juglans Nigra Shell Extract
Willow bark extract = Salix Alba (Willow) Bark Extract
Aluminium chloride = Aluminum Chloride
Broccoli = Brassica Oleracea Italica Seed Oil
Cetyl octanoate = Cetyl Ethylhexanoate | Cetyl Caprylate
Chemical sunscreens = Homosalate | Octocrylene | Butyl Methoxydibenzoylmethane
Cinnamaldehyde = Cinnamal
CMIT/MIT = Methylchloroisothiazolinone | Methylisothiazolinone
Cyclomethicone = Cyclopentasiloxane
Cyclopentasiloxane = Cyclomethicone
Dimethicone copolyol = PEG-12 Dimethicone
Fatty acids = Lauric Acid | Stearic Acid
Fatty alcohols = Cetearyl Alcohol | C12-15 Alcohols
Hydrolyzed animal protein = Hydrolyzed Collagen
Kaolin = CI 77004
Lyral = Hydroxyisohexyl 3-Cyclohexene Carboxaldehyde
Microcrystalline wax = Cera Microcristallina
Mink oil = Mustela Oil
n-Butyl stearate = Butyl Stearate
PEG = PEG-8 | PEG-100 Stearate
PEG derivatives = PEG-40 Hydrogenated Castor Oil | Ceteareth-20 | Polysorbate 60 | Sodium Laureth Sulfate
PEGs = PEG-8 | PEG-100 Stearate | Steareth-21
PEG 400 = PEG-8
Pentaerythrityl tetraoctanoate = Pentaerythrityl Tetraethylhexanoate
Petroleum = Petrolatum | Paraffinum Liquidum
Petroleum-based ingredients = Petrolatum
Phthalates (DBP, DEP, DEHP) = Diethyl Phthalate | Diethylhexyl Phthalate
PPGs = PPG-15 Stearyl Ether
Propylene glycol dioctanoate = Propylene Glycol Diethylhexanoate
Retin A = Retinyl Palmitate
Salicylic acid (BHA) = Salicylic Acid
SLS (sodium lauryl sulfate) = Sodium Lauryl Sulfate
SLS/SLES = Sodium Lauryl Sulfate | Sodium Laureth Sulfate
Sodium alginate = Algin
Solulan 16 = Laneth-16 | Ceteth-16
Tocopherol = Vitamin E (Tocopherol)
Tretinoin = Retinoic Acid
Retinol = Vitamin A (Retinol)
Tweens = Polysorbate 80
Vitamin B3 = Niacin
Vitamin B5 = Calcium Pantothenate
Vitamin E (tocopherol) = Tocopherol
Wheat/gluten = Hydrolyzed Wheat Protein | Triticum Vulgare (Wheat) Germ Oil
Soy / soybean = Hydrolyzed Soy Protein | Glycine Soja Oil
Peanut/nuts = Prunus Amygdalus Dulcis Oil
Soy/nuts = Prunus Amygdalus Dulcis Oil
soy/milk = Hydrolyzed Milk Protein | Soymilk
Unrefined shea butter = Butyrospermum Parkii Butter
Cold-pressed olive oil = Olea Europaea Fruit Oil
Coconut oil & coconut derivatives = Cocos Nucifera Oil
Coco oil = Cocos Nucifera Oil
Red dye 40 = Red 40
Red 27 and 40 = Red 27 | Red 40
Artificial dyes = CI 42090 | Red 40 | Yellow 5 Lake
Any seaweed = Fucus Vesiculosus Extract
Seaweed/kelp = Fucus Vesiculosus Extract
Oat/oatmeal = Colloidal Oatmeal
Denatured alcohol / SD alcohol = Alcohol Denat.
Alpha/beta hydroxy acids = Glycolic Acid | Salicylic Acid
Fragrance of any kind = Parfum
Algae (all types) = Laminaria Digitata Extract
Algae extract (laminaria) = Laminaria Digitata Extract
Gluten (wheat) = Hydrolyzed Wheat Protein
Milk (lactose) = Casein
Soybean oil (glycine soja) = Glycine Max Oil
Wheat germ oil (triticum vulgare) = Triticum Aestivum Germ Oil
Lavender oil (lavandula angustifolia) = Lavandula Hybrida Oil
Carrageenan (irish moss) = Chondrus Crispus Extract
TEA = Triethanolamine | Trolamine | TEA-Lauryl Sulfate
DEA = Diethanolamine
MEA = Ethanolamine
PG = Propylene Glycol
Isopropyl esters = Isopropyl Myristate
Algae = Carrageenan | Algin | Agar
Seaweed = Carrageenan | Algin | Sodium Alginate
Kiwi = Actinidia Chinensis Fruit Extract
Pear = Pyrus Communis Fruit Extract
Melon = Cucumis Melo Fruit Extract
Mushroom = Ganoderma Lucidum Extract
Acerola = Malpighia Glabra Fruit Extract
Chestnut = Castanea Sativa Seed Extract
Lentil = Lens Esculenta Fruit Extract
Bean = Phaseolus Vulgaris Seed Extract
Pepper = Piper Nigrum Fruit Extract | Capsicum Annuum Extract
Buckwheat = Fagopyrum Esculentum Seed Extract
Cassava = Tapioca Starch
Chickpea = Cicer Arietinum Seed Extract
Fenugreek = Trigonella Foenum-Graecum Seed Extract
Lupin = Lupinus Albus Seed Extract
Rooibos = Aspalathus Linearis Extract
Murumuru butter = Astrocaryum Murumuru Seed Butter
Tea seed oil = Camellia Oleifera Seed Oil | Camellia Sinensis Seed Oil
Coconut milk = Cocos Nucifera Fruit Extract
Shellfish = Chitosan
Isopropyl myristate & palmitate = Isopropyl Palmitate | Isopropyl Myristate
Coconut/palm oil = Cocos Nucifera Oil | Elaeis Guineensis Oil
Fragrance allergens = Linalyl Acetate | Menthol | Vanillin | Rose Ketones | Lavandula Angustifolia Oil | Mentha Piperita Oil | Myroxylon Pereirae Oil
Formaldehyde = Dimethyl Oxazolidine | 7-Ethylbicyclooxazolidine
AHA/BHA = Glycolic Acid | Salicylic Acid
`);

// Not the same ingredient, but one that people who avoid the first will want to see.
const CLOSE = table(`
Alcohol denat. = Alcohol | Ethanol | Isopropyl Alcohol
Fragrance = Menthol | Lavandula Angustifolia Oil
BHA = Salicylic Acid
Alcohol = Alcohol Denat.
Cocamidopropyl betaine = Cocamidopropyl Betain
Coconut oil = Hydrogenated Coconut Oil
Fragrance = Limonene | Linalool | Citral | Lavandula Angustifolia Oil | Citrus Aurantium Dulcis (Orange) Peel Oil | Natural Fragrance Blend
Isopropyl myristate = Isopropyl Myristat
Lanolin = Lanolin Alcohol | PEG-75 Lanolin | Acetylated Lanolin
Limonene = Fragrance | Parfum
Linalool = Fragrance | Parfum (Fragrance)
Methylisothiazolinone = Benzisothiazolinone | Methylchloroisothiazolinone
Octyl palmitate = Ethylhexyl Palmitat
Perfume = Linalool
Retinol = Retinyl Palmitate | Retinal | Hydroxypinacolone Retinoate
Sulfates = Ammonium Palm Kernel Sulfate | Dimethicone PEG-7 Sulfate
Salicylic acid = Sodium Salicylate | Salix Alba (Willow) Bark Extract | Betaine Salicylate
Vitamin C = Sodium Ascorbyl Phosphate | Ascorbyl Glucoside
Vitamin E = Tocopheryl Linoleate
`);

const DIFFERENT = table(`
Artificial dyes = CI 77891 | CI 75470
Bean = Coffea Arabica Seed Extract
Caprylic/capric = Caprylic Acid
Chestnut = Aesculus Hippocastanum Extract
CI 77491 (iron oxides) = CI 77492
DMDM Hydantoin (formaldehyde releaser) = Quaternium-15
Pepper = Mentha Piperita Oil
Red 27 and 40 = Red 30
Glyceryl stearate SE = Glyceryl Stearate
PEG-4 = PEG-200
Propylene glycol stearate SE = Propylene Glycol Stearate
Salicylic acid = BHA
Salicylic acid (BHA) = BHA
SLS/SLES = Sodium Lauroyl Sarcosinate
PEGs = Pantethine | Methicone
Retin A = Arginine
Babassu oil = Orbignya Cohune Seed Oil
Rose = Hibiscus Rosa-Sinensis Flower Extract
Sandalwood = Santalum Acuminatum Fruit Extract
Lemon balm = Citrus Limon Peel Oil
Milk thistle = Lac
Sulfates = Zinc Sulfate | Magnesium Sulfate | Sodium Sulfate | Behentrimonium Methosulfate
Alcohol denat = Cetyl Alcohol | Cetearyl Alcohol
Beeswax = Candelilla Cera
Cetyl alcohol = Cetearyl Alcohol
Coconut oil = Mineral Oil | Cocamidopropyl Betaine
Corn oil = Zea Mays (Corn) Starch
D&C Red 27 = D&C Red No. 28 | Red 7
Ethylhexyl palmitate = Ethylhexylglycerin | Cetyl Palmitate
Formaldehyde releasers = Phenoxyethanol | Quaternium-80
Fragrance = Glycerin | Phenoxyethanol
Glycerin = Glyceryl Stearate
Isopropyl myristate = Isopropyl Palmitate
Laureth-4 = Laureth-7
Laminaria = Chlorella Vulgaris Extract
Orange = D&C Orange No. 5
Oleic acid = Linoleic Acid
Parabens = Phenoxyethanol
PEG-8 = PEG-80
Propylene glycol = Butylene Glycol | Propanediol
Red algae = Laminaria Digitata Extract
Rose = Rosmarinus Officinalis Leaf Extract
Sage = Salvia Hispanica Seed Oil
Shea butter = Theobroma Cacao Seed Butter
Silicones = Silica
SLS = Sodium Laureth Sulfate
Sodium lauryl sulfate = Sodium Lauroyl Sarcosinate
Stearic acid = Stearyl Alcohol
Tea tree oil = Camellia Sinensis Leaf Extract
`);

const wrong = (pairs, ...right) =>
  pairs
    .map(([avoided, entry]) => [avoided, entry, verdict(avoided, entry)])
    .filter(([, , found]) => !right.includes(found))
    .map((row) => row.join(' / '));

test('what is on the list is found under every name that labels print', () => {
  assert.ok(SAME.length > 330, `${SAME.length} pairs`);
  assert.deepEqual(wrong(SAME, 'avoid'), []);
});

test('close relatives, blends and misspellings are pointed out', () => {
  assert.deepEqual(wrong(CLOSE, 'check'), []);
});

test('different ingredients are not flagged', () => {
  assert.deepEqual(wrong(DIFFERENT, 'clear'), []);
});

test('a word that names cannot rule out is never called clear', () => {
  for (const word of ['Gluten', 'Nuts', 'Milk', 'Egg', 'Soy', 'Coconut', 'Nickel', 'Essential oils', 'PFAS'])
    assert.equal(verdict(word, 'Glycerin'), 'partial', word);
  for (const word of ['Lanolin derivatives', 'Plant oils', 'Vegetable oils', 'Fermented ingredients', 'D&C reds'])
    assert.equal(verdict(word, 'Glycerin'), 'partial', word);
  for (const word of ['Preservatives', 'Hormone disruptors', 'Chemicals'])
    assert.equal(verdict(word, 'Glycerin'), 'partial', word);
});

test('an entry printed exactly as on the list is always found', () => {
  const written = [
    ...Object.keys(NAMES),
    ...SAME.map(([avoided]) => avoided),
    ...names.ingredients.filter((_, i) => i % 23 === 0).flatMap((i) => [i.name, ...i.aliases]),
  ].filter((name) => !/[,;•]|\s[-–]\s/.test(name) && !/\s\+\s/.test(name));
  assert.ok(written.length > 1500);
  assert.deepEqual(
    written.filter((name) => verdict(name, name) !== 'avoid'),
    [],
  );
});

test('the list builder says what each group finds', () => {
  const builder = readFileSync(new URL('../public/js/studio-builder.js', import.meta.url), 'utf8');
  const texts = builder.slice(builder.indexOf('const GROUP_FINDS'));
  for (const { id } of [...GROUPS, ...KINDS]) assert.match(texts, new RegExp(`^  '?${id}'?: '`, 'm'));
});

test('foods joined on one line are both found', () => {
  const foods = ['Wheat', 'Soy', 'Nuts', 'Milk', 'Oat', 'Seaweed', 'Coconut', 'Corn', 'Honey', 'Lavender', 'Kiwi', 'Parabens', 'Lanolin'];
  const missed = [];
  for (const a of foods)
    for (const b of foods.filter((other) => other !== a))
      for (const line of [`${a}/${b}`, `${a} & ${b.toLowerCase()}`, `${a} and ${b}`])
        for (const each of [a, b]) {
          const [example] = checker.describe(each).names;
          if (example && verdict(line, example) !== 'avoid') missed.push(`${line}: ${example}`);
        }
  assert.deepEqual(missed, []);
});

test('clients are told about names that could not be compared', () => {
  for (const list of [['Mystery blend no labels use'], ['Shea butter/mystery blend']]) {
    const found = summarize(checker.check('Water, Glycerin', list));
    assert.equal(found.unknown.length, 1);
    assert.equal(verdictOf(found), 'partial');
    assert.match(headline(found, false), /1 name on the list couldn’t be compared/);
  }
});

test('every name given as an example is found', () => {
  const plurals = ['PEGs', 'PPGs', 'Nut oils', 'Soy products', 'Strawberries', 'D&C reds', 'Lanolin derivatives'];
  const avoided = [...Object.keys(NAMES), ...Object.keys(PLANTS), ...SAME.map(([name]) => name), ...plurals];
  const missed = avoided.flatMap((name) => {
    const { kind, names: examples } = checker.describe(name);
    if (kind === 'both' || kind === 'either') return [];
    return examples.filter((each) => verdict(name, each) !== 'avoid').map((each) => `${name} / ${each}`);
  });
  assert.deepEqual(missed, []);
});

test('the names behind an everyday one are found, whichever of the two the label prints', () => {
  const missed = Object.entries(NAMES).flatMap(([name, labels]) =>
    labels.filter((label) => verdict(name, label) !== 'avoid').map((label) => `${name} / ${label}`),
  );
  assert.deepEqual(missed, []);
});
