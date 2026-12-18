const APP_VERSION = "v3.9.8";

/* ==========================================================================
   Pokémon Shadow Challenge — Dataset, Tiers, Evolution Catalog & Shops (v2.0.0)
   ========================================================================== */

const ARTWORK_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";

function getPokemonArtworkUrl(id) {
  return `${ARTWORK_BASE_URL}/${id}.png`;
}

const HINTS_PER_GAME = 3;

const MAX_PLAYER_LEVEL = 100;

/**
 * Cumulative XP required to reach a given level (1..100):
 * Lvl 1 = 0 XP
 * Lvl 2..10: +100 XP per level (Lvl 2 = 100, Lvl 3 = 200, ..., Lvl 10 = 900)
 * Lvl 11..20: +200 XP per level (Lvl 11 = 1100, ..., Lvl 20 = 2900)
 * Lvl 21..30: +300 XP per level, ..., Lvl 91..100: +1000 XP per level.
 */
function getXpForLevel(level) {
  const clamped = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(level)));
  let total = 0;
  for (let lvl = 2; lvl <= clamped; lvl += 1) {
    total += Math.ceil(lvl / 10) * 100;
  }
  return total;
}

function getLevelInfo(totalXp) {
  const xp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  let currentLevelXp = 0;

  for (let nextLvl = 2; nextLvl <= MAX_PLAYER_LEVEL; nextLvl += 1) {
    const step = Math.ceil(nextLvl / 10) * 100;
    if (xp >= currentLevelXp + step) {
      currentLevelXp += step;
      level = nextLvl;
    } else {
      const nextLevelXp = currentLevelXp + step;
      const xpIntoLevel = xp - currentLevelXp;
      return {
        level,
        maxLevel: MAX_PLAYER_LEVEL,
        isMaxLevel: false,
        totalXp: xp,
        currentLevelXp,
        nextLevelXp,
        xpIntoLevel,
        xpNeededForNext: step,
        progressPct: Math.min(100, Math.floor((xpIntoLevel / step) * 100))
      };
    }
  }

  return {
    level: MAX_PLAYER_LEVEL,
    maxLevel: MAX_PLAYER_LEVEL,
    isMaxLevel: true,
    totalXp: xp,
    currentLevelXp,
    nextLevelXp: currentLevelXp,
    xpIntoLevel: 0,
    xpNeededForNext: 0,
    progressPct: 100
  };
}

const RANKED_BADGES = [
  { key: "trainer", name: "Trainer", minXp: 500, icon: "🧢" },
  { key: "gym-leader", name: "Gym Leader", minXp: 1000, icon: "🏅" },
  { key: "elite4", name: "Elite 4", minXp: 2000, icon: "⚔️" },
  { key: "champion", name: "Champion", minXp: 3000, icon: "🏆" },
  { key: "ranked-master", name: "Master", minXp: 5000, icon: "👑" }
];

const RARITY_ORDER = ["mythical", "legendary", "rare", "epic", "common"];

const RARITY_META = {
  common: { key: "common", label: "Common" },
  epic: { key: "epic", label: "Epic" },
  rare: { key: "rare", label: "Rare" },
  legendary: { key: "legendary", label: "Legendary" },
  mythical: { key: "mythical", label: "Mythical" }
};

const POKEMON_TYPES = [
  "Fire", "Water", "Grass", "Electric", "Psychic", "Ghost",
  "Dragon", "Dark", "Fairy", "Steel", "Fighting", "Ice",
  "Rock", "Ground", "Poison", "Bug", "Flying", "Normal"
];

/**
 * Collectible Pokémon Evolution Chains (100% verified PokeAPI IDs, Gen 1–9).
 * Each chain array is ordered [stage1, stage2?, stage3?].
 */
