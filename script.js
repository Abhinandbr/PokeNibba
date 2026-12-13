/* ==========================================================================
   Pokémon Shadow Challenge — Game Logic & Autocomplete Engine
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "pokemon_shadow_challenge_best_scores_v1";
  const MAX_SUGGESTIONS = 8;

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */
  const els = {
    brandHomeBtn: document.getElementById("brand-home-btn"),
    menuScreen: document.getElementById("menu-screen"),
    gameScreen: document.getElementById("game-screen"),
    resultsScreen: document.getElementById("results-screen"),

    startButtons: document.querySelectorAll(".start-btn"),
    bestBadges: {
      easy: document.getElementById("best-easy"),
      medium: document.getElementById("best-medium"),
      hard: document.getElementById("best-hard")
    },

    hudDifficulty: document.getElementById("hud-difficulty"),
    hudQuestion: document.getElementById("hud-question"),
    hudScore: document.getElementById("hud-score"),
    quitToMenuBtn: document.getElementById("quit-to-menu-btn"),
    progressTrack: document.querySelector(".progress-track"),
    progressFill: document.getElementById("progress-fill"),

    pokemonImage: document.getElementById("pokemon-image"),
    imageLoader: document.getElementById("image-loader"),
    revealTag: document.getElementById("reveal-tag"),

    answerForm: document.getElementById("answer-form"),
    autocompleteContainer: document.getElementById("autocomplete-container"),
    pokemonInput: document.getElementById("pokemon-input"),
    suggestionsList: document.getElementById("suggestions-list"),
    inputHint: document.getElementById("input-hint"),
    submitBtn: document.getElementById("submit-btn"),
    skipBtn: document.getElementById("skip-btn"),

    feedbackBox: document.getElementById("feedback-box"),
    feedbackIcon: document.getElementById("feedback-icon"),
    feedbackTitle: document.getElementById("feedback-title"),
    feedbackDetail: document.getElementById("feedback-detail"),
    nextBtn: document.getElementById("next-btn"),

    resultsModeBadge: document.getElementById("results-mode-badge"),
    resultsRank: document.getElementById("results-rank"),
    resultsScore: document.getElementById("results-score"),
    resultsMaxScore: document.getElementById("results-max-score"),
    resultsCorrect: document.getElementById("results-correct"),
    resultsIncorrect: document.getElementById("results-incorrect"),
    resultsAccuracy: document.getElementById("results-accuracy"),
    resultsRecapList: document.getElementById("results-recap-list"),
    playAgainBtn: document.getElementById("play-again-btn"),
    backMenuBtn: document.getElementById("back-menu-btn")
  };

  /* ------------------------------------------------------------------------
     Game State
     ------------------------------------------------------------------------ */
  const state = {
    difficulty: null,
    questions: [],
    currentIndex: 0,
    score: 0,
    correctCount: 0,
    incorrectCount: 0,
    answered: false,
    history: [],

    // Autocomplete state
    suggestions: [],
    activeSuggestionIndex: -1,
    selectedPokemonName: null
  };

  /* ------------------------------------------------------------------------
     Helpers: Normalization, Shuffling & Storage
     ------------------------------------------------------------------------ */

  /**
   * Normalizes a Pokémon name for forgiving comparison:
   * lowercases, strips accents/diacritics, and removes punctuation/spaces.
   */
  function normalizeName(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9♀♂]/g, "");
  }

  function shuffleArray(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function loadBestScores() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveBestScore(difficulty, score) {
    try {
      const scores = loadBestScores();
      if (typeof scores[difficulty] !== "number" || score > scores[difficulty]) {
        scores[difficulty] = score;
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
      }
    } catch {
      // Ignore storage errors (e.g. private browsing)
    }
  }

  function renderBestScores() {
    const scores = loadBestScores();
    Object.keys(els.bestBadges).forEach((mode) => {
      const badge = els.bestBadges[mode];
      if (typeof scores[mode] === "number") {
        const max = DIFFICULTY_CONFIG[mode].maxScore;
        badge.textContent = `Best: ${scores[mode]}/${max}`;
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Autocomplete Matching & Validation
     ------------------------------------------------------------------------ */

  /**
   * Resolves a user's input string to a canonical Pokémon name from the
   * valid registry (exact name or accepted alias), or returns null if invalid.
   */
  function resolveValidPokemonName(rawInput) {
    const trimmed = String(rawInput || "").trim();
    if (!trimmed) return null;

    const normalizedInput = normalizeName(trimmed);
    const lowerInput = trimmed.toLowerCase();

    for (const entry of POKEMON_AUTOCOMPLETE_LIST) {
      if (
        entry.name.toLowerCase() === lowerInput ||
        normalizeName(entry.name) === normalizedInput
      ) {
        return entry.name;
      }
      if (entry.aliases && entry.aliases.length > 0) {
        for (const alias of entry.aliases) {
          if (
            alias.toLowerCase() === lowerInput ||
            normalizeName(alias) === normalizedInput
          ) {
            return entry.name;
          }
        }
      }
    }

    return null;
  }

  /**
   * Searches the autocomplete registry for matching Pokémon names.
   * Prioritizes prefix matches, then substring matches, then alias matches.
   */
  function findSuggestions(query) {
    const trimmed = String(query || "").trim();
    if (!trimmed) return [];

    const lowerQuery = trimmed.toLowerCase();
    const normQuery = normalizeName(trimmed);

    const startsWithMatches = [];
    const containsMatches = [];
    const aliasMatches = [];

    for (const entry of POKEMON_AUTOCOMPLETE_LIST) {
      const lowerName = entry.name.toLowerCase();
      const normName = normalizeName(entry.name);

      if (lowerName.startsWith(lowerQuery) || (normQuery && normName.startsWith(normQuery))) {
        startsWithMatches.push(entry);
      } else if (lowerName.includes(lowerQuery) || (normQuery && normName.includes(normQuery))) {
        containsMatches.push(entry);
      } else if (entry.aliases && entry.aliases.length > 0) {
        const matchedAlias = entry.aliases.some(
          (alias) =>
            alias.toLowerCase().includes(lowerQuery) ||
            (normQuery && normalizeName(alias).includes(normQuery))
        );
        if (matchedAlias) {
          aliasMatches.push(entry);
        }
      }
    }

    return [...startsWithMatches, ...containsMatches, ...aliasMatches].slice(
      0,
      MAX_SUGGESTIONS
    );
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function highlightMatch(name, query) {
    const trimmed = query.trim();
    if (!trimmed) return escapeHtml(name);

    const idx = name.toLowerCase().indexOf(trimmed.toLowerCase());
    if (idx === -1) return escapeHtml(name);

    const before = escapeHtml(name.slice(0, idx));
    const match = escapeHtml(name.slice(idx, idx + trimmed.length));
    const after = escapeHtml(name.slice(idx + trimmed.length));
    return `${before}<span class="suggestion-match">${match}</span>${after}`;
  }

  function renderSuggestions(query) {
    const matches = findSuggestions(query);
    state.suggestions = matches;
    state.activeSuggestionIndex = matches.length > 0 ? 0 : -1;

    els.suggestionsList.innerHTML = "";

    if (!query.trim()) {
      closeSuggestions();
      return;
    }

    if (matches.length === 0) {
      const emptyEl = document.createElement("li");
      emptyEl.className = "suggestion-empty";
      emptyEl.textContent = "No matching Pokémon found";
      els.suggestionsList.appendChild(emptyEl);
      els.suggestionsList.hidden = false;
      els.pokemonInput.setAttribute("aria-expanded", "true");
      els.pokemonInput.removeAttribute("aria-activedescendant");
      return;
    }

    matches.forEach((entry, index) => {
      const li = document.createElement("li");
      li.id = `suggestion-option-${index}`;
      li.className = "suggestion-item";
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", index === 0 ? "true" : "false");
      if (index === 0) {
        li.classList.add("is-active");
      }

      li.innerHTML = `<span>${highlightMatch(entry.name, query)}</span>`;

      // Use pointerdown so tap/click selects before input blur fires on mobile & desktop
      li.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        selectSuggestion(entry.name);
      });

      els.suggestionsList.appendChild(li);
    });

    els.suggestionsList.hidden = false;
    els.pokemonInput.setAttribute("aria-expanded", "true");
    els.pokemonInput.setAttribute("aria-activedescendant", "suggestion-option-0");
  }

  function updateActiveSuggestion(nextIndex) {
    const items = els.suggestionsList.querySelectorAll(".suggestion-item");
    if (items.length === 0) return;

    const total = items.length;
    const bounded = ((nextIndex % total) + total) % total;
    state.activeSuggestionIndex = bounded;

    items.forEach((item, idx) => {
      const isActive = idx === bounded;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-selected", isActive ? "true" : "false");
      if (isActive) {
        els.pokemonInput.setAttribute("aria-activedescendant", item.id);
        item.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function selectSuggestion(pokemonName) {
    state.selectedPokemonName = pokemonName;
    els.pokemonInput.value = pokemonName;
    clearInputHint();
    closeSuggestions();
    els.pokemonInput.focus();
  }

  function closeSuggestions() {
    state.suggestions = [];
    state.activeSuggestionIndex = -1;
    els.suggestionsList.hidden = true;
    els.pokemonInput.setAttribute("aria-expanded", "false");
    els.pokemonInput.removeAttribute("aria-activedescendant");
  }

  function showInputHint(message) {
    els.inputHint.textContent = message;
    els.inputHint.hidden = false;
  }

  function clearInputHint() {
    els.inputHint.textContent = "";
    els.inputHint.hidden = true;
  }

  /* ------------------------------------------------------------------------
     Screen Transitions
     ------------------------------------------------------------------------ */

  function showScreen(screenName) {
    els.menuScreen.hidden = screenName !== "menu";
    els.gameScreen.hidden = screenName !== "game";
    els.resultsScreen.hidden = screenName !== "results";

    if (screenName === "menu") {
      renderBestScores();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ------------------------------------------------------------------------
     Gameplay Flow
     ------------------------------------------------------------------------ */

  function startGame(difficultyKey) {
    const config = DIFFICULTY_CONFIG[difficultyKey];
    const pool = POKEMON_CHALLENGES[difficultyKey];
    if (!config || !Array.isArray(pool) || pool.length === 0) return;

    state.difficulty = difficultyKey;
    state.questions = shuffleArray(pool);
    state.currentIndex = 0;
    state.score = 0;
    state.correctCount = 0;
    state.incorrectCount = 0;
    state.answered = false;
    state.history = [];
    state.selectedPokemonName = null;

    // Configure difficulty styling on HUD
    els.hudDifficulty.textContent = config.label;
    els.hudDifficulty.className = `mode-badge mode-badge--${difficultyKey}`;
    els.progressFill.className = `progress-fill progress-fill--${difficultyKey}`;

    showScreen("game");
    renderCurrentQuestion();
  }

  function renderCurrentQuestion() {
    const config = DIFFICULTY_CONFIG[state.difficulty];
    const currentPokemon = state.questions[state.currentIndex];
    const questionNumber = state.currentIndex + 1;
    const totalQuestions = state.questions.length;

    state.answered = false;
    state.selectedPokemonName = null;

    // Update HUD & progress bar
    els.hudQuestion.textContent = `${questionNumber} / ${totalQuestions}`;
    els.hudScore.textContent = String(state.score);
    els.progressTrack.setAttribute("aria-valuenow", String(questionNumber));
    els.progressTrack.setAttribute("aria-valuemax", String(totalQuestions));
    els.progressFill.style.width = `${(questionNumber / totalQuestions) * 100}%`;

    // Reset input & controls
    els.pokemonInput.value = "";
    els.pokemonInput.disabled = false;
    els.submitBtn.disabled = false;
    els.skipBtn.disabled = false;
    clearInputHint();
    closeSuggestions();

    // Hide feedback & reveal tag
    els.feedbackBox.hidden = true;
    els.revealTag.hidden = true;

    // Prepare artwork image
    const img = els.pokemonImage;
    img.className = "pokemon-image is-loading";
    if (config.useSilhouette) {
      img.classList.add("is-silhouette");
      img.alt = "Hidden Pokémon silhouette";
    } else {
      img.alt = "Mystery Pokémon artwork";
    }

    els.imageLoader.hidden = false;

    const artworkUrl = getPokemonArtworkUrl(currentPokemon.id);
    img.onload = () => {
      img.classList.remove("is-loading");
      els.imageLoader.hidden = true;
    };
    img.onerror = () => {
      img.classList.remove("is-loading");
      els.imageLoader.hidden = true;
      img.alt = "Could not load Pokémon artwork";
    };
    img.src = artworkUrl;

    // Preload next Pokémon artwork for snappy transitions
    const nextPokemon = state.questions[state.currentIndex + 1];
    if (nextPokemon) {
      const preloader = new Image();
      preloader.src = getPokemonArtworkUrl(nextPokemon.id);
    }

    // Focus input for fast desktop play
    setTimeout(() => {
      if (!state.answered) {
        els.pokemonInput.focus();
      }
    }, 60);
  }

  function revealPokemonArtwork(pokemon) {
    const img = els.pokemonImage;
    img.classList.remove("is-silhouette");
    img.classList.add("is-revealed");
    img.alt = pokemon.name;

    if (Array.isArray(pokemon.types) && pokemon.types.length > 0) {
      els.revealTag.textContent = `${pokemon.name} • ${pokemon.types.join(" / ")}`;
      els.revealTag.hidden = false;
    }
  }

  function lockQuestionAndShowFeedback(status, title, detail) {
    state.answered = true;
    els.pokemonInput.disabled = true;
    els.submitBtn.disabled = true;
    els.skipBtn.disabled = true;
    closeSuggestions();
    clearInputHint();

    const isLastQuestion = state.currentIndex === state.questions.length - 1;
    els.nextBtn.textContent = isLastQuestion ? "View Results →" : "Next Pokémon →";

    els.feedbackBox.className = `feedback-box feedback-box--${status}`;
    els.feedbackIcon.textContent =
      status === "correct" ? "✓" : status === "incorrect" ? "✕" : "↷";
    els.feedbackTitle.textContent = title;
    els.feedbackDetail.textContent = detail;
    els.feedbackBox.hidden = false;

    els.hudScore.textContent = String(state.score);
    els.nextBtn.focus();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (state.answered) return;

    const rawValue = els.pokemonInput.value.trim();
    if (!rawValue) {
      showInputHint("Type a Pokémon name and choose a suggestion before submitting.");
      els.pokemonInput.focus();
      return;
    }

    // Must match a valid Pokémon from the autocomplete registry
    const resolvedGuess = resolveValidPokemonName(rawValue);
    if (!resolvedGuess) {
      showInputHint(
        "Please select a valid Pokémon name from the autocomplete suggestions."
      );
      renderSuggestions(rawValue);
      els.pokemonInput.focus();
      return;
    }

    const config = DIFFICULTY_CONFIG[state.difficulty];
    const currentPokemon = state.questions[state.currentIndex];
    const isCorrect =
      normalizeName(resolvedGuess) === normalizeName(currentPokemon.name);

    revealPokemonArtwork(currentPokemon);

    if (isCorrect) {
      state.score += config.pointsPerQuestion;
      state.correctCount += 1;
      state.history.push({
        name: currentPokemon.name,
        status: "correct",
        points: config.pointsPerQuestion
      });
      lockQuestionAndShowFeedback(
        "correct",
        `Correct! +${config.pointsPerQuestion} points`,
        `It's ${currentPokemon.name}!`
      );
    } else {
      state.incorrectCount += 1;
      state.history.push({
        name: currentPokemon.name,
        status: "incorrect",
        guess: resolvedGuess,
        points: 0
      });
      lockQuestionAndShowFeedback(
        "incorrect",
        "Not quite!",
        `You guessed ${resolvedGuess}. The correct answer was ${currentPokemon.name}.`
      );
    }
  }

  function handleSkip() {
    if (state.answered) return;

    const currentPokemon = state.questions[state.currentIndex];
    state.incorrectCount += 1;
    state.history.push({
      name: currentPokemon.name,
      status: "skipped",
      points: 0
    });

    revealPokemonArtwork(currentPokemon);
    lockQuestionAndShowFeedback(
      "skipped",
      "Question skipped",
      `The Pokémon was ${currentPokemon.name}.`
    );
  }

  function handleNext() {
    if (!state.answered) return;

    if (state.currentIndex < state.questions.length - 1) {
      state.currentIndex += 1;
      renderCurrentQuestion();
    } else {
      showResults();
    }
  }

  function getPerformanceMessage(accuracy) {
    if (accuracy === 100) return "Flawless! Certified Pokémon Master!";
    if (accuracy >= 80) return "Outstanding Pokédex knowledge!";
    if (accuracy >= 60) return "Solid run! You know your Pokémon well.";
    if (accuracy >= 40) return "Good effort — a little more training and you'll ace it.";
    return "Tough round! Try again to sharpen your shadow spotting.";
  }

  function showResults() {
    const config = DIFFICULTY_CONFIG[state.difficulty];
    const total = state.questions.length;
    const accuracy = Math.round((state.correctCount / total) * 100);

    saveBestScore(state.difficulty, state.score);

    els.resultsModeBadge.textContent = config.label;
    els.resultsModeBadge.className = `mode-badge mode-badge--${state.difficulty}`;
    els.resultsRank.textContent = getPerformanceMessage(accuracy);
    els.resultsScore.textContent = String(state.score);
    els.resultsMaxScore.textContent = `/ ${config.maxScore}`;
    els.resultsCorrect.textContent = String(state.correctCount);
    els.resultsIncorrect.textContent = String(state.incorrectCount);
    els.resultsAccuracy.textContent = `${accuracy}%`;

    // Render round recap list
    els.resultsRecapList.innerHTML = "";
    state.history.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = `recap-item recap-item--${item.status}`;

      const statusLabel =
        item.status === "correct"
          ? `+${item.points}`
          : item.status === "skipped"
          ? "Skipped"
          : "Missed";

      li.innerHTML = `
        <span>${index + 1}. ${escapeHtml(item.name)}</span>
        <span class="recap-status">${statusLabel}</span>
      `;
      els.resultsRecapList.appendChild(li);
    });

    showScreen("results");
  }

  /* ------------------------------------------------------------------------
     Event Listeners
     ------------------------------------------------------------------------ */

  els.startButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.getAttribute("data-difficulty");
      startGame(mode);
    });
  });

  els.brandHomeBtn.addEventListener("click", () => {
    closeSuggestions();
    showScreen("menu");
  });

  els.quitToMenuBtn.addEventListener("click", () => {
    closeSuggestions();
    showScreen("menu");
  });

  els.playAgainBtn.addEventListener("click", () => {
    if (state.difficulty) {
      startGame(state.difficulty);
    }
  });

  els.backMenuBtn.addEventListener("click", () => {
    showScreen("menu");
  });

  els.answerForm.addEventListener("submit", handleSubmit);
  els.skipBtn.addEventListener("click", handleSkip);
  els.nextBtn.addEventListener("click", handleNext);

  // Autocomplete typing
  els.pokemonInput.addEventListener("input", (event) => {
    state.selectedPokemonName = null;
    clearInputHint();
    renderSuggestions(event.target.value);
  });

  // Autocomplete keyboard navigation
  els.pokemonInput.addEventListener("keydown", (event) => {
    const isDropdownOpen = !els.suggestionsList.hidden && state.suggestions.length > 0;

    if (event.key === "ArrowDown") {
      if (isDropdownOpen) {
        event.preventDefault();
        updateActiveSuggestion(state.activeSuggestionIndex + 1);
      } else if (els.pokemonInput.value.trim()) {
        renderSuggestions(els.pokemonInput.value);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      if (isDropdownOpen) {
        event.preventDefault();
        updateActiveSuggestion(state.activeSuggestionIndex - 1);
      }
      return;
    }

    if (event.key === "Escape") {
      if (!els.suggestionsList.hidden) {
        event.preventDefault();
        closeSuggestions();
      }
      return;
    }

    if (event.key === "Enter" && isDropdownOpen) {
      const activeEntry = state.suggestions[state.activeSuggestionIndex];
      const exactMatch = resolveValidPokemonName(els.pokemonInput.value);

      // If input isn't already the exact active suggestion, select it first
      if (
        activeEntry &&
        (!exactMatch ||
          normalizeName(exactMatch) !== normalizeName(activeEntry.name))
      ) {
        event.preventDefault();
        selectSuggestion(activeEntry.name);
      }
    }
  });

  // Close dropdown when clicking outside the autocomplete container
  document.addEventListener("pointerdown", (event) => {
    if (!els.autocompleteContainer.contains(event.target)) {
      closeSuggestions();
    }
  });

  // Initialize main menu on page load
  renderBestScores();
  showScreen("menu");
})();