// Content engines E3 + E1b (docs/SCOPE-content-engines.md, owner 2026-12-03), no AI.
//  - E3 Culture and customs layer: a verse is tagged when a dictionary paragraph that cites it belongs to a
//    customs article (the topic list below) or itself describes a custom (cue phrases). The tag quotes the
//    sentences and names the article, source and year.
//  - E1b "How it was made and used": for the most-tagged things, the dictionary sentences that say what a
//    thing was made of or how it was used (cue phrases), quoted with their source.
// Freeman's Handbook of Bible Manners and Customs (1874) was the preferred base, but no clean digital text
// could be reached from the build machine (archive.org refused); it can be added later as another witness.

// Article headword → customs category. Headwords are the dictionaries' own (upper case).
const TOPICS = {
  worship: 'SACRIFICE BURNT OFFERING BURNT-OFFERING OFFERINGS PEACE OFFERING SIN OFFERING TRESPASS OFFERING MEAT OFFERING DRINK OFFERING ALTAR INCENSE FIRSTFRUITS FIRST-FRUITS TITHE TITHES VOW VOWS NAZARITE NAZIRITE PRAYER FASTING FAST PURIFICATION UNCLEAN UNCLEANNESS CLEAN CIRCUMCISION PRIEST PRIESTHOOD LEVITES HIGH PLACE HIGH PLACES GROVE ASHERAH IDOLATRY IDOL TERAPHIM DIVINATION SOOTHSAYER SORCERY WITCHCRAFT MOLECH MOLOCH SYNAGOGUE TEMPLE TABERNACLE ANOINT ANOINTING OIL BLESSING CURSE OATH COVENANT SABBATH NEW MOON'.split(' '),
  festivals: 'PASSOVER FEASTS FEAST PENTECOST TABERNACLES, FEAST OF TRUMPETS, FEAST OF ATONEMENT, DAY OF ATONEMENT PURIM DEDICATION, FEAST OF JUBILEE SABBATICAL YEAR UNLEAVENED BREAD'.split(/ (?=[A-Z])/),
  family: 'MARRIAGE WEDDING BRIDE BRIDEGROOM DOWRY BETROTH BETROTHAL BETROTHED DIVORCE CONCUBINE POLYGAMY WIDOW ORPHAN FATHER MOTHER CHILD CHILDREN FIRSTBORN FIRST-BORN BIRTHRIGHT INHERITANCE HEIR ADOPTION LEVIRATE GOEL KINSMAN REDEEMER FAMILY NAME NAMES RELATIONSHIPS, FAMILY EDUCATION NURSE MIDWIFE SLAVE SLAVERY SERVANT'.split(' '),
  death: 'BURIAL BURY SEPULCHRE TOMB GRAVE MOURNING LAMENTATION EMBALMING EMBALM FUNERAL SACKCLOTH ASHES WAILING'.split(' '),
  hospitality: 'HOSPITALITY STRANGER SOJOURNER GUEST MEALS FOOD BREAD FEASTING BANQUET SALT WASHING FEET FOOTWASHING GREETING SALUTATION KISS GIFT GIFTS PRESENT'.split(' '),
  dress: 'DRESS GARMENT CLOTHING SANDAL SHOE GIRDLE MANTLE VEIL TURBAN HEADDRESS ORNAMENTS EARRING NOSE-RING BRACELET RING SIGNET SEAL BEARD HAIR BALDNESS COSMETICS PAINT PERFUME'.split(' '),
  work: 'AGRICULTURE PLOUGH PLOW SOWING SOWER HARVEST REAPING GLEANING THRESHING THRESHING-FLOOR WINNOWING FAN MILL MILLSTONE GRINDING VINEYARD WINE-PRESS WINEPRESS OLIVE SHEPHERD SHEEPFOLD FOLD POTTER POTTERY CARPENTER SMITH TANNER WEAVING SPINNING DYEING FULLER MASON BRICK TRADE MERCHANT COMMERCE MARKET MONEY WEIGHTS WEIGHTS AND MEASURES MEASURES BALANCE USURY INTEREST LOAN PLEDGE DEBT WAGES HIRE'.split(' '),
  travel: 'TRAVEL JOURNEY CARAVAN INN SADDLE ASS CAMEL ROADS ROAD WAY WELL WELLS CISTERN WATER TENT TENTS DWELLING HOUSE ROOF DOOR GATE GATES CITY CITIES FENCED CITIES LAMP LIGHT'.split(' '),
  law: 'LAW JUDGE JUDGMENT ELDER ELDERS KING KINGDOM TRIBUTE TAX TAXES PUBLICAN WITNESS PUNISHMENT STONING CRUCIFIXION SCOURGING PRISON REFUGE, CITIES OF AVENGER OF BLOOD BLOOD-REVENGE LANDMARK BOUNDARY'.split(' '),
  war: 'WAR ARMOR ARMOUR ARMS ARMY SIEGE FORTIFICATION WALL CAPTIVE CAPTIVITY SPOIL BANNER TRUMPET CHARIOT HORSE'.split(' '),
  time: 'DAY HOUR WATCH NIGHT MONTH YEAR CALENDAR TIME SEASONS'.split(' '),
  music: 'MUSIC SONG DANCE DANCING HARP PSALTERY TIMBREL CYMBAL PIPE CORNET'.split(' '),
  writing: 'WRITING BOOK ROLL SCROLL SCRIBE INK PEN LETTER LETTERS ALPHABET'.split(' '),
};
export const CUSTOMS_CATEGORIES = {
  worship: ['worship and sacrifice', 'Sacrifice, offerings, priests, vows, purity and sacred places.'],
  festivals: ['feasts and holy days', 'Passover, the feasts, the Sabbath and the holy year.'],
  family: ['family and household', 'Marriage, children, inheritance, kinship, slavery and service.'],
  death: ['death and mourning', 'Burial, tombs, mourning and lament.'],
  hospitality: ['hospitality and meals', 'Guests, strangers, meals, greetings and gifts.'],
  dress: ['dress and the body', 'Clothing, ornaments, hair, seals and signets.'],
  work: ['work and trade', 'Farming, herding, crafts, trade, money, weights and debt.'],
  travel: ['travel and home', 'Journeys, animals for riding and loads, wells, tents, houses and gates.'],
  law: ['law and government', 'Judges, elders, kings, taxes, witnesses and punishment.'],
  war: ['war and defence', 'Armour, armies, sieges and walls.'],
  time: ['time and calendar', 'How days, watches, months and years were counted.'],
  music: ['music and dance', 'Instruments, songs and dancing.'],
  writing: ['writing and books', 'Scrolls, scribes, ink and letters.'],
};
const CATEGORY_OF = new Map(Object.entries(TOPICS).flatMap(([c, heads]) => heads.map(h => [h.trim(), c])));
// A sentence that describes a custom, whatever its article.
const CUE = /\b(?:it was (?:the |a )?(?:custom|customary|usual|common practice)|was customary|according to (?:the )?(?:custom|usage)|(?:Eastern|Oriental|ancient) (?:custom|usage|practice)|the custom (?:of|was)|were accustomed|was accustomed|among the (?:Hebrews|Jews|Israelites|Orientals|Arabs|ancients|Egyptians)|in the East\b)/i;

