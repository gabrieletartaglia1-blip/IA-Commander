/**
 * La lista ufficiale dei "Game Changers" di Commander, controllata su Scryfall (`is:gamechanger`) e sull'annuncio
 * "Commander Brackets Beta Update" del 14 dicembre 2026. Quando Wizards la cambia va aggiornata qui, con la data.
 */
export const GAME_CHANGERS_DATE = '2026-12-27';

/** Mana veloce che resta sul campo: nella Fascia 3 non è ammesso, nella 4 al massimo tre. */
export const FAST_MANA = new Set([
  'Ancient Tomb', 'Chrome Mox', "Gaea's Cradle", 'Gemstone Caverns', 'Grim Monolith', "Lion's Eye Diamond", 'Mana Vault', "Mishra's Workshop",
  'Mox Amber', 'Mox Diamond', 'Mox Opal', "Serra's Sanctum",
]);

export const GAME_CHANGERS = new Set([
  ...FAST_MANA,
  // Disturbo
  'Aura Shards', 'Braids, Cabal Minion', 'Cyclonic Rift', 'Drannith Magistrate', 'Farewell', 'Fierce Guardianship', 'Force of Will', 'Glacial Chasm',
  'Grand Arbiter Augustin IV', 'Humility', 'Narset, Parter of Veils', 'Notion Thief', 'Opposition Agent', 'Orcish Bowmasters', "Teferi's Protection",
  'Tergrid, God of Fright', 'The Tabernacle at Pendrell Vale',
  // Ricerca nel grimorio
  'Crop Rotation', 'Demonic Consultation', 'Demonic Tutor', 'Enlightened Tutor', 'Entomb', 'Gamble', 'Gifts Ungiven', 'Imperial Seal', 'Intuition',
  'Mystical Tutor', 'Natural Order', 'Survival of the Fittest', 'Tainted Pact', 'Vampiric Tutor', 'Worldly Tutor',
  // Vantaggio di risorse
  "Bolas's Citadel", 'Field of the Dead', 'Griselbrand', "Jeska's Will", 'Mana Drain', 'Necropotence', 'Rhystic Study', 'Seedborn Muse', 'Smothering Tithe',
  'Sylvan Primordial', 'The One Ring',
  // Pezzi di combinazioni
  'Ad Nauseam', 'Displacer Kitten', "Thassa's Oracle", 'Underworld Breach',
]);

/** Negazione di massa delle terre che il testo da solo non fa riconoscere con sicurezza. */
export const LAND_DENIAL = new Set([
  'Armageddon', 'Ravages of War', 'Ruination', 'Sunder', 'Upheaval', 'Jokulhaups', 'Obliterate', 'Decree of Annihilation', 'Devastation', 'Catastrophe', 'Global Ruin',
  'Boom // Bust', 'Fall of the Thran', 'Epicenter', 'Impending Disaster', 'Cataclysm', 'Winter Orb', 'Static Orb', 'Stasis', 'Rising Waters', 'Hokori, Dust Drinker',
  'Winter Moon', 'Back to Basics', 'Blood Moon', 'Magus of the Moon', 'Harbinger of the Seas', 'Contamination', 'Infernal Darkness', 'Naked Singularity', 'Ritual of Subdual',
  'Tectonic Break', 'Wildfire', 'Burning of Xinye', 'Destructive Force', 'Death Cloud', 'Smokestack', 'Myojin of Infinite Rage', 'Realm Razer', 'Worldslayer', 'Wake of Destruction',
]);
