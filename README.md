# PokeNibba

# Pokémon Shadow Challenge

A responsive, static Pokémon guessing game built with **HTML5**, **CSS3**, and **Vanilla JavaScript** — ready to deploy directly to **GitHub Pages** with zero build steps or backend dependencies.

## Features

- **Three Difficulty Modes (30 Pokémon total):**
  - **Easy (10 Pokémon, +10 pts each, max 100):** Full-colour official artwork of iconic Pokémon.
  - **Medium (10 Pokémon, +20 pts each, max 200):** Pure black silhouettes of recognizable Pokémon.
  - **Hard (10 Pokémon, +30 pts each, max 300):** Pure black silhouettes of rarer, trickier Pokémon.
- **Smart Autocomplete Search:**
  - Live filtering on every keystroke (case-insensitive with alternative spelling support).
  - Mouse/touch selection plus full keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`).
  - Validates answers against the Pokédex registry so arbitrary text cannot score points.
- **Complete Gameplay Loop:**
  - Live progress bar, question counter (`1 / 10`), and score tracker.
  - Immediate green/red/skip feedback with smooth shadow-to-colour artwork reveal.
  - Duplicate-scoring protection, Skip option, and a full Results screen with accuracy percentage and round recap.
  - Local best-score persistence via `localStorage`.

## Project Structure

```text
/pokemon-game
├── index.html       # Semantic HTML layout (Main Menu, Gameplay, Results)
├── style.css        # Responsive Pokémon-inspired theme & silhouette filters
├── pokemon-data.js  # 30 challenge Pokémon + extended autocomplete registry
├── script.js        # Game engine, autocomplete, scoring, and UI state
└── README.md        # Setup and GitHub Pages deployment guide