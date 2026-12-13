/* ==========================================================================
   Pokémon Shadow Challenge — Game Logic, English Voice / Cries, Settings & Hints
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    bestScores: "pokemon_shadow_challenge_best_scores_v2",
    theme: "pokemon_shadow_challenge_theme_v1",
    sound: "pokemon_shadow_challenge_sound_v1",
    soundMode: "pokemon_shadow_challenge_sound_mode_v1"
  };

  const MAX_SUGGESTIONS = 8;

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */
  const els = {
    brandHomeBtn: document.getElementById("brand-home-btn"),
    soundToggleBtn: document.getElementById("sound-toggle-btn"),
    soundIcon: document.getElementById("sound-icon"),
    soundLabel: document.getElementById("sound-label"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeIcon: document.getElementById("theme-icon"),
    themeLabel: document.getElementById("theme-label"),
    settingsBtn: document.getElementById("settings-btn"),

    settingsModal: document.getElementById("settings-modal"),
    appVersionBadge: document.getElementById("app-version-badge"),
    closeSettingsBtn: document.getElementById("close-settings-btn"),
    doneSettingsBtn: document.getElementById("done-settings-btn"),
    modalSoundBtn: document.getElementById("modal-sound-btn"),
    modalThemeBtn: document.getElementById("modal-theme-btn"),
    resetScoresBtn: document.getElementById("reset-scores-btn"),
    settingsStatus: document.getElementById("settings-status"),
    soundModeButtons: document.querySelectorAll("[data-sound-mode]"),

    menuScreen: document.getElementById("menu-screen"),
    gameScreen: document.getElementById("game-screen"),
    resultsScreen: document.getElementById("results-screen"),

    genFilterChips: document.getElementById("gen-filter-chips"),
    filterSummary: document.getElementById("filter-summary"),

    startButtons: document.querySelectorAll(".start-btn"),
    countBadges: {
      easy: document.getElementById("count-easy"),
      medium: document.getElementById("count-medium"),
      hard: document.getElementById("count-hard")
    },
    maxBadges: {
      easy: document.getElementById("max-easy"),
      medium: document.getElementById("max-medium"),
      hard: document.getElementById("max-hard")
    },
    bestBadges: {
      easy: document.getElementById("best-easy"),
      medium: document.getElementById("best-medium"),
      hard: document.getElementById("best-hard")
    },

    hudDifficulty: document.getElementById("hud-difficulty"),
    hudGenBadge: document.getElementById("hud-gen-badge"),
    hudQuestion: document.getElementById("hud-question"),
    hudScore: document.getElementById("hud-score"),
    quitToMenuBtn: document.getElementById("quit-to-menu-btn"),
    progressTrack: document.querySelector(".progress-track"),
    progressFill: document.getElementById("progress-fill"),

    pokemonImage: document.getElementById("pokemon-image"),
    imageLoader: document.getElementById("image-loader"),
    hintBanner: document.getElementById("hint-banner"),
    revealControls: document.getElementById("reveal-controls"),
    revealTag: document.getElementById("reveal-tag"),
    replaySoundBtn: document.getElementById("replay-sound-btn"),

    answerForm: document.getElementById("answer-form"),
    autocompleteContainer: document.getElementById("autocomplete-container"),
    pokemonInput: document.getElementById("pokemon-input"),
    suggestionsList: document.getElementById("suggestions-list"),
    inputHint: document.getElementById("input-hint"),
    submitBtn: document.getElementById("submit-btn"),
    hintBtn: document.getElementById("hint-btn"),
    hintsLeft: document.getElementById("hints-left"),
    skipBtn: document.getElementById("skip-btn"),

    feedbackBox: document.getElementById("feedback-box"),
    feedbackIcon: document.getElementById("feedback-icon"),
    feedbackTitle: document.getElementById("feedback-title"),
    feedbackDetail: document.getElementById("feedback-detail"),
    nextBtn: document.getElementById("next-btn"),

    resultsModeBadge: document.getElementById("results-mode-badge"),
    resultsGenBadge: document.getElementById("results-gen-badge"),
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
     Game & App State
     ------------------------------------------------------------------------ */
  const state = {
    selectedGen: "all",
    soundEnabled: true,
    soundMode: "voice", // "voice" (English reveal) | "cry" (PokeAPI game cry)
    theme: "light",

    difficulty: null,
    questions: [],
    currentIndex: 0,
    score: 0,
    maxPossibleScore: 100,
    correctCount: 0,
    incorrectCount: 0,
    hintsRemaining: HINTS_PER_GAME,
    hintUsedOnCurrent: false,
    answered: false,
    history: [],

    suggestions: [],
    activeSuggestionIndex: -1,
    selectedPokemonName: null,

    activeAudio: null,
    resetConfirmPending: false
  };

  /* ------------------------------------------------------------------------
     Helpers: Normalization, Shuffling & Storage
     ------------------------------------------------------------------------ */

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

  function safeReadStorage(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWriteStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage errors
    }
  }

  function loadBestScores() {
    try {
      const raw = safeReadStorage(STORAGE_KEYS.bestScores, "");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveBestScore(difficulty, genKey, score, maxScore) {
    const scores = loadBestScores();
    const bucketKey = `${difficulty}_${genKey}`;
    const existing = scores[bucketKey];
    if (!existing || score > existing.score) {
      scores[bucketKey] = { score, maxScore };
      safeWriteStorage(STORAGE_KEYS.bestScores, JSON.stringify(scores));
    }
  }

  /* ------------------------------------------------------------------------
     Theme (Light / Dark Mode)
     ------------------------------------------------------------------------ */

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    safeWriteStorage(STORAGE_KEYS.theme, state.theme);

    const isDark = state.theme === "dark";
    els.themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    els.themeToggleBtn.title = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";
    els.themeIcon.textContent = isDark ? "☀️" : "🌙";
    els.themeLabel.textContent = isDark ? "Light" : "Dark";
    els.modalThemeBtn.textContent = isDark ? "Dark Mode" : "Light Mode";
  }

  function initTheme() {
    applyTheme(safeReadStorage(STORAGE_KEYS.theme, "light"));
  }

  /* ------------------------------------------------------------------------
     Audio: English Voice Announcer / Custom Dub / Game Cry
     ------------------------------------------------------------------------ */

  function stopActiveAudio() {
    if (state.activeAudio) {
      state.activeAudio.pause();
      state.activeAudio = null;
    }
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  function applySoundSetting(enabled) {
    state.soundEnabled = Boolean(enabled);
    safeWriteStorage(STORAGE_KEYS.sound, state.soundEnabled ? "on" : "off");

    els.soundToggleBtn.setAttribute("aria-pressed", String(state.soundEnabled));
    els.soundToggleBtn.title = state.soundEnabled ? "Mute audio" : "Unmute audio";
    els.soundIcon.textContent = state.soundEnabled ? "🔊" : "🔇";
    els.soundLabel.textContent = state.soundEnabled ? "Sound On" : "Muted";
    els.modalSoundBtn.textContent = state.soundEnabled ? "On" : "Muted";

    if (!state.soundEnabled) {
      stopActiveAudio();
    }
  }

  function applySoundMode(mode) {
    state.soundMode = mode === "cry" ? "cry" : "voice";
    safeWriteStorage(STORAGE_KEYS.soundMode, state.soundMode);

    els.soundModeButtons.forEach((btn) => {
      const isSelected = btn.getAttribute("data-sound-mode") === state.soundMode;
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-pressed", String(isSelected));
    });
  }

  function initSound() {
    applySoundSetting(safeReadStorage(STORAGE_KEYS.sound, "on") !== "off");
    applySoundMode(safeReadStorage(STORAGE_KEYS.soundMode, "voice"));
  }

  function playFallbackChime(isSuccess) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = isSuccess ? [523.25, 659.25, 783.99] : [349.23, 293.66];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.24);
      });
    } catch {
      // Ignore
    }
  }

  function speakEnglishPokemonName(pokemonName, isSuccess) {
    if (!("speechSynthesis" in window)) {
      playFallbackChime(isSuccess);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const spokenName = pokemonName.replace("♀", " female").replace("♂", " male");
      const utterance = new SpeechSynthesisUtterance(
        isSuccess ? `It's ${spokenName}!` : spokenName
      );
      utterance.lang = "en-US";
      utterance.rate = 1.02;
      utterance.pitch = 1.08;

      const voices = window.speechSynthesis.getVoices();
      const englishVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en-us")) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
      if (englishVoice) {
        utterance.voice = englishVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      playFallbackChime(isSuccess);
    }
  }

  function playPokemonRevealSound(pokemon, isSuccess = true, forcePlay = false) {
    if (!state.soundEnabled && !forcePlay) return;
    stopActiveAudio();

    const customDub = getCustomDubUrl(pokemon.id);
    if (customDub) {
      const audio = new Audio(customDub);
      audio.volume = 0.75;
      state.activeAudio = audio;
      audio.play().catch(() => speakEnglishPokemonName(pokemon.name, isSuccess));
      return;
    }

    if (state.soundMode === "cry") {
      try {
        const audio = new Audio(getPokemonCryUrl(pokemon.id));
        audio.volume = 0.65;
        state.activeAudio = audio;
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => speakEnglishPokemonName(pokemon.name, isSuccess));
        }
      } catch {
        speakEnglishPokemonName(pokemon.name, isSuccess);
      }
    } else {
      speakEnglishPokemonName(pokemon.name, isSuccess);
    }
  }

  /* ------------------------------------------------------------------------
     Settings Modal
     ------------------------------------------------------------------------ */

  function openSettingsModal() {
    state.resetConfirmPending = false;
    els.resetScoresBtn.textContent = "Reset Scores";
    els.settingsStatus.hidden = true;
    els.settingsModal.hidden = false;
    els.settingsBtn.setAttribute("aria-expanded", "true");
    els.closeSettingsBtn.focus();
  }

  function closeSettingsModal() {
    els.settingsModal.hidden = true;
    els.settingsBtn.setAttribute("aria-expanded", "false");
    state.resetConfirmPending = false;
    els.resetScoresBtn.textContent = "Reset Scores";
  }

  function handleResetScores() {
    if (!state.resetConfirmPending) {
      state.resetConfirmPending = true;
      els.resetScoresBtn.textContent = "Confirm Reset?";
      els.settingsStatus.textContent = "Click again to erase all saved high scores.";
      els.settingsStatus.hidden = false;
      return;
    }

    try {
      window.localStorage.removeItem(STORAGE_KEYS.bestScores);
    } catch {
      // Ignore
    }
    state.resetConfirmPending = false;
    els.resetScoresBtn.textContent = "Reset Scores";
    els.settingsStatus.textContent = "Saved high scores cleared!";
    els.settingsStatus.hidden = false;
    updateDifficultyCards();
  }

  /* ------------------------------------------------------------------------
     Generation Filter & Home Cards
     ------------------------------------------------------------------------ */

  function getFilteredPool(difficultyKey, genKey = state.selectedGen) {
    const fullPool = POKEMON_CHALLENGES[difficultyKey] || [];
    if (genKey === "all") return fullPool;
    const genNum = Number(genKey);
    return fullPool.filter((pokemon) => pokemon.gen === genNum);
  }

  function getGenLabel(genKey) {
    const match = GENERATIONS.find((g) => g.key === genKey);
    return match ? match.label : "All Gens";
  }

  function renderGenerationChips() {
    els.genFilterChips.innerHTML = "";

    GENERATIONS.forEach((gen) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gen-chip";
      if (gen.key === state.selectedGen) {
        btn.classList.add("is-selected");
      }
      btn.textContent = gen.label;
      btn.setAttribute("aria-pressed", String(gen.key === state.selectedGen));
      btn.addEventListener("click", () => {
        state.selectedGen = gen.key;
        renderGenerationChips();
        updateDifficultyCards();
      });
      els.genFilterChips.appendChild(btn);
    });
  }

  function updateDifficultyCards() {
    const scores = loadBestScores();
    let totalMatching = 0;

    ["easy", "medium", "hard"].forEach((mode) => {
      const config = DIFFICULTY_CONFIG[mode];
      const pool = getFilteredPool(mode, state.selectedGen);
      totalMatching += pool.length;

      const roundSize = Math.min(QUESTIONS_PER_ROUND, pool.length);
      const maxScore = roundSize * config.pointsPerQuestion;

      els.countBadges[mode].textContent = `${roundSize} Pokémon`;
      els.maxBadges[mode].textContent = `Max ${maxScore} pts`;

      const bestRecord = scores[`${mode}_${state.selectedGen}`];
      const bestEl = els.bestBadges[mode];
      if (bestRecord && typeof bestRecord.score === "number") {
        bestEl.textContent = `Best: ${bestRecord.score}/${bestRecord.maxScore}`;
        bestEl.hidden = false;
      } else {
        bestEl.hidden = true;
      }

      const startBtn = document.querySelector(`.start-btn[data-difficulty="${mode}"]`);
      if (startBtn) {
        startBtn.disabled = roundSize === 0;
      }
    });

    if (state.selectedGen === "all") {
      els.filterSummary.textContent = `Showing all ${totalMatching} Pokémon (10 random per round)`;
    } else {
      els.filterSummary.textContent = `${getGenLabel(state.selectedGen)}: ${totalMatching} Pokémon available across all modes`;
    }
  }

  /* ------------------------------------------------------------------------
     Autocomplete Matching & Validation
     ------------------------------------------------------------------------ */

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
      updateDifficultyCards();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ------------------------------------------------------------------------
     Gameplay Flow & Hints
     ------------------------------------------------------------------------ */

  function updateHintButton() {
    els.hintsLeft.textContent = String(state.hintsRemaining);
    els.hintBtn.disabled =
      state.answered || state.hintsRemaining <= 0 || state.hintUsedOnCurrent;
  }

  function handleUseHint() {
    if (state.answered || state.hintsRemaining <= 0 || state.hintUsedOnCurrent) {
      return;
    }

    const currentPokemon = state.questions[state.currentIndex];
    const firstLetter = currentPokemon.name.charAt(0).toUpperCase();

    state.hintsRemaining -= 1;
    state.hintUsedOnCurrent = true;

    els.hintBanner.textContent = `💡 Hint: Starts with "${firstLetter}"`;
    els.hintBanner.hidden = false;
    updateHintButton();

    if (!els.pokemonInput.value.trim()) {
      els.pokemonInput.value = firstLetter;
      renderSuggestions(firstLetter);
    }
    els.pokemonInput.focus();
  }

  function startGame(difficultyKey) {
    const config = DIFFICULTY_CONFIG[difficultyKey];
    const filteredPool = getFilteredPool(difficultyKey, state.selectedGen);
    if (!config || filteredPool.length === 0) return;

    const selectedQuestions = shuffleArray(filteredPool).slice(0, QUESTIONS_PER_ROUND);

    state.difficulty = difficultyKey;
    state.questions = selectedQuestions;
    state.currentIndex = 0;
    state.score = 0;
    state.maxPossibleScore = selectedQuestions.length * config.pointsPerQuestion;
    state.correctCount = 0;
    state.incorrectCount = 0;
    state.hintsRemaining = HINTS_PER_GAME;
    state.hintUsedOnCurrent = false;
    state.answered = false;
    state.history = [];
    state.selectedPokemonName = null;

    els.hudDifficulty.textContent = config.label;
    els.hudDifficulty.className = `mode-badge mode-badge--${difficultyKey}`;
    els.hudGenBadge.textContent = getGenLabel(state.selectedGen);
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
    state.hintUsedOnCurrent = false;
    state.selectedPokemonName = null;

    els.hudQuestion.textContent = `${questionNumber} / ${totalQuestions}`;
    els.hudScore.textContent = String(state.score);
    els.progressTrack.setAttribute("aria-valuenow", String(questionNumber));
    els.progressTrack.setAttribute("aria-valuemax", String(totalQuestions));
    els.progressFill.style.width = `${(questionNumber / totalQuestions) * 100}%`;

    els.pokemonInput.value = "";
    els.pokemonInput.disabled = false;
    els.submitBtn.disabled = false;
    els.skipBtn.disabled = false;
    updateHintButton();
    clearInputHint();
    closeSuggestions();

    els.feedbackBox.hidden = true;
    els.hintBanner.hidden = true;
    els.revealControls.hidden = true;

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

    const nextPokemon = state.questions[state.currentIndex + 1];
    if (nextPokemon) {
      const preloader = new Image();
      preloader.src = getPokemonArtworkUrl(nextPokemon.id);
    }

    setTimeout(() => {
      if (!state.answered) {
        els.pokemonInput.focus();
      }
    }, 60);
  }

  function revealPokemonArtwork(pokemon, isSuccess) {
    const img = els.pokemonImage;
    img.classList.remove("is-silhouette");
    img.classList.add("is-revealed");
    img.alt = pokemon.name;

    const typesText = Array.isArray(pokemon.types) ? pokemon.types.join(" / ") : "";
    els.revealTag.textContent = `${pokemon.name} • Gen ${pokemon.gen}${typesText ? ` • ${typesText}` : ""}`;
    els.revealControls.hidden = false;

    playPokemonRevealSound(pokemon, isSuccess);
  }

  function lockQuestionAndShowFeedback(status, title, detail) {
    state.answered = true;
    els.pokemonInput.disabled = true;
    els.submitBtn.disabled = true;
    els.skipBtn.disabled = true;
    updateHintButton();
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

    revealPokemonArtwork(currentPokemon, isCorrect);

    if (isCorrect) {
      state.score += config.pointsPerQuestion;
      state.correctCount += 1;
      state.history.push({
        id: currentPokemon.id,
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
        id: currentPokemon.id,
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
      id: currentPokemon.id,
      name: currentPokemon.name,
      status: "skipped",
      points: 0
    });

    revealPokemonArtwork(currentPokemon, false);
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

    saveBestScore(state.difficulty, state.selectedGen, state.score, state.maxPossibleScore);

    els.resultsModeBadge.textContent = config.label;
    els.resultsModeBadge.className = `mode-badge mode-badge--${state.difficulty}`;
    els.resultsGenBadge.textContent = getGenLabel(state.selectedGen);
    els.resultsRank.textContent = getPerformanceMessage(accuracy);
    els.resultsScore.textContent = String(state.score);
    els.resultsMaxScore.textContent = `/ ${state.maxPossibleScore}`;
    els.resultsCorrect.textContent = String(state.correctCount);
    els.resultsIncorrect.textContent = String(state.incorrectCount);
    els.resultsAccuracy.textContent = `${accuracy}%`;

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
        <span class="recap-item__left">
          <img class="recap-thumb" src="${getPokemonArtworkUrl(item.id)}" alt="" loading="lazy" />
          <span>${index + 1}. ${escapeHtml(item.name)}</span>
        </span>
        <span class="recap-status">${statusLabel}</span>
      `;
      els.resultsRecapList.appendChild(li);
    });

    showScreen("results");
  }

  /* ------------------------------------------------------------------------
     Event Listeners
     ------------------------------------------------------------------------ */

  els.themeToggleBtn.addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  els.modalThemeBtn.addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  els.soundToggleBtn.addEventListener("click", () => {
    applySoundSetting(!state.soundEnabled);
  });

  els.modalSoundBtn.addEventListener("click", () => {
    applySoundSetting(!state.soundEnabled);
  });

  els.soundModeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      applySoundMode(btn.getAttribute("data-sound-mode"));
    });
  });

  els.settingsBtn.addEventListener("click", openSettingsModal);
  els.closeSettingsBtn.addEventListener("click", closeSettingsModal);
  els.doneSettingsBtn.addEventListener("click", closeSettingsModal);
  els.resetScoresBtn.addEventListener("click", handleResetScores);

  els.settingsModal.addEventListener("click", (event) => {
    if (event.target === els.settingsModal) {
      closeSettingsModal();
    }
  });

  els.replaySoundBtn.addEventListener("click", () => {
    const currentPokemon = state.questions[state.currentIndex];
    if (currentPokemon) {
      playPokemonRevealSound(currentPokemon, true, true);
    }
  });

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
  els.hintBtn.addEventListener("click", handleUseHint);
  els.skipBtn.addEventListener("click", handleSkip);
  els.nextBtn.addEventListener("click", handleNext);

  els.pokemonInput.addEventListener("input", (event) => {
    state.selectedPokemonName = null;
    clearInputHint();
    renderSuggestions(event.target.value);
  });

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

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !els.settingsModal.hidden) {
      closeSettingsModal();
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (!els.autocompleteContainer.contains(event.target)) {
      closeSuggestions();
    }
  });

  /* ------------------------------------------------------------------------
     Initialize App
     ------------------------------------------------------------------------ */
  els.appVersionBadge.textContent = APP_VERSION;
  initTheme();
  initSound();
  renderGenerationChips();
  updateDifficultyCards();
  showScreen("menu");
})();