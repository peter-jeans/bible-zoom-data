// World › Nature and World › Objects & daily life (spec v0.9 §8.8): words for animals, plants,
// weather, landforms and the sky; and for food, clothing, buildings, tools and weapons, money and
// measures, and vessels, found in the KJV text by a fixed word list. One tag per verse per category,
// listing the words found. Found by a rule (mentions include figurative uses).
// Owner 2026-12-03 (step 1): a word also counts when its Strong's number falls in the category by meaning
// (MACULA semantic domains: SDBH for Hebrew, Louw–Nida for Greek; seed/bible/world/strong-domains.json, made by
// scripts/fetch-macula.mjs). The word lists stay for words without a Strong's number and for exact spellings.
// A third table, Materials & technology, covers metals, stone, textiles, crafts, workshops, writing and music.
import { readFileSync, existsSync } from 'node:fs';
const DOMAIN_FILE = 'seed/bible/world/strong-domains.json';
export const DOMAINS = existsSync(DOMAIN_FILE) ? JSON.parse(readFileSync(DOMAIN_FILE, 'utf8')).domains : {};
// Trade words share Strong's numbers with verbs ("wash", "tried", "formed"), so a trade needs its trade name.
const CRAFT_WORD = /^(potters?|smiths?|weavers?|carpenters?|masons?|fullers?|tanners?|apothecar(y|ies)|engravers?|founders?|goldsmiths?|silversmiths?|coppersmiths?|tentmakers?|refiners?|hewers?|perfumers?|confectionar(y|ies)|workman|workmen|craftsm[ae]n|artificers?)$/;

const L = s => s.split(/\s*,\s*/);
export const NATURE = {
  animal: ['Animals', L('lion, lions, lamb, lambs, sheep, ram, rams, ewe, goat, goats, kid, kids, ox, oxen, bullock, bullocks, bull, bulls, heifer, calf, calves, cattle, cow, kine, ass, asses, colt, mule, mules, camel, camels, horse, horses, dog, dogs, swine, bear, bears, wolf, wolves, fox, foxes, leopard, deer, hart, hind, roe, roebuck, unicorn, behemoth, leviathan, dove, doves, turtledove, raven, ravens, eagle, eagles, sparrow, sparrows, owl, owls, ostrich, stork, quail, cock, hen, serpent, serpents, viper, vipers, adder, asp, scorpion, scorpions, locust, locusts, grasshopper, grasshoppers, ant, bee, bees, hornet, hornets, moth, worm, worms, frog, frogs, lice, flies, fly, fish, fishes, whale, whales, dragon, dragons, beast, beasts, fowl, fowls, flock, flocks, herd, herds, birds')],
  plant: ['Plants', L('vine, vines, vineyard, vineyards, grape, grapes, fig, figs, olive, olives, cedar, cedars, oak, oaks, palm, palms, willow, willows, sycamore, myrtle, almond, almonds, pomegranate, pomegranates, wheat, barley, corn, tares, chaff, straw, stubble, grass, herb, herbs, flower, flowers, lily, lilies, rose, thorn, thorns, thistle, thistles, briers, reed, reeds, hyssop, mustard, seed, seeds, tree, trees, branch, branches, root, roots, leaf, leaves, fruit, fruits, forest, garden, gardens')],
  weather: ['Weather', L('rain, rains, snow, hail, frost, dew, cloud, clouds, wind, winds, whirlwind, storm, tempest, thunder, thunderings, lightning, lightnings, drought, flood, floods')],
  landform: ['Land and water', L('mountain, mountains, hill, hills, valley, valleys, river, rivers, brook, brooks, stream, streams, sea, seas, lake, spring, springs, fountain, fountains, well, wells, wilderness, desert, plain, plains, rock, rocks, cave, caves, dust, sand, island, isles')],
  sky: ['Sky', L('sun, moon, star, stars, heaven, heavens, firmament')],
};
export const OBJECTS = {
  food: ['Food and drink', L('bread, loaf, loaves, wine, oil, honey, milk, butter, cheese, meat, flesh, salt, leaven, unleavened, cake, cakes, manna, pottage, vinegar, water, feast, supper')],
  clothing: ['Clothing', L('garment, garments, robe, robes, coat, coats, cloak, mantle, sackcloth, girdle, sandals, shoes, shoe, raiment, apparel, veil, turban, mitre, ephod, crown, crowns, ring, rings, bracelet, bracelets')],
  building: ['Buildings', L('house, houses, tent, tents, tabernacle, temple, altar, altars, tower, towers, wall, walls, gate, gates, door, doors, city, cities, palace, palaces, barn, barns, sepulchre, tomb, prison, synagogue, roof, pillar, pillars')],
  tool: ['Tools and weapons', L('sword, swords, spear, spears, bow, bows, arrow, arrows, shield, shields, sling, axe, axes, plough, ploughshares, sickle, hammer, nail, nails, hook, rod, staff, staves, yoke, chariot, chariots, ship, ships, ark, cart, lamp, lamps, candlestick')],
  money: ['Money and measures', L('shekel, shekels, talent, talents, penny, pence, mite, mites, cubit, cubits, ephah, homer, hin, omer, bath, measure, measures, span, furlong, furlongs')],
  vessel: ['Vessels', L('cup, cups, bowl, bowls, basin, pot, pots, pitcher, pitchers, jar, bottle, bottles, cruse, vessel, vessels, basket, baskets, laver, censer')],
};

