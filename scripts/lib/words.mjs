// World word notes (owner 2026-12-03, Nature sweep step 2): one short reference entry for every word the
// Nature, Objects & daily life and Materials & technology layers tag. Shown in the app under each tag.
//
// Each entry joins what the build already has:
//  - the original word most often behind the KJV word (Strong's number, lemma, transliteration, gloss:
//    STEPBible TAHOT/TAGNT, CC BY 4.0);
//  - an identification where the KJV name misleads a modern reader (IDENT below: drafted by Claude, not yet
//    reviewed; summaries in our own words, with the scholarly view it follows);
//  - a short excerpt from Easton's Bible Dictionary (1897, public domain), when its headword has this sense.
// The owner asked for these to be tagged, not reviewed one by one: every entry is marked unreviewed.

const bare = t => String(t || '').toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '').replace(/[’']s$/, '');
const strongKey = s => String(s || '').replace(/^([HG])0*(\d+).*$/, '$1$2');

// KJV word (singular) → identification. sci: the scientific name where the species is fairly clear.
// "Tentative" wording is kept where scholars disagree.
export const IDENT = {
  unicorn: { id: 'The wild ox or aurochs (Hebrew re’em), a large, untameable wild cattle now extinct; not a one-horned animal. Modern translations have “wild ox”.', sci: 'Bos primigenius' },
  coney: { id: 'The rock hyrax (Hebrew shaphan), a small, rabbit-sized animal that lives among rocks; not a rabbit.', sci: 'Procavia capensis' },
  badger: { id: 'Hebrew tachash, used for the tabernacle’s outer covering. Its meaning is uncertain: proposals include a sea animal such as the dugong, a dolphin or seal, or a fine leather. Badgers are unlikely.' },
  shittim: { id: 'Acacia wood (Hebrew shittah), the hard desert timber of the ark and tabernacle frames. Also the name of a place in Moab.', sci: 'Acacia (Vachellia) species, e.g. Vachellia tortilis' },
  shittah: { id: 'The acacia tree (Hebrew shittah).', sci: 'Vachellia species' },
  camphire: { id: 'Henna (Hebrew kopher), a shrub with fragrant white flowers whose leaves give a red-brown dye.', sci: 'Lawsonia inermis' },
  gopher: { id: 'Gopher wood (Hebrew gopher), used only for Noah’s ark. The tree is unknown; cypress and a resinous conifer are common guesses.' },
  behemoth: { id: 'Behemoth (Job 40): a huge land beast. Often identified with the hippopotamus or elephant; others read it as a mythic or symbolic creature.' },
  leviathan: { id: 'Leviathan: a sea monster in Job 41, Psalms and Isaiah. Identified by some with the crocodile; in other texts it is the chaos dragon of the sea, a figure known from Ugaritic poetry.' },
  whale: { id: 'In the Old Testament, Hebrew tannin: a great sea creature, sea monster or serpent. In Matthew 12:40, Greek kētos, any huge sea creature. Neither word names a whale as zoologists define it.' },
  dragon: { id: 'Two Hebrew words: tannin (sea monster, serpent) and tan (jackal, in desert ruins). Modern translations usually have “jackals” where the KJV has dragons in the wilderness.' },
  cockatrice: { id: 'A venomous snake (Hebrew tsepha), probably a viper; the KJV used the name of a legendary creature.' },
  satyr: { id: 'Hebrew sa’ir, “hairy one”: a wild goat, or a goat-demon thought to haunt ruins (Isaiah 13:21; 34:14).' },
  pygarg: { id: 'Hebrew dishon, a clean animal (Deuteronomy 14:5); probably an antelope such as the addax or ibex.' },
  chamois: { id: 'Hebrew zemer (Deuteronomy 14:5): a wild sheep or mountain goat. The chamois itself does not live in the region.' },
  hart: { id: 'A male deer (Hebrew ayyal), probably the Persian fallow deer, once common in the land.', sci: 'Dama mesopotamica' },
  hind: { id: 'A female deer (Hebrew ayyalah).', sci: 'Dama mesopotamica' },
  roebuck: { id: 'Hebrew tsebi: the gazelle, a common game animal.', sci: 'Gazella gazella' },
  roe: { id: 'Hebrew tsebi: the gazelle.', sci: 'Gazella gazella' },
  ass: { id: 'The domestic donkey, the ordinary riding and pack animal; the “wild ass” is the onager.', sci: 'Equus asinus' },
  mule: { id: 'The offspring of a donkey and a horse; used by kings (1 Kings 1:33).' },
  camel: { id: 'The one-humped dromedary.', sci: 'Camelus dromedarius' },
  swine: { id: 'The pig, unclean under the Law.', sci: 'Sus scrofa' },
  lion: { id: 'The Asiatic lion, which lived in the land until the Middle Ages.', sci: 'Panthera leo persica' },
  bear: { id: 'The Syrian brown bear, once found in the hills.', sci: 'Ursus arctos syriacus' },
  leopard: { id: 'The leopard, still rare in the Judaean desert.', sci: 'Panthera pardus' },
  wolf: { id: 'The Arabian or Indian wolf.', sci: 'Canis lupus' },
  fox: { id: 'Hebrew shu’al: the fox, though some uses (Judges 15:4) may mean the jackal.' },
  owl: { id: 'Several Hebrew words are translated “owl”; most cannot be matched to a species with confidence.' },
  ostrich: { id: 'The Arabian ostrich, now extinct.', sci: 'Struthio camelus syriacus' },
  eagle: { id: 'Hebrew nesher: an eagle or the griffon vulture; the vulture fits several texts (Micah 1:16).', sci: 'Gyps fulvus (griffon vulture)' },
  stork: { id: 'The white stork, which migrates through the land each spring (Jeremiah 8:7).', sci: 'Ciconia ciconia' },
  swallow: { id: 'Two Hebrew words: deror (swallow or swift) and sus or agur (in Isaiah 38:14 and Jeremiah 8:7, perhaps the swift or crane).' },
  pigeon: { id: 'The rock dove or domestic pigeon, offered by the poor.', sci: 'Columba livia' },
  quail: { id: 'The common quail, which migrates over Sinai in huge flocks.', sci: 'Coturnix coturnix' },
  locust: { id: 'The desert locust; several Hebrew words name kinds or stages of locust.', sci: 'Schistocerca gregaria' },
  palmerworm: { id: 'Hebrew gazam (Joel 1:4): a kind or stage of locust.' },
  cankerworm: { id: 'Hebrew yeleq (Joel 1:4): a kind or stage of locust, perhaps the young hopper.' },
  caterpiller: { id: 'Hebrew chasil (Joel 1:4): a kind or stage of locust.' },
  chameleon: { id: 'Hebrew koach (Leviticus 11:30): perhaps a monitor lizard rather than the chameleon.' },
  tortoise: { id: 'Hebrew tsab (Leviticus 11:29): a lizard, probably the dabb lizard, not a tortoise.' },
  mole: { id: 'Hebrew tinshemet or choled: probably a mole-rat or a lizard; the true mole does not live in the land.' },
  fish: { id: 'Fish of the Sea of Galilee include tilapia (“St Peter’s fish”), sardines and catfish. Only fish with fins and scales were clean.' },
  sycamore: { id: 'The sycomore fig (not the European sycamore), a fig tree of the lowlands, tended by Amos (Amos 7:14).', sci: 'Ficus sycomorus' },
  mulberry: { id: 'Hebrew baka (2 Samuel 5:23): uncertain, perhaps a balsam shrub or poplar. In Luke 17:6 sykaminos is the black mulberry.' },
  fir: { id: 'Hebrew berosh: probably the Phoenician juniper or cypress, a timber from Lebanon.', sci: 'Juniperus excelsa or Cupressus sempervirens' },
  cedar: { id: 'The cedar of Lebanon, the prized timber of the temple and palaces.', sci: 'Cedrus libani' },
  almug: { id: 'Almug or algum wood, brought from Ophir and Lebanon: possibly red sandalwood; uncertain.' },
  algum: { id: 'Algum or almug wood: possibly red sandalwood; uncertain.' },
  juniper: { id: 'Hebrew rotem (1 Kings 19:4): the white broom, a desert shrub.', sci: 'Retama raetam' },
  heath: { id: 'Hebrew ar’ar (Jeremiah 17:6): a desert shrub, probably a juniper.' },
  box: { id: 'Hebrew te’ashshur: perhaps the box tree or a cypress; uncertain.' },
  chestnut: { id: 'Hebrew armon (Genesis 30:37): the oriental plane tree.', sci: 'Platanus orientalis' },
  hazel: { id: 'Hebrew luz (Genesis 30:37): the almond.', sci: 'Prunus dulcis' },
  apple: { id: 'Hebrew tappuach: perhaps the apricot, quince or apple; uncertain.' },
  husks: { id: 'Greek keration (Luke 15:16): carob pods, used as animal feed.', sci: 'Ceratonia siliqua' },
  tares: { id: 'Greek zizania: darnel, a poisonous grass that looks like wheat until it ripens.', sci: 'Lolium temulentum' },
  corn: { id: 'In the KJV, “corn” means grain, chiefly wheat and barley, not maize.' },
  lily: { id: 'Hebrew shushan: a showy flower, perhaps a lily, iris or anemone. The “lilies of the field” (Matthew 6:28) may be wild flowers in general.' },
  rose: { id: 'The “rose of Sharon” (Song 2:1) is probably a crocus, narcissus or asphodel, not a rose.' },
  hyssop: { id: 'Probably Syrian marjoram (za’atar), used for sprinkling.', sci: 'Origanum syriacum' },
  wormwood: { id: 'A bitter plant, used as a picture of bitterness and judgement.', sci: 'Artemisia species' },
  gall: { id: 'Hebrew rosh: a bitter, poisonous plant, perhaps the poppy or hemlock.' },
  mandrake: { id: 'The mandrake, with a forked root and fragrant fruit, thought to aid conception (Genesis 30).', sci: 'Mandragora officinarum' },
  flax: { id: 'Flax, the plant from which linen is spun.', sci: 'Linum usitatissimum' },
  myrrh: { id: 'A fragrant resin from a thorny shrub of Arabia and Somalia; used in incense, oil and burial.', sci: 'Commiphora myrrha' },
  frankincense: { id: 'A fragrant resin from trees of southern Arabia and the Horn of Africa; burned as incense.', sci: 'Boswellia sacra' },
  spikenard: { id: 'Nard: a costly fragrant oil from a Himalayan plant.', sci: 'Nardostachys jatamansi' },
  aloes: { id: 'In the Old Testament, probably eaglewood (aloeswood), a fragrant wood; in John 19:39 perhaps the aloe plant.' },
  balm: { id: 'Balm of Gilead: a healing resin; the plant is uncertain, perhaps a balsam or the mastic tree.' },
  cassia: { id: 'A spice from the bark of a tree related to cinnamon.', sci: 'Cinnamomum cassia' },
  calamus: { id: 'Sweet cane: an aromatic reed, perhaps lemongrass or sweet flag.' },
  cummin: { id: 'Cumin, a seed spice.', sci: 'Cuminum cyminum' },
  anise: { id: 'Greek anēthon (Matthew 23:23): dill.', sci: 'Anethum graveolens' },
  rue: { id: 'Rue, a strong-smelling garden herb.', sci: 'Ruta graveolens' },
  mint: { id: 'Garden mint.', sci: 'Mentha species' },
  bulrush: { id: 'Papyrus, the reed used to make writing material and light boats.', sci: 'Cyperus papyrus' },
  brass: { id: 'Usually copper or bronze (copper with tin). True brass (copper with zinc) was not used in Bible times.' },
  brasen: { id: 'Made of copper or bronze.' },
  steel: { id: 'In the KJV, usually bronze (Hebrew nechushah); not steel.' },
  tin: { id: 'Tin, alloyed with copper to make bronze; traded from far away (Ezekiel 27:12).' },
  iron: { id: 'Iron came into wide use in the land around 1200–1000 BC; the Philistines are said to have controlled smithing (1 Samuel 13:19–20).' },
  dross: { id: 'The waste skimmed off molten metal when silver or other metals are refined; a picture of what is worthless.' },
  lead: { id: 'Lead, used to refine silver (Jeremiah 6:29) and for weights.' },
  sapphire: { id: 'Probably lapis lazuli, a deep blue stone flecked with gold-coloured pyrite (“dust of gold”, Job 28:6).' },
  carbuncle: { id: 'A red or glittering gem; the stone is uncertain (perhaps emerald or garnet).' },
  emerald: { id: 'A green or glittering gem; the ancient identification is uncertain.' },
  onyx: { id: 'Hebrew shoham: a gem from Havilah and on the high priest’s shoulders; perhaps onyx or carnelian.' },
  bdellium: { id: 'An aromatic resin, or possibly a pearl or gem (Genesis 2:12); uncertain.' },
  pitch: { id: 'Bitumen or tar, used to waterproof boats and baskets (Genesis 6:14; Exodus 2:3).' },
  slime: { id: 'Bitumen (asphalt), found around the Dead Sea and in Mesopotamia; used as mortar (Genesis 11:3).' },
  nitre: { id: 'Natron, a natural soda used for washing; it fizzes with vinegar (Proverbs 25:20).' },
  sope: { id: 'An alkali for washing, made from plant ash (Malachi 3:2).' },
  glass: { id: 'Glass was known from about 1500 BC in Egypt and Mesopotamia; “a sea of glass” (Revelation 4:6) suggests clear, costly glass. Some uses mean a mirror of polished metal.' },
  purple: { id: 'Purple dye made from murex sea snails at Tyre, so costly that it marked royalty.' },
  scarlet: { id: 'Crimson dye made from scale insects (the kermes), used in the tabernacle and for cords.' },
  linen: { id: 'Cloth woven from flax; fine linen came from Egypt.' },
  potter: { id: 'Potters shaped clay on a wheel turned by the feet, then fired it in a kiln (Jeremiah 18:3).' },
  fuller: { id: 'A fuller cleaned and thickened newly woven wool by treading and washing it with alkali.' },
  tanner: { id: 'A tanner turned hides into leather with lime and tannins; the work was smelly and was done outside towns (Acts 10:6).' },
  millstone: { id: 'A pair of stones for grinding grain: hand mills for the household, or larger mills turned by a donkey (Matthew 18:6).' },
  winepress: { id: 'A pit or vat cut in rock where grapes were trodden, with a channel to a lower vat for the juice.' },
  furnace: { id: 'A kiln or smelting furnace for firing pottery, lime or metal ores.' },
  plummet: { id: 'A plumb line: a weight on a cord used by builders to check that a wall is upright (Amos 7:7–8).' },
  plumbline: { id: 'A weight on a cord used to check that a wall is upright (Amos 7:7–8).' },
  talent: { id: 'The largest weight, about 30–34 kg; a talent of silver was a huge sum.' },
  shekel: { id: 'A weight of about 11–12 grams, used for silver before coins.' },
  penny: { id: 'Greek dēnarion: a Roman silver coin, a labourer’s pay for a day (Matthew 20:2).' },
  mite: { id: 'Greek lepton: the smallest copper coin (Mark 12:42).' },
  farthing: { id: 'Greek assarion or kodrantēs: a small copper coin.' },
};

// Easton headwords whose entry is about another sense of the word than the one tagged here.
const EASTON_OTHER_SENSE = new Set('table tables board boards press seal bill bit bits band bar bars base beam bear bush camp dial fan flag fold gin hall hold horn host lot line mail mast pen pin roll row seat sign star turn ward way web wing'.split(' '));

// Collect, per KJV word the layers tag, which Strong's numbers lie behind it.
export function wordCollector() {
  const seen = new Map();
  return {
    note(kjv, generated) {
      const byVerse = new Map(kjv.map(v => [v.number, v]));
      for (const layer of ['nature', 'objects', 'materials']) for (const t of generated[layer] || []) {
        const v = byVerse.get(t.start); if (!v) continue;
        for (const w of v.words) for (const piece of String(w.text).split(/[-\s—–]+/)) {
          const b = bare(piece); if (!t.words.includes(b)) continue;
          const e = seen.get(b) || { n: 0, strongs: new Map() }; e.n++;
          const s = strongKey(w.strong); if (s) e.strongs.set(s, (e.strongs.get(s) || 0) + 1);
          seen.set(b, e);
        }
      }
    },
    seen,
  };
}

const singular = (w, all) => { for (const c of [w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, '')]) if (c !== w && all.has(c)) return c; return w; };
// easton: Map headword → brief text (background.mjs loadEaston). lex: Strong's → { lemma, gloss }.
export function wordNotes(seen, easton, lex, translitOf) {
  const all = new Set(seen.keys()), words = {};
  for (const [w, e] of [...seen].sort(([a], [b]) => a.localeCompare(b))) {
    const one = singular(w, new Set([...all, ...Object.keys(IDENT)]));
    const top = [...e.strongs].sort((a, b) => b[1] - a[1])[0];
    const share = top ? top[1] / e.n : 0;
    const entry = {};
    if (top && share >= 0.5) {
      const [s] = top, l = lex(s);
      entry.s = s;
      if (l?.lemma) entry.l = l.lemma;
      if (translitOf(s)) entry.tr = translitOf(s);
      const g = String(l?.gloss || '').replace(/^[\s:;,.]+/, '').trim();
      if (g) entry.g = g;
    }
    const ident = IDENT[w] || IDENT[one];
    if (ident) { entry.id = ident.id; if (ident.sci) entry.sci = ident.sci; }
    // Easton's entry only where no identification overrides it (its "shittim" is the place, for example).
    const ea = !ident && !EASTON_OTHER_SENSE.has(one) && (easton.get(one) || easton.get(w));
    if (ea) entry.e = ea;
    if (Object.keys(entry).length) words[w] = { ...(one !== w ? { as: one } : {}), ...entry };
  }
  return {
    about: 'Short notes on the words the Nature, Objects & daily life and Materials & technology layers tag. Generated by the data build; unreviewed.',
    status: 'UNREVIEWED',
    note: 'Identifications are drafted by Claude (AI) from standard reference works and are not yet reviewed; scientific names are tentative where scholars disagree. Easton excerpts are from a 1897 dictionary and may be dated.',
    sources: { original: 'stepbible-tahot, stepbible-tagnt', easton: 'easton', ident: 'bz-world (AI-drafted, unreviewed)' },
    words,
  };
}