// enc: Map("BOOK|c") → { v: [excerpt] } from verseIndex(). Returns { [BOOK]: { [ch]: tags[] } }.
export function customsTags(enc, sourcesById) {
  const out = {};
  for (const [k, verses] of enc) {
    const [book, ch] = k.split('|');
    for (const [v, list] of Object.entries(verses)) {
      const seenCat = new Set();
      for (const x of list) {
        const cat = CATEGORY_OF.get(x.head.toUpperCase()) || (CUE.test(x.text) ? guess(x) : null);
        if (!cat || seenCat.has(`${cat}|${x.head}`)) continue;
        seenCat.add(`${cat}|${x.head}`);
        const s = sourcesById[x.src];
        ((out[book] ||= {})[ch] ||= []).push({
          category: cat, label: `${x.head}`, start: +v, end: +v, status: 'SINGLE_PROPOSAL', source: x.src, witnesses: 1, method: 'rule',
          detail: `“${x.text}” (${s?.title || x.src}, ${s?.date || ''}, article “${x.head}”.)`,
          method_note: `Found by a rule: this dictionary article cites the verse${CATEGORY_OF.has(x.head.toUpperCase()) ? ' and is on Bible Zoom’s customs topic list' : ' and the sentence describes a custom'}. The text is quoted from a public-domain reference work of its time; its scholarship may be dated.`,
        });
      }
    }
  }
  for (const chs of Object.values(out)) for (const tags of Object.values(chs)) tags.sort((a, b) => a.start - b.start || a.label.localeCompare(b.label));
  return out;
}
const guess = x => (/sacrific|offer|altar|priest|vow|clean/i.test(x.text) ? 'worship' : /marr|wife|husband|son|daughter|inherit|slave|servant/i.test(x.text) ? 'family' : /bur(y|ial)|mourn|tomb|grave/i.test(x.text) ? 'death' : /guest|stranger|meal|eat|bread|feast/i.test(x.text) ? 'hospitality' : /garment|cloth|dress|hair|ring/i.test(x.text) ? 'dress' : /trade|money|field|plough|harvest|sheep|flock/i.test(x.text) ? 'work' : 'travel');