export const MATERIALS = {
  metal: ['Metals', L('gold, golden, silver, brass, brasen, iron, copper, tin, bronze, steel, dross, ore')],
  stone: ['Stone and gems', L('stone, stones, marble, onyx, sapphire, sapphires, emerald, emeralds, jasper, beryl, topaz, agate, amethyst, carbuncle, chalcedony, chrysolite, chrysoprasus, sardius, sardonyx, jacinth, ligure, crystal, pearl, pearls, flint, brimstone, rubies, coral, ivory')],
  textile: ['Textiles and dyes', L('linen, wool, woollen, flax, purple, scarlet, crimson, silk, yarn, thread, woof, warp, embroidery, broidered')],
  earth: ['Clay, earth and pitch', L('clay, mortar, morter, brick, bricks, pitch, slime, lime, plaister, potsherd, potsherds')],
  cord: ['Cords, ropes and nets', L('cord, cords, rope, ropes, net, nets, snare, snares, chain, chains, fetters')],
  spice: ['Spices and incense', L('myrrh, frankincense, incense, spices, spice, cinnamon, cassia, calamus, spikenard, aloes, balm, stacte, galbanum, onycha, ointment, perfume')],
  glass: ['Glass', L('glass')],
  craft: ['Crafts and trades', L('potter, potters, smith, smiths, weaver, weavers, carpenter, carpenters, mason, masons, fuller, fullers, tanner, apothecary, apothecaries, engraver, founder, goldsmith, goldsmiths, silversmith, coppersmith, tentmakers, refiner, artificer, artificers, craftsman, craftsmen')],
  workshop: ['Furnaces, presses and mills', L('furnace, furnaces, kiln, oven, ovens, winepress, winepresses, winefat, millstone, millstones, mill, threshingfloor, crucible')],
  writing: ['Writing', L('book, books, scroll, roll, ink, inkhorn, pen, tablet, tablets, seal, seals, epistle')],
  instrument: ['Musical instruments', L('harp, harps, trumpet, trumpets, cornet, cornets, psaltery, psalteries, timbrel, timbrels, tabret, tabrets, cymbal, cymbals, pipe, pipes, flute, organ, sackbut, dulcimer')],
};

