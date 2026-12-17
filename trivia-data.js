/* ==========================================================================
   Pokémon Shadow Challenge — Trivia Question Bank (v3.7.0)
   100% Pokémon Trivia: Mixed Games & Anime (60 curated questions)
   ========================================================================== */

const POKEMON_TRIVIA_BANK = [
  // ==================== ANIME QUESTIONS (30) ====================
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 25,
    question: "Why did Ash Ketchum end up receiving Pikachu as his first Pokémon?",
    options: ["He overslept and the three Kanto starters were taken", "Professor Oak recommended it for beginners", "He caught Pikachu outside Pallet Town", "Gary traded it to him"],
    answer: "He overslept and the three Kanto starters were taken",
    fact: "Ash accidentally smashed his alarm clock and arrived late to Professor Oak's lab."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 52,
    question: "Which Team Rocket Pokémon famously learned how to speak human language?",
    options: ["Meowth", "Wobbuffet", "Arbok", "Weezing"],
    answer: "Meowth",
    fact: "Meowth taught himself to walk upright and talk to impress a female Meowth named Meowzie."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 12,
    question: "Which Pokémon was the very first one Ash caught in the wild?",
    options: ["Caterpie", "Pidgeotto", "Bulbasaur", "Krabby"],
    answer: "Caterpie",
    fact: "Ash caught Caterpie in Viridian Forest, and it evolved into Metapod and Butterfree."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 175,
    question: "Which Johto Pokémon did Misty carry around in her arms throughout the original series?",
    options: ["Togepi", "Azurill", "Psyduck", "Corsola"],
    answer: "Togepi",
    fact: "Togepi hatched right in front of Misty, so it imprinted on her as its mother."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 6,
    question: "Why did Ash's Charizard refuse to obey him during the Indigo League?",
    options: ["Ash didn't have enough badge respect / experience as a trainer", "Team Rocket brainwashed it", "It was holding an Everstone", "It was poisoned by Koga"],
    answer: "Ash didn't have enough badge respect / experience as a trainer",
    fact: "Charizard finally started obeying Ash again in the Orange Islands after Ash stayed up all night warming it up."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 25,
    question: "Which Gym Leader did Ash defeat to earn his very first Kanto Gym Badge?",
    options: ["Brock", "Misty", "Lt. Surge", "Erika"],
    answer: "Brock",
    fact: "Ash earned the Boulder Badge from Brock in Pewter City after his rematch."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 658,
    question: "Which Kalos starter of Ash's gained a unique Bond Phenomenon transformation?",
    options: ["Greninja", "Talonflame", "Goodra", "Hawlucha"],
    answer: "Greninja",
    fact: "Ash-Greninja mirrored Ash's appearance and movements in battle without needing a Mega Stone."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 392,
    question: "Before Ash adopted Chimchar in Sinnoh, which rival originally trained and released it?",
    options: ["Paul", "Barry", "Trip", "Gary"],
    answer: "Paul",
    fact: "Paul released Chimchar after calling it weak, and it later became Ash's powerhouse Infernape."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 39,
    question: "What did Jigglypuff always do after its audience fell asleep to its singing?",
    options: ["Drew on their faces with a marker", "Stole their food", "Put them in Poké Balls", "Ran away crying"],
    answer: "Drew on their faces with a marker",
    fact: "Jigglypuff carried a microphone that doubled as a permanent marker."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 7,
    question: "What was the name of the gang Ash's Squirtle originally led before joining him?",
    options: ["The Squirtle Squad", "The Bubble Gang", "The Aqua Crew", "The Shell Raiders"],
    answer: "The Squirtle Squad",
    fact: "The Squirtle Squad wore cool sunglasses and later became a famous firefighting team."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 128,
    question: "How many Tauros did Ash accidentally catch in the Kanto Safari Zone?",
    options: ["30", "10", "15", "20"],
    answer: "30",
    fact: "A herd of Tauros kept running in front of Ash's Safari Balls every time he threw one."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 54,
    question: "Which Pokémon of Misty's famously popped out of its Poké Ball whenever it had a headache?",
    options: ["Psyduck", "Starmie", "Goldeen", "Politoed"],
    answer: "Psyduck",
    fact: "When Psyduck's headache peaked, it unleashed massive Psychic attacks."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 250,
    question: "Which legendary Pokémon flew past Ash and Pikachu at the end of the very first episode?",
    options: ["Ho-Oh", "Lugia", "Moltres", "Zapdos"],
    answer: "Ho-Oh",
    fact: "Ho-Oh is a Gen 2 Pokémon, making its appearance in Episode 1 a huge early teaser."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 25,
    question: "In which region's League did Ash finally win his first official regional Championship?",
    options: ["Alola", "Kalos", "Sinnoh", "Kanto"],
    answer: "Alola",
    fact: "Ash won the inaugural Manalo Conference in Alola by defeating Gladion."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 448,
    question: "Who did Ash defeat in the finals of the Masters Eight Tournament to become World Champion?",
    options: ["Leon", "Cynthia", "Steven", "Alain"],
    answer: "Leon",
    fact: "Ash's Pikachu defeated Leon's Charizard in a dramatic finale in Pokémon Journeys."
  },
  {
    category: "Anime",
    difficulty: "Hard",
    pokemonId: 1,
    question: "Why did Ash's Bulbasaur refuse to evolve at the Mysterious Garden?",
    options: ["It wanted to grow stronger on its own terms", "Ash told it not to evolve", "It couldn't absorb enough sunlight", "Team Rocket stole its Leaf Stone"],
    answer: "It wanted to grow stronger on its own terms",
    fact: "Bulbasaur kept peace at Professor Oak's lab for years without ever evolving."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 202,
    question: "Which blue Pokémon belonging to Jessie constantly pops out of its Poké Ball during Team Rocket's motto?",
    options: ["Wobbuffet", "Seviper", "Mime Jr.", "Inkay"],
    answer: "Wobbuffet",
    fact: "Jessie accidentally traded her Lickitung for Wobbuffet in Johto."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 149,
    question: "Which Trainer defeated Ash in the Kalos League finals?",
    options: ["Alain", "Sawyer", "Trevor", "Tierno"],
    answer: "Alain",
    fact: "Alain's Mega Charizard X narrowly beat Ash-Greninja in the final clash."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 95,
    question: "What is the name of Brock's signature Rock-type Pokémon in Kanto?",
    options: ["Onix", "Geodude", "Rhyhorn", "Sudowoodo"],
    answer: "Onix",
    fact: "Brock's Onix later evolved into a Steelix when left with his brother Forrest."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 150,
    question: "In 'Pokémon: The First Movie', what did Mewtwo turn Ash into briefly when he jumped between attacks?",
    options: ["Stone", "Water", "Energy", "Ice"],
    answer: "Stone",
    fact: "The tears of all the Pokémon brought Ash back to life."
  },
  {
    category: "Anime",
    difficulty: "Hard",
    pokemonId: 254,
    question: "Which Hoenn Gym Leader did Ash defeat to earn the Balance Badge before his Sceptile fully evolved?",
    options: ["Norman", "Wattson", "Flannery", "Winona"],
    answer: "Norman",
    fact: "Norman is May and Max's father and the Normal-type Gym Leader of Petalburg City."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 393,
    question: "Which coordinator traveled with Ash and Brock through the Sinnoh region with her Piplup?",
    options: ["Dawn", "May", "Serena", "Iris"],
    answer: "Dawn",
    fact: "Dawn's Piplup refused to evolve because it loved staying just the way it was."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 722,
    question: "What funny item did Ash's Rowlet swallow so it could never evolve?",
    options: ["An Everstone", "A Pecha Berry", "A Poké Ball", "A Rare Candy"],
    answer: "An Everstone",
    fact: "Rowlet swallowed an Everstone so it could use Seed Bomb—making it stay a Rowlet forever."
  },
  {
    category: "Anime",
    difficulty: "Hard",
    pokemonId: 491,
    question: "In the Sinnoh League semifinals, which Trainer used both Darkrai and Latios against Ash?",
    options: ["Tobias", "Paul", "Conway", "Nando"],
    answer: "Tobias",
    fact: "Ash's Sceptile was the only Pokémon to take down Tobias's Darkrai in the whole tournament."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 131,
    question: "In which saga did Ash ride on Lapras across islands instead of collecting standard Gym Badges?",
    options: ["The Orange Islands", "Battle Frontier", "Johto Journeys", "Decolore Islands"],
    answer: "The Orange Islands",
    fact: "Ash won the Orange League trophy by defeating Drake's Dragonite."
  },
  {
    category: "Anime",
    difficulty: "Easy",
    pokemonId: 778,
    question: "In Alola, why did Team Rocket's Mimikyu hold a grudge against Ash's Pikachu?",
    options: ["It despises Pikachu's popularity", "Pikachu stole its disguise", "It wants to join Ash's team", "It mistook Pikachu for Meowth"],
    answer: "It despises Pikachu's popularity",
    fact: "Mimikyu wore a Pikachu rag disguise yet fiercely hated Pikachu on sight."
  },
  {
    category: "Anime",
    difficulty: "Hard",
    pokemonId: 143,
    question: "Which Pokémon did Ash catch in the Orange Islands after it ate almost every grapefruit on a chain of islands?",
    options: ["Snorlax", "Heracross", "Muk", "Kingler"],
    answer: "Snorlax",
    fact: "Ash's Snorlax later became one of his strongest league battlers despite sleeping constantly."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 700,
    question: "What was Serena's dream goal while traveling through Kalos with Ash?",
    options: ["Pokémon Performer / Kalos Queen", "Pokémon Coordinator", "Dragon Master", "Gym Leader"],
    answer: "Pokémon Performer / Kalos Queen",
    fact: "Serena competed in Pokémon Showcases alongside Braixen, Pancham, and Sylveon."
  },
  {
    category: "Anime",
    difficulty: "Hard",
    pokemonId: 815,
    question: "What is the name of Ash's co-protagonist in Pokémon Journeys whose goal is to catch every Pokémon including Mew?",
    options: ["Goh", "Kiawe", "Clemont", "Cilan"],
    answer: "Goh",
    fact: "Goh started with Scorbunny and later joined Project Mew."
  },
  {
    category: "Anime",
    difficulty: "Medium",
    pokemonId: 94,
    question: "Which Ghost-type Pokémon did Ash catch in Pokémon Journeys after it was abandoned by its former Trainer?",
    options: ["Gengar", "Haunter", "Dusknoir", "Chandelure"],
    answer: "Gengar",
    fact: "Gengar later Gigantamaxed for Ash during the World Coronation Series."
  },

  // ==================== GAMES QUESTIONS (30) ====================
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 393,
    question: "Which Water-type Pokémon starter was introduced in the 4th generation of the games?",
    options: ["Piplup", "Mudkip", "Totodile", "Oshawott"],
    answer: "Piplup",
    fact: "Piplup debuted alongside Turtwig and Chimchar in Pokémon Diamond and Pearl."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 133,
    question: "How many different evolutions ('Eeveelutions') does Eevee currently have in the main series games?",
    options: ["8", "6", "7", "9"],
    answer: "8",
    fact: "Vaporeon, Jolteon, Flareon, Espeon, Umbreon, Leafeon, Glaceon, and Sylveon."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 150,
    question: "In Pokémon Red and Blue, where do you catch Mewtwo?",
    options: ["Cerulean Cave", "Power Plant", "Seafoam Islands", "Victory Road"],
    answer: "Cerulean Cave",
    fact: "Cerulean Cave only unlocks after defeating the Indigo League Champion."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 132,
    question: "Which Pokémon generation introduced the fan-named 'Masuda Method' for higher Shiny breeding odds?",
    options: ["Generation 4", "Generation 2", "Generation 3", "Generation 5"],
    answer: "Generation 4",
    fact: "Breeding two Pokémon from different-language games boosts Shiny odds significantly."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 1,
    question: "Which Pokémon is #0001 in the National Pokédex?",
    options: ["Bulbasaur", "Rhydon", "Arceus", "Pikachu"],
    answer: "Bulbasaur",
    fact: "Bulbasaur is #0001, even though Rhydon was actually the very first Pokémon designed."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 112,
    question: "Which Pokémon was reportedly the very first one designed by Ken Sugimori and Game Freak?",
    options: ["Rhydon", "Bulbasaur", "Pikachu", "Poliwhirl"],
    answer: "Rhydon",
    fact: "That's why classic Gym statues in early games resemble Rhydon."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 700,
    question: "Which Pokémon type was introduced in Generation 6 (Pokémon X and Y)?",
    options: ["Fairy", "Dark", "Steel", "Dragon"],
    answer: "Fairy",
    fact: "Fairy was added largely to balance Dragon-type Pokémon."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 197,
    question: "Which two types were newly introduced in Generation 2 (Pokémon Gold and Silver)?",
    options: ["Dark and Steel", "Fairy and Steel", "Dark and Ghost", "Ice and Dragon"],
    answer: "Dark and Steel",
    fact: "Both types were added to counter the overpowered Psychic type from Gen 1."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 493,
    question: "Which Pokémon is known as the 'Original One' and can change types using Plates?",
    options: ["Arceus", "Mew", "Deoxys", "Silvally"],
    answer: "Arceus",
    fact: "Arceus has a Plate for every type except Normal, its default typing."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 129,
    question: "At what level does Magikarp normally evolve into Gyarados?",
    options: ["Level 20", "Level 16", "Level 25", "Level 30"],
    answer: "Level 20",
    fact: "Magikarp starts out knowing only Splash until it reaches Level 15 for Tackle."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 445,
    question: "Which Sinnoh Champion is famous for leading with Spiritomb and battling with Garchomp?",
    options: ["Cynthia", "Steven", "Lance", "Diantha"],
    answer: "Cynthia",
    fact: "Cynthia is widely considered one of the toughest Champions in Pokémon game history."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 292,
    question: "Which Bug/Ghost Pokémon only ever has 1 HP and relies on the ability Wonder Guard?",
    options: ["Shedinja", "Ninjask", "Yamask", "Mimikyu"],
    answer: "Shedinja",
    fact: "Shedinja appears in an empty slot in your party when Nincada evolves with a spare Poké Ball."
  },
  {
    category: "Games",
    difficulty: "Hard",
    pokemonId: 213,
    question: "Which Pokémon has the highest base Defense and Special Defense stats combined among non-Mega Pokémon?",
    options: ["Shuckle", "Steelix", "Blissey", "Toxapex"],
    answer: "Shuckle",
    fact: "Shuckle has a massive 230 in both Defense and Special Defense, though only 20 HP."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 25,
    question: "Which item must you use to evolve Pikachu into Raichu?",
    options: ["Thunder Stone", "Sun Stone", "Shiny Stone", "Dawn Stone"],
    answer: "Thunder Stone",
    fact: "In Pokémon Yellow, your starter Pikachu actually refuses to touch a Thunder Stone."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 448,
    question: "How does Riolu evolve into Lucario in the main series games?",
    options: ["High friendship during the daytime", "Level 36", "Using a Metal Coat", "Trading while holding a Dawn Stone"],
    answer: "High friendship during the daytime",
    fact: "If Riolu levels up with high friendship at night, it will wait until morning to evolve."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 384,
    question: "Which Dragon/Flying legendary Pokémon rules the sky in the Hoenn region?",
    options: ["Rayquaza", "Latios", "Salamence", "Altaria"],
    answer: "Rayquaza",
    fact: "In Omega Ruby and Alpha Sapphire, Rayquaza only needs to know Dragon Ascent to Mega Evolve."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 302,
    question: "Which dual-type combination had NO weaknesses at all before the Fairy type was introduced?",
    options: ["Dark / Ghost", "Water / Ground", "Bug / Steel", "Electric / Flying"],
    answer: "Dark / Ghost",
    fact: "Sableye and Spiritomb had zero weaknesses until Gen 6 added Fairy moves."
  },
  {
    category: "Games",
    difficulty: "Hard",
    pokemonId: 417,
    question: "Which unlikely Electric squirrel famously won the 2014 Pokémon VGC World Championships with Se Jun Park?",
    options: ["Pachirisu", "Emolga", "Dedenne", "Plusle"],
    answer: "Pachirisu",
    fact: "Pachirisu soaked up massive hits using Follow Me and became an instant competitive legend."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 130,
    question: "In Pokémon Gold and Silver, where can you encounter the famous Red Gyarados?",
    options: ["Lake of Rage", "Whirl Islands", "Slowpoke Well", "Tin Tower"],
    answer: "Lake of Rage",
    fact: "The Red Gyarados was many players' very first Shiny Pokémon."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 350,
    question: "Which Gen 3 Pokémon evolves from Feebas when its Beauty condition is raised high (or traded with a Prism Scale)?",
    options: ["Milotic", "Gorebyss", "Huntail", "Luvdisc"],
    answer: "Milotic",
    fact: "In the original Ruby and Sapphire, Feebas only spawned on 6 random water tiles on Route 119."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 387,
    question: "Which type is super effective against Water, Ground, and Rock Pokémon?",
    options: ["Grass", "Fire", "Electric", "Ice"],
    answer: "Grass",
    fact: "Grass shares its Water/Ground/Rock strengths as one of the classic starter triangle types."
  },
  {
    category: "Games",
    difficulty: "Hard",
    pokemonId: 242,
    question: "Which Pokémon holds the highest base HP stat of all Pokémon (255)?",
    options: ["Blissey", "Chansey", "Snorlax", "Wailord"],
    answer: "Blissey",
    fact: "Blissey's 255 HP is the maximum base stat allowed in Pokémon games."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 94,
    question: "Which classic evolution method turns Haunter into Gengar?",
    options: ["Trading", "Level 36", "Dusk Stone", "High friendship at night"],
    answer: "Trading",
    fact: "Gengar, Alakazam, Machamp, and Golem are the four original Kanto trade evolutions."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 144,
    question: "Which trio makes up Kanto's Legendary Birds?",
    options: ["Articuno, Zapdos, and Moltres", "Raikou, Entei, and Suicune", "Regirock, Regice, and Registeel", "Azelf, Mesprit, and Uxie"],
    answer: "Articuno, Zapdos, and Moltres",
    fact: "Their names even end in Spanish numbers: uno (1), dos (2), and tres (3)."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 479,
    question: "Which Pokémon can change its form by possessing household appliances like a microwave or washing machine?",
    options: ["Rotom", "Porygon", "Klefki", "Magnemite"],
    answer: "Rotom",
    fact: "Rotom has Heat, Wash, Frost, Fan, and Mow forms depending on the appliance."
  },
  {
    category: "Games",
    difficulty: "Hard",
    pokemonId: 888,
    question: "Which Pokémon holds the 'Rusted Sword' to transform into its Crowned Sword form?",
    options: ["Zacian", "Zamazenta", "Aegislash", "Gallade"],
    answer: "Zacian",
    fact: "Crowned Sword Zacian gains the Steel typing alongside Fairy."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 4,
    question: "Which region is home to the Kanto starters Bulbasaur, Charmander, and Squirtle?",
    options: ["Kanto", "Johto", "Hoenn", "Unova"],
    answer: "Kanto",
    fact: "Kanto is based on the real-life Kantō region of Japan around Tokyo."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 282,
    question: "Which Pokémon evolves from Kirlia only if it is male and given a Dawn Stone?",
    options: ["Gallade", "Gardevoir", "Alakazam", "Medicham"],
    answer: "Gallade",
    fact: "A female Kirlia can only evolve into Gardevoir."
  },
  {
    category: "Games",
    difficulty: "Medium",
    pokemonId: 137,
    question: "Which Pokémon has a unique type-changing move called Conversion and requires Up-Grade to evolve?",
    options: ["Porygon", "Castform", "Kecleon", "Ditto"],
    answer: "Porygon",
    fact: "Porygon later evolves into Porygon-Z when traded holding a Dubious Disc."
  },
  {
    category: "Games",
    difficulty: "Easy",
    pokemonId: 571,
    question: "Which Unova Dark-type Pokémon uses the ability Illusion to disguise itself as the last Pokémon in your party?",
    options: ["Zoroark", "Hydreigon", "Krookodile", "Weavile"],
    answer: "Zoroark",
    fact: "The illusion breaks as soon as Zoroark takes direct damage from an attack."
  }
];
