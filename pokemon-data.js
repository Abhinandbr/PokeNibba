

/* ==========================================================================
   Pokémon Shadow Challenge — Dataset & Autocomplete Registry
   ==========================================================================
   90 curated challenge Pokémon (30 Easy, 30 Medium, 30 Hard) spanning
   Generations 1–9, plus an extended autocomplete Pokédex dictionary.
   ========================================================================== */

/*const ARTWORK_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";

function getPokemonArtworkUrl(id) {
  return `${ARTWORK_BASE_URL}/${id}.png`;
}

const HINTS_PER_GAME = 3;

const TIER_BADGES = [
  { key: "bronze", name: "Bronze", minPoints: 100, icon: "🥉" },
  { key: "gold", name: "Gold", minPoints: 200, icon: "🥇" },
  { key: "platinum", name: "Platinum", minPoints: 500, icon: "💠" },
  { key: "diamond", name: "Diamond", minPoints: 1000, icon: "💎" },
  { key: "master", name: "Master", minPoints: 2000, icon: "👑" }
];

const GENERATIONS = [
  { key: "all", label: "All Gens" },
  { key: "1", label: "Gen 1" },
  { key: "2", label: "Gen 2" },
  { key: "3", label: "Gen 3" },
  { key: "4", label: "Gen 4" },
  { key: "5", label: "Gen 5" },
  { key: "6", label: "Gen 6" },
  { key: "7", label: "Gen 7" },
  { key: "8", label: "Gen 8" },
  { key: "9", label: "Gen 9" }
];

const DIFFICULTY_CONFIG = {
  easy: {
    key: "easy",
    label: "Easy",
    questionsPerRound: 10,
    pointsPerQuestion: 5,
    useSilhouette: false,
    previewId: 25,
    description:
      "Full-colour official artwork of iconic Pokémon. Perfect for warming up your Pokédex memory."
  },
  medium: {
    key: "medium",
    label: "Medium",
    questionsPerRound: 15,
    pointsPerQuestion: 10,
    useSilhouette: true,
    previewId: 94,
    description:
      "Classic black silhouettes of fan-favourite Pokémon with distinctive outlines."
  },
  hard: {
    key: "hard",
    label: "Hard",
    questionsPerRound: 20,
    pointsPerQuestion: 15,
    useSilhouette: true,
    previewId: 561,
    description:
      "Tricky black silhouettes of rarer, complex Pokémon to test true Pokémon Masters."
  }
}; */

const APP_VERSION = "v1.3.0";

/* ==========================================================================
   Pokémon Shadow Challenge — Dataset, Tiers, Eggs & Autocomplete Registry
   ==========================================================================
   90 curated challenge Pokémon (30 Easy, 30 Medium, 30 Hard) spanning
   Generations 1–9, Elite 4 body-part mode, Poké Coin rewards, and Egg pools.
   ========================================================================== */

const ARTWORK_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";

function getPokemonArtworkUrl(id) {
  return `${ARTWORK_BASE_URL}/${id}.png`;
}

const HINTS_PER_GAME = 3;

const TIER_BADGES = [
  { key: "bronze", name: "Bronze", minPoints: 100, icon: "🥉" },
  { key: "gold", name: "Gold", minPoints: 200, icon: "🥇" },
  { key: "platinum", name: "Platinum", minPoints: 500, icon: "💠" },
  { key: "diamond", name: "Diamond", minPoints: 1000, icon: "💎" },
  { key: "master", name: "Master", minPoints: 2000, icon: "👑" }
];