// v0.33: words that are usually something else in the KJV are kept only where the underlying Hebrew or
// Greek word (its Strong's number) is the real thing: "rose of Sharon" but not "rose up".
const ONLY = Object.fromEntries(Object.entries({
  rose: 'H2261', bear: 'H1677 H1678 G715', bears: 'H1677', fly: 'H2070', flies: 'H2070 H6157',
  well: 'H875 H953 H4599 H4726 H5869 G4077 G5421', wells: 'H875 H953 H4599 H5869 G4077',
  bow: 'H7198 G5115', bows: 'H7198', spring: 'H4161 H4726 H5869 H1530',
}).map(([w, s]) => [w, new Set(s.split(' '))]));
// Words dropped where the underlying word is plainly another thing (month, palm of the hand, greeting…).
const NOT = Object.fromEntries(Object.entries({
  plain: 'H8535', moon: 'H2320', palm: 'H3709', palms: 'H3709 G4475', hail: 'G5463 G5464', fish: 'H1770', nails: 'H2953 H6856', leaves: 'H1817',
}).map(([w, s]) => [w, new Set(s.split(' '))]));
// "ayin" (H5869) is both "eye" and "spring": "pleased Absalom well" carries it too, so a well needs an article.
const ARTICLE = new Set(['a', 'the', 'this', 'that', 'dragon']);
function keep(word, token, before) {
  if (word === 'flies' && before === 'of') return true; // "swarms of flies": the number sits on "swarms"
  if (/^bows?$/.test(word) && !token.strong && ['his', 'their'].includes(before)) return true; // "bendeth his bow"
  if (ONLY[word]) return ONLY[word].has(token.strong) && (token.strong !== 'H5869' || word === 'wells' || ARTICLE.has(before));
  return !NOT[word]?.has(token.strong);
}
const bare = t => String(t || '').toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '').replace(/[’']s$/, '');

// A KJV word is tagged by meaning only where it usually carries that meaning. The KJV links several English
// words to one Hebrew or Greek noun ("the high places", "a lion"), so without this "high", "a" and "the" would be
// tagged. learnMeaningWords counts, across the whole KJV, how often each English word stands on a word with a
// World category; a word qualifies if at least a fifth of its uses do.
const meaningUses = new Map(), allUses = new Map();
let MEANING_OK = null;
export function countMeaningWord(w) {
  for (const piece of String(w.text).split(/[-\s—–]+/)) {
    const t = bare(piece); if (!t) continue;
    allUses.set(t, (allUses.get(t) || 0) + 1);
    if (DOMAINS[w.strong]) meaningUses.set(t, (meaningUses.get(t) || 0) + 1);
  }
}
export function learnMeaningWords() {
  // Checked by hand (2026-12-03): words that pass the count but are not the thing itself.
  const not = new Set('espy poor wild home copy red itch lap high'.split(' '));
  MEANING_OK = new Set([...meaningUses].filter(([t, n]) => t.length > 2 && !not.has(t) && n / allUses.get(t) >= 0.2).map(([t]) => t));
  return MEANING_OK.size;
}
function scan(verses, table, layerSource) {
  const sets = Object.fromEntries(Object.entries(table).map(([cat, [, words]]) => [cat, new Set(words)]));
  const out = [];
  for (const v of verses) {
    const tokens = v.words.flatMap((w, i) => w.text.split(/[-\s—–]+/).map(t => ({ w, t: bare(t), before: bare(v.words[i - 1]?.text) }))).filter(x => x.t);
    for (const [cat, set] of Object.entries(sets)) {
      // "luach" is a writing tablet but also a ship's board or a metal plate: only "tables"/"tablets" count as writing.
      const byMeaning = x => DOMAINS[x.w.strong] === cat && (!MEANING_OK || MEANING_OK.has(x.t)) && (cat !== 'craft' || CRAFT_WORD.test(x.t)) && !(cat === 'writing' && /^(boards?|plates?)$/.test(x.t));
      const found = [...new Set(tokens.filter(x => (set.has(x.t) && keep(x.t, x.w, x.before)) || byMeaning(x)).map(x => x.t))];
      if (!found.length) continue;
      out.push({
        category: cat, label: `${table[cat][0]}: ${found.slice(0, 5).join(', ')}${found.length > 5 ? '…' : ''}`, start: v.number, end: v.number,
        status: 'SINGLE_PROPOSAL', method: 'rule', rule: 'word-list+meaning', source: layerSource, witnesses: 1, words: found,
        detail: `Found by a rule: the KJV text of this verse mentions ${found.join(', ')}. Mentions include figurative uses. Categories by meaning come from the MACULA Hebrew and Greek datasets (semantic domains from SDBH and Louw–Nida).`,
      });
    }
  }
  return out;
}

export const natureTags = verses => scan(verses, NATURE, 'bz-world');
export const objectTags = verses => scan(verses, OBJECTS, 'bz-world');
export const materialTags = verses => scan(verses, MATERIALS, 'bz-world');