const EVOLUTION_CHAIN_SPECS = [
  // ================= COMMON CHAINS (Starters & Classics) =================
  { chainId: "bulbasaur", rarity: "common", gen: 1, stages: [
    { id: 1, name: "Bulbasaur", types: ["Grass", "Poison"] },
    { id: 2, name: "Ivysaur", types: ["Grass", "Poison"] },
    { id: 3, name: "Venusaur", types: ["Grass", "Poison"] }
  ]},
  { chainId: "charmander", rarity: "common", gen: 1, stages: [
    { id: 4, name: "Charmander", types: ["Fire"] },
    { id: 5, name: "Charmeleon", types: ["Fire"] },
    { id: 6, name: "Charizard", types: ["Fire", "Flying"] }
  ]},
  { chainId: "squirtle", rarity: "common", gen: 1, stages: [
    { id: 7, name: "Squirtle", types: ["Water"] },
    { id: 8, name: "Wartortle", types: ["Water"] },
    { id: 9, name: "Blastoise", types: ["Water"] }
  ]},
  { chainId: "pikachu", rarity: "common", gen: 1, stages: [
    { id: 172, name: "Pichu", types: ["Electric"] },
    { id: 25, name: "Pikachu", types: ["Electric"] },
    { id: 26, name: "Raichu", types: ["Electric"] }
  ]},
  { chainId: "jigglypuff", rarity: "common", gen: 1, stages: [
    { id: 174, name: "Igglybuff", types: ["Normal", "Fairy"] },
    { id: 39, name: "Jigglypuff", types: ["Normal", "Fairy"] },
    { id: 40, name: "Wigglytuff", types: ["Normal", "Fairy"] }
  ]},
  { chainId: "meowth", rarity: "common", gen: 1, stages: [
    { id: 52, name: "Meowth", types: ["Normal"] },
    { id: 53, name: "Persian", types: ["Normal"] }
  ]},
  { chainId: "psyduck", rarity: "common", gen: 1, stages: [
    { id: 54, name: "Psyduck", types: ["Water"] },
    { id: 55, name: "Golduck", types: ["Water"] }
  ]},
  { chainId: "growlithe", rarity: "common", gen: 1, stages: [
    { id: 58, name: "Growlithe", types: ["Fire"] },
    { id: 59, name: "Arcanine", types: ["Fire"] }
  ]},
  { chainId: "abra", rarity: "common", gen: 1, stages: [
    { id: 63, name: "Abra", types: ["Psychic"] },
    { id: 64, name: "Kadabra", types: ["Psychic"] },
    { id: 65, name: "Alakazam", types: ["Psychic"] }
  ]},
  { chainId: "machop", rarity: "common", gen: 1, stages: [
    { id: 66, name: "Machop", types: ["Fighting"] },
    { id: 67, name: "Machoke", types: ["Fighting"] },
    { id: 68, name: "Machamp", types: ["Fighting"] }
  ]},
  { chainId: "gastly", rarity: "common", gen: 1, stages: [
    { id: 92, name: "Gastly", types: ["Ghost", "Poison"] },
    { id: 93, name: "Haunter", types: ["Ghost", "Poison"] },
    { id: 94, name: "Gengar", types: ["Ghost", "Poison"] }
  ]},
  { chainId: "magikarp", rarity: "common", gen: 1, stages: [
    { id: 129, name: "Magikarp", types: ["Water"] },
    { id: 130, name: "Gyarados", types: ["Water", "Flying"] }
  ]},
  { chainId: "eevee", rarity: "common", gen: 1, stages: [
    { id: 133, name: "Eevee", types: ["Normal"] },
    { id: 197, name: "Umbreon", types: ["Dark"] }
  ]},
  { chainId: "chikorita", rarity: "common", gen: 2, stages: [
    { id: 152, name: "Chikorita", types: ["Grass"] },
    { id: 153, name: "Bayleef", types: ["Grass"] },
    { id: 154, name: "Meganium", types: ["Grass"] }
  ]},
  { chainId: "cyndaquil", rarity: "common", gen: 2, stages: [
    { id: 155, name: "Cyndaquil", types: ["Fire"] },
    { id: 156, name: "Quilava", types: ["Fire"] },
    { id: 157, name: "Typhlosion", types: ["Fire"] }
  ]},
  { chainId: "totodile", rarity: "common", gen: 2, stages: [
    { id: 158, name: "Totodile", types: ["Water"] },
    { id: 159, name: "Croconaw", types: ["Water"] },
    { id: 160, name: "Feraligatr", types: ["Water"] }
  ]},
  { chainId: "togepi", rarity: "common", gen: 2, stages: [
    { id: 175, name: "Togepi", types: ["Fairy"] },
    { id: 176, name: "Togetic", types: ["Fairy", "Flying"] },
    { id: 468, name: "Togekiss", types: ["Fairy", "Flying"] }
  ]},
  { chainId: "scyther", rarity: "common", gen: 2, stages: [
    { id: 123, name: "Scyther", types: ["Bug", "Flying"] },
    { id: 212, name: "Scizor", types: ["Bug", "Steel"] }
  ]},
  { chainId: "treecko", rarity: "common", gen: 3, stages: [
    { id: 252, name: "Treecko", types: ["Grass"] },
    { id: 253, name: "Grovyle", types: ["Grass"] },
    { id: 254, name: "Sceptile", types: ["Grass"] }
  ]},
  { chainId: "torchic", rarity: "common", gen: 3, stages: [
    { id: 255, name: "Torchic", types: ["Fire"] },
    { id: 256, name: "Combusken", types: ["Fire", "Fighting"] },
    { id: 257, name: "Blaziken", types: ["Fire", "Fighting"] }
  ]},
  { chainId: "mudkip", rarity: "common", gen: 3, stages: [
    { id: 258, name: "Mudkip", types: ["Water"] },
    { id: 259, name: "Marshtomp", types: ["Water", "Ground"] },
    { id: 260, name: "Swampert", types: ["Water", "Ground"] }
  ]},
  { chainId: "ralts", rarity: "common", gen: 3, stages: [
    { id: 280, name: "Ralts", types: ["Psychic", "Fairy"] },
    { id: 281, name: "Kirlia", types: ["Psychic", "Fairy"] },
    { id: 282, name: "Gardevoir", types: ["Psychic", "Fairy"] }
  ]},
  { chainId: "turtwig", rarity: "common", gen: 4, stages: [
    { id: 387, name: "Turtwig", types: ["Grass"] },
    { id: 388, name: "Grotle", types: ["Grass"] },
    { id: 389, name: "Torterra", types: ["Grass", "Ground"] }
  ]},
  { chainId: "chimchar", rarity: "common", gen: 4, stages: [
    { id: 390, name: "Chimchar", types: ["Fire"] },
    { id: 391, name: "Monferno", types: ["Fire", "Fighting"] },
    { id: 392, name: "Infernape", types: ["Fire", "Fighting"] }
  ]},
  { chainId: "piplup", rarity: "common", gen: 4, stages: [
    { id: 393, name: "Piplup", types: ["Water"] },
    { id: 394, name: "Prinplup", types: ["Water"] },
    { id: 395, name: "Empoleon", types: ["Water", "Steel"] }
  ]},
  { chainId: "shinx", rarity: "common", gen: 4, stages: [
    { id: 403, name: "Shinx", types: ["Electric"] },
    { id: 404, name: "Luxio", types: ["Electric"] },
    { id: 405, name: "Luxray", types: ["Electric"] }
  ]},
  { chainId: "snivy", rarity: "common", gen: 5, stages: [
    { id: 495, name: "Snivy", types: ["Grass"] },
    { id: 496, name: "Servine", types: ["Grass"] },
    { id: 497, name: "Serperior", types: ["Grass"] }
  ]},
  { chainId: "tepig", rarity: "common", gen: 5, stages: [
    { id: 498, name: "Tepig", types: ["Fire"] },
    { id: 499, name: "Pignite", types: ["Fire", "Fighting"] },
    { id: 500, name: "Emboar", types: ["Fire", "Fighting"] }
  ]},
  { chainId: "oshawott", rarity: "common", gen: 5, stages: [
    { id: 501, name: "Oshawott", types: ["Water"] },
    { id: 502, name: "Dewott", types: ["Water"] },
    { id: 503, name: "Samurott", types: ["Water"] }
  ]},
  { chainId: "zorua", rarity: "common", gen: 5, stages: [
    { id: 570, name: "Zorua", types: ["Dark"] },
    { id: 571, name: "Zoroark", types: ["Dark"] }
  ]},
  { chainId: "litwick", rarity: "common", gen: 5, stages: [
    { id: 607, name: "Litwick", types: ["Ghost", "Fire"] },
    { id: 608, name: "Lampent", types: ["Ghost", "Fire"] },
    { id: 609, name: "Chandelure", types: ["Ghost", "Fire"] }
  ]},
  { chainId: "chespin", rarity: "common", gen: 6, stages: [
    { id: 650, name: "Chespin", types: ["Grass"] },
    { id: 651, name: "Quilladin", types: ["Grass"] },
    { id: 652, name: "Chesnaught", types: ["Grass", "Fighting"] }
  ]},
  { chainId: "fennekin", rarity: "common", gen: 6, stages: [
    { id: 653, name: "Fennekin", types: ["Fire"] },
    { id: 654, name: "Braixen", types: ["Fire"] },
    { id: 655, name: "Delphox", types: ["Fire", "Psychic"] }
  ]},
  { chainId: "froakie", rarity: "common", gen: 6, stages: [
    { id: 656, name: "Froakie", types: ["Water"] },
    { id: 657, name: "Frogadier", types: ["Water"] },
    { id: 658, name: "Greninja", types: ["Water", "Dark"] }
  ]},
  { chainId: "honedge", rarity: "common", gen: 6, stages: [
    { id: 679, name: "Honedge", types: ["Steel", "Ghost"] },
    { id: 680, name: "Doublade", types: ["Steel", "Ghost"] },
    { id: 681, name: "Aegislash", types: ["Steel", "Ghost"] }
  ]},
  { chainId: "rowlet", rarity: "common", gen: 7, stages: [
    { id: 722, name: "Rowlet", types: ["Grass", "Flying"] },
    { id: 723, name: "Dartrix", types: ["Grass", "Flying"] },
    { id: 724, name: "Decidueye", types: ["Grass", "Ghost"] }
  ]},
  { chainId: "litten", rarity: "common", gen: 7, stages: [
    { id: 725, name: "Litten", types: ["Fire"] },
    { id: 726, name: "Torracat", types: ["Fire"] },
    { id: 727, name: "Incineroar", types: ["Fire", "Dark"] }
  ]},
  { chainId: "popplio", rarity: "common", gen: 7, stages: [
    { id: 728, name: "Popplio", types: ["Water"] },
    { id: 729, name: "Brionne", types: ["Water"] },
    { id: 730, name: "Primarina", types: ["Water", "Fairy"] }
  ]},
  { chainId: "rockruff", rarity: "common", gen: 7, stages: [
    { id: 744, name: "Rockruff", types: ["Rock"] },
    { id: 745, name: "Lycanroc", types: ["Rock"] }
  ]},
  { chainId: "lycanroc_midnight", rarity: "epic", gen: 7, stages: [
    { id: 10126, name: "Lycanroc (Midnight)", types: ["Rock"] }
  ]},
  { chainId: "lycanroc_dusk", rarity: "epic", gen: 7, stages: [
    { id: 10152, name: "Lycanroc (Dusk)", types: ["Rock"] }
  ]},
  { chainId: "grookey", rarity: "common", gen: 8, stages: [
    { id: 810, name: "Grookey", types: ["Grass"] },
    { id: 811, name: "Thwackey", types: ["Grass"] },
    { id: 812, name: "Rillaboom", types: ["Grass"] }
  ]},
  { chainId: "scorbunny", rarity: "common", gen: 8, stages: [
    { id: 813, name: "Scorbunny", types: ["Fire"] },
    { id: 814, name: "Raboot", types: ["Fire"] },
    { id: 815, name: "Cinderace", types: ["Fire"] }
  ]},
  { chainId: "sobble", rarity: "common", gen: 8, stages: [
    { id: 816, name: "Sobble", types: ["Water"] },
    { id: 817, name: "Drizzile", types: ["Water"] },
    { id: 818, name: "Inteleon", types: ["Water"] }
  ]},
  { chainId: "rookidee", rarity: "common", gen: 8, stages: [
    { id: 821, name: "Rookidee", types: ["Flying"] },
    { id: 822, name: "Corvisquire", types: ["Flying"] },
    { id: 823, name: "Corviknight", types: ["Flying", "Steel"] }
  ]},
  { chainId: "sprigatito", rarity: "common", gen: 9, stages: [
    { id: 906, name: "Sprigatito", types: ["Grass"] },
    { id: 907, name: "Floragato", types: ["Grass"] },
    { id: 908, name: "Meowscarada", types: ["Grass", "Dark"] }
  ]},
  { chainId: "fuecoco", rarity: "common", gen: 9, stages: [
    { id: 909, name: "Fuecoco", types: ["Fire"] },
    { id: 910, name: "Crocalor", types: ["Fire"] },
    { id: 911, name: "Skeledirge", types: ["Fire", "Ghost"] }
  ]},
  { chainId: "quaxly", rarity: "common", gen: 9, stages: [
    { id: 912, name: "Quaxly", types: ["Water"] },
    { id: 913, name: "Quaxwell", types: ["Water"] },
    { id: 914, name: "Quaquaval", types: ["Water", "Fighting"] }
  ]},
  { chainId: "tinkatink", rarity: "common", gen: 9, stages: [
    { id: 957, name: "Tinkatink", types: ["Fairy", "Steel"] },
    { id: 958, name: "Tinkatuff", types: ["Fairy", "Steel"] },
    { id: 959, name: "Tinkaton", types: ["Fairy", "Steel"] }
  ]},
  { chainId: "charcadet", rarity: "common", gen: 9, stages: [
    { id: 935, name: "Charcadet", types: ["Fire"] },
    { id: 937, name: "Ceruledge", types: ["Fire", "Ghost"] }
  ]},

  // ================= EPIC CHAINS (Pseudo-Legendaries & Powerhouses) =================
  { chainId: "dratini", rarity: "epic", gen: 1, stages: [
    { id: 147, name: "Dratini", types: ["Dragon"] },
    { id: 148, name: "Dragonair", types: ["Dragon"] },
    { id: 149, name: "Dragonite", types: ["Dragon", "Flying"] }
  ]},
  { chainId: "larvitar", rarity: "epic", gen: 2, stages: [
    { id: 246, name: "Larvitar", types: ["Rock", "Ground"] },
    { id: 247, name: "Pupitar", types: ["Rock", "Ground"] },
    { id: 248, name: "Tyranitar", types: ["Rock", "Dark"] }
  ]},
  { chainId: "bagon", rarity: "epic", gen: 3, stages: [
    { id: 371, name: "Bagon", types: ["Dragon"] },
    { id: 372, name: "Shelgon", types: ["Dragon"] },
    { id: 373, name: "Salamence", types: ["Dragon", "Flying"] }
  ]},
  { chainId: "beldum", rarity: "epic", gen: 3, stages: [
    { id: 374, name: "Beldum", types: ["Steel", "Psychic"] },
    { id: 375, name: "Metang", types: ["Steel", "Psychic"] },
    { id: 376, name: "Metagross", types: ["Steel", "Psychic"] }
  ]},
  { chainId: "gible", rarity: "epic", gen: 4, stages: [
    { id: 443, name: "Gible", types: ["Dragon", "Ground"] },
    { id: 444, name: "Gabite", types: ["Dragon", "Ground"] },
    { id: 445, name: "Garchomp", types: ["Dragon", "Ground"] }
  ]},
  { chainId: "riolu", rarity: "epic", gen: 4, stages: [
    { id: 447, name: "Riolu", types: ["Fighting"] },
    { id: 448, name: "Lucario", types: ["Fighting", "Steel"] }
  ]},
  { chainId: "axew", rarity: "epic", gen: 5, stages: [
    { id: 610, name: "Axew", types: ["Dragon"] },
    { id: 611, name: "Fraxure", types: ["Dragon"] },
    { id: 612, name: "Haxorus", types: ["Dragon"] }
  ]},
  { chainId: "deino", rarity: "epic", gen: 5, stages: [
    { id: 633, name: "Deino", types: ["Dark", "Dragon"] },
    { id: 634, name: "Zweilous", types: ["Dark", "Dragon"] },
    { id: 635, name: "Hydreigon", types: ["Dark", "Dragon"] }
  ]},
  { chainId: "goomy", rarity: "epic", gen: 6, stages: [
    { id: 704, name: "Goomy", types: ["Dragon"] },
    { id: 705, name: "Sliggoo", types: ["Dragon"] },
    { id: 706, name: "Goodra", types: ["Dragon"] }
  ]},
  { chainId: "dreepy", rarity: "epic", gen: 8, stages: [
    { id: 885, name: "Dreepy", types: ["Dragon", "Ghost"] },
    { id: 886, name: "Drakloak", types: ["Dragon", "Ghost"] },
    { id: 887, name: "Dragapult", types: ["Dragon", "Ghost"] }
  ]},
  { chainId: "frigibax", rarity: "epic", gen: 9, stages: [
    { id: 996, name: "Frigibax", types: ["Dragon", "Ice"] },
    { id: 997, name: "Arctibax", types: ["Dragon", "Ice"] },
    { id: 998, name: "Baxcalibur", types: ["Dragon", "Ice"] }
  ]},

  // ================= RARE (Iconic Rare & Single-Stage) =================
  { chainId: "lapras", rarity: "rare", gen: 1, stages: [
    { id: 131, name: "Lapras", types: ["Water", "Ice"] }
  ]},
  { chainId: "snorlax", rarity: "rare", gen: 1, stages: [
    { id: 446, name: "Munchlax", types: ["Normal"] },
    { id: 143, name: "Snorlax", types: ["Normal"] }
  ]},
  { chainId: "aerodactyl", rarity: "rare", gen: 1, stages: [
    { id: 142, name: "Aerodactyl", types: ["Rock", "Flying"] }
  ]},
  { chainId: "absol", rarity: "rare", gen: 3, stages: [
    { id: 359, name: "Absol", types: ["Dark"] }
  ]},
  { chainId: "rotom", rarity: "rare", gen: 4, stages: [
    { id: 479, name: "Rotom", types: ["Electric", "Ghost"] }
  ]},
  { chainId: "volcarona", rarity: "rare", gen: 5, stages: [
    { id: 636, name: "Larvesta", types: ["Bug", "Fire"] },
    { id: 637, name: "Volcarona", types: ["Bug", "Fire"] }
  ]},
  { chainId: "mimikyu", rarity: "rare", gen: 7, stages: [
    { id: 778, name: "Mimikyu", types: ["Ghost", "Fairy"] }
  ]},
  { chainId: "gholdengo", rarity: "rare", gen: 9, stages: [
    { id: 999, name: "Gimmighoul", types: ["Ghost"] },
    { id: 1000, name: "Gholdengo", types: ["Steel", "Ghost"] }
  ]},

  // ================= LEGENDARY (First-Form Evolving + Iconic) =================
  { chainId: "cosmog", rarity: "legendary", gen: 7, stages: [
    { id: 789, name: "Cosmog", types: ["Psychic"] },
    { id: 790, name: "Cosmoem", types: ["Psychic"] },
    { id: 791, name: "Solgaleo", types: ["Psychic", "Steel"] }
  ]},
  { chainId: "poipole", rarity: "legendary", gen: 7, stages: [
    { id: 803, name: "Poipole", types: ["Poison"] },
    { id: 804, name: "Naganadel", types: ["Poison", "Dragon"] }
  ]},
  { chainId: "typenull", rarity: "legendary", gen: 7, stages: [
    { id: 772, name: "Type: Null", types: ["Normal"] },
    { id: 773, name: "Silvally", types: ["Normal"] }
  ]},
  { chainId: "kubfu", rarity: "legendary", gen: 8, stages: [
    { id: 891, name: "Kubfu", types: ["Fighting"] },
    { id: 892, name: "Urshifu", types: ["Fighting", "Dark"] }
  ]},
  { chainId: "meltan", rarity: "legendary", gen: 7, stages: [
    { id: 808, name: "Meltan", types: ["Steel"] },
    { id: 809, name: "Melmetal", types: ["Steel"] }
  ]},
  { chainId: "articuno", rarity: "legendary", gen: 1, stages: [
    { id: 144, name: "Articuno", types: ["Ice", "Flying"] }
  ]},
  { chainId: "zapdos", rarity: "legendary", gen: 1, stages: [
    { id: 145, name: "Zapdos", types: ["Electric", "Flying"] }
  ]},
  { chainId: "moltres", rarity: "legendary", gen: 1, stages: [
    { id: 146, name: "Moltres", types: ["Fire", "Flying"] }
  ]},
  { chainId: "mewtwo", rarity: "legendary", gen: 1, stages: [
    { id: 150, name: "Mewtwo", types: ["Psychic"] }
  ]},
  { chainId: "lugia", rarity: "legendary", gen: 2, stages: [
    { id: 249, name: "Lugia", types: ["Psychic", "Flying"] }
  ]},
  { chainId: "hooh", rarity: "legendary", gen: 2, stages: [
    { id: 250, name: "Ho-Oh", types: ["Fire", "Flying"] }
  ]},
  { chainId: "rayquaza", rarity: "legendary", gen: 3, stages: [
    { id: 384, name: "Rayquaza", types: ["Dragon", "Flying"] }
  ]},
  { chainId: "dialga", rarity: "legendary", gen: 4, stages: [
    { id: 483, name: "Dialga", types: ["Steel", "Dragon"] }
  ]},
  { chainId: "palkia", rarity: "legendary", gen: 4, stages: [
    { id: 484, name: "Palkia", types: ["Water", "Dragon"] }
  ]},
  { chainId: "giratina", rarity: "legendary", gen: 4, stages: [
    { id: 487, name: "Giratina", types: ["Ghost", "Dragon"] }
  ]},
  { chainId: "zacian", rarity: "legendary", gen: 8, stages: [
    { id: 888, name: "Zacian", types: ["Fairy"] }
  ]},
  { chainId: "koraidon", rarity: "legendary", gen: 9, stages: [
    { id: 1007, name: "Koraidon", types: ["Fighting", "Dragon"] }
  ]},
  { chainId: "miraidon", rarity: "legendary", gen: 9, stages: [
    { id: 1008, name: "Miraidon", types: ["Electric", "Dragon"] }
  ]},

  // ================= MYTHICAL (Ultra-Rare 1% / <1%) =================
  { chainId: "mew", rarity: "mythical", gen: 1, stages: [
    { id: 151, name: "Mew", types: ["Psychic"] }
  ]},
  { chainId: "celebi", rarity: "mythical", gen: 2, stages: [
    { id: 251, name: "Celebi", types: ["Psychic", "Grass"] }
  ]},
  { chainId: "jirachi", rarity: "mythical", gen: 3, stages: [
    { id: 385, name: "Jirachi", types: ["Steel", "Psychic"] }
  ]},
  { chainId: "darkrai", rarity: "mythical", gen: 4, stages: [
    { id: 491, name: "Darkrai", types: ["Dark"] }
  ]},
  { chainId: "arceus", rarity: "mythical", gen: 4, stages: [
    { id: 493, name: "Arceus", types: ["Normal"] }
  ]},
  { chainId: "victini", rarity: "mythical", gen: 5, stages: [
    { id: 494, name: "Victini", types: ["Psychic", "Fire"] }
  ]},
  { chainId: "marshadow", rarity: "mythical", gen: 7, stages: [
    { id: 802, name: "Marshadow", types: ["Fighting", "Ghost"] }
  ]},
  { chainId: "zeraora", rarity: "mythical", gen: 7, stages: [
    { id: 807, name: "Zeraora", types: ["Electric"] }
  ]}
];

