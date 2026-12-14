/* ==========================================================================
   Pokémon Shadow Challenge — v1.5.0
   Game Logic, Elite 4 Body-Part Mode, Poké Coins, Egg Shop & Collection
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    bestScores: "pokemon_shadow_challenge_best_scores_v2",
    theme: "pokemon_shadow_challenge_theme_v1",
    accounts: "pokemon_shadow_challenge_accounts_v1",
    activeUser: "pokemon_shadow_challenge_active_user_v1"
  };

  const MAX_SUGGESTIONS = 8;

  // Four quadrant-biased focal points so a 1/4th zoom always shows a real body part
  const CROP_ORIGINS = [
    "24% 24%",
    "76% 24%",
    "24% 76%",
    "76% 76%"
  ];

  const els = {
    appShell: document.querySelector(".app-shell"),
    brandHomeBtn: document.getElementById("brand-home-btn"),
    headerPcValue: document.getElementById("header-pc-value"),
    eggShopBtn: document.getElementById("egg-shop-btn"),
    profileBtn: document.getElementById("profile-btn"),
    profileBtnLabel: document.getElementById("profile-btn-label"),
    settingsBtn: document.getElementById("settings-btn"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeIcon: document.getElementById("theme-icon"),
    themeLabel: document.getElementById("theme-label"),

    menuScreen: document.getElementById("menu-screen"),
    gameScreen: document.getElementById("game-screen"),
    resultsScreen: document.getElementById("results-screen"),

    genFilterChips: document.getElementById("gen-filter-chips"),
    filterSummary: document.getElementById("filter-summary"),

    startButtons: document.querySelectorAll(".start-btn"),
    countBadges: {
      easy: document.getElementById("count-easy"),
      medium: document.getElementById("count-medium"),
      hard: document.getElementById("count-hard"),
      elite4: document.getElementById("count-elite4")
    },
    maxBadges: {
      easy: document.getElementById("max-easy"),
      medium: document.getElementById("max-medium"),
      hard: document.getElementById("max-hard"),
      elite4: document.getElementById("max-elite4")
    },
    bestBadges: {
      easy: document.getElementById("best-easy"),
      medium: document.getElementById("best-medium"),
      hard: document.getElementById("best-hard"),
      elite4: document.getElementById("best-elite4")
    },

    hudDifficulty: document.getElementById("hud-difficulty"),
    hudGenBadge: document.getElementById("hud-gen-badge"),
    hudQuestion: document.getElementById("hud-question"),
    hudScore: document.getElementById("hud-score"),
    quitToMenuBtn: document.getElementById("quit-to-menu-btn"),
    progressTrack: document.querySelector(".progress-track"),
    progressFill: document.getElementById("progress-fill"),

    pokemonViewport: document.getElementById("pokemon-viewport"),
    pokemonImage: document.getElementById("pokemon-image"),
    imageLoader: document.getElementById("image-loader"),
    hintBanner: document.getElementById("hint-banner"),
    revealControls: document.getElementById("reveal-controls"),
    revealTag: document.getElementById("reveal-tag"),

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
    resultsPcBanner: document.getElementById("results-pc-banner"),
    resultsAccountNote: document.getElementById("results-account-note"),
    resultsCorrect: document.getElementById("results-correct"),
    resultsIncorrect: document.getElementById("results-incorrect"),
    resultsAccuracy: document.getElementById("results-accuracy"),
    resultsRecapList: document.getElementById("results-recap-list"),
    playAgainBtn: document.getElementById("play-again-btn"),
    backMenuBtn: document.getElementById("back-menu-btn"),

    // Settings Modal
    settingsModal: document.getElementById("settings-modal"),
    appVersionBadge: document.getElementById("app-version-badge"),
    settingsCloseBtn: document.getElementById("settings-close-btn"),
    settingsDoneBtn: document.getElementById("settings-done-btn"),
    settingsThemeLight: document.getElementById("settings-theme-light"),
    settingsThemeDark: document.getElementById("settings-theme-dark"),
    resetScoresBtn: document.getElementById("reset-scores-btn"),
    resetProfilePointsBtn: document.getElementById("reset-profile-points-btn"),
    settingsStatus: document.getElementById("settings-status"),

    // Profile Modal
    profileModal: document.getElementById("profile-modal"),
    profileCloseBtn: document.getElementById("profile-close-btn"),
    profileDoneBtn: document.getElementById("profile-done-btn"),
    profileAuthView: document.getElementById("profile-auth-view"),
    profileAccountView: document.getElementById("profile-account-view"),
    authTabLogin: document.getElementById("auth-tab-login"),
    authTabRegister: document.getElementById("auth-tab-register"),
    profileAuthForm: document.getElementById("profile-auth-form"),
    authUserId: document.getElementById("auth-userid"),
    authPassword: document.getElementById("auth-password"),
    authMessage: document.getElementById("auth-message"),
    authSubmitBtn: document.getElementById("auth-submit-btn"),
    profileUserIdDisplay: document.getElementById("profile-userid-display"),
    profileTierLabel: document.getElementById("profile-tier-label"),
    profileTotalPoints: document.getElementById("profile-total-points"),
    profilePcBalance: document.getElementById("profile-pc-balance"),
    tierProgressText: document.getElementById("tier-progress-text"),
    tierProgressPct: document.getElementById("tier-progress-pct"),
    tierProgressFill: document.getElementById("tier-progress-fill"),
    tierBadgesGrid: document.getElementById("tier-badges-grid"),
    collectionCountLabel: document.getElementById("collection-count-label"),
    collectionGrid: document.getElementById("collection-grid"),
    profileLogoutBtn: document.getElementById("profile-logout-btn"),

    // Egg Shop Modal
    eggShopModal: document.getElementById("egg-shop-modal"),
    shopPcBalance: document.getElementById("shop-pc-balance"),
    eggShopNotice: document.getElementById("egg-shop-notice"),
    eggShopGrid: document.getElementById("egg-shop-grid"),
    eggShopCloseBtn: document.getElementById("egg-shop-close-btn"),
    eggShopDoneBtn: document.getElementById("egg-shop-done-btn"),
    shopOpenCollectionBtn: document.getElementById("shop-open-collection-btn"),

    // Egg Crack Modal
    eggCrackModal: document.getElementById("egg-crack-modal"),
    eggCrackRarityBadge: document.getElementById("egg-crack-rarity-badge"),
    eggCrackTitle: document.getElementById("egg-crack-title"),
    eggVisualBtn: document.getElementById("egg-visual-btn"),
    eggHatchResult: document.getElementById("egg-hatch-result"),
    hatchNewBadge: document.getElementById("hatch-new-badge"),
    hatchPokemonImg: document.getElementById("hatch-pokemon-img"),
    hatchPokemonName: document.getElementById("hatch-pokemon-name"),
    hatchPokemonSub: document.getElementById("hatch-pokemon-sub"),
    crackEggBtn: document.getElementById("crack-egg-btn"),
    hatchCollectBtn: document.getElementById("hatch-collect-btn")
  };

  const state = {
    selectedGen: "all",
    theme: "light",
    authMode: "login",
    currentUser: null,

    difficulty: null,
    questions: [],
    currentIndex: 0,
    score: 0,
    maxPossibleScore: 50,
    correctCount: 0,
    incorrectCount: 0,
    hintsRemaining: HINTS_PER_GAME,
    hintUsedOnCurrent: false,
    answered: false,
    history: [],

    suggestions: [],
    activeSuggestionIndex: -1,
    selectedPokemonName: null,

    pendingEggRarity: null,
    eggCracking: false
  };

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

  function safeRemoveStorage(key) {
    try {
      window.localStorage.removeItem(key);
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

  /* ========================================================================
     Theme & Settings
     ======================================================================== */

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    safeWriteStorage(STORAGE_KEYS.theme, state.theme);

    const isDark = state.theme === "dark";
    els.themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    els.themeToggleBtn.title = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";
    els.themeIcon.textContent = isDark ? "☀️" : "🌙";
    els.themeLabel.textContent = isDark ? "Light" : "Dark";

    if (els.settingsThemeLight && els.settingsThemeDark) {
      els.settingsThemeLight.classList.toggle("is-active", !isDark);
      els.settingsThemeDark.classList.toggle("is-active", isDark);
    }
  }

  function initTheme() {
    applyTheme(safeReadStorage(STORAGE_KEYS.theme, "light"));
  }

  function syncBodyScrollLock() {
    const anyOpen =
      !els.settingsModal.hidden ||
      !els.profileModal.hidden ||
      !els.eggShopModal.hidden ||
      !els.eggCrackModal.hidden;

    document.documentElement.classList.toggle("modal-open", anyOpen);
    document.body.classList.toggle("modal-open", anyOpen);

    if (els.appShell && "inert" in els.appShell) {
      els.appShell.inert = anyOpen;
    }
  }

  function openSettingsModal() {
    els.appVersionBadge.textContent = typeof APP_VERSION === "string" ? APP_VERSION : "v1.5.0";
    els.settingsStatus.hidden = true;
    els.settingsStatus.textContent = "";
    if (els.resetProfilePointsBtn) {
      els.resetProfilePointsBtn.disabled = !getActiveAccount();
    }
    els.settingsModal.hidden = false;
    syncBodyScrollLock();
  }

  function closeSettingsModal() {
    els.settingsModal.hidden = true;
    syncBodyScrollLock();
  }

  function handleResetBestScores() {
    safeRemoveStorage(STORAGE_KEYS.bestScores);
    safeRemoveStorage("pokemon_shadow_challenge_best_scores_v1");

    Object.values(els.bestBadges).forEach((badgeEl) => {
      if (badgeEl) {
        badgeEl.textContent = "";
        badgeEl.hidden = true;
      }
    });

    updateDifficultyCards();
    els.settingsStatus.textContent = "All saved best scores have been cleared.";
    els.settingsStatus.hidden = false;
  }

  function handleResetProfilePoints() {
    if (!state.currentUser) {
      els.settingsStatus.textContent = "Sign in to a profile first to reset your profile.";
      els.settingsStatus.hidden = false;
      return;
    }

    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account) return;

    const ownedCount = Object.keys(account.collection || {}).length;

    const firstConfirm = window.confirm(
      `Reset all accumulated tier points AND your hatched Pokémon collection for "${account.userId}"?`
    );
    if (!firstConfirm) return;

    const secondConfirm = window.confirm(
      `Final confirmation: This will permanently reset your points to 0 and delete all ${ownedCount} unique Pokémon from your collection. Continue?`
    );
    if (!secondConfirm) return;

    account.totalPoints = 0;
    account.collection = {};
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();
    renderProfileAccountView();

    els.settingsStatus.textContent = `Tier points reset to 0 and Pokémon collection cleared for ${account.userId}.`;
    els.settingsStatus.hidden = false;
  }

  /* ========================================================================
     Local Accounts, Poké Coins, Tier Badges & Collection Inventory
     ======================================================================== */

  function hashPassword(password) {
    let hash = 2166136261;
    const input = `pokeShadow:${password}`;
    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16);
  }

  function normalizeAccount(account) {
    if (!account) return null;
    account.totalPoints = Number(account.totalPoints) || 0;
    account.pokeCoins = Number(account.pokeCoins) || 0;
    if (!account.collection || typeof account.collection !== "object") {
      account.collection = {};
    }
    return account;
  }

  function loadAccounts() {
    try {
      const raw = safeReadStorage(STORAGE_KEYS.accounts, "");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveAccounts(accounts) {
    safeWriteStorage(STORAGE_KEYS.accounts, JSON.stringify(accounts));
  }

  function getActiveAccount() {
    if (!state.currentUser) return null;
    const accounts = loadAccounts();
    return normalizeAccount(accounts[state.currentUser]);
  }

  function updateHeaderAccountUI() {
    const account = getActiveAccount();
    if (account) {
      els.profileBtnLabel.textContent = account.userId;
      els.profileBtn.title = `Signed in as ${account.userId} (${account.totalPoints} pts, ${account.pokeCoins} PC)`;
      els.headerPcValue.textContent = String(account.pokeCoins);
    } else {
      els.profileBtnLabel.textContent = "Profile";
      els.profileBtn.title = "Profile, Tier Badges & Collection";
      els.headerPcValue.textContent = "0";
    }
  }

  function initProfile() {
    const savedUserKey = safeReadStorage(STORAGE_KEYS.activeUser, "");
    if (savedUserKey) {
      const accounts = loadAccounts();
      if (accounts[savedUserKey]) {
        state.currentUser = savedUserKey;
      } else {
        safeRemoveStorage(STORAGE_KEYS.activeUser);
      }
    }
    updateHeaderAccountUI();
  }

  function getUnlockedTiers(totalPoints) {
    return TIER_BADGES.filter((tier) => totalPoints >= tier.minPoints);
  }

  function getHighestTier(totalPoints) {
    const unlocked = getUnlockedTiers(totalPoints);
    return unlocked.length > 0 ? unlocked[unlocked.length - 1] : null;
  }

  function getNextTier(totalPoints) {
    return TIER_BADGES.find((tier) => totalPoints < tier.minPoints) || null;
  }

  function setAuthMode(mode) {
    state.authMode = mode === "register" ? "register" : "login";
    const isRegister = state.authMode === "register";

    els.authTabLogin.classList.toggle("is-active", !isRegister);
    els.authTabLogin.setAttribute("aria-selected", String(!isRegister));
    els.authTabRegister.classList.toggle("is-active", isRegister);
    els.authTabRegister.setAttribute("aria-selected", String(isRegister));

    els.authSubmitBtn.textContent = isRegister ? "Create Account" : "Sign In";
    els.authPassword.setAttribute(
      "autocomplete",
      isRegister ? "new-password" : "current-password"
    );
    clearAuthMessage();
  }

  function showAuthMessage(msg, isError = true) {
    els.authMessage.textContent = msg;
    els.authMessage.className = `auth-message ${isError ? "auth-message--error" : "auth-message--success"}`;
    els.authMessage.hidden = false;
  }

  function clearAuthMessage() {
    els.authMessage.textContent = "";
    els.authMessage.hidden = true;
  }

  function renderProfileAccountView() {
    const account = getActiveAccount();
    if (!account) {
      els.profileAuthView.hidden = false;
      els.profileAccountView.hidden = true;
      return;
    }

    els.profileAuthView.hidden = true;
    els.profileAccountView.hidden = false;

    const totalPoints = account.totalPoints;
    const highestTier = getHighestTier(totalPoints);
    const nextTier = getNextTier(totalPoints);

    els.profileUserIdDisplay.textContent = account.userId;
    els.profileTierLabel.textContent = highestTier
      ? `${highestTier.icon} ${highestTier.name} Tier`
      : "Unranked Trainer";
    els.profileTotalPoints.textContent = String(totalPoints);
    els.profilePcBalance.textContent = String(account.pokeCoins);

    if (nextTier) {
      const pct = Math.min(100, Math.floor((totalPoints / nextTier.minPoints) * 100));
      els.tierProgressText.textContent = `Next tier: ${nextTier.name} (${totalPoints} / ${nextTier.minPoints} pts)`;
      els.tierProgressPct.textContent = `${pct}%`;
      els.tierProgressFill.style.width = `${pct}%`;
    } else {
      els.tierProgressText.textContent = "Master Tier Achieved! Maximum rank unlocked.";
      els.tierProgressPct.textContent = "100%";
      els.tierProgressFill.style.width = "100%";
    }

    // Tier Badges
    els.tierBadgesGrid.innerHTML = "";
    TIER_BADGES.forEach((tier) => {
      const unlocked = totalPoints >= tier.minPoints;
      const card = document.createElement("div");
      card.className = `tier-badge tier-badge--${tier.key} ${unlocked ? "is-unlocked" : "is-locked"}`;

      card.innerHTML = `
        <span class="tier-badge__icon" aria-hidden="true">${tier.icon}</span>
        <span class="tier-badge__name">${escapeHtml(tier.name)}</span>
        <span class="tier-badge__req">${unlocked ? "Unlocked" : `${tier.minPoints} pts`}</span>
      `;
      els.tierBadgesGrid.appendChild(card);
    });

    // Collection Inventory
    const entries = Object.values(account.collection);
    const normalizeRarity = (r) => (r === "rare" ? "epic" : r || "common");
    const rarityRank = { legendary: 0, epic: 1, common: 2 };
    entries.sort((a, b) => {
      const ra = normalizeRarity(a.rarity);
      const rb = normalizeRarity(b.rarity);
      const diff = (rarityRank[ra] ?? 3) - (rarityRank[rb] ?? 3);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });

    const totalHatched = entries.reduce((sum, item) => sum + (item.count || 1), 0);
    els.collectionCountLabel.textContent = `${entries.length} unique (${totalHatched} hatched)`;
    els.collectionGrid.innerHTML = "";

    if (entries.length === 0) {
      const empty = document.createElement("p");
      empty.className = "collection-empty";
      empty.textContent = "No Pokémon hatched yet. Complete modes to earn PC and buy eggs in the Egg Shop!";
      els.collectionGrid.appendChild(empty);
      return;
    }

    entries.forEach((item) => {
      const displayRarity = normalizeRarity(item.rarity);
      const tile = document.createElement("div");
      tile.className = `collection-tile collection-tile--${displayRarity}`;
      tile.innerHTML = `
        <span class="collection-tile__count">x${item.count || 1}</span>
        <img class="collection-tile__img" src="${getPokemonArtworkUrl(item.id)}" alt="${escapeHtml(item.name)}" loading="lazy" />
        <span class="collection-tile__name">${escapeHtml(item.name)}</span>
        <span class="collection-tile__rarity">${escapeHtml(displayRarity)}</span>
      `;
      els.collectionGrid.appendChild(tile);
    });
  }

  function openProfileModal() {
    clearAuthMessage();
    if (getActiveAccount()) {
      renderProfileAccountView();
    } else {
      setAuthMode(state.authMode);
      els.profileAuthView.hidden = false;
      els.profileAccountView.hidden = true;
    }
    els.profileModal.hidden = false;
    syncBodyScrollLock();
  }

  function closeProfileModal() {
    els.profileModal.hidden = true;
    syncBodyScrollLock();
  }

  function handleAuthSubmit(event) {
    event.preventDefault();
    clearAuthMessage();

    const rawId = els.authUserId.value.trim();
    const password = els.authPassword.value;

    if (rawId.length < 3) {
      showAuthMessage("User ID must be at least 3 characters.");
      els.authUserId.focus();
      return;
    }

    if (password.length < 4) {
      showAuthMessage("Password must be at least 4 characters.");
      els.authPassword.focus();
      return;
    }

    const userKey = rawId.toLowerCase();
    const accounts = loadAccounts();
    const passHash = hashPassword(password);

    if (state.authMode === "register") {
      if (accounts[userKey]) {
        showAuthMessage("That User ID is already taken on this browser. Try signing in.");
        return;
      }

      accounts[userKey] = {
        userId: rawId,
        passwordHash: passHash,
        totalPoints: 0,
        pokeCoins: 0,
        collection: {},
        createdAt: new Date().toISOString()
      };
      saveAccounts(accounts);
      state.currentUser = userKey;
      safeWriteStorage(STORAGE_KEYS.activeUser, userKey);
    } else {
      const existing = normalizeAccount(accounts[userKey]);
      if (!existing || existing.passwordHash !== passHash) {
        showAuthMessage("Invalid User ID or password.");
        return;
      }

      accounts[userKey] = existing;
      saveAccounts(accounts);
      state.currentUser = userKey;
      safeWriteStorage(STORAGE_KEYS.activeUser, userKey);
    }

    els.authUserId.value = "";
    els.authPassword.value = "";
    updateHeaderAccountUI();
    renderProfileAccountView();
  }

  function handleLogout() {
    state.currentUser = null;
    safeRemoveStorage(STORAGE_KEYS.activeUser);
    updateHeaderAccountUI();
    setAuthMode("login");
    renderProfileAccountView();
  }

  function rewardActiveAccount(earnedPoints, earnedPC) {
    if (!state.currentUser) return null;
    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account) return null;

    const prevPoints = account.totalPoints;
    const prevTiers = getUnlockedTiers(prevPoints).map((t) => t.key);

    account.totalPoints = Math.max(0, prevPoints + earnedPoints);
    account.pokeCoins += earnedPC;
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();

    const newlyUnlocked = getUnlockedTiers(account.totalPoints).filter(
      (t) => !prevTiers.includes(t.key)
    );

    return {
      userId: account.userId,
      earnedPoints,
      totalPoints: account.totalPoints,
      earnedPC,
      pokeCoins: account.pokeCoins,
      newlyUnlocked
    };
  }

  /* ========================================================================
     Egg Shop & Egg Cracking Flow
     ======================================================================== */

  function renderEggShop() {
    const account = getActiveAccount();
    const balance = account ? account.pokeCoins : 0;
    els.shopPcBalance.textContent = `🪙 ${balance} PC`;

    if (!account) {
      els.eggShopNotice.textContent =
        "Sign in or create an account in Profile to earn Poké Coins and buy eggs.";
      els.eggShopNotice.hidden = false;
    } else {
      els.eggShopNotice.hidden = true;
    }

    els.eggShopGrid.innerHTML = "";

    ["common", "mystery", "epic", "legendary"].forEach((rarityKey) => {
      const egg = EGG_SHOP_CONFIG[rarityKey];
      const canAfford = Boolean(account && balance >= egg.cost);

      const card = document.createElement("div");
      card.className = `egg-card egg-card--${egg.key}`;
      card.innerHTML = `
        <div class="egg-card__art egg-card__art--${egg.key}" aria-hidden="true">
          <span class="egg-card__emoji">${egg.icon}</span>
        </div>
        <span class="rarity-pill rarity-pill--${egg.key}">${escapeHtml(egg.rarityLabel)}</span>
        <h3 class="egg-card__title">${escapeHtml(egg.name)}</h3>
        <p class="egg-card__desc">${escapeHtml(egg.description)}</p>
        <div class="egg-card__price">🪙 ${egg.cost} PC</div>
        <button
          type="button"
          class="btn btn--sm btn--block btn--egg-${egg.key}"
          data-buy-egg="${egg.key}"
          ${canAfford ? "" : "disabled"}
        >
          ${!account ? "Sign In to Buy" : canAfford ? `Buy (${egg.cost} PC)` : `Need ${egg.cost} PC`}
        </button>
      `;

      const buyBtn = card.querySelector(`[data-buy-egg="${egg.key}"]`);
      buyBtn.addEventListener("click", () => handleBuyEgg(egg.key));
      els.eggShopGrid.appendChild(card);
    });
  }

  function openEggShopModal() {
    renderEggShop();
    els.eggShopModal.hidden = false;
    syncBodyScrollLock();
  }

  function closeEggShopModal() {
    els.eggShopModal.hidden = true;
    syncBodyScrollLock();
  }

  function handleBuyEgg(rarityKey) {
    const egg = EGG_SHOP_CONFIG[rarityKey];
    if (!egg || !state.currentUser) return;

    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account || account.pokeCoins < egg.cost) return;

    account.pokeCoins -= egg.cost;
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();

    closeEggShopModal();
    openEggCrackModal(rarityKey);
  }

  function openEggCrackModal(rarityKey) {
    const egg = EGG_SHOP_CONFIG[rarityKey];
    state.pendingEggRarity = rarityKey;
    state.eggCracking = false;

    els.eggCrackRarityBadge.className = `rarity-pill rarity-pill--${egg.key}`;
    els.eggCrackRarityBadge.textContent = egg.name;
    els.eggCrackTitle.textContent = "Tap to Crack Your Egg!";

    els.eggVisualBtn.className = `egg-visual egg-visual--${egg.key}`;
    els.eggVisualBtn.hidden = false;
    els.eggVisualBtn.disabled = false;

    els.eggHatchResult.hidden = true;
    els.crackEggBtn.hidden = false;
    els.crackEggBtn.disabled = false;
    els.hatchCollectBtn.hidden = true;

    els.eggCrackModal.hidden = false;
    syncBodyScrollLock();
  }

  function handleCrackEgg() {
    if (!state.pendingEggRarity || state.eggCracking) return;
    state.eggCracking = true;

    const egg = EGG_SHOP_CONFIG[state.pendingEggRarity];
    els.eggVisualBtn.classList.add("is-cracking");
    els.eggVisualBtn.disabled = true;
    els.crackEggBtn.disabled = true;
    els.eggCrackTitle.textContent = "Cracking...";

    setTimeout(() => {
      let resolvedRarityKey = egg.key;
      if (egg.isMystery && Array.isArray(egg.odds)) {
        const totalWeight = egg.odds.reduce((sum, o) => sum + o.weight, 0);
        let roll = Math.random() * totalWeight;
        resolvedRarityKey = egg.odds[0].rarity;
        for (const entry of egg.odds) {
          roll -= entry.weight;
          if (roll <= 0) {
            resolvedRarityKey = entry.rarity;
            break;
          }
        }
      }

      const resolvedEgg = EGG_SHOP_CONFIG[resolvedRarityKey] || egg;
      const pool = resolvedEgg.pool;
      const hatched = pool[Math.floor(Math.random() * pool.length)];

      // Save to player's collection inventory
      let isNew = true;
      let totalOwned = 1;
      if (state.currentUser) {
        const accounts = loadAccounts();
        const account = normalizeAccount(accounts[state.currentUser]);
        if (account) {
          const existing = account.collection[hatched.id];
          if (existing) {
            isNew = false;
            existing.count = (existing.count || 1) + 1;
            if (existing.rarity === "rare") existing.rarity = "epic";
            totalOwned = existing.count;
          } else {
            account.collection[hatched.id] = {
              id: hatched.id,
              name: hatched.name,
              rarity: resolvedRarityKey,
              count: 1,
              firstHatchedAt: new Date().toISOString()
            };
          }
          accounts[state.currentUser] = account;
          saveAccounts(accounts);
        }
      }

      if (egg.isMystery) {
        els.eggCrackRarityBadge.className = `rarity-pill rarity-pill--${resolvedRarityKey}`;
        els.eggCrackRarityBadge.textContent = `Mystery → ${resolvedEgg.rarityLabel}!`;
      }

      els.eggVisualBtn.hidden = true;
      els.eggCrackTitle.textContent = `You hatched ${hatched.name}!`;
      els.hatchPokemonImg.src = getPokemonArtworkUrl(hatched.id);
      els.hatchPokemonImg.alt = hatched.name;
      els.hatchPokemonName.textContent = hatched.name;
      els.hatchPokemonSub.textContent = isNew
        ? `Added to your collection (${resolvedEgg.rarityLabel})`
        : `Duplicate added! You now own x${totalOwned} (${resolvedEgg.rarityLabel})`;
      els.hatchNewBadge.hidden = !isNew;

      els.eggHatchResult.hidden = false;
      els.crackEggBtn.hidden = true;
      els.hatchCollectBtn.hidden = false;
      state.pendingEggRarity = null;
      state.eggCracking = false;
    }, 650);
  }

  function closeEggCrackModal() {
    if (state.pendingEggRarity) return;
    els.eggCrackModal.hidden = true;
    syncBodyScrollLock();
  }

  /* ========================================================================
     Generation Filter & Difficulty Cards
     ======================================================================== */

  function getFilteredPool(difficultyKey, genKey = state.selectedGen) {
    let fullPool = [];
    if (difficultyKey === "elite4") {
      // Combine all 90 Pokémon across Easy, Medium & Hard (deduplicated by ID)
      const byId = new Map();
      ["easy", "medium", "hard"].forEach((key) => {
        (POKEMON_CHALLENGES[key] || []).forEach((p) => {
          if (!byId.has(p.id)) byId.set(p.id, p);
        });
      });
      fullPool = Array.from(byId.values());
    } else {
      fullPool = POKEMON_CHALLENGES[difficultyKey] || [];
    }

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
    const totalUnique = getFilteredPool("elite4", state.selectedGen).length;

    ["easy", "medium", "hard", "elite4"].forEach((mode) => {
      const config = DIFFICULTY_CONFIG[mode];
      const pool = getFilteredPool(mode, state.selectedGen);

      const roundSize = Math.min(config.questionsPerRound, pool.length);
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
      els.filterSummary.textContent = `Showing all ${totalUnique} Pokémon (10 / 15 / 20 / 30 per round)`;
    } else {
      els.filterSummary.textContent = `${getGenLabel(state.selectedGen)}: ${totalUnique} Pokémon available across all modes`;
    }
  }

  /* ========================================================================
     Autocomplete & Name Resolution
     ======================================================================== */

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
    return String(str)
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

      li.addEventListener("mousedown", (event) => {
        event.preventDefault();
      });

      li.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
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

  /* ========================================================================
     Gameplay Loop
     ======================================================================== */

  function showScreen(screenName) {
    els.menuScreen.hidden = screenName !== "menu";
    els.gameScreen.hidden = screenName !== "game";
    els.resultsScreen.hidden = screenName !== "results";

    if (screenName === "menu") {
      updateDifficultyCards();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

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

    const selectedQuestions = shuffleArray(filteredPool).slice(0, config.questionsPerRound);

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
    const viewport = els.pokemonViewport;
    img.className = "pokemon-image is-loading";
    img.style.transformOrigin = "center center";
    viewport.classList.remove("is-cropped-frame");

    if (config.useBodyCrop) {
      const origin = CROP_ORIGINS[Math.floor(Math.random() * CROP_ORIGINS.length)];
      img.style.transformOrigin = origin;
      img.classList.add("is-body-crop");
      viewport.classList.add("is-cropped-frame");
      img.alt = "Zoomed Pokémon body part close-up";
    } else if (config.useSilhouette) {
      img.classList.add("is-silhouette");
      img.alt = "Hidden Pokémon silhouette";
    } else {
      img.alt = "Mystery Pokémon artwork";
    }

    els.imageLoader.hidden = false;

    // Commit hidden + 1/4th cropped state immediately before loading the next image
    void img.offsetWidth;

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

  function revealPokemonArtwork(pokemon) {
    const img = els.pokemonImage;
    img.classList.remove("is-silhouette", "is-body-crop");
    img.classList.add("is-revealed");
    els.pokemonViewport.classList.remove("is-cropped-frame");
    img.alt = pokemon.name;

    const typesText = Array.isArray(pokemon.types) ? pokemon.types.join(" / ") : "";
    els.revealTag.textContent = `${pokemon.name} • Gen ${pokemon.gen}${typesText ? ` • ${typesText}` : ""}`;
    els.revealControls.hidden = false;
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

    revealPokemonArtwork(currentPokemon);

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
      const penalty = config.penaltyPerWrong || 0;
      state.score -= penalty;
      state.incorrectCount += 1;
      state.history.push({
        id: currentPokemon.id,
        name: currentPokemon.name,
        status: "incorrect",
        guess: resolvedGuess,
        points: -penalty
      });
      lockQuestionAndShowFeedback(
        "incorrect",
        penalty > 0 ? `Not quite! -${penalty} points` : "Not quite!",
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
    return "Tough round! Try again to sharpen your spotting skills.";
  }

  function showResults() {
    const config = DIFFICULTY_CONFIG[state.difficulty];
    const total = state.questions.length;
    const accuracy = Math.round((state.correctCount / total) * 100);

    saveBestScore(state.difficulty, state.selectedGen, state.score, state.maxPossibleScore);

    const passedForPC =
      total >= config.questionsPerRound && state.correctCount >= config.minCorrectForPC;
    const earnedPC = passedForPC ? config.pcReward : 0;

    const accountUpdate = rewardActiveAccount(state.score, earnedPC);

    if (passedForPC) {
      els.resultsPcBanner.className = "results-pc-banner results-pc-banner--earned";
      els.resultsPcBanner.textContent = accountUpdate
        ? `🪙 Mode Cleared! +${earnedPC} PC added (Balance: ${accountUpdate.pokeCoins} PC)`
        : `🪙 Mode Cleared! Sign in via Profile to claim ${earnedPC} PC rewards.`;
    } else {
      els.resultsPcBanner.className = "results-pc-banner results-pc-banner--missed";
      els.resultsPcBanner.textContent = `Score at least ${config.minCorrectForPC}/${config.questionsPerRound} in ${config.label} to earn 🪙 ${config.pcReward} PC.`;
    }
    els.resultsPcBanner.hidden = false;

    if (accountUpdate) {
      const ptsPhrase =
        accountUpdate.earnedPoints < 0
          ? `${accountUpdate.earnedPoints} pts deducted from ${accountUpdate.userId}`
          : `+${accountUpdate.earnedPoints} pts added to ${accountUpdate.userId}`;
      let note = `${ptsPhrase} (Total: ${accountUpdate.totalPoints} pts)`;
      if (accountUpdate.newlyUnlocked.length > 0) {
        const badgesText = accountUpdate.newlyUnlocked
          .map((t) => `${t.icon} ${t.name}`)
          .join(", ");
        note += ` — Unlocked: ${badgesText}!`;
      }
      els.resultsAccountNote.textContent = note;
      els.resultsAccountNote.hidden = false;
    } else {
      els.resultsAccountNote.textContent =
        "Sign in via Profile to accumulate points, earn PC, and unlock tier badges.";
      els.resultsAccountNote.hidden = false;
    }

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
          : item.points < 0
          ? `${item.points}`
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

  /* ========================================================================
     Event Listeners
     ======================================================================== */

  els.themeToggleBtn.addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  // Settings Modal
  els.settingsBtn.addEventListener("click", openSettingsModal);
  els.settingsCloseBtn.addEventListener("click", closeSettingsModal);
  els.settingsDoneBtn.addEventListener("click", closeSettingsModal);
  els.settingsThemeLight.addEventListener("click", () => applyTheme("light"));
  els.settingsThemeDark.addEventListener("click", () => applyTheme("dark"));
  els.resetScoresBtn.addEventListener("click", handleResetBestScores);
  if (els.resetProfilePointsBtn) {
    els.resetProfilePointsBtn.addEventListener("click", handleResetProfilePoints);
  }
  els.settingsModal.addEventListener("click", (event) => {
    if (event.target === els.settingsModal) closeSettingsModal();
  });

  // Profile Modal
  els.profileBtn.addEventListener("click", openProfileModal);
  els.profileCloseBtn.addEventListener("click", closeProfileModal);
  els.profileDoneBtn.addEventListener("click", closeProfileModal);
  els.authTabLogin.addEventListener("click", () => setAuthMode("login"));
  els.authTabRegister.addEventListener("click", () => setAuthMode("register"));
  els.profileAuthForm.addEventListener("submit", handleAuthSubmit);
  els.profileLogoutBtn.addEventListener("click", handleLogout);
  els.profileModal.addEventListener("click", (event) => {
    if (event.target === els.profileModal) closeProfileModal();
  });

  // Egg Shop & Egg Crack Modals
  els.eggShopBtn.addEventListener("click", openEggShopModal);
  els.eggShopCloseBtn.addEventListener("click", closeEggShopModal);
  els.eggShopDoneBtn.addEventListener("click", closeEggShopModal);
  els.shopOpenCollectionBtn.addEventListener("click", () => {
    closeEggShopModal();
    openProfileModal();
  });
  els.eggShopModal.addEventListener("click", (event) => {
    if (event.target === els.eggShopModal) closeEggShopModal();
  });

  els.eggVisualBtn.addEventListener("click", handleCrackEgg);
  els.crackEggBtn.addEventListener("click", handleCrackEgg);
  els.hatchCollectBtn.addEventListener("click", closeEggCrackModal);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!els.settingsModal.hidden) closeSettingsModal();
      if (!els.profileModal.hidden) closeProfileModal();
      if (!els.eggShopModal.hidden) closeEggShopModal();
      if (!els.eggCrackModal.hidden && !state.pendingEggRarity) closeEggCrackModal();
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

  document.addEventListener("pointerdown", (event) => {
    if (!els.autocompleteContainer.contains(event.target)) {
      closeSuggestions();
    }
  });

  initTheme();
  initProfile();
  renderGenerationChips();
  updateDifficultyCards();
  showScreen("menu");
})();