const EGG_SHOP_CONFIG = {
  common: {
    key: "common",
    name: "Common Egg",
    rarityLabel: "Common",
    cost: 30,
    icon: "🥚",
    description: "Hatches an iconic starter or fan-favourite partner Pokémon.",
    pool: [
      { id: 25, name: "Pikachu" },
      { id: 1, name: "Bulbasaur" },
      { id: 4, name: "Charmander" },
      { id: 7, name: "Squirtle" },
      { id: 133, name: "Eevee" },
      { id: 39, name: "Jigglypuff" },
      { id: 52, name: "Meowth" },
      { id: 54, name: "Psyduck" },
      { id: 175, name: "Togepi" },
      { id: 152, name: "Chikorita" },
      { id: 155, name: "Cyndaquil" },
      { id: 252, name: "Treecko" },
      { id: 255, name: "Torchic" },
      { id: 258, name: "Mudkip" },
      { id: 393, name: "Piplup" },
      { id: 390, name: "Chimchar" },
      { id: 387, name: "Turtwig" },
      { id: 722, name: "Rowlet" },
      { id: 906, name: "Sprigatito" },
      { id: 909, name: "Fuecoco" }
    ]
  },
  rare: {
    key: "rare",
    name: "Rare Egg",
    rarityLabel: "Rare",
    cost: 100,
    icon: "🥚",
    description: "Hatches a powerful evolved or pseudo-legendary Pokémon.",
    pool: [
      { id: 6, name: "Charizard" },
      { id: 9, name: "Blastoise" },
      { id: 94, name: "Gengar" },
      { id: 143, name: "Snorlax" },
      { id: 130, name: "Gyarados" },
      { id: 131, name: "Lapras" },
      { id: 149, name: "Dragonite" },
      { id: 65, name: "Alakazam" },
      { id: 197, name: "Umbreon" },
      { id: 212, name: "Scizor" },
      { id: 248, name: "Tyranitar" },
      { id: 282, name: "Gardevoir" },
      { id: 257, name: "Blaziken" },
      { id: 376, name: "Metagross" },
      { id: 448, name: "Lucario" },
      { id: 445, name: "Garchomp" },
      { id: 658, name: "Greninja" },
      { id: 700, name: "Sylveon" },
      { id: 887, name: "Dragapult" },
      { id: 1000, name: "Gholdengo" }
    ]
  },
  legendary: {
    key: "legendary",
    name: "Legendary Egg",
    rarityLabel: "Legendary",
    cost: 200,
    icon: "🥚",
    description: "Hatches a mythic or legendary Pokémon for your collection.",
    pool: [
      { id: 144, name: "Articuno" },
      { id: 145, name: "Zapdos" },
      { id: 146, name: "Moltres" },
      { id: 150, name: "Mewtwo" },
      { id: 151, name: "Mew" },
      { id: 249, name: "Lugia" },
      { id: 250, name: "Ho-Oh" },
      { id: 251, name: "Celebi" },
      { id: 382, name: "Kyogre" },
      { id: 383, name: "Groudon" },
      { id: 384, name: "Rayquaza" },
      { id: 385, name: "Jirachi" },
      { id: 483, name: "Dialga" },
      { id: 484, name: "Palkia" },
      { id: 487, name: "Giratina" },
      { id: 491, name: "Darkrai" },
      { id: 493, name: "Arceus" },
      { id: 716, name: "Xerneas" },
      { id: 717, name: "Yveltal" },
      { id: 888, name: "Zacian" },
      { id: 1007, name: "Koraidon" },
      { id: 1008, name: "Miraidon" }
    ]
  }
};

const GENERATIONS = [
  { key: "all", label: "All Gens" },
  { key: "1", label: "Gen 1" },
  { key: "2", label: "Gen 2" },
  { key: "3", label: "Gen 3" },
  { key: "4", label: "Gen 4" },
  { key: "5", label: "Gen 5" },
  { key: "6", label: "Gen 6" },
  { key: "7", label: "Gen 7" },
  { key: "8", label: "Gen 8" },
  { key: "9", label: "Gen 9" }
];

const DIFFICULTY_CONFIG = {
  easy: {
    key: "easy",
    label: "Easy",
    questionsPerRound: 10,
    pointsPerQuestion: 5,
    minCorrectForPC: 8,
    pcReward: 10,
    useSilhouette: false,
    useBodyCrop: false,
    previewId: 25,
    description:
      "Full-colour official artwork of iconic Pokémon. Perfect for warming up your Pokédex memory."
  },
  medium: {
    key: "medium",
    label: "Medium",
    questionsPerRound: 15,
    pointsPerQuestion: 10,
    minCorrectForPC: 12,
    pcReward: 15,
    useSilhouette: true,
    useBodyCrop: false,
    previewId: 94,
    description:
      "Classic black silhouettes of fan-favourite Pokémon with distinctive outlines."
  },
  hard: {
    key: "hard",
    label: "Hard",
    questionsPerRound: 20,
    pointsPerQuestion: 15,
    minCorrectForPC: 17,
    pcReward: 20,
    useSilhouette: true,
    useBodyCrop: false,
    previewId: 561,
    description:
      "Tricky black silhouettes of rarer, complex Pokémon to test true Pokémon Masters."
  },
  elite4: {
    key: "elite4",
    label: "Elite 4",
    questionsPerRound: 30,
    pointsPerQuestion: 20,
    minCorrectForPC: 25,
    pcReward: 30,
    useSilhouette: false,
    useBodyCrop: true,
    previewId: 384,
    description:
      "Identify 30 Pokémon from just a zoomed 1/4th close-up of their body. True Champion territory."
  }
};

