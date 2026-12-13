/* ==========================================================================
   Pokémon Shadow Challenge — Dataset & Autocomplete Registry
   ==========================================================================
   To add or change Pokémon:
   - Edit the `easy`, `medium`, or `hard` arrays in `POKEMON_CHALLENGES`.
   - Each difficulty must contain 10 Pokémon objects with:
       id: National Pokédex number (used to load official artwork)
       name: Canonical display name
       aliases: Optional array of accepted alternative spellings
       types: Array of Pokémon types (shown on reveal)
   - Official artwork is loaded from the public PokeAPI sprites repository:
     https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{id}.png
   ========================================================================== */

const ARTWORK_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";

function getPokemonArtworkUrl(id) {
  return `${ARTWORK_BASE_URL}/${id}.png`;
}

const DIFFICULTY_CONFIG = {
  easy: {
    key: "easy",
    label: "Easy",
    pointsPerQuestion: 10,
    maxScore: 100,
    useSilhouette: false,
    description:
      "Full-colour official artwork of iconic Pokémon. Perfect for warming up your Pokédex memory."
  },
  medium: {
    key: "medium",
    label: "Medium",
    pointsPerQuestion: 20,
    maxScore: 200,
    useSilhouette: true,
    description:
      "Classic black silhouettes of fan-favourite Pokémon with distinctive outlines."
  },
  hard: {
    key: "hard",
    label: "Hard",
    pointsPerQuestion: 30,
    maxScore: 300,
    useSilhouette: true,
    description:
      "Tricky black silhouettes of rarer, complex Pokémon to test true Pokémon Masters."
  }
};

const POKEMON_CHALLENGES = {
  easy: [
    {
      id: 25,
      name: "Pikachu",
      aliases: ["pika", "pikachuu"],
      types: ["Electric"]
    },
    {
      id: 1,
      name: "Bulbasaur",
      aliases: ["bulba", "bulbasor"],
      types: ["Grass", "Poison"]
    },
    {
      id: 4,
      name: "Charmander",
      aliases: ["charmandar"],
      types: ["Fire"]
    },
    {
      id: 7,
      name: "Squirtle",
      aliases: ["squirtel", "squrtle"],
      types: ["Water"]
    },
    {
      id: 39,
      name: "Jigglypuff",
      aliases: ["jiggly puff", "jiglypuff"],
      types: ["Normal", "Fairy"]
    },
    {
      id: 52,
      name: "Meowth",
      aliases: ["meouth"],
      types: ["Normal"]
    },
    {
      id: 54,
      name: "Psyduck",
      aliases: ["psy duck", "syduck"],
      types: ["Water"]
    },
    {
      id: 133,
      name: "Eevee",
      aliases: ["evee", "eeve"],
      types: ["Normal"]
    },
    {
      id: 143,
      name: "Snorlax",
      aliases: ["snorelax"],
      types: ["Normal"]
    },
    {
      id: 6,
      name: "Charizard",
      aliases: ["charzard", "charazard"],
      types: ["Fire", "Flying"]
    }
  ],

  medium: [
    {
      id: 94,
      name: "Gengar",
      aliases: ["genger"],
      types: ["Ghost", "Poison"]
    },
    {
      id: 448,
      name: "Lucario",
      aliases: ["lucaro"],
      types: ["Fighting", "Steel"]
    },
    {
      id: 150,
      name: "Mewtwo",
      aliases: ["mew two", "mew2", "mew 2"],
      types: ["Psychic"]
    },
    {
      id: 130,
      name: "Gyarados",
      aliases: ["gyrados", "garados", "gyaradoss"],
      types: ["Water", "Flying"]
    },
    {
      id: 131,
      name: "Lapras",
      aliases: ["laprass"],
      types: ["Water", "Ice"]
    },
    {
      id: 149,
      name: "Dragonite",
      aliases: ["dragonight"],
      types: ["Dragon", "Flying"]
    },
    {
      id: 197,
      name: "Umbreon",
      aliases: ["umbrion"],
      types: ["Dark"]
    },
    {
      id: 212,
      name: "Scizor",
      aliases: ["scisor", "sizzor"],
      types: ["Bug", "Steel"]
    },
    {
      id: 282,
      name: "Gardevoir",
      aliases: ["gardevior", "gardivoir"],
      types: ["Psychic", "Fairy"]
    },
    {
      id: 384,
      name: "Rayquaza",
      aliases: ["rayquazza", "raquaza"],
      types: ["Dragon", "Flying"]
    }
  ],

  hard: [
    {
      id: 561,
      name: "Sigilyph",
      aliases: ["sigiliph", "sigylyph"],
      types: ["Psychic", "Flying"]
    },
    {
      id: 615,
      name: "Cryogonal",
      aliases: ["cryagonal", "criogonal"],
      types: ["Ice"]
    },
    {
      id: 604,
      name: "Eelektross",
      aliases: ["elektross", "eelektros", "electross"],
      types: ["Electric"]
    },
    {
      id: 691,
      name: "Dragalge",
      aliases: ["dragalgae", "dragalgee"],
      types: ["Poison", "Dragon"]
    },
    {
      id: 781,
      name: "Dhelmise",
      aliases: ["delmise", "dhelmyse"],
      types: ["Ghost", "Grass"]
    },
    {
      id: 867,
      name: "Runerigus",
      aliases: ["runeregus", "runerigous"],
      types: ["Ground", "Ghost"]
    },
    {
      id: 687,
      name: "Malamar",
      aliases: ["malimar"],
      types: ["Dark", "Psychic"]
    },
    {
      id: 556,
      name: "Maractus",
      aliases: ["maractas", "maracatus"],
      types: ["Grass"]
    },
    {
      id: 874,
      name: "Stonjourner",
      aliases: ["stonejourner", "stonjorner"],
      types: ["Rock"]
    },
    {
      id: 721,
      name: "Volcanion",
      aliases: ["volcanian", "volcaneon"],
      types: ["Fire", "Water"]
    }
  ]
};