// E1b: sentences saying what a thing was made of or how it was used.
const STUFF = '(?:wood|stone|flint|iron|bronze|copper|brass|gold|silver|clay|earth|earthenware|leather|skins?|linen|wool|hair|reeds?|bone|ivory|metal|cedar|olive-wood|acacia|rushes|papyrus|goat’s hair|goats’ hair)';
const MADE = new RegExp(`\\b(?:made (?:of|from|with|by)|were (?:generally |usually |commonly |often |probably )?made|was (?:generally |usually |commonly |often |probably )?made|formed (?:of|from)|consist(?:ed|ing|s) of|composed of|of (?:\\w+ ){0,2}${STUFF}\\b|woven|wrought|cast (?:in|of)|hewn|carved|forged|tanned|spun|baked|kneaded|ground (?:in|by|with))`, 'i');
const USED = /\b(?:were (?:generally |usually |commonly |often )?used (?:for|in|to|by|as)|was (?:generally |usually |commonly |often )?used (?:for|in|to|by|as)|used (?:for|to) (?!denote|express|designate|describe|signify)|employed (?:for|in|as)|served (?:for|as)|required (?:both )?for|for (?:the purpose of |)(?:carrying|grinding|cutting|slaughtering|slaying|holding|storing|ploughing|threshing|drawing water|lighting|writing|cooking|fishing|hunting|riding|burdens?|sacrifice)|carried (?:on|in|by)|worn (?:by|on|in)|was worn|were worn)\b/i;
// Sentences about words rather than things ("used in Jdg 15:16 in a play of words", "rendered", "the root").
const WORDY = /\b(?:the word|this word|the term|words? (?:is|are) used|used (?:of|in a|figuratively|metaphorically)|rendered|translated|play (?:of|on) words|root|derived|Arabic|Syriac|LXX|Septuagint|R\.V\.|A\.V\.|Revised Version|King James Version|mention is made|use (?:was|is) made|words? used|Compare|Greek|noun|verb|adjective)\b/i;
export function madeAndUsed(lib, words, { top = 150, perWord = 3, max = 320 } = {}) {
  // words: [[word, mentions]] sorted by mentions. lib from loadDictionaries.
  const out = {};
  for (const [w] of words.slice(0, top)) {
    const notes = [];
    for (const d of lib.dicts) {
      const heads = [lib.alias(w), w, w.replace(/s$/, ''), w.replace(/es$/, '')].filter(Boolean);
      const head = heads.find(h => d.articles.has(h.toUpperCase())); if (!head) continue;
      for (const s of lib.sentencesOf(d, head)) {
        const kind = WORDY.test(s) ? null : MADE.test(s) ? 'made' : USED.test(s) ? 'used' : null;
        if (!kind || s.length < 40 || notes.some(n => n.text === s)) continue;
        notes.push({ kind, src: d.id, head: head.toLowerCase(), text: s.length > max ? `${s.slice(0, max).replace(/\s+\S*$/, '')}…` : s });
        if (notes.filter(n => n.src === d.id).length >= 2) break;
      }
      if (notes.length >= perWord) break;
    }
    if (notes.length) out[w] = notes.slice(0, perWord);
  }
  return out;
}