const POKEMON_CHALLENGES = {
  easy: [
    // Gen 1 (10)
    { id: 25, name: "Pikachu", gen: 1, aliases: ["pika", "pikachuu"], types: ["Electric"] },
    { id: 1, name: "Bulbasaur", gen: 1, aliases: ["bulba", "bulbasor"], types: ["Grass", "Poison"] },
    { id: 4, name: "Charmander", gen: 1, aliases: ["charmandar"], types: ["Fire"] },
    { id: 7, name: "Squirtle", gen: 1, aliases: ["squirtel", "squrtle"], types: ["Water"] },
    { id: 39, name: "Jigglypuff", gen: 1, aliases: ["jiggly puff", "jiglypuff"], types: ["Normal", "Fairy"] },
    { id: 52, name: "Meowth", gen: 1, aliases: ["meouth"], types: ["Normal"] },
    { id: 54, name: "Psyduck", gen: 1, aliases: ["psy duck", "syduck"], types: ["Water"] },
    { id: 133, name: "Eevee", gen: 1, aliases: ["evee", "eeve"], types: ["Normal"] },
    { id: 143, name: "Snorlax", gen: 1, aliases: ["snorelax"], types: ["Normal"] },
    { id: 6, name: "Charizard", gen: 1, aliases: ["charzard", "charazard"], types: ["Fire", "Flying"] },
    // Gen 2 (3)
    { id: 175, name: "Togepi", gen: 2, aliases: ["togepy"], types: ["Fairy"] },
    { id: 152, name: "Chikorita", gen: 2, aliases: ["chikoritta"], types: ["Grass"] },
    { id: 155, name: "Cyndaquil", gen: 2, aliases: ["cyndaquill", "cindaquil"], types: ["Fire"] },
    // Gen 3 (3)
    { id: 252, name: "Treecko", gen: 3, aliases: ["treeko", "trecko"], types: ["Grass"] },
    { id: 255, name: "Torchic", gen: 3, aliases: ["torchick"], types: ["Fire"] },
    { id: 258, name: "Mudkip", gen: 3, aliases: ["mudkipp"], types: ["Water"] },
    // Gen 4 (3)
    { id: 393, name: "Piplup", gen: 4, aliases: ["piplupp"], types: ["Water"] },
    { id: 390, name: "Chimchar", gen: 4, aliases: ["chimcharr"], types: ["Fire"] },
    { id: 387, name: "Turtwig", gen: 4, aliases: ["turtwigg"], types: ["Grass"] },
    // Gen 5 (3)
    { id: 495, name: "Snivy", gen: 5, aliases: ["snivey"], types: ["Grass"] },
    { id: 498, name: "Tepig", gen: 5, aliases: ["tepigg"], types: ["Fire"] },
    { id: 501, name: "Oshawott", gen: 5, aliases: ["oshawot"], types: ["Water"] },
    // Gen 6 (2)
    { id: 656, name: "Froakie", gen: 6, aliases: ["froaky"], types: ["Water"] },
    { id: 653, name: "Fennekin", gen: 6, aliases: ["fenekin"], types: ["Fire"] },
    // Gen 7 (2)
    { id: 722, name: "Rowlet", gen: 7, aliases: ["rowlett"], types: ["Grass", "Flying"] },
    { id: 778, name: "Mimikyu", gen: 7, aliases: ["mimiku", "mimikyuu"], types: ["Ghost", "Fairy"] },
    // Gen 8 (2)
    { id: 813, name: "Scorbunny", gen: 8, aliases: ["scorbuny"], types: ["Fire"] },
    { id: 810, name: "Grookey", gen: 8, aliases: ["grooky"], types: ["Grass"] },
    // Gen 9 (2)
    { id: 906, name: "Sprigatito", gen: 9, aliases: ["sprigattito"], types: ["Grass"] },
    { id: 909, name: "Fuecoco", gen: 9, aliases: ["fuecocco"], types: ["Fire"] }
  ],

  medium: [
    // Gen 1 (7)
    { id: 94, name: "Gengar", gen: 1, aliases: ["genger"], types: ["Ghost", "Poison"] },
    { id: 150, name: "Mewtwo", gen: 1, aliases: ["mew two", "mew2", "mew 2"], types: ["Psychic"] },
    { id: 130, name: "Gyarados", gen: 1, aliases: ["gyrados", "garados"], types: ["Water", "Flying"] },
    { id: 131, name: "Lapras", gen: 1, aliases: ["laprass"], types: ["Water", "Ice"] },
    { id: 149, name: "Dragonite", gen: 1, aliases: ["dragonight"], types: ["Dragon", "Flying"] },
    { id: 9, name: "Blastoise", gen: 1, aliases: ["blastois"], types: ["Water"] },
    { id: 65, name: "Alakazam", gen: 1, aliases: ["alakazamm"], types: ["Psychic"] },
    // Gen 2 (4)
    { id: 197, name: "Umbreon", gen: 2, aliases: ["umbrion"], types: ["Dark"] },
    { id: 212, name: "Scizor", gen: 2, aliases: ["scisor", "sizzor"], types: ["Bug", "Steel"] },
    { id: 248, name: "Tyranitar", gen: 2, aliases: ["tyrannitar"], types: ["Rock", "Dark"] },
    { id: 249, name: "Lugia", gen: 2, aliases: ["luigia"], types: ["Psychic", "Flying"] },
    // Gen 3 (4)
    { id: 282, name: "Gardevoir", gen: 3, aliases: ["gardevior", "gardivoir"], types: ["Psychic", "Fairy"] },
    { id: 384, name: "Rayquaza", gen: 3, aliases: ["rayquazza", "raquaza"], types: ["Dragon", "Flying"] },
    { id: 257, name: "Blaziken", gen: 3, aliases: ["blazikin"], types: ["Fire", "Fighting"] },
    { id: 376, name: "Metagross", gen: 3, aliases: ["metagros"], types: ["Steel", "Psychic"] },
    // Gen 4 (4)
    { id: 448, name: "Lucario", gen: 4, aliases: ["lucaro"], types: ["Fighting", "Steel"] },
    { id: 445, name: "Garchomp", gen: 4, aliases: ["garchompp"], types: ["Dragon", "Ground"] },
    { id: 491, name: "Darkrai", gen: 4, aliases: ["darkry"], types: ["Dark"] },
    { id: 405, name: "Luxray", gen: 4, aliases: ["luxrey"], types: ["Electric"] },
    // Gen 5 (3)
    { id: 571, name: "Zoroark", gen: 5, aliases: ["zoroarc"], types: ["Dark"] },
    { id: 609, name: "Chandelure", gen: 5, aliases: ["chandelur"], types: ["Ghost", "Fire"] },
    { id: 612, name: "Haxorus", gen: 5, aliases: ["haxorous"], types: ["Dragon"] },
    // Gen 6 (2)
    { id: 658, name: "Greninja", gen: 6, aliases: ["greeninja"], types: ["Water", "Dark"] },
    { id: 700, name: "Sylveon", gen: 6, aliases: ["silveon"], types: ["Fairy"] },
    // Gen 7 (2)
    { id: 724, name: "Decidueye", gen: 7, aliases: ["deciduey"], types: ["Grass", "Ghost"] },
    { id: 727, name: "Incineroar", gen: 7, aliases: ["incineroarr"], types: ["Fire", "Dark"] },
    // Gen 8 (2)
    { id: 823, name: "Corviknight", gen: 8, aliases: ["corvinight"], types: ["Flying", "Steel"] },
    { id: 888, name: "Zacian", gen: 8, aliases: ["zacien"], types: ["Fairy"] },
    // Gen 9 (2)
    { id: 959, name: "Tinkaton", gen: 9, aliases: ["tinkatton"], types: ["Fairy", "Steel"] },
    { id: 937, name: "Ceruledge", gen: 9, aliases: ["ceruledg"], types: ["Fire", "Ghost"] }
  ],

  hard: [
    // Gen 1 (3)
    { id: 114, name: "Tangela", gen: 1, aliases: ["tangella"], types: ["Grass"] },
    { id: 139, name: "Omastar", gen: 1, aliases: ["omastarr"], types: ["Rock", "Water"] },
    { id: 122, name: "Mr. Mime", gen: 1, aliases: ["mr mime", "mrmime", "mister mime"], types: ["Psychic", "Fairy"] },
    // Gen 2 (3)
    { id: 205, name: "Forretress", gen: 2, aliases: ["foretress", "forretres"], types: ["Bug", "Steel"] },
    { id: 227, name: "Skarmory", gen: 2, aliases: ["skarmery"], types: ["Steel", "Flying"] },
    { id: 230, name: "Kingdra", gen: 2, aliases: ["kingdraa"], types: ["Water", "Dragon"] },
    // Gen 3 (3)
    { id: 344, name: "Claydol", gen: 3, aliases: ["claydoll"], types: ["Ground", "Psychic"] },
    { id: 346, name: "Cradily", gen: 3, aliases: ["cradilly"], types: ["Rock", "Grass"] },
    { id: 362, name: "Glalie", gen: 3, aliases: ["glaily"], types: ["Ice"] },
    // Gen 4 (3)
    { id: 437, name: "Bronzong", gen: 4, aliases: ["bronzongg"], types: ["Steel", "Psychic"] },
    { id: 452, name: "Drapion", gen: 4, aliases: ["drapionn"], types: ["Poison", "Dark"] },
    { id: 477, name: "Dusknoir", gen: 4, aliases: ["dusknoire"], types: ["Ghost"] },
    // Gen 5 (5)
    { id: 561, name: "Sigilyph", gen: 5, aliases: ["sigiliph", "sigylyph"], types: ["Psychic", "Flying"] },
    { id: 615, name: "Cryogonal", gen: 5, aliases: ["cryagonal", "criogonal"], types: ["Ice"] },
    { id: 604, name: "Eelektross", gen: 5, aliases: ["elektross", "eelektros", "electross"], types: ["Electric"] },
    { id: 556, name: "Maractus", gen: 5, aliases: ["maractas", "maracatus"], types: ["Grass"] },
    { id: 563, name: "Cofagrigus", gen: 5, aliases: ["cofagrigous"], types: ["Ghost"] },
    // Gen 6 (4)
    { id: 691, name: "Dragalge", gen: 6, aliases: ["dragalgae", "dragalgee"], types: ["Poison", "Dragon"] },
    { id: 687, name: "Malamar", gen: 6, aliases: ["malimar"], types: ["Dark", "Psychic"] },
    { id: 721, name: "Volcanion", gen: 6, aliases: ["volcanian", "volcaneon"], types: ["Fire", "Water"] },
    { id: 689, name: "Barbaracle", gen: 6, aliases: ["barbarcle"], types: ["Rock", "Water"] },
    // Gen 7 (3)
    { id: 781, name: "Dhelmise", gen: 7, aliases: ["delmise", "dhelmyse"], types: ["Ghost", "Grass"] },
    { id: 748, name: "Toxapex", gen: 7, aliases: ["toxapeks"], types: ["Poison", "Water"] },
    { id: 768, name: "Golisopod", gen: 7, aliases: ["golisipod"], types: ["Bug", "Water"] },
    // Gen 8 (3)
    { id: 867, name: "Runerigus", gen: 8, aliases: ["runeregus", "runerigous"], types: ["Ground", "Ghost"] },
    { id: 874, name: "Stonjourner", gen: 8, aliases: ["stonejourner", "stonjorner"], types: ["Rock"] },
    { id: 887, name: "Dragapult", gen: 8, aliases: ["dragapault"], types: ["Dragon", "Ghost"] },
    // Gen 9 (3)
    { id: 1000, name: "Gholdengo", gen: 9, aliases: ["goldengo"], types: ["Steel", "Ghost"] },
    { id: 970, name: "Glimmora", gen: 9, aliases: ["glimora"], types: ["Rock", "Poison"] },
    { id: 949, name: "Toedscruel", gen: 9, aliases: ["toadscruel"], types: ["Ground", "Grass"] }
  ]
};

/**
 * Extended Pokémon dictionary for realistic autocomplete suggestions.
 */
const EXTRA_AUTOCOMPLETE_POKEMON = [
  { name: "Ivysaur" },
  { name: "Venusaur" },
  { name: "Charmeleon", aliases: ["charmelion"] },
  { name: "Wartortle" },
  { name: "Caterpie" },
  { name: "Metapod" },
  { name: "Butterfree" },
  { name: "Weedle" },
  { name: "Beedrill" },
  { name: "Pidgey" },
  { name: "Pidgeotto" },
  { name: "Pidgeot" },
  { name: "Rattata" },
  { name: "Raticate" },
  { name: "Ekans" },
  { name: "Arbok" },
  { name: "Pichu" },
  { name: "Raichu" },
  { name: "Sandshrew" },
  { name: "Sandslash" },
  { name: "Nidoran♀", aliases: ["nidoran f", "nidoran female", "nidoran"] },
  { name: "Nidoran♂", aliases: ["nidoran m", "nidoran male"] },
  { name: "Nidoqueen" },
  { name: "Nidoking" },
  { name: "Clefairy" },
  { name: "Clefable" },
  { name: "Vulpix" },
  { name: "Ninetales", aliases: ["ninetails"] },
  { name: "Igglybuff" },
  { name: "Wigglytuff" },
  { name: "Zubat" },
  { name: "Golbat" },
  { name: "Crobat" },
  { name: "Oddish" },
  { name: "Gloom" },
  { name: "Vileplume" },
  { name: "Diglett" },
  { name: "Dugtrio" },
  { name: "Persian" },
  { name: "Golduck" },
  { name: "Mankey" },
  { name: "Primeape" },
  { name: "Growlithe" },
  { name: "Arcanine" },
  { name: "Poliwag" },
  { name: "Poliwhirl" },
  { name: "Poliwrath" },
  { name: "Abra" },
  { name: "Kadabra" },
  { name: "Machop" },
  { name: "Machoke" },
  { name: "Machamp" },
  { name: "Geodude" },
  { name: "Graveler" },
  { name: "Golem" },
  { name: "Ponyta" },
  { name: "Rapidash" },
  { name: "Slowpoke" },
  { name: "Slowbro" },
  { name: "Magnemite" },
  { name: "Magneton" },
  { name: "Magnezone" },
  { name: "Farfetch'd", aliases: ["farfetchd", "farfetch d"] },
  { name: "Doduo" },
  { name: "Dodrio" },
  { name: "Grimer" },
  { name: "Muk" },
  { name: "Shellder" },
  { name: "Cloyster" },
  { name: "Gastly", aliases: ["ghastly"] },
  { name: "Haunter" },
  { name: "Onix", aliases: ["onyx"] },
  { name: "Steelix" },
  { name: "Drowzee" },
  { name: "Hypno" },
  { name: "Krabby" },
  { name: "Kingler" },
  { name: "Voltorb" },
  { name: "Electrode" },
  { name: "Exeggcute" },
  { name: "Exeggutor" },
  { name: "Cubone" },
  { name: "Marowak" },
  { name: "Hitmonlee" },
  { name: "Hitmonchan" },
  { name: "Koffing" },
  { name: "Weezing" },
  { name: "Rhyhorn" },
  { name: "Rhydon" },
  { name: "Chansey" },
  { name: "Blissey" },
  { name: "Kangaskhan" },
  { name: "Horsea" },
  { name: "Seadra" },
  { name: "Staryu" },
  { name: "Starmie" },
  { name: "Mime Jr.", aliases: ["mime jr", "mime junior"] },
  { name: "Scyther" },
  { name: "Electabuzz" },
  { name: "Magmar" },
  { name: "Pinsir" },
  { name: "Tauros" },
  { name: "Magikarp" },
  { name: "Ditto" },
  { name: "Vaporeon" },
  { name: "Jolteon" },
  { name: "Flareon" },
  { name: "Espeon" },
  { name: "Leafeon" },
  { name: "Glaceon" },
  { name: "Porygon" },
  { name: "Porygon2", aliases: ["porygon 2"] },
  { name: "Porygon-Z", aliases: ["porygon z", "porygonz"] },
  { name: "Omanyte" },
  { name: "Kabutops" },
  { name: "Aerodactyl" },
  { name: "Munchlax" },
  { name: "Articuno" },
  { name: "Zapdos" },
  { name: "Moltres" },
  { name: "Dratini" },
  { name: "Dragonair" },
  { name: "Mew" },
  { name: "Typhlosion" },
  { name: "Totodile" },
  { name: "Feraligatr" },
  { name: "Togekiss" },
  { name: "Ampharos" },
  { name: "Marill" },
  { name: "Azumarill" },
  { name: "Sudowoodo" },
  { name: "Wobbuffet" },
  { name: "Pineco" },
  { name: "Heracross" },
  { name: "Houndoom" },
  { name: "Ho-Oh", aliases: ["ho oh", "hooh"] },
  { name: "Celebi" },
  { name: "Sceptile" },
  { name: "Swampert" },
  { name: "Ralts" },
  { name: "Kirlia" },
  { name: "Gallade" },
  { name: "Sableye" },
  { name: "Mawile" },
  { name: "Aggron" },
  { name: "Flygon" },
  { name: "Altaria" },
  { name: "Baltoy" },
  { name: "Lileep" },
  { name: "Milotic" },
  { name: "Absol" },
  { name: "Snorunt" },
  { name: "Froslass" },
  { name: "Salamence" },
  { name: "Latias" },
  { name: "Latios" },
  { name: "Kyogre" },
  { name: "Groudon" },
  { name: "Jirachi" },
  { name: "Deoxys" },
  { name: "Torterra" },
  { name: "Infernape" },
  { name: "Empoleon" },
  { name: "Roserade" },
  { name: "Bronzor" },
  { name: "Riolu" },
  { name: "Skorupi" },
  { name: "Weavile" },
  { name: "Tangrowth" },
  { name: "Dusclops" },
  { name: "Dialga" },
  { name: "Palkia" },
  { name: "Giratina" },
  { name: "Arceus" },
  { name: "Yamask" },
  { name: "Tynamo" },
  { name: "Eelektrik" },
  { name: "Hydreigon" },
  { name: "Volcarona" },
  { name: "Chespin" },
  { name: "Delphox" },
  { name: "Aegislash" },
  { name: "Inkay" },
  { name: "Binacle" },
  { name: "Skrelp" },
  { name: "Goodra" },
  { name: "Noivern" },
  { name: "Xerneas" },
  { name: "Yveltal" },
  { name: "Zygarde" },
  { name: "Litten" },
  { name: "Popplio" },
  { name: "Primarina" },
  { name: "Lycanroc" },
  { name: "Mareanie" },
  { name: "Wimpod" },
  { name: "Solgaleo" },
  { name: "Lunala" },
  { name: "Sobble" },
  { name: "Cinderace" },
  { name: "Toxtricity" },
  { name: "Dreepy" },
  { name: "Zamazenta" },
  { name: "Quaxly" },
  { name: "Meowscarada" },
  { name: "Skeledirge" },
  { name: "Armarouge" },
  { name: "Toedscool" },
  { name: "Glimmet" },
  { name: "Gimmighoul" },
  { name: "Koraidon" },
  { name: "Miraidon" }
];

function buildAutocompleteRegistry() {
  const map = new Map();

  const addEntry = (entry) => {
    const key = entry.name.toLowerCase();
    const existing = map.get(key);
    const aliases = Array.isArray(entry.aliases) ? entry.aliases : [];
    if (existing) {
      const mergedAliases = new Set([...existing.aliases, ...aliases]);
      existing.aliases = Array.from(mergedAliases);
    } else {
      map.set(key, {
        name: entry.name,
        aliases: [...aliases]
      });
    }
  };

  Object.values(POKEMON_CHALLENGES).forEach((list) => list.forEach(addEntry));
  EXTRA_AUTOCOMPLETE_POKEMON.forEach(addEntry);

  return Array.from(map.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

const POKEMON_AUTOCOMPLETE_LIST = buildAutocompleteRegistry();