const COLLECTIBLE_POKEMON = [];
const COLLECTIBLE_BY_ID = {};
const COLLECTIBLE_BY_CHAIN = {};

EVOLUTION_CHAIN_SPECS.forEach((chain) => {
  const maxStage = chain.stages.length;
  COLLECTIBLE_BY_CHAIN[chain.chainId] = [];
  chain.stages.forEach((st, idx) => {
    const nextStage = chain.stages[idx + 1] || null;
    const entry = {
      id: st.id,
      name: st.name,
      gen: chain.gen,
      types: st.types,
      rarity: chain.rarity,
      chainId: chain.chainId,
      stage: idx + 1,
      maxStage,
      isFinal: idx === maxStage - 1,
      evolvesTo: nextStage ? nextStage.id : null
    };
    COLLECTIBLE_POKEMON.push(entry);
    COLLECTIBLE_BY_ID[entry.id] = entry;
    COLLECTIBLE_BY_CHAIN[chain.chainId].push(entry);
  });
});

/**
 * Egg Shop — 2 Eggs: Common Egg (30 PC, base forms) & Mystery Egg (200 PC, all rarities)
 */
const EGG_SHOP_CONFIG = {
  common: {
    key: "common",
    name: "Common Egg",
    rarityLabel: "Base Forms",
    cost: 30,
    icon: "🥚",
    description: "Hatches a base-form Pokémon. Collect 3 duplicates to evolve it!",
    odds: [
      { label: "Common Base", weight: 100, filter: (p) => p.rarity === "common" && p.stage === 1 }
    ]
  },
  mystery: {
    key: "mystery",
    name: "Mystery Egg",
    rarityLabel: "All Rarities",
    cost: 200,
    icon: "🥚",
    description: "Mythical (1%), Legendary (2%), Rare (7%), Epic (15%), or Common (75%) base forms.",
    odds: [
      { label: "Mythical", weight: 1, filter: (p) => p.rarity === "mythical" && p.stage === 1 },
      { label: "Legendary", weight: 2, filter: (p) => p.rarity === "legendary" && p.stage === 1 },
      { label: "Rare", weight: 7, filter: (p) => p.rarity === "rare" && p.stage === 1 },
      { label: "Epic", weight: 15, filter: (p) => p.rarity === "epic" && p.stage === 1 },
      { label: "Common", weight: 75, filter: (p) => p.rarity === "common" && p.stage === 1 }
    ]
  }
};

/**
 * Pokéball Shop — 4 Pokéballs (Mystery Pokéball placed at the end).
 * Rare + Legendary + Mythical appear ONLY in Legendary (< 5%) & Mystery (10%) Pokéballs.
 */
const POKEBALL_SHOP_CONFIG = {
  common: {
    key: "common",
    name: "Common Pokéball",
    rarityLabel: "Common",
    cost: 50,
    description: "Mostly first-form Pokémon (80% Base, 20% 2nd Stage).",
    odds: [
      { weight: 80, filter: (p) => (p.rarity === "common" || p.rarity === "epic") && p.stage === 1 },
      { weight: 20, filter: (p) => (p.rarity === "common" || p.rarity === "epic") && p.stage === 2 && !p.isFinal }
    ]
  },
  epic: {
    key: "epic",
    name: "Epic Pokéball",
    rarityLabel: "Epic",
    cost: 100,
    description: "Equal chance of 1st-form (50%) and 2nd-form (50%) Pokémon.",
    odds: [
      { weight: 50, filter: (p) => (p.rarity === "common" || p.rarity === "epic") && p.stage === 1 },
      { weight: 50, filter: (p) => (p.rarity === "common" || p.rarity === "epic") && p.stage === 2 && !p.isFinal }
    ]
  },
  legendary: {
    key: "legendary",
    name: "Legendary Pokéball",
    rarityLabel: "Legendary",
    cost: 200,
    description: "Equal 2nd & Final forms, plus Rare/Legendary/Mythical (< 5% chance).",
    odds: [
      { weight: 0.5, filter: (p) => p.rarity === "mythical" },
      { weight: 1.5, filter: (p) => p.rarity === "legendary" },
      { weight: 2.5, filter: (p) => p.rarity === "rare" },
      { weight: 47.75, filter: (p) => (p.rarity === "common" || p.rarity === "epic") && p.stage === 2 && !p.isFinal },
      { weight: 47.75, filter: (p) => (p.rarity === "common" || p.rarity === "epic") && p.isFinal && p.maxStage >= 2 }
    ]
  },
  mystery: {
    key: "mystery",
    name: "Mystery Pokéball",
    rarityLabel: "Any Form",
    cost: 300,
    description: "Base (20%), 2nd (50%), Final (30%) forms + Rare/Legendary/Mythical (10%).",
    odds: [
      { weight: 1, filter: (p) => p.rarity === "mythical" },
      { weight: 2, filter: (p) => p.rarity === "legendary" },
      { weight: 7, filter: (p) => p.rarity === "rare" },
      { weight: 27, filter: (p) => (p.rarity === "common" || p.rarity === "epic") && p.isFinal && p.maxStage >= 2 },
      { weight: 45, filter: (p) => (p.rarity === "common" || p.rarity === "epic") && p.stage === 2 && !p.isFinal },
      { weight: 18, filter: (p) => (p.rarity === "common" || p.rarity === "epic") && p.stage === 1 }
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
    pointsPerQuestion: 2,
    rankedXpPerQuestion: 5,
    penaltyPerWrong: 0,
    minCorrectForPC: 8,
    pcReward: 20,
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
    pointsPerQuestion: 2,
    rankedXpPerQuestion: 5,
    penaltyPerWrong: 0,
    minCorrectForPC: 12,
    pcReward: 30,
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
    pointsPerQuestion: 2,
    rankedXpPerQuestion: 5,
    penaltyPerWrong: 0,
    minCorrectForPC: 17,
    pcReward: 40,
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
    pointsPerQuestion: 2,
    rankedXpPerQuestion: 5,
    penaltyPerWrong: 0,
    minCorrectForPC: 25,
    pcReward: 60,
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
    // Gen 2 (10)
    { id: 175, name: "Togepi", gen: 2, aliases: ["togepy"], types: ["Fairy"] },
    { id: 152, name: "Chikorita", gen: 2, aliases: ["chikoritta"], types: ["Grass"] },
    { id: 155, name: "Cyndaquil", gen: 2, aliases: ["cyndaquill", "cindaquil"], types: ["Fire"] },
    { id: 158, name: "Totodile", gen: 2, aliases: [], types: ["Water"] },
    { id: 161, name: "Sentret", gen: 2, aliases: [], types: ["Normal"] },
    { id: 163, name: "Hoothoot", gen: 2, aliases: [], types: ["Normal", "Flying"] },
    { id: 165, name: "Ledyba", gen: 2, aliases: [], types: ["Bug", "Flying"] },
    { id: 167, name: "Spinarak", gen: 2, aliases: [], types: ["Bug", "Poison"] },
    { id: 170, name: "Chinchou", gen: 2, aliases: [], types: ["Water", "Electric"] },
    { id: 172, name: "Pichu", gen: 2, aliases: [], types: ["Electric"] },
    // Gen 3 (10)
    { id: 252, name: "Treecko", gen: 3, aliases: ["treeko", "trecko"], types: ["Grass"] },
    { id: 255, name: "Torchic", gen: 3, aliases: ["torchick"], types: ["Fire"] },
    { id: 258, name: "Mudkip", gen: 3, aliases: ["mudkipp"], types: ["Water"] },
    { id: 261, name: "Poochyena", gen: 3, aliases: [], types: ["Dark"] },
    { id: 263, name: "Zigzagoon", gen: 3, aliases: [], types: ["Normal"] },
    { id: 265, name: "Wurmple", gen: 3, aliases: [], types: ["Bug"] },
    { id: 270, name: "Lotad", gen: 3, aliases: [], types: ["Water", "Grass"] },
    { id: 273, name: "Seedot", gen: 3, aliases: [], types: ["Grass"] },
    { id: 276, name: "Taillow", gen: 3, aliases: [], types: ["Normal", "Flying"] },
    { id: 278, name: "Wingull", gen: 3, aliases: [], types: ["Water", "Flying"] },
    // Gen 4 (10)
    { id: 393, name: "Piplup", gen: 4, aliases: ["piplupp"], types: ["Water"] },
    { id: 390, name: "Chimchar", gen: 4, aliases: ["chimcharr"], types: ["Fire"] },
    { id: 387, name: "Turtwig", gen: 4, aliases: ["turtwigg"], types: ["Grass"] },
    { id: 396, name: "Starly", gen: 4, aliases: [], types: ["Normal", "Flying"] },
    { id: 399, name: "Bidoof", gen: 4, aliases: [], types: ["Normal"] },
    { id: 401, name: "Kricketot", gen: 4, aliases: [], types: ["Bug"] },
    { id: 403, name: "Shinx", gen: 4, aliases: [], types: ["Electric"] },
    { id: 406, name: "Budew", gen: 4, aliases: [], types: ["Grass", "Poison"] },
    { id: 408, name: "Cranidos", gen: 4, aliases: [], types: ["Rock"] },
    { id: 410, name: "Shieldon", gen: 4, aliases: [], types: ["Rock", "Steel"] },
    // Gen 5 (10)
    { id: 495, name: "Snivy", gen: 5, aliases: ["snivey"], types: ["Grass"] },
    { id: 498, name: "Tepig", gen: 5, aliases: ["tepigg"], types: ["Fire"] },
    { id: 501, name: "Oshawott", gen: 5, aliases: ["oshawot"], types: ["Water"] },
    { id: 504, name: "Patrat", gen: 5, aliases: [], types: ["Normal"] },
    { id: 506, name: "Lillipup", gen: 5, aliases: [], types: ["Normal"] },
    { id: 509, name: "Purrloin", gen: 5, aliases: [], types: ["Dark"] },
    { id: 511, name: "Pansage", gen: 5, aliases: [], types: ["Grass"] },
    { id: 513, name: "Pansear", gen: 5, aliases: [], types: ["Fire"] },
    { id: 515, name: "Panpour", gen: 5, aliases: [], types: ["Water"] },
    { id: 517, name: "Munna", gen: 5, aliases: [], types: ["Psychic"] },
    // Gen 6 (10)
    { id: 656, name: "Froakie", gen: 6, aliases: ["froaky"], types: ["Water"] },
    { id: 653, name: "Fennekin", gen: 6, aliases: ["fenekin"], types: ["Fire"] },
    { id: 650, name: "Chespin", gen: 6, aliases: [], types: ["Grass"] },
    { id: 659, name: "Bunnelby", gen: 6, aliases: [], types: ["Normal"] },
    { id: 661, name: "Fletchling", gen: 6, aliases: [], types: ["Normal", "Flying"] },
    { id: 664, name: "Scatterbug", gen: 6, aliases: [], types: ["Bug"] },
    { id: 667, name: "Litleo", gen: 6, aliases: [], types: ["Fire", "Normal"] },
    { id: 669, name: "Flabébé", gen: 6, aliases: [], types: ["Fairy"] },
    { id: 672, name: "Skiddo", gen: 6, aliases: [], types: ["Grass"] },
    { id: 674, name: "Pancham", gen: 6, aliases: [], types: ["Fighting"] },
    // Gen 7 (10)
    { id: 722, name: "Rowlet", gen: 7, aliases: ["rowlett"], types: ["Grass", "Flying"] },
    { id: 778, name: "Mimikyu", gen: 7, aliases: ["mimiku", "mimikyuu"], types: ["Ghost", "Fairy"] },
    { id: 725, name: "Litten", gen: 7, aliases: [], types: ["Fire"] },
    { id: 728, name: "Popplio", gen: 7, aliases: [], types: ["Water"] },
    { id: 731, name: "Pikipek", gen: 7, aliases: [], types: ["Normal", "Flying"] },
    { id: 734, name: "Yungoos", gen: 7, aliases: [], types: ["Normal"] },
    { id: 736, name: "Grubbin", gen: 7, aliases: [], types: ["Bug"] },
    { id: 739, name: "Crabrawler", gen: 7, aliases: [], types: ["Fighting"] },
    { id: 741, name: "Oricorio", gen: 7, aliases: [], types: ["Fire", "Flying"] },
    { id: 742, name: "Cutiefly", gen: 7, aliases: [], types: ["Bug", "Fairy"] },
    // Gen 8 (10)
    { id: 813, name: "Scorbunny", gen: 8, aliases: ["scorbuny"], types: ["Fire"] },
    { id: 810, name: "Grookey", gen: 8, aliases: ["grooky"], types: ["Grass"] },
    { id: 816, name: "Sobble", gen: 8, aliases: [], types: ["Water"] },
    { id: 819, name: "Skwovet", gen: 8, aliases: [], types: ["Normal"] },
    { id: 821, name: "Rookidee", gen: 8, aliases: [], types: ["Flying"] },
    { id: 824, name: "Blipbug", gen: 8, aliases: [], types: ["Bug"] },
    { id: 827, name: "Nickit", gen: 8, aliases: [], types: ["Dark"] },
    { id: 829, name: "Gossifleur", gen: 8, aliases: [], types: ["Grass"] },
    { id: 831, name: "Wooloo", gen: 8, aliases: [], types: ["Normal"] },
    { id: 833, name: "Chewtle", gen: 8, aliases: [], types: ["Water"] },
    // Gen 9 (10)
    { id: 906, name: "Sprigatito", gen: 9, aliases: ["sprigattito"], types: ["Grass"] },
    { id: 909, name: "Fuecoco", gen: 9, aliases: ["fuecocco"], types: ["Fire"] },
    { id: 912, name: "Quaxly", gen: 9, aliases: [], types: ["Water"] },
    { id: 915, name: "Lechonk", gen: 9, aliases: [], types: ["Normal"] },
    { id: 917, name: "Tarountula", gen: 9, aliases: [], types: ["Bug"] },
    { id: 919, name: "Nymble", gen: 9, aliases: [], types: ["Bug"] },
    { id: 921, name: "Pawmi", gen: 9, aliases: [], types: ["Electric"] },
    { id: 924, name: "Tandemaus", gen: 9, aliases: [], types: ["Normal"] },
    { id: 926, name: "Fidough", gen: 9, aliases: [], types: ["Fairy"] },
    { id: 928, name: "Smoliv", gen: 9, aliases: [], types: ["Grass", "Normal"] }
  ],
  medium: [
    // Gen 1 (15)
    { id: 94, name: "Gengar", gen: 1, aliases: ["genger"], types: ["Ghost", "Poison"] },
    { id: 150, name: "Mewtwo", gen: 1, aliases: ["mew two", "mew2", "mew 2"], types: ["Psychic"] },
    { id: 130, name: "Gyarados", gen: 1, aliases: ["gyrados", "garados"], types: ["Water", "Flying"] },
    { id: 131, name: "Lapras", gen: 1, aliases: ["laprass"], types: ["Water", "Ice"] },
    { id: 149, name: "Dragonite", gen: 1, aliases: ["dragonight"], types: ["Dragon", "Flying"] },
    { id: 9, name: "Blastoise", gen: 1, aliases: ["blastois"], types: ["Water"] },
    { id: 65, name: "Alakazam", gen: 1, aliases: ["alakazamm"], types: ["Psychic"] },
    { id: 2, name: "Ivysaur", gen: 1, aliases: [], types: ["Grass", "Poison"] },
    { id: 3, name: "Venusaur", gen: 1, aliases: [], types: ["Grass", "Poison"] },
    { id: 5, name: "Charmeleon", gen: 1, aliases: [], types: ["Fire"] },
    { id: 8, name: "Wartortle", gen: 1, aliases: [], types: ["Water"] },
    { id: 11, name: "Metapod", gen: 1, aliases: [], types: ["Bug"] },
    { id: 12, name: "Butterfree", gen: 1, aliases: [], types: ["Bug", "Flying"] },
    { id: 14, name: "Kakuna", gen: 1, aliases: [], types: ["Bug", "Poison"] },
    { id: 15, name: "Beedrill", gen: 1, aliases: [], types: ["Bug", "Poison"] },
    // Gen 2 (15)
    { id: 197, name: "Umbreon", gen: 2, aliases: ["umbrion"], types: ["Dark"] },
    { id: 212, name: "Scizor", gen: 2, aliases: ["scisor", "sizzor"], types: ["Bug", "Steel"] },
    { id: 248, name: "Tyranitar", gen: 2, aliases: ["tyrannitar"], types: ["Rock", "Dark"] },
    { id: 249, name: "Lugia", gen: 2, aliases: ["luigia"], types: ["Psychic", "Flying"] },
    { id: 153, name: "Bayleef", gen: 2, aliases: [], types: ["Grass"] },
    { id: 154, name: "Meganium", gen: 2, aliases: [], types: ["Grass"] },
    { id: 156, name: "Quilava", gen: 2, aliases: [], types: ["Fire"] },
    { id: 157, name: "Typhlosion", gen: 2, aliases: [], types: ["Fire"] },
    { id: 159, name: "Croconaw", gen: 2, aliases: [], types: ["Water"] },
    { id: 160, name: "Feraligatr", gen: 2, aliases: [], types: ["Water"] },
    { id: 162, name: "Furret", gen: 2, aliases: [], types: ["Normal"] },
    { id: 164, name: "Noctowl", gen: 2, aliases: [], types: ["Normal", "Flying"] },
    { id: 166, name: "Ledian", gen: 2, aliases: [], types: ["Bug", "Flying"] },
    { id: 168, name: "Ariados", gen: 2, aliases: [], types: ["Bug", "Poison"] },
    { id: 169, name: "Crobat", gen: 2, aliases: [], types: ["Poison", "Flying"] },
    // Gen 3 (15)
    { id: 282, name: "Gardevoir", gen: 3, aliases: ["gardevior", "gardivoir"], types: ["Psychic", "Fairy"] },
    { id: 384, name: "Rayquaza", gen: 3, aliases: ["rayquazza", "raquaza"], types: ["Dragon", "Flying"] },
    { id: 257, name: "Blaziken", gen: 3, aliases: ["blazikin"], types: ["Fire", "Fighting"] },
    { id: 376, name: "Metagross", gen: 3, aliases: ["metagros"], types: ["Steel", "Psychic"] },
    { id: 253, name: "Grovyle", gen: 3, aliases: [], types: ["Grass"] },
    { id: 254, name: "Sceptile", gen: 3, aliases: [], types: ["Grass"] },
    { id: 256, name: "Combusken", gen: 3, aliases: [], types: ["Fire", "Fighting"] },
    { id: 259, name: "Marshtomp", gen: 3, aliases: [], types: ["Water", "Ground"] },
    { id: 260, name: "Swampert", gen: 3, aliases: [], types: ["Water", "Ground"] },
    { id: 262, name: "Mightyena", gen: 3, aliases: [], types: ["Dark"] },
    { id: 264, name: "Linoone", gen: 3, aliases: [], types: ["Normal"] },
    { id: 266, name: "Silcoon", gen: 3, aliases: [], types: ["Bug"] },
    { id: 267, name: "Beautifly", gen: 3, aliases: [], types: ["Bug", "Flying"] },
    { id: 268, name: "Cascoon", gen: 3, aliases: [], types: ["Bug"] },
    { id: 269, name: "Dustox", gen: 3, aliases: [], types: ["Bug", "Poison"] },
    // Gen 4 (15)
    { id: 448, name: "Lucario", gen: 4, aliases: ["lucaro"], types: ["Fighting", "Steel"] },
    { id: 445, name: "Garchomp", gen: 4, aliases: ["garchompp"], types: ["Dragon", "Ground"] },
    { id: 491, name: "Darkrai", gen: 4, aliases: ["darkry"], types: ["Dark"] },
    { id: 405, name: "Luxray", gen: 4, aliases: ["luxrey"], types: ["Electric"] },
    { id: 388, name: "Grotle", gen: 4, aliases: [], types: ["Grass"] },
    { id: 389, name: "Torterra", gen: 4, aliases: [], types: ["Grass", "Ground"] },
    { id: 391, name: "Monferno", gen: 4, aliases: [], types: ["Fire", "Fighting"] },
    { id: 392, name: "Infernape", gen: 4, aliases: [], types: ["Fire", "Fighting"] },
    { id: 394, name: "Prinplup", gen: 4, aliases: [], types: ["Water"] },
    { id: 395, name: "Empoleon", gen: 4, aliases: [], types: ["Water", "Steel"] },
    { id: 397, name: "Staravia", gen: 4, aliases: [], types: ["Normal", "Flying"] },
    { id: 398, name: "Staraptor", gen: 4, aliases: [], types: ["Normal", "Flying"] },
    { id: 400, name: "Bibarel", gen: 4, aliases: [], types: ["Normal", "Water"] },
    { id: 402, name: "Kricketune", gen: 4, aliases: [], types: ["Bug"] },
    { id: 404, name: "Luxio", gen: 4, aliases: [], types: ["Electric"] },
    // Gen 5 (15)
    { id: 571, name: "Zoroark", gen: 5, aliases: ["zoroarc"], types: ["Dark"] },
    { id: 609, name: "Chandelure", gen: 5, aliases: ["chandelur"], types: ["Ghost", "Fire"] },
    { id: 612, name: "Haxorus", gen: 5, aliases: ["haxorous"], types: ["Dragon"] },
    { id: 496, name: "Servine", gen: 5, aliases: [], types: ["Grass"] },
    { id: 497, name: "Serperior", gen: 5, aliases: [], types: ["Grass"] },
    { id: 499, name: "Pignite", gen: 5, aliases: [], types: ["Fire", "Fighting"] },
    { id: 500, name: "Emboar", gen: 5, aliases: [], types: ["Fire", "Fighting"] },
    { id: 502, name: "Dewott", gen: 5, aliases: [], types: ["Water"] },
    { id: 503, name: "Samurott", gen: 5, aliases: [], types: ["Water"] },
    { id: 505, name: "Watchog", gen: 5, aliases: [], types: ["Normal"] },
    { id: 507, name: "Herdier", gen: 5, aliases: [], types: ["Normal"] },
    { id: 508, name: "Stoutland", gen: 5, aliases: [], types: ["Normal"] },
    { id: 510, name: "Liepard", gen: 5, aliases: [], types: ["Dark"] },
    { id: 512, name: "Simisage", gen: 5, aliases: [], types: ["Grass"] },
    { id: 514, name: "Simisear", gen: 5, aliases: [], types: ["Fire"] },
    // Gen 6 (15)
    { id: 658, name: "Greninja", gen: 6, aliases: ["greeninja"], types: ["Water", "Dark"] },
    { id: 700, name: "Sylveon", gen: 6, aliases: ["silveon"], types: ["Fairy"] },
    { id: 651, name: "Quilladin", gen: 6, aliases: [], types: ["Grass"] },
    { id: 652, name: "Chesnaught", gen: 6, aliases: [], types: ["Grass", "Fighting"] },
    { id: 654, name: "Braixen", gen: 6, aliases: [], types: ["Fire"] },
    { id: 655, name: "Delphox", gen: 6, aliases: [], types: ["Fire", "Psychic"] },
    { id: 657, name: "Frogadier", gen: 6, aliases: [], types: ["Water"] },
    { id: 660, name: "Diggersby", gen: 6, aliases: [], types: ["Normal", "Ground"] },
    { id: 662, name: "Fletchinder", gen: 6, aliases: [], types: ["Fire", "Flying"] },
    { id: 663, name: "Talonflame", gen: 6, aliases: [], types: ["Fire", "Flying"] },
    { id: 665, name: "Spewpa", gen: 6, aliases: [], types: ["Bug"] },
    { id: 666, name: "Vivillon", gen: 6, aliases: [], types: ["Bug", "Flying"] },
    { id: 668, name: "Pyroar", gen: 6, aliases: [], types: ["Fire", "Normal"] },
    { id: 670, name: "Floette", gen: 6, aliases: [], types: ["Fairy"] },
    { id: 671, name: "Florges", gen: 6, aliases: [], types: ["Fairy"] },
    // Gen 7 (15)
    { id: 724, name: "Decidueye", gen: 7, aliases: ["deciduey"], types: ["Grass", "Ghost"] },
    { id: 727, name: "Incineroar", gen: 7, aliases: ["incineroarr"], types: ["Fire", "Dark"] },
    { id: 723, name: "Dartrix", gen: 7, aliases: [], types: ["Grass", "Flying"] },
    { id: 726, name: "Torracat", gen: 7, aliases: [], types: ["Fire"] },
    { id: 729, name: "Brionne", gen: 7, aliases: [], types: ["Water"] },
    { id: 730, name: "Primarina", gen: 7, aliases: [], types: ["Water", "Fairy"] },
    { id: 732, name: "Trumbeak", gen: 7, aliases: [], types: ["Normal", "Flying"] },
    { id: 733, name: "Toucannon", gen: 7, aliases: [], types: ["Normal", "Flying"] },
    { id: 735, name: "Gumshoos", gen: 7, aliases: [], types: ["Normal"] },
    { id: 737, name: "Charjabug", gen: 7, aliases: [], types: ["Bug", "Electric"] },
    { id: 738, name: "Vikavolt", gen: 7, aliases: [], types: ["Bug", "Electric"] },
    { id: 740, name: "Crabominable", gen: 7, aliases: [], types: ["Fighting", "Ice"] },
    { id: 743, name: "Ribombee", gen: 7, aliases: [], types: ["Bug", "Fairy"] },
    { id: 745, name: "Lycanroc", gen: 7, aliases: [], types: ["Rock"] },
    { id: 750, name: "Mudsdale", gen: 7, aliases: [], types: ["Ground"] },
    // Gen 8 (15)
    { id: 823, name: "Corviknight", gen: 8, aliases: ["corvinight"], types: ["Flying", "Steel"] },
    { id: 888, name: "Zacian", gen: 8, aliases: ["zacien"], types: ["Fairy"] },
    { id: 811, name: "Thwackey", gen: 8, aliases: [], types: ["Grass"] },
    { id: 812, name: "Rillaboom", gen: 8, aliases: [], types: ["Grass"] },
    { id: 814, name: "Raboot", gen: 8, aliases: [], types: ["Fire"] },
    { id: 815, name: "Cinderace", gen: 8, aliases: [], types: ["Fire"] },
    { id: 817, name: "Drizzile", gen: 8, aliases: [], types: ["Water"] },
    { id: 818, name: "Inteleon", gen: 8, aliases: [], types: ["Water"] },
    { id: 820, name: "Greedent", gen: 8, aliases: [], types: ["Normal"] },
    { id: 822, name: "Corvisquire", gen: 8, aliases: [], types: ["Flying"] },
    { id: 825, name: "Dottler", gen: 8, aliases: [], types: ["Bug", "Psychic"] },
    { id: 826, name: "Orbeetle", gen: 8, aliases: [], types: ["Bug", "Psychic"] },
    { id: 828, name: "Thievul", gen: 8, aliases: [], types: ["Dark"] },
    { id: 830, name: "Eldegoss", gen: 8, aliases: [], types: ["Grass"] },
    { id: 832, name: "Dubwool", gen: 8, aliases: [], types: ["Normal"] },
    // Gen 9 (15)
    { id: 959, name: "Tinkaton", gen: 9, aliases: ["tinkatton"], types: ["Fairy", "Steel"] },
    { id: 937, name: "Ceruledge", gen: 9, aliases: ["ceruledg"], types: ["Fire", "Ghost"] },
    { id: 907, name: "Floragato", gen: 9, aliases: [], types: ["Grass"] },
    { id: 908, name: "Meowscarada", gen: 9, aliases: [], types: ["Grass", "Dark"] },
    { id: 910, name: "Crocalor", gen: 9, aliases: [], types: ["Fire"] },
    { id: 911, name: "Skeledirge", gen: 9, aliases: [], types: ["Fire", "Ghost"] },
    { id: 913, name: "Quaxwell", gen: 9, aliases: [], types: ["Water"] },
    { id: 914, name: "Quaquaval", gen: 9, aliases: [], types: ["Water", "Fighting"] },
    { id: 916, name: "Oinkologne", gen: 9, aliases: [], types: ["Normal"] },
    { id: 918, name: "Spidops", gen: 9, aliases: [], types: ["Bug"] },
    { id: 920, name: "Lokix", gen: 9, aliases: [], types: ["Bug", "Dark"] },
    { id: 922, name: "Pawmo", gen: 9, aliases: [], types: ["Electric", "Fighting"] },
    { id: 923, name: "Pawmot", gen: 9, aliases: [], types: ["Electric", "Fighting"] },
    { id: 925, name: "Maushold", gen: 9, aliases: [], types: ["Normal"] },
    { id: 927, name: "Dachsbun", gen: 9, aliases: [], types: ["Fairy"] }
  ],
  hard: [
    // Gen 1 (20)
    { id: 114, name: "Tangela", gen: 1, aliases: ["tangella"], types: ["Grass"] },
    { id: 139, name: "Omastar", gen: 1, aliases: ["omastarr"], types: ["Rock", "Water"] },
    { id: 122, name: "Mr. Mime", gen: 1, aliases: ["mr mime", "mrmime", "mister mime"], types: ["Psychic", "Fairy"] },
    { id: 148, name: "Dragonair", gen: 1, aliases: [], types: ["Dragon"] },
    { id: 141, name: "Kabutops", gen: 1, aliases: [], types: ["Rock", "Water"] },
    { id: 136, name: "Flareon", gen: 1, aliases: [], types: ["Fire"] },
    { id: 135, name: "Jolteon", gen: 1, aliases: [], types: ["Electric"] },
    { id: 134, name: "Vaporeon", gen: 1, aliases: [], types: ["Water"] },
    { id: 126, name: "Magmar", gen: 1, aliases: [], types: ["Fire"] },
    { id: 125, name: "Electabuzz", gen: 1, aliases: [], types: ["Electric"] },
    { id: 124, name: "Jynx", gen: 1, aliases: [], types: ["Ice", "Psychic"] },
    { id: 121, name: "Starmie", gen: 1, aliases: [], types: ["Water", "Psychic"] },
    { id: 119, name: "Seaking", gen: 1, aliases: [], types: ["Water"] },
    { id: 117, name: "Seadra", gen: 1, aliases: [], types: ["Water"] },
    { id: 113, name: "Chansey", gen: 1, aliases: [], types: ["Normal"] },
    { id: 112, name: "Rhydon", gen: 1, aliases: [], types: ["Ground", "Rock"] },
    { id: 110, name: "Weezing", gen: 1, aliases: [], types: ["Poison"] },
    { id: 107, name: "Hitmonchan", gen: 1, aliases: [], types: ["Fighting"] },
    { id: 106, name: "Hitmonlee", gen: 1, aliases: [], types: ["Fighting"] },
    { id: 105, name: "Marowak", gen: 1, aliases: [], types: ["Ground"] },
    // Gen 2 (20)
    { id: 205, name: "Forretress", gen: 2, aliases: ["foretress", "forretres"], types: ["Bug", "Steel"] },
    { id: 227, name: "Skarmory", gen: 2, aliases: ["skarmery"], types: ["Steel", "Flying"] },
    { id: 230, name: "Kingdra", gen: 2, aliases: ["kingdraa"], types: ["Water", "Dragon"] },
    { id: 247, name: "Pupitar", gen: 2, aliases: [], types: ["Rock", "Ground"] },
    { id: 242, name: "Blissey", gen: 2, aliases: [], types: ["Normal"] },
    { id: 237, name: "Hitmontop", gen: 2, aliases: [], types: ["Fighting"] },
    { id: 233, name: "Porygon2", gen: 2, aliases: [], types: ["Normal"] },
    { id: 232, name: "Donphan", gen: 2, aliases: [], types: ["Ground"] },
    { id: 229, name: "Houndoom", gen: 2, aliases: [], types: ["Dark", "Fire"] },
    { id: 226, name: "Mantine", gen: 2, aliases: [], types: ["Water", "Flying"] },
    { id: 224, name: "Octillery", gen: 2, aliases: [], types: ["Water"] },
    { id: 221, name: "Piloswine", gen: 2, aliases: [], types: ["Ice", "Ground"] },
    { id: 219, name: "Magcargo", gen: 2, aliases: [], types: ["Fire", "Rock"] },
    { id: 217, name: "Ursaring", gen: 2, aliases: [], types: ["Normal"] },
    { id: 210, name: "Granbull", gen: 2, aliases: [], types: ["Fairy"] },
    { id: 208, name: "Steelix", gen: 2, aliases: [], types: ["Steel", "Ground"] },
    { id: 202, name: "Wobbuffet", gen: 2, aliases: [], types: ["Psychic"] },
    { id: 199, name: "Slowking", gen: 2, aliases: [], types: ["Water", "Psychic"] },
    { id: 196, name: "Espeon", gen: 2, aliases: [], types: ["Psychic"] },
    { id: 195, name: "Quagsire", gen: 2, aliases: [], types: ["Water", "Ground"] },
    // Gen 3 (20)
    { id: 344, name: "Claydol", gen: 3, aliases: ["claydoll"], types: ["Ground", "Psychic"] },
    { id: 346, name: "Cradily", gen: 3, aliases: ["cradilly"], types: ["Rock", "Grass"] },
    { id: 362, name: "Glalie", gen: 3, aliases: ["glaily"], types: ["Ice"] },
    { id: 375, name: "Metang", gen: 3, aliases: [], types: ["Steel", "Psychic"] },
    { id: 373, name: "Salamence", gen: 3, aliases: [], types: ["Dragon", "Flying"] },
    { id: 372, name: "Shelgon", gen: 3, aliases: [], types: ["Dragon"] },
    { id: 368, name: "Gorebyss", gen: 3, aliases: [], types: ["Water"] },
    { id: 367, name: "Huntail", gen: 3, aliases: [], types: ["Water"] },
    { id: 365, name: "Walrein", gen: 3, aliases: [], types: ["Ice", "Water"] },
    { id: 364, name: "Sealeo", gen: 3, aliases: [], types: ["Ice", "Water"] },
    { id: 358, name: "Chimecho", gen: 3, aliases: [], types: ["Psychic"] },
    { id: 356, name: "Dusclops", gen: 3, aliases: [], types: ["Ghost"] },
    { id: 354, name: "Banette", gen: 3, aliases: [], types: ["Ghost"] },
    { id: 350, name: "Milotic", gen: 3, aliases: [], types: ["Water"] },
    { id: 348, name: "Armaldo", gen: 3, aliases: [], types: ["Rock", "Bug"] },
    { id: 342, name: "Crawdaunt", gen: 3, aliases: [], types: ["Water", "Dark"] },
    { id: 340, name: "Whiscash", gen: 3, aliases: [], types: ["Water", "Ground"] },
    { id: 334, name: "Altaria", gen: 3, aliases: [], types: ["Dragon", "Flying"] },
    { id: 332, name: "Cacturne", gen: 3, aliases: [], types: ["Grass", "Dark"] },
    { id: 330, name: "Flygon", gen: 3, aliases: [], types: ["Ground", "Dragon"] },
    // Gen 4 (20)
    { id: 437, name: "Bronzong", gen: 4, aliases: ["bronzongg"], types: ["Steel", "Psychic"] },
    { id: 452, name: "Drapion", gen: 4, aliases: ["drapionn"], types: ["Poison", "Dark"] },
    { id: 477, name: "Dusknoir", gen: 4, aliases: ["dusknoire"], types: ["Ghost"] },
    { id: 478, name: "Froslass", gen: 4, aliases: [], types: ["Ice", "Ghost"] },
    { id: 476, name: "Probopass", gen: 4, aliases: [], types: ["Rock", "Steel"] },
    { id: 475, name: "Gallade", gen: 4, aliases: [], types: ["Psychic", "Fighting"] },
    { id: 474, name: "Porygon-Z", gen: 4, aliases: [], types: ["Normal"] },
    { id: 473, name: "Mamoswine", gen: 4, aliases: [], types: ["Ice", "Ground"] },
    { id: 472, name: "Gliscor", gen: 4, aliases: [], types: ["Ground", "Flying"] },
    { id: 471, name: "Glaceon", gen: 4, aliases: [], types: ["Ice"] },
    { id: 470, name: "Leafeon", gen: 4, aliases: [], types: ["Grass"] },
    { id: 469, name: "Yanmega", gen: 4, aliases: [], types: ["Bug", "Flying"] },
    { id: 468, name: "Togekiss", gen: 4, aliases: [], types: ["Fairy", "Flying"] },
    { id: 467, name: "Magmortar", gen: 4, aliases: [], types: ["Fire"] },
    { id: 466, name: "Electivire", gen: 4, aliases: [], types: ["Electric"] },
    { id: 465, name: "Tangrowth", gen: 4, aliases: [], types: ["Grass"] },
    { id: 464, name: "Rhyperior", gen: 4, aliases: [], types: ["Ground", "Rock"] },
    { id: 463, name: "Lickilicky", gen: 4, aliases: [], types: ["Normal"] },
    { id: 462, name: "Magnezone", gen: 4, aliases: [], types: ["Electric", "Steel"] },
    { id: 461, name: "Weavile", gen: 4, aliases: [], types: ["Dark", "Ice"] },
    // Gen 5 (20)
    { id: 561, name: "Sigilyph", gen: 5, aliases: ["sigiliph", "sigylyph"], types: ["Psychic", "Flying"] },
    { id: 615, name: "Cryogonal", gen: 5, aliases: ["cryagonal", "criogonal"], types: ["Ice"] },
    { id: 604, name: "Eelektross", gen: 5, aliases: ["elektross", "eelektros", "electross"], types: ["Electric"] },
    { id: 556, name: "Maractus", gen: 5, aliases: ["maractas", "maracatus"], types: ["Grass"] },
    { id: 563, name: "Cofagrigus", gen: 5, aliases: ["cofagrigous"], types: ["Ghost"] },
    { id: 637, name: "Volcarona", gen: 5, aliases: [], types: ["Bug", "Fire"] },
    { id: 635, name: "Hydreigon", gen: 5, aliases: [], types: ["Dark", "Dragon"] },
    { id: 634, name: "Zweilous", gen: 5, aliases: [], types: ["Dark", "Dragon"] },
    { id: 630, name: "Mandibuzz", gen: 5, aliases: [], types: ["Dark", "Flying"] },
    { id: 628, name: "Braviary", gen: 5, aliases: [], types: ["Normal", "Flying"] },
    { id: 625, name: "Bisharp", gen: 5, aliases: [], types: ["Dark", "Steel"] },
    { id: 623, name: "Golurk", gen: 5, aliases: [], types: ["Ground", "Ghost"] },
    { id: 620, name: "Mienshao", gen: 5, aliases: [], types: ["Fighting"] },
    { id: 617, name: "Accelgor", gen: 5, aliases: [], types: ["Bug"] },
    { id: 614, name: "Beartic", gen: 5, aliases: [], types: ["Ice"] },
    { id: 611, name: "Fraxure", gen: 5, aliases: [], types: ["Dragon"] },
    { id: 608, name: "Lampent", gen: 5, aliases: [], types: ["Ghost", "Fire"] },
    { id: 606, name: "Beheeyem", gen: 5, aliases: [], types: ["Psychic"] },
    { id: 603, name: "Eelektrik", gen: 5, aliases: [], types: ["Electric"] },
    { id: 601, name: "Klinklang", gen: 5, aliases: [], types: ["Steel"] },
    // Gen 6 (20)
    { id: 691, name: "Dragalge", gen: 6, aliases: ["dragalgae", "dragalgee"], types: ["Poison", "Dragon"] },
    { id: 687, name: "Malamar", gen: 6, aliases: ["malimar"], types: ["Dark", "Psychic"] },
    { id: 721, name: "Volcanion", gen: 6, aliases: ["volcanian", "volcaneon"], types: ["Fire", "Water"] },
    { id: 689, name: "Barbaracle", gen: 6, aliases: ["barbarcle"], types: ["Rock", "Water"] },
    { id: 715, name: "Noivern", gen: 6, aliases: [], types: ["Flying", "Dragon"] },
    { id: 713, name: "Avalugg", gen: 6, aliases: [], types: ["Ice"] },
    { id: 711, name: "Gourgeist", gen: 6, aliases: [], types: ["Ghost", "Grass"] },
    { id: 709, name: "Trevenant", gen: 6, aliases: [], types: ["Ghost", "Grass"] },
    { id: 706, name: "Goodra", gen: 6, aliases: [], types: ["Dragon"] },
    { id: 705, name: "Sliggoo", gen: 6, aliases: [], types: ["Dragon"] },
    { id: 699, name: "Aurorus", gen: 6, aliases: [], types: ["Rock", "Ice"] },
    { id: 697, name: "Tyrantrum", gen: 6, aliases: [], types: ["Rock", "Dragon"] },
    { id: 695, name: "Heliolisk", gen: 6, aliases: [], types: ["Electric", "Normal"] },
    { id: 693, name: "Clawitzer", gen: 6, aliases: [], types: ["Water"] },
    { id: 685, name: "Slurpuff", gen: 6, aliases: [], types: ["Fairy"] },
    { id: 683, name: "Aromatisse", gen: 6, aliases: [], types: ["Fairy"] },
    { id: 681, name: "Aegislash", gen: 6, aliases: [], types: ["Steel", "Ghost"] },
    { id: 680, name: "Doublade", gen: 6, aliases: [], types: ["Steel", "Ghost"] },
    { id: 678, name: "Meowstic", gen: 6, aliases: [], types: ["Psychic"] },
    { id: 675, name: "Pangoro", gen: 6, aliases: [], types: ["Fighting", "Dark"] },
    // Gen 7 (20)
    { id: 781, name: "Dhelmise", gen: 7, aliases: ["delmise", "dhelmyse"], types: ["Ghost", "Grass"] },
    { id: 748, name: "Toxapex", gen: 7, aliases: ["toxapeks"], types: ["Poison", "Water"] },
    { id: 768, name: "Golisopod", gen: 7, aliases: ["golisipod"], types: ["Bug", "Water"] },
    { id: 804, name: "Naganadel", gen: 7, aliases: [], types: ["Poison", "Dragon"] },
    { id: 784, name: "Kommo-o", gen: 7, aliases: [], types: ["Dragon", "Fighting"] },
    { id: 783, name: "Hakamo-o", gen: 7, aliases: [], types: ["Dragon", "Fighting"] },
    { id: 770, name: "Palossand", gen: 7, aliases: [], types: ["Ghost", "Ground"] },
    { id: 763, name: "Tsareena", gen: 7, aliases: [], types: ["Grass"] },
    { id: 762, name: "Steenee", gen: 7, aliases: [], types: ["Grass"] },
    { id: 760, name: "Bewear", gen: 7, aliases: [], types: ["Normal", "Fighting"] },
    { id: 758, name: "Salazzle", gen: 7, aliases: [], types: ["Poison", "Fire"] },
    { id: 756, name: "Shiinotic", gen: 7, aliases: [], types: ["Grass", "Fairy"] },
    { id: 754, name: "Lurantis", gen: 7, aliases: [], types: ["Grass"] },
    { id: 752, name: "Araquanid", gen: 7, aliases: [], types: ["Water", "Bug"] },
    { id: 806, name: "Blacephalon", gen: 7, aliases: [], types: ["Fire", "Ghost"] },
    { id: 805, name: "Stakataka", gen: 7, aliases: [], types: ["Rock", "Steel"] },
    { id: 803, name: "Poipole", gen: 7, aliases: [], types: ["Poison"] },
    { id: 799, name: "Guzzlord", gen: 7, aliases: [], types: ["Dark", "Dragon"] },
    { id: 798, name: "Kartana", gen: 7, aliases: [], types: ["Grass", "Steel"] },
    { id: 797, name: "Celesteela", gen: 7, aliases: [], types: ["Steel", "Flying"] },
    // Gen 8 (20)
    { id: 867, name: "Runerigus", gen: 8, aliases: ["runeregus", "runerigous"], types: ["Ground", "Ghost"] },
    { id: 874, name: "Stonjourner", gen: 8, aliases: ["stonejourner", "stonjorner"], types: ["Rock"] },
    { id: 887, name: "Dragapult", gen: 8, aliases: ["dragapault"], types: ["Dragon", "Ghost"] },
    { id: 904, name: "Overqwil", gen: 8, aliases: [], types: ["Dark", "Poison"] },
    { id: 903, name: "Sneasler", gen: 8, aliases: [], types: ["Fighting", "Poison"] },
    { id: 902, name: "Basculegion", gen: 8, aliases: [], types: ["Water", "Ghost"] },
    { id: 901, name: "Ursaluna", gen: 8, aliases: [], types: ["Ground", "Normal"] },
    { id: 900, name: "Kleavor", gen: 8, aliases: [], types: ["Bug", "Rock"] },
    { id: 899, name: "Wyrdeer", gen: 8, aliases: [], types: ["Normal", "Psychic"] },
    { id: 886, name: "Drakloak", gen: 8, aliases: [], types: ["Dragon", "Ghost"] },
    { id: 879, name: "Copperajah", gen: 8, aliases: [], types: ["Steel"] },
    { id: 873, name: "Frosmoth", gen: 8, aliases: [], types: ["Ice", "Bug"] },
    { id: 869, name: "Alcremie", gen: 8, aliases: [], types: ["Fairy"] },
    { id: 866, name: "Mr. Rime", gen: 8, aliases: [], types: ["Ice", "Psychic"] },
    { id: 865, name: "Sirfetch’d", gen: 8, aliases: [], types: ["Fighting"] },
    { id: 864, name: "Cursola", gen: 8, aliases: [], types: ["Ghost"] },
    { id: 863, name: "Perrserker", gen: 8, aliases: [], types: ["Steel"] },
    { id: 862, name: "Obstagoon", gen: 8, aliases: [], types: ["Dark", "Normal"] },
    { id: 861, name: "Grimmsnarl", gen: 8, aliases: [], types: ["Dark", "Fairy"] },
    { id: 860, name: "Morgrem", gen: 8, aliases: [], types: ["Dark", "Fairy"] },
    // Gen 9 (20)
    { id: 1000, name: "Gholdengo", gen: 9, aliases: ["goldengo"], types: ["Steel", "Ghost"] },
    { id: 970, name: "Glimmora", gen: 9, aliases: ["glimora"], types: ["Rock", "Poison"] },
    { id: 949, name: "Toedscruel", gen: 9, aliases: ["toadscruel"], types: ["Ground", "Grass"] },
    { id: 1019, name: "Hydrapple", gen: 9, aliases: [], types: ["Grass", "Dragon"] },
    { id: 1018, name: "Archaludon", gen: 9, aliases: [], types: ["Steel", "Dragon"] },
    { id: 1013, name: "Sinistcha", gen: 9, aliases: [], types: ["Grass", "Ghost"] },
    { id: 1011, name: "Dipplin", gen: 9, aliases: [], types: ["Grass", "Dragon"] },
    { id: 998, name: "Baxcalibur", gen: 9, aliases: [], types: ["Dragon", "Ice"] },
    { id: 997, name: "Arctibax", gen: 9, aliases: [], types: ["Dragon", "Ice"] },
    { id: 983, name: "Kingambit", gen: 9, aliases: [], types: ["Dark", "Steel"] },
    { id: 982, name: "Dudunsparce", gen: 9, aliases: [], types: ["Normal"] },
    { id: 981, name: "Farigiraf", gen: 9, aliases: [], types: ["Normal", "Psychic"] },
    { id: 980, name: "Clodsire", gen: 9, aliases: [], types: ["Poison", "Ground"] },
    { id: 979, name: "Annihilape", gen: 9, aliases: [], types: ["Fighting", "Ghost"] },
    { id: 975, name: "Cetitan", gen: 9, aliases: [], types: ["Ice"] },
    { id: 972, name: "Houndstone", gen: 9, aliases: [], types: ["Ghost"] },
    { id: 966, name: "Revavroom", gen: 9, aliases: [], types: ["Steel", "Poison"] },
    { id: 964, name: "Palafin", gen: 9, aliases: [], types: ["Water"] },
    { id: 961, name: "Wugtrio", gen: 9, aliases: [], types: ["Water"] },
    { id: 958, name: "Tinkatuff", gen: 9, aliases: [], types: ["Fairy", "Steel"] }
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

// Official Pokédex [height_m, weight_kg] from PokeAPI (v2.6.0)
const POKEMON_MEASUREMENTS = {1:[0.7,6.9],2:[1.0,13.0],3:[2.0,100.0],4:[0.6,8.5],5:[1.1,19.0],6:[1.7,90.5],7:[0.5,9.0],8:[1.0,22.5],9:[1.6,85.5],11:[0.7,9.9],12:[1.1,32.0],14:[0.6,10.0],15:[1.0,29.5],25:[0.4,6.0],26:[0.8,30.0],39:[0.5,5.5],40:[1.0,12.0],52:[0.4,4.2],53:[1.0,32.0],54:[0.8,19.6],55:[1.7,76.6],58:[0.7,19.0],59:[1.9,155.0],63:[0.9,19.5],64:[1.3,56.5],65:[1.5,48.0],66:[0.8,19.5],67:[1.5,70.5],68:[1.6,130.0],92:[1.3,0.1],93:[1.6,0.1],94:[1.5,40.5],105:[1.0,45.0],106:[1.5,49.8],107:[1.4,50.2],110:[1.2,9.5],112:[1.9,120.0],113:[1.1,34.6],114:[1.0,35.0],117:[1.2,25.0],119:[1.3,39.0],121:[1.1,80.0],122:[1.3,54.5],123:[1.5,56.0],124:[1.4,40.6],125:[1.1,30.0],126:[1.3,44.5],129:[0.9,10.0],130:[6.5,235.0],131:[2.5,220.0],133:[0.3,6.5],134:[1.0,29.0],135:[0.8,24.5],136:[0.9,25.0],139:[1.0,35.0],141:[1.3,40.5],142:[1.8,59.0],143:[2.1,460.0],144:[1.7,55.4],145:[1.6,52.6],146:[2.0,60.0],147:[1.8,3.3],148:[4.0,16.5],149:[2.2,210.0],150:[2.0,122.0],151:[0.4,4.0],152:[0.9,6.4],153:[1.2,15.8],154:[1.8,100.5],155:[0.5,7.9],156:[0.9,19.0],157:[1.7,79.5],158:[0.6,9.5],159:[1.1,25.0],160:[2.3,88.8],161:[0.8,6.0],162:[1.8,32.5],163:[0.7,21.2],164:[1.6,40.8],165:[1.0,10.8],166:[1.4,35.6],167:[0.5,8.5],168:[1.1,33.5],169:[1.8,75.0],170:[0.5,12.0],172:[0.3,2.0],174:[0.3,1.0],175:[0.3,1.5],176:[0.6,3.2],195:[1.4,75.0],196:[0.9,26.5],197:[1.0,27.0],199:[2.0,79.5],202:[1.3,28.5],205:[1.2,125.8],208:[9.2,400.0],210:[1.4,48.7],212:[1.8,118.0],217:[1.8,125.8],219:[0.8,55.0],221:[1.1,55.8],224:[0.9,28.5],226:[2.1,220.0],227:[1.7,50.5],229:[1.4,35.0],230:[1.8,152.0],232:[1.1,120.0],233:[0.6,32.5],237:[1.4,48.0],242:[1.5,46.8],246:[0.6,72.0],247:[1.2,152.0],248:[2.0,202.0],249:[5.2,216.0],250:[3.8,199.0],251:[0.6,5.0],252:[0.5,5.0],253:[0.9,21.6],254:[1.7,52.2],255:[0.4,2.5],256:[0.9,19.5],257:[1.9,52.0],258:[0.4,7.6],259:[0.7,28.0],260:[1.5,81.9],261:[0.5,13.6],262:[1.0,37.0],263:[0.4,17.5],264:[0.5,32.5],265:[0.3,3.6],266:[0.6,10.0],267:[1.0,28.4],268:[0.7,11.5],269:[1.2,31.6],270:[0.5,2.6],273:[0.5,4.0],276:[0.3,2.3],278:[0.6,9.5],280:[0.4,6.6],281:[0.8,20.2],282:[1.6,48.4],330:[2.0,82.0],332:[1.3,77.4],334:[1.1,20.6],340:[0.9,23.6],342:[1.1,32.8],344:[1.5,108.0],346:[1.5,60.4],348:[1.5,68.2],350:[6.2,162.0],354:[1.1,12.5],356:[1.6,30.6],358:[0.6,1.0],359:[1.2,47.0],362:[1.5,256.5],364:[1.1,87.6],365:[1.4,150.6],367:[1.7,27.0],368:[1.8,22.6],371:[0.6,42.1],372:[1.1,110.5],373:[1.5,102.6],374:[0.6,95.2],375:[1.2,202.5],376:[1.6,550.0],384:[7.0,206.5],385:[0.3,1.1],387:[0.4,10.2],388:[1.1,97.0],389:[2.2,310.0],390:[0.5,6.2],391:[0.9,22.0],392:[1.2,55.0],393:[0.4,5.2],394:[0.8,23.0],395:[1.7,84.5],396:[0.3,2.0],397:[0.6,15.5],398:[1.2,24.9],399:[0.5,20.0],400:[1.0,31.5],401:[0.3,2.2],402:[1.0,25.5],403:[0.5,9.5],404:[0.9,30.5],405:[1.4,42.0],406:[0.2,1.2],408:[0.9,31.5],410:[0.5,57.0],437:[1.3,187.0],443:[0.7,20.5],444:[1.4,56.0],445:[1.9,95.0],446:[0.6,105.0],447:[0.7,20.2],448:[1.2,54.0],452:[1.3,61.5],461:[1.1,34.0],462:[1.2,180.0],463:[1.7,140.0],464:[2.4,282.8],465:[2.0,128.6],466:[1.8,138.6],467:[1.6,68.0],468:[1.5,38.0],469:[1.9,51.5],470:[1.0,25.5],471:[0.8,25.9],472:[2.0,42.5],473:[2.5,291.0],474:[0.9,34.0],475:[1.6,52.0],476:[1.4,340.0],477:[2.2,106.6],478:[1.3,26.6],479:[0.3,0.3],483:[5.4,683.0],484:[4.2,336.0],487:[4.5,750.0],491:[1.5,50.5],493:[3.2,320.0],494:[0.4,4.0],495:[0.6,8.1],496:[0.8,16.0],497:[3.3,63.0],498:[0.5,9.9],499:[1.0,55.5],500:[1.6,150.0],501:[0.5,5.9],502:[0.8,24.5],503:[1.5,94.6],504:[0.5,11.6],505:[1.1,27.0],506:[0.4,4.1],507:[0.9,14.7],508:[1.2,61.0],509:[0.4,10.1],510:[1.1,37.5],511:[0.6,10.5],512:[1.1,30.5],513:[0.6,11.0],514:[1.0,28.0],515:[0.6,13.5],517:[0.6,23.3],556:[1.0,28.0],561:[1.4,14.0],563:[1.7,76.5],570:[0.7,12.5],571:[1.6,81.1],601:[0.6,81.0],603:[1.2,22.0],604:[2.1,80.5],606:[1.0,34.5],607:[0.3,3.1],608:[0.6,13.0],609:[1.0,34.3],610:[0.6,18.0],611:[1.0,36.0],612:[1.8,105.5],614:[2.6,260.0],615:[1.1,148.0],617:[0.8,25.3],620:[1.4,35.5],623:[2.8,330.0],625:[1.6,70.0],628:[1.5,41.0],630:[1.2,39.5],633:[0.8,17.3],634:[1.4,50.0],635:[1.8,160.0],636:[1.1,28.8],637:[1.6,46.0],650:[0.4,9.0],651:[0.7,29.0],652:[1.6,90.0],653:[0.4,9.4],654:[1.0,14.5],655:[1.5,39.0],656:[0.3,7.0],657:[0.6,10.9],658:[1.5,40.0],659:[0.4,5.0],660:[1.0,42.4],661:[0.3,1.7],662:[0.7,16.0],663:[1.2,24.5],664:[0.3,2.5],665:[0.3,8.4],666:[1.2,17.0],667:[0.6,13.5],668:[1.5,81.5],669:[0.1,0.1],670:[0.2,0.9],671:[1.1,10.0],672:[0.9,31.0],674:[0.6,8.0],675:[2.1,136.0],678:[0.6,8.5],679:[0.8,2.0],680:[0.8,4.5],681:[1.7,53.0],683:[0.8,15.5],685:[0.8,5.0],687:[1.5,47.0],689:[1.3,96.0],691:[1.8,81.5],693:[1.3,35.3],695:[1.0,21.0],697:[2.5,270.0],699:[2.7,225.0],700:[1.0,23.5],704:[0.3,2.8],705:[0.8,17.5],706:[2.0,150.5],709:[1.5,71.0],711:[0.9,12.5],713:[2.0,505.0],715:[1.5,85.0],721:[1.7,195.0],722:[0.3,1.5],723:[0.7,16.0],724:[1.6,36.6],725:[0.4,4.3],726:[0.7,25.0],727:[1.8,83.0],728:[0.4,7.5],729:[0.6,17.5],730:[1.8,44.0],731:[0.3,1.2],732:[0.6,14.8],733:[1.1,26.0],734:[0.4,6.0],735:[0.7,14.2],736:[0.4,4.4],737:[0.5,10.5],738:[1.5,45.0],739:[0.6,7.0],740:[1.7,180.0],741:[0.6,3.4],742:[0.1,0.2],743:[0.2,0.5],744:[0.5,9.2],745:[0.8,25.0],748:[0.7,14.5],750:[2.5,920.0],752:[1.8,82.0],754:[0.9,18.5],756:[1.0,11.5],758:[1.2,22.2],760:[2.1,135.0],762:[0.7,8.2],763:[1.2,21.4],768:[2.0,108.0],770:[1.3,250.0],772:[1.9,120.5],773:[2.3,100.5],778:[0.2,0.7],781:[3.9,210.0],783:[1.2,47.0],784:[1.6,78.2],789:[0.2,0.1],790:[0.1,999.9],791:[3.4,230.0],797:[9.2,999.9],798:[0.3,0.1],799:[5.5,888.0],802:[0.7,22.2],803:[0.6,1.8],804:[3.6,150.0],805:[5.5,820.0],806:[1.8,13.0],807:[1.5,44.5],808:[0.2,8.0],809:[2.5,800.0],810:[0.3,5.0],811:[0.7,14.0],812:[2.1,90.0],813:[0.3,4.5],814:[0.6,9.0],815:[1.4,33.0],816:[0.3,4.0],817:[0.7,11.5],818:[1.9,45.2],819:[0.3,2.5],820:[0.6,6.0],821:[0.2,1.8],822:[0.8,16.0],823:[2.2,75.0],824:[0.4,8.0],825:[0.4,19.5],826:[0.4,40.8],827:[0.6,8.9],828:[1.2,19.9],829:[0.4,2.2],830:[0.5,2.5],831:[0.6,6.0],832:[1.3,43.0],833:[0.3,8.5],860:[0.8,12.5],861:[1.5,61.0],862:[1.6,46.0],863:[0.8,28.0],864:[1.0,0.4],865:[0.8,117.0],866:[1.5,58.2],867:[1.6,66.6],869:[0.3,0.5],873:[1.3,42.0],874:[2.5,520.0],879:[3.0,650.0],885:[0.5,2.0],886:[1.4,11.0],887:[3.0,50.0],888:[2.8,110.0],891:[0.6,12.0],892:[1.9,105.0],899:[1.8,95.1],900:[1.8,89.0],901:[2.4,290.0],902:[3.0,110.0],903:[1.3,43.0],904:[2.5,60.5],906:[0.4,4.1],907:[0.9,12.2],908:[1.5,31.2],909:[0.4,9.8],910:[1.0,30.7],911:[1.6,326.5],912:[0.5,6.1],913:[1.2,21.5],914:[1.8,61.9],915:[0.5,10.2],916:[1.0,120.0],917:[0.3,4.0],918:[1.0,16.5],919:[0.2,1.0],920:[1.0,17.5],921:[0.3,2.5],922:[0.4,6.5],923:[0.9,41.0],924:[0.3,1.8],925:[0.3,2.8],926:[0.3,10.9],927:[0.5,14.9],928:[0.3,6.5],935:[0.6,10.5],937:[1.6,62.0],949:[1.9,58.0],957:[0.4,8.9],958:[0.7,59.1],959:[0.7,112.8],961:[1.2,5.4],964:[1.3,60.2],966:[1.8,120.0],970:[1.5,45.0],972:[2.0,15.0],975:[4.5,700.0],979:[1.2,56.0],980:[1.8,223.0],981:[3.2,160.0],982:[3.6,39.2],983:[2.0,120.0],996:[0.5,17.0],997:[0.8,30.0],998:[2.1,210.0],999:[0.3,5.0],1000:[1.2,30.0],1007:[2.5,303.0],1008:[3.5,240.0],1011:[0.4,4.4],1013:[0.2,2.2],1018:[2.0,60.0],1019:[1.8,93.0]};