/**
 * Extended Pokémon dictionary for realistic autocomplete suggestions.
 * Includes evolutionary relatives, popular Pokémon across generations,
 * and Pokémon with punctuation/alternative spellings.
 */
const EXTRA_AUTOCOMPLETE_POKEMON = [
  { name: "Ivysaur" },
  { name: "Venusaur" },
  { name: "Charmeleon", aliases: ["charmelion"] },
  { name: "Wartortle" },
  { name: "Blastoise" },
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
  { name: "Alakazam" },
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
  { name: "Kingdra" },
  { name: "Staryu" },
  { name: "Starmie" },
  { name: "Mr. Mime", aliases: ["mr mime", "mrmime", "mister mime"] },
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
  { name: "Sylveon" },
  { name: "Porygon" },
  { name: "Porygon2", aliases: ["porygon 2"] },
  { name: "Porygon-Z", aliases: ["porygon z", "porygonz"] },
  { name: "Aerodactyl" },
  { name: "Munchlax" },
  { name: "Articuno" },
  { name: "Zapdos" },
  { name: "Moltres" },
  { name: "Dratini" },
  { name: "Dragonair" },
  { name: "Mew" },
  { name: "Chikorita" },
  { name: "Cyndaquil" },
  { name: "Typhlosion" },
  { name: "Totodile" },
  { name: "Feraligatr" },
  { name: "Togepi" },
  { name: "Togekiss" },
  { name: "Ampharos" },
  { name: "Marill" },
  { name: "Azumarill" },
  { name: "Sudowoodo" },
  { name: "Wobbuffet" },
  { name: "Heracross" },
  { name: "Houndoom" },
  { name: "Tyranitar" },
  { name: "Lugia" },
  { name: "Ho-Oh", aliases: ["ho oh", "hooh"] },
  { name: "Celebi" },
  { name: "Treecko" },
  { name: "Sceptile" },
  { name: "Torchic" },
  { name: "Blaziken" },
  { name: "Mudkip" },
  { name: "Swampert" },
  { name: "Ralts" },
  { name: "Kirlia" },
  { name: "Gallade" },
  { name: "Sableye" },
  { name: "Mawile" },
  { name: "Aggron" },
  { name: "Flygon" },
  { name: "Altaria" },
  { name: "Milotic" },
  { name: "Absol" },
  { name: "Salamence" },
  { name: "Metagross" },
  { name: "Latias" },
  { name: "Latios" },
  { name: "Kyogre" },
  { name: "Groudon" },
  { name: "Jirachi" },
  { name: "Deoxys" },
  { name: "Turtwig" },
  { name: "Torterra" },
  { name: "Chimchar" },
  { name: "Infernape" },
  { name: "Piplup" },
  { name: "Empoleon" },
  { name: "Luxray" },
  { name: "Roserade" },
  { name: "Garchomp" },
  { name: "Riolu" },
  { name: "Weavile" },
  { name: "Darkrai" },
  { name: "Dialga" },
  { name: "Palkia" },
  { name: "Giratina" },
  { name: "Arceus" },
  { name: "Snivy" },
  { name: "Tepig" },
  { name: "Oshawott" },
  { name: "Zoroark" },
  { name: "Chandelure" },
  { name: "Haxorus" },
  { name: "Hydreigon" },
  { name: "Volcarona" },
  { name: "Tynamo" },
  { name: "Eelektrik" },
  { name: "Cofagrigus" },
  { name: "Yamask" },
  { name: "Froakie" },
  { name: "Greninja" },
  { name: "Inkay" },
  { name: "Skrelp" },
  { name: "Aegislash" },
  { name: "Goodra" },
  { name: "Noivern" },
  { name: "Xerneas" },
  { name: "Yveltal" },
  { name: "Zygarde" },
  { name: "Rowlet" },
  { name: "Decidueye" },
  { name: "Litten" },
  { name: "Incineroar" },
  { name: "Popplio" },
  { name: "Mimikyu" },
  { name: "Lycanroc" },
  { name: "Toxapex" },
  { name: "Golisopod" },
  { name: "Solgaleo" },
  { name: "Lunala" },
  { name: "Grookey" },
  { name: "Scorbunny" },
  { name: "Sobble" },
  { name: "Corviknight" },
  { name: "Toxtricity" },
  { name: "Dragapult" },
  { name: "Zacian" },
  { name: "Zamazenta" },
  { name: "Sprigatito" },
  { name: "Fuecoco" },
  { name: "Quaxly" },
  { name: "Tinkaton" },
  { name: "Ceruledge" },
  { name: "Gholdengo" },
  { name: "Koraidon" },
  { name: "Miraidon" }
];

/**
 * Build a unified, deduplicated, alphabetically sorted autocomplete registry
 * combining all 30 challenge Pokémon and the extended Pokédex list.
 */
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