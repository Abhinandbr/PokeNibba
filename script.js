/* ==========================================================================
   Pokémon Shadow Challenge — v3.9.5
   Game Logic, Supabase Online Accounts, Ranked Modes, Poké Coins & Collection
   ========================================================================== */

(function () {
  "use strict";

  const SUPABASE_URL = "https://tvttkcmumjuabkuxeghf.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KPw16S5ZoRReaivy1_2YuQ_jVWmRfst";

  const supabaseClient =
    typeof window !== "undefined" &&
    window.supabase &&
    typeof window.supabase.createClient === "function"
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
      : null;

  const RANKED_TIMER_SECONDS = 30;
  const RANKED_RULES = {
    hard: { correct: 20, wrong: -10, skip: -5 },
    elite4: { correct: 20, wrong: -10, skip: -5 },
    odd: { correct: 20, wrong: -10, skip: -5 }
  };

  const ONLINE_THRESHOLD_MS = 2000; // 2 seconds
  const PRESENCE_HEARTBEAT_MS = 1000; // 1 second heartbeat while visible
  const LEADERBOARD_REFRESH_MS = 2000; // Auto-refresh leaderboard every 2 seconds
  const SHOP_OPEN_XP_REWARD = 2; // +2 XP for opening an Egg or Pokéball

  const MASTER_RANK_POINTS = 5000;
  const MASTER_MAX_LEADERBOARD_RANK = 10;

  function isMasterRank(pts, leaderboardRank) {
    const rankNum = Number(leaderboardRank);
    return (
      (Number(pts) || 0) >= MASTER_RANK_POINTS &&
      Number.isInteger(rankNum) &&
      rankNum >= 1 &&
      rankNum <= MASTER_MAX_LEADERBOARD_RANK
    );
  }

  function isMyAccountMaster(account) {
    if (!account) return false;
    return isMasterRank(account.rankedPoints, state.myLeaderboardRank);
  }

  function hasPermanentMasterUnlocks(account) {
    if (!account) return false;
    if (isMyAccountMaster(account)) return true;
    if (account.bestScores && account.bestScores._reachedMaster) return true;
    if (Array.isArray(account.ownedBanners) && account.ownedBanners.includes("eclipse")) return true;
    if (Number(account.avatarId) === 493) return true;
    return false;
  }

  function markPermanentMasterIfEligible(account) {
    if (!account || !isMyAccountMaster(account)) return;
    if (!account.bestScores || typeof account.bestScores !== "object") {
      account.bestScores = {};
    }
    if (!account.bestScores._reachedMaster) {
      account.bestScores._reachedMaster = true;
      if (state.currentUser) {
        const accounts = loadAccounts();
        if (accounts[state.currentUser]) {
          accounts[state.currentUser].bestScores = {
            ...(accounts[state.currentUser].bestScores || {}),
            _reachedMaster: true
          };
          saveAccounts(accounts);
        }
      }
    }
  }

  const PROFILE_AVATARS = [
    { id: 25, name: "Pikachu" },
    { id: 4, name: "Charmander" },
    { id: 1, name: "Bulbasaur" },
    { id: 7, name: "Squirtle" },
    { id: 493, name: "Arceus", minRankedPoints: MASTER_RANK_POINTS, requiresMasterTop10: true }
  ];
  const VALID_AVATAR_IDS = new Set(PROFILE_AVATARS.map((a) => a.id));

  function getValidAvatarId(rawId) {
    let num = Number(rawId);
    if (num === 384 || num === 792) num = 493; // Auto-upgrade legacy Rayquaza/Lunala Master avatar to Arceus
    return Number.isInteger(num) && VALID_AVATAR_IDS.has(num) ? num : null;
  }

  function getEffectiveAvatarId(rawId) {
    // Once Arceus (#493) is unlocked via Master rank, it stays permanently usable
    return getValidAvatarId(rawId);
  }

  function getEffectiveBannerKey(rawKey) {
    // Once Astral Eclipse is unlocked via Master rank, it stays permanently usable
    return getValidBannerKey(rawKey);
  }

  function getAvatarMeta(avatarId) {
    const valid = getValidAvatarId(avatarId);
    if (!valid) return null;
    return PROFILE_AVATARS.find((a) => a.id === valid) || null;
  }

  function renderAvatarInnerHtml(avatarId, fallbackEmoji = "🧢", imgClass = "avatar-poke-img") {
    const meta = getAvatarMeta(avatarId);
    if (!meta) return fallbackEmoji;
    return `<img class="${imgClass}" src="${getPokemonArtworkUrl(meta.id)}" alt="${escapeHtml(meta.name)}" />`;
  }

  const BANNER_THEMES = {
    default: {
      key: "default",
      name: "Classic",
      icon: "✨",
      cost: 0,
      description: "Clean default trainer card."
    },
    fire: {
      key: "fire",
      name: "Fire",
      icon: "🔥",
      cost: 1000,
      description: "Blazing flame waves & glowing embers."
    },
    grass: {
      key: "grass",
      name: "Grass",
      icon: "🌿",
      cost: 1000,
      description: "Emerald hills, floating leaves & botanical crest."
    },
    water: {
      key: "water",
      name: "Water",
      icon: "💧",
      cost: 1000,
      description: "Ocean wave layers, bubbles & droplet crest."
    },
    electric: {
      key: "electric",
      name: "Electric",
      icon: "⚡",
      cost: 1000,
      description: "High-voltage lightning arcs & golden sparks."
    },
    fairy: {
      key: "fairy",
      name: "Fairy",
      icon: "🧚",
      cost: 5000,
      description: "Animated pastel sakura-rose dreamscape, glowing moonbeam ribbons & twinkling fairy dust."
    },
    eclipse: {
      key: "eclipse",
      name: "Astral Eclipse",
      icon: "🌑",
      cost: 0,
      minRankedPoints: MASTER_RANK_POINTS,
      description: "Aggressive animated void-violet eclipse, surging corona, spinning prism rays & shockwaves. Unlocks permanently at Master (5000+ pts & Top 10)."
    }
  };
  const SHOP_BANNER_KEYS = ["fire", "grass", "water", "electric", "fairy", "eclipse"];
  const VALID_BANNER_KEYS = new Set(Object.keys(BANNER_THEMES));
  let bannerSvgUid = 0;

  function getValidBannerKey(rawKey) {
    let key = typeof rawKey === "string" ? rawKey.trim().toLowerCase() : "default";
    if (key === "arceus" || key === "rayquaza") key = "eclipse";
    return VALID_BANNER_KEYS.has(key) ? key : "default";
  }

  function normalizeOwnedBanners(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const out = [];
    rawList.forEach((k) => {
      const clean = getValidBannerKey(k);
      if (clean !== "default" && !seen.has(clean)) {
        seen.add(clean);
        out.push(clean);
      }
    });
    return out;
  }

  function getBannerGraphicSvg(bannerKey) {
    const key = getValidBannerKey(bannerKey);
    if (key === "water") {
      return `
        <svg class="banner-gfx" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,88 C75,58 145,108 235,76 C305,52 355,82 400,68 L400,120 L0,120 Z" fill="rgba(255,255,255,0.14)"/>
          <path d="M0,100 C95,78 180,118 280,86 C335,68 375,92 400,84 L400,120 L0,120 Z" fill="rgba(255,255,255,0.18)"/>
          <circle cx="248" cy="30" r="5" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="1.6"/>
          <circle cx="266" cy="54" r="8" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.38)" stroke-width="1.6"/>
          <circle cx="96" cy="24" r="3.5" fill="rgba(255,255,255,0.32)"/>
          <path d="M336,18 C336,18 358,48 358,64 C358,76 348,86 336,86 C324,86 314,76 314,64 C314,48 336,18 336,18 Z" fill="rgba(255,255,255,0.14)"/>
        </svg>
      `;
    }
    if (key === "fire") {
      return `
        <svg class="banner-gfx" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,92 C60,64 115,104 185,72 C255,40 315,92 400,56 L400,120 L0,120 Z" fill="rgba(254,215,170,0.18)"/>
          <path d="M0,104 C90,80 165,112 260,84 C320,66 365,94 400,78 L400,120 L0,120 Z" fill="rgba(254,240,138,0.18)"/>
          <circle cx="242" cy="28" r="3.5" fill="rgba(254,240,138,0.65)"/>
          <circle cx="272" cy="48" r="2.5" fill="rgba(255,255,255,0.55)"/>
          <circle cx="110" cy="22" r="3" fill="rgba(254,240,138,0.5)"/>
          <path d="M338,16 C352,34 362,48 358,66 C355,78 346,86 334,86 C322,86 312,76 314,62 C316,49 326,42 328,32 C332,38 334,42 336,42 C338,34 338,24 338,16 Z" fill="rgba(255,255,255,0.15)"/>
        </svg>
      `;
    }
    if (key === "grass") {
      return `
        <svg class="banner-gfx" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,94 C85,68 175,108 265,78 C325,58 368,78 400,66 L400,120 L0,120 Z" fill="rgba(255,255,255,0.14)"/>
          <path d="M0,104 C110,84 210,114 310,88 C355,76 382,88 400,82 L400,120 L0,120 Z" fill="rgba(187,247,208,0.2)"/>
          <ellipse cx="254" cy="34" rx="8" ry="4" transform="rotate(-28 254 34)" fill="rgba(255,255,255,0.28)"/>
          <ellipse cx="104" cy="24" rx="6" ry="3" transform="rotate(22 104 24)" fill="rgba(255,255,255,0.24)"/>
          <path d="M358,20 C328,24 312,46 314,76 C344,74 362,52 358,20 Z" fill="rgba(255,255,255,0.15)"/>
          <path d="M316,74 L354,24" stroke="rgba(255,255,255,0.25)" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    }
    if (key === "electric") {
      return `
        <svg class="banner-gfx" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="0,98 70,84 110,96 185,72 225,88 305,62 345,78 400,56" fill="none" stroke="rgba(254,240,138,0.34)" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M0,106 C100,90 215,114 320,86 C360,76 385,84 400,78 L400,120 L0,120 Z" fill="rgba(254,240,138,0.14)"/>
          <polygon points="344,14 316,58 334,58 322,94 360,46 340,46" fill="rgba(255,255,255,0.18)"/>
          <circle cx="246" cy="30" r="3" fill="rgba(254,240,138,0.75)"/>
          <circle cx="268" cy="52" r="2" fill="rgba(255,255,255,0.65)"/>
        </svg>
      `;
    }
    if (key === "fairy") {
      const uid = ++bannerSvgUid;
      return `
        <svg class="banner-gfx banner-gfx--fairy" viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="fyGlow_${uid}" cx="78%" cy="50%" r="55%">
              <stop offset="0%" stop-color="rgba(251,207,232,0.62)"/>
              <stop offset="50%" stop-color="rgba(244,114,182,0.32)"/>
              <stop offset="100%" stop-color="rgba(88,28,135,0)"/>
            </radialGradient>
            <linearGradient id="fyRibbonA_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="rgba(244,114,182,0)"/>
              <stop offset="35%" stop-color="rgba(251,207,232,0.55)"/>
              <stop offset="70%" stop-color="rgba(253,224,71,0.45)"/>
              <stop offset="100%" stop-color="rgba(216,180,254,0)"/>
            </linearGradient>
            <linearGradient id="fyRibbonB_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="rgba(216,180,254,0)"/>
              <stop offset="45%" stop-color="rgba(249,168,212,0.46)"/>
              <stop offset="80%" stop-color="rgba(255,255,255,0.48)"/>
              <stop offset="100%" stop-color="rgba(244,114,182,0)"/>
            </linearGradient>
            <linearGradient id="fyCrest_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="50%" stop-color="#fbcfe8"/>
              <stop offset="100%" stop-color="#fde047"/>
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="400" height="120" fill="url(#fyGlow_${uid})"/>
          <path class="fy-ribbon fy-ribbon--a" d="M-40,76 C55,26 145,98 238,44 C310,6 370,66 440,32 L440,120 L-40,120 Z" fill="url(#fyRibbonA_${uid})"/>
          <path class="fy-ribbon fy-ribbon--b" d="M-40,94 C78,48 175,112 272,62 C338,28 386,78 440,56 L440,120 L-40,120 Z" fill="url(#fyRibbonB_${uid})"/>
          <g class="fy-halo" style="transform-origin: 318px 58px;">
            <circle cx="318" cy="58" r="34" fill="none" stroke="rgba(251,207,232,0.68)" stroke-width="1.6" stroke-dasharray="8 6"/>
            <circle cx="318" cy="58" r="22" fill="none" stroke="rgba(254,240,138,0.72)" stroke-width="1.4"/>
          </g>
          <g class="fy-crest" style="transform-origin: 318px 58px;">
            <path d="M318,28 L324,52 L348,58 L324,64 L318,88 L312,64 L288,58 L312,52 Z" fill="url(#fyCrest_${uid})" opacity="0.92"/>
          </g>
          <ellipse class="fy-petal fy-petal--1" cx="242" cy="86" rx="7" ry="3.5" transform="rotate(-24 242 86)" fill="#fbcfe8"/>
          <ellipse class="fy-petal fy-petal--2" cx="274" cy="28" rx="6" ry="3" transform="rotate(28 274 28)" fill="#fde047"/>
          <ellipse class="fy-petal fy-petal--3" cx="368" cy="88" rx="7" ry="3.4" transform="rotate(-18 368 88)" fill="#f9a8d4"/>
          <ellipse class="fy-petal fy-petal--4" cx="176" cy="78" rx="5.5" ry="2.8" transform="rotate(20 176 78)" fill="#f5d0fe"/>
          <circle class="fy-sparkle fy-sparkle--1" cx="88" cy="26" r="2.2" fill="#ffffff"/>
          <circle class="fy-sparkle fy-sparkle--2" cx="152" cy="40" r="2.5" fill="#fde047"/>
          <circle class="fy-sparkle fy-sparkle--3" cx="218" cy="24" r="2" fill="#fbcfe8"/>
          <circle class="fy-sparkle fy-sparkle--4" cx="122" cy="88" r="2.3" fill="#f9a8d4"/>
          <circle class="fy-sparkle fy-sparkle--5" cx="268" cy="92" r="2.1" fill="#ffffff"/>
          <circle class="fy-sparkle fy-sparkle--6" cx="378" cy="30" r="2.4" fill="#fef08a"/>
        </svg>
      `;
    }
    if (key === "eclipse") {
      const uid = ++bannerSvgUid;
      return `
        <svg class="banner-gfx banner-gfx--eclipse" viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="aeNebula_${uid}" cx="78%" cy="50%" r="55%">
              <stop offset="0%" stop-color="rgba(192,132,252,0.52)"/>
              <stop offset="45%" stop-color="rgba(109,40,217,0.26)"/>
              <stop offset="100%" stop-color="rgba(9,5,20,0)"/>
            </radialGradient>
            <radialGradient id="aeCorona_${uid}" cx="50%" cy="50%" r="50%">
              <stop offset="52%" stop-color="rgba(254,240,138,0.95)"/>
              <stop offset="66%" stop-color="rgba(251,146,60,0.72)"/>
              <stop offset="82%" stop-color="rgba(192,132,252,0.42)"/>
              <stop offset="100%" stop-color="rgba(139,92,246,0)"/>
            </radialGradient>
            <linearGradient id="aeOrbit_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="rgba(192,132,252,0.1)"/>
              <stop offset="35%" stop-color="rgba(253,224,71,0.85)"/>
              <stop offset="68%" stop-color="rgba(232,121,249,0.75)"/>
              <stop offset="100%" stop-color="rgba(56,189,248,0.15)"/>
            </linearGradient>
            <linearGradient id="aeRayA_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="rgba(56,189,248,0)"/>
              <stop offset="48%" stop-color="rgba(253,224,71,0.42)"/>
              <stop offset="72%" stop-color="rgba(232,121,249,0.34)"/>
              <stop offset="100%" stop-color="rgba(139,92,246,0)"/>
            </linearGradient>
            <linearGradient id="aeCrystal_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#f5d0fe"/>
              <stop offset="50%" stop-color="#a855f7"/>
              <stop offset="100%" stop-color="#4c1d95"/>
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="400" height="120" fill="url(#aeNebula_${uid})"/>
          <g class="ae-rays" style="transform-origin: 312px 60px;">
            <polygon points="312,60 214,-16 248,-20" fill="url(#aeRayA_${uid})"/>
            <polygon points="312,60 408,-14 374,-20" fill="url(#aeRayA_${uid})"/>
            <polygon points="312,60 206,136 242,140" fill="url(#aeRayA_${uid})"/>
            <polygon points="312,60 414,132 378,140" fill="url(#aeRayA_${uid})"/>
            <polygon points="312,60 184,48 184,72" fill="url(#aeRayA_${uid})" opacity="0.72"/>
            <polygon points="312,60 440,48 440,72" fill="url(#aeRayA_${uid})" opacity="0.72"/>
            <polygon points="312,60 300,-34 324,-34" fill="url(#aeRayA_${uid})" opacity="0.65"/>
            <polygon points="312,60 300,154 324,154" fill="url(#aeRayA_${uid})" opacity="0.65"/>
          </g>
          <circle class="ae-shockwave" cx="312" cy="60" r="28" fill="none" stroke="rgba(253,224,71,0.75)" stroke-width="2.2"/>
          <circle class="ae-shockwave ae-shockwave--2" cx="312" cy="60" r="28" fill="none" stroke="rgba(216,180,254,0.7)" stroke-width="1.8"/>
          <g class="ae-orbit" style="transform-origin: 312px 60px;">
            <ellipse cx="312" cy="60" rx="86" ry="26" transform="rotate(-18 312 60)" fill="none" stroke="url(#aeOrbit_${uid})" stroke-width="2.2" stroke-dasharray="14 6 4 6"/>
            <ellipse cx="312" cy="60" rx="64" ry="18" transform="rotate(-18 312 60)" fill="none" stroke="rgba(254,240,138,0.55)" stroke-width="1.3"/>
            <circle cx="390" cy="36" r="2.4" fill="#fef08a"/>
            <circle cx="236" cy="84" r="2.2" fill="#e879f9"/>
            <circle cx="352" cy="84" r="1.8" fill="#fde047"/>
          </g>
          <circle class="ae-corona" cx="312" cy="60" r="46" fill="url(#aeCorona_${uid})"/>
          <circle cx="312" cy="60" r="26" fill="#070312" stroke="#fef08a" stroke-width="1.8"/>
          <circle cx="312" cy="60" r="28" fill="none" stroke="rgba(232,121,249,0.55)" stroke-width="1.4"/>
          <polygon class="ae-crystal ae-crystal--1" points="234,88 244,82 238,98 228,96" fill="url(#aeCrystal_${uid})" stroke="rgba(255,255,255,0.5)" stroke-width="0.6"/>
          <polygon class="ae-crystal ae-crystal--2" points="374,20 384,12 380,28 370,26" fill="url(#aeCrystal_${uid})" stroke="rgba(255,255,255,0.55)" stroke-width="0.6"/>
          <polygon class="ae-crystal ae-crystal--3" points="366,94 378,88 374,104 362,102" fill="url(#aeCrystal_${uid})" stroke="rgba(255,255,255,0.45)" stroke-width="0.6"/>
          <polygon class="ae-crystal ae-crystal--4" points="262,24 268,18 266,30 258,28" fill="url(#aeCrystal_${uid})" stroke="rgba(255,255,255,0.45)" stroke-width="0.5"/>
          <circle class="ae-star ae-star--1" cx="72" cy="24" r="1.6" fill="#fef08a"/>
          <circle class="ae-star ae-star--2" cx="146" cy="18" r="1.9" fill="#e9d5ff"/>
          <circle class="ae-star ae-star--3" cx="194" cy="46" r="2.2" fill="#ffffff"/>
          <circle class="ae-star ae-star--4" cx="118" cy="86" r="1.7" fill="#c084fc"/>
          <circle class="ae-star ae-star--5" cx="212" cy="102" r="2.1" fill="#fde047"/>
          <circle class="ae-star ae-star--6" cx="386" cy="62" r="1.8" fill="#ffffff"/>
        </svg>
      `;
    }
    return "";
  }

  const STORAGE_KEYS = {
    theme: "pokemon_shadow_challenge_theme_v1"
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
    leaderboardBtn: document.getElementById("leaderboard-btn"),
    shopBtn: document.getElementById("shop-btn"),
    collectionBtn: document.getElementById("collection-btn"),
    profileBtn: document.getElementById("profile-btn"),
    profileBtnAvatar: document.getElementById("profile-btn-avatar"),
    profileBtnLabel: document.getElementById("profile-btn-label"),
    profileAvatarBtn: document.getElementById("profile-avatar-btn"),
    profileAvatarContent: document.getElementById("profile-avatar-content"),
    profileAvatarPicker: document.getElementById("profile-avatar-picker"),
    profileAvatarPickerClose: document.getElementById("profile-avatar-picker-close"),
    profileAvatarOptions: document.getElementById("profile-avatar-options"),
    profileSummaryCard: document.getElementById("profile-summary-card"),
    profileSummaryGfx: document.getElementById("profile-summary-gfx"),
    profileBannerBtn: document.getElementById("profile-banner-btn"),
    profileBannerPicker: document.getElementById("profile-banner-picker"),
    profileBannerPickerClose: document.getElementById("profile-banner-picker-close"),
    profileBannerOptions: document.getElementById("profile-banner-options"),
    profileOpenBannerShopBtn: document.getElementById("profile-open-banner-shop-btn"),

    // Public Trainer Profile Modal (v3.6.0)
    publicProfileModal: document.getElementById("public-profile-modal"),
    publicProfileCloseBtn: document.getElementById("public-profile-close-btn"),
    publicProfileDoneBtn: document.getElementById("public-profile-done-btn"),
    publicProfileSummaryCard: document.getElementById("public-profile-summary-card"),
    publicProfileSummaryGfx: document.getElementById("public-profile-summary-gfx"),
    publicProfileAvatar: document.getElementById("public-profile-avatar"),
    publicProfileOnlineDot: document.getElementById("public-profile-online-dot"),
    publicProfileName: document.getElementById("public-profile-name"),
    publicProfileLevel: document.getElementById("public-profile-level"),
    publicProfileXp: document.getElementById("public-profile-xp"),
    publicProfileBadgeRow: document.getElementById("public-profile-badge-row"),
    publicProfileLoading: document.getElementById("public-profile-loading"),
    publicProfileExtra: document.getElementById("public-profile-extra"),
    publicProfileCollectionTotal: document.getElementById("public-profile-collection-total"),
    publicProfileRarityCounts: document.getElementById("public-profile-rarity-counts"),
    publicProfileShowcaseHeading: document.getElementById("public-profile-showcase-heading"),
    publicProfileShowcaseGrid: document.getElementById("public-profile-showcase-grid"),
    settingsBtn: document.getElementById("settings-btn"),

    menuScreen: document.getElementById("menu-screen"),
    gameScreen: document.getElementById("game-screen"),
    resultsScreen: document.getElementById("results-screen"),
    colorGameScreen: document.getElementById("color-game-screen"),
    colorResultsScreen: document.getElementById("color-results-screen"),

    // Color Match Mode (Fun times + Ranked)
    startColorMatchBtn: document.getElementById("start-color-match-btn"),
    colorHudBadge: document.getElementById("color-hud-badge"),
    colorHudGen: document.getElementById("color-hud-gen"),
    colorHudQuestion: document.getElementById("color-hud-question"),
    colorHudAvg: document.getElementById("color-hud-avg"),
    colorQuitBtn: document.getElementById("color-quit-btn"),
    colorProgressFill: document.getElementById("color-progress-fill"),
    colorPokeName: document.getElementById("color-poke-name"),
    colorStagePrompt: document.getElementById("color-stage-prompt"),
    colorLiveStage: document.getElementById("color-live-stage"),
    colorLiveImg: document.getElementById("color-live-img"),
    colorCompareStage: document.getElementById("color-compare-stage"),
    colorUserImg: document.getElementById("color-user-img"),
    colorRealImg: document.getElementById("color-real-img"),
    colorFeedbackBanner: document.getElementById("color-feedback-banner"),
    colorFeedbackPct: document.getElementById("color-feedback-pct"),
    colorFeedbackRating: document.getElementById("color-feedback-rating"),
    colorControls: document.getElementById("color-controls"),
    sliderHue: document.getElementById("slider-hue"),
    sliderSat: document.getElementById("slider-sat"),
    sliderBri: document.getElementById("slider-bri"),
    valHue: document.getElementById("val-hue"),
    valSat: document.getElementById("val-sat"),
    valBri: document.getElementById("val-bri"),
    colorSubmitBtn: document.getElementById("color-submit-btn"),
    colorNextBtn: document.getElementById("color-next-btn"),
    colorResultsBadge: document.getElementById("color-results-badge"),
    colorResultsGen: document.getElementById("color-results-gen"),
    colorResultsAccountNote: document.getElementById("color-results-account-note"),
    colorResultsRatingMsg: document.getElementById("color-results-rating-msg"),
    colorResultsAvg: document.getElementById("color-results-avg"),
    colorResultsPerfects: document.getElementById("color-results-perfects"),
    colorResultsBest: document.getElementById("color-results-best"),
    colorResultsTier: document.getElementById("color-results-tier"),
    colorResultsRecap: document.getElementById("color-results-recap"),
    colorPlayAgainBtn: document.getElementById("color-play-again-btn"),
    colorBackMenuBtn: document.getElementById("color-back-menu-btn"),

    // Pixel Reveal Mode (Fun times)
    pixelGameScreen: document.getElementById("pixel-game-screen"),
    pixelResultsScreen: document.getElementById("pixel-results-screen"),
    startPixelRevealBtn: document.getElementById("start-pixel-reveal-btn"),
    pixelHudGen: document.getElementById("pixel-hud-gen"),
    pixelHudQuestion: document.getElementById("pixel-hud-question"),
    pixelHudScore: document.getElementById("pixel-hud-score"),
    pixelQuitBtn: document.getElementById("pixel-quit-btn"),
    pixelProgressFill: document.getElementById("pixel-progress-fill"),
    pixelStagePill: document.getElementById("pixel-stage-pill"),
    pixelStageDots: document.getElementById("pixel-stage-dots"),
    pixelTryToast: document.getElementById("pixel-try-toast"),
    pixelFeedbackIcon: document.getElementById("pixel-feedback-icon"),
    pixelEnhanceBtn: document.getElementById("pixel-enhance-btn"),
    pixelCanvas: document.getElementById("pixel-canvas"),
    pixelFallbackImg: document.getElementById("pixel-fallback-img"),
    pixelFeedback: document.getElementById("pixel-feedback"),
    pixelFeedbackTitle: document.getElementById("pixel-feedback-title"),
    pixelFeedbackDetail: document.getElementById("pixel-feedback-detail"),
    pixelGuessForm: document.getElementById("pixel-guess-form"),
    pixelGuessInput: document.getElementById("pixel-guess-input"),
    pixelSuggestionsList: document.getElementById("pixel-suggestions-list"),
    pixelInputHint: document.getElementById("pixel-input-hint"),
    pixelSubmitBtn: document.getElementById("pixel-submit-btn"),
    pixelSkipBtn: document.getElementById("pixel-skip-btn"),
    pixelNextBtn: document.getElementById("pixel-next-btn"),
    pixelResultsGen: document.getElementById("pixel-results-gen"),
    pixelResultsRank: document.getElementById("pixel-results-rank"),
    pixelResultsScore: document.getElementById("pixel-results-score"),
    pixelResultsMax: document.getElementById("pixel-results-max"),
    pixelResultsSolved: document.getElementById("pixel-results-solved"),
    pixelResultsInstant: document.getElementById("pixel-results-instant"),
    pixelResultsAccuracy: document.getElementById("pixel-results-accuracy"),
    pixelResultsAccountNote: document.getElementById("pixel-results-account-note"),
    pixelResultsRecap: document.getElementById("pixel-results-recap"),
    pixelPlayAgainBtn: document.getElementById("pixel-play-again-btn"),
    pixelBackMenuBtn: document.getElementById("pixel-back-menu-btn"),

    // Heavier or Taller Mode (Fun times)
    sizeGameScreen: document.getElementById("size-game-screen"),
    sizeResultsScreen: document.getElementById("size-results-screen"),
    startSizeGameBtn: document.getElementById("start-size-game-btn"),
    sizeHudGen: document.getElementById("size-hud-gen"),
    sizeHudStreak: document.getElementById("size-hud-streak"),
    sizeHudBest: document.getElementById("size-hud-best"),
    sizeQuitBtn: document.getElementById("size-quit-btn"),
    sizePromptBanner: document.getElementById("size-prompt-banner"),
    sizePromptIcon: document.getElementById("size-prompt-icon"),
    sizePromptText: document.getElementById("size-prompt-text"),
    sizeCardLeft: document.getElementById("size-card-left"),
    sizeImgLeft: document.getElementById("size-img-left"),
    sizeNameLeft: document.getElementById("size-name-left"),
    sizeStatLeft: document.getElementById("size-stat-left"),
    sizeCardRight: document.getElementById("size-card-right"),
    sizeImgRight: document.getElementById("size-img-right"),
    sizeNameRight: document.getElementById("size-name-right"),
    sizeStatRight: document.getElementById("size-stat-right"),
    sizeFeedback: document.getElementById("size-feedback"),
    sizeFeedbackIcon: document.getElementById("size-feedback-icon"),
    sizeFeedbackTitle: document.getElementById("size-feedback-title"),
    sizeFeedbackDetail: document.getElementById("size-feedback-detail"),
    sizeNextBtn: document.getElementById("size-next-btn"),
    sizeResultsGen: document.getElementById("size-results-gen"),
    sizeResultsMsg: document.getElementById("size-results-msg"),
    sizeResultsStreak: document.getElementById("size-results-streak"),
    sizeResultsBestNote: document.getElementById("size-results-best-note"),
    sizeResultsRecap: document.getElementById("size-results-recap"),
    sizePlayAgainBtn: document.getElementById("size-play-again-btn"),
    sizeBackMenuBtn: document.getElementById("size-back-menu-btn"),

    // Odd One Out Mode (Fun times)
    oddGameScreen: document.getElementById("odd-game-screen"),
    oddResultsScreen: document.getElementById("odd-results-screen"),
    startOddGameBtn: document.getElementById("start-odd-game-btn"),
    oddHudQuestion: document.getElementById("odd-hud-question"),
    oddTimerPill: document.getElementById("odd-timer-pill"),
    oddTimerVal: document.getElementById("odd-timer-val"),
    oddHudScoreLabel: document.getElementById("odd-hud-score-label"),
    oddHudScore: document.getElementById("odd-hud-score"),
    oddQuitBtn: document.getElementById("odd-quit-btn"),
    oddProgressFill: document.getElementById("odd-progress-fill"),
    oddHintBtn: document.getElementById("odd-hint-btn"),
    oddHintsLeft: document.getElementById("odd-hints-left"),
    oddHintBanner: document.getElementById("odd-hint-banner"),
    oddGrid: document.getElementById("odd-grid"),
    oddFeedback: document.getElementById("odd-feedback"),
    oddFeedbackIcon: document.getElementById("odd-feedback-icon"),
    oddFeedbackTitle: document.getElementById("odd-feedback-title"),
    oddFeedbackDetail: document.getElementById("odd-feedback-detail"),
    oddNextBtn: document.getElementById("odd-next-btn"),
    oddResultsRank: document.getElementById("odd-results-rank"),
    oddResultsScore: document.getElementById("odd-results-score"),
    oddResultsMax: document.getElementById("odd-results-max"),
    oddResultsCorrect: document.getElementById("odd-results-correct"),
    oddResultsMissed: document.getElementById("odd-results-missed"),
    oddResultsAccuracy: document.getElementById("odd-results-accuracy"),
    oddResultsAccountNote: document.getElementById("odd-results-account-note"),
    oddResultsRecap: document.getElementById("odd-results-recap"),
    oddPlayAgainBtn: document.getElementById("odd-play-again-btn"),
    oddBackMenuBtn: document.getElementById("odd-back-menu-btn"),

    // 4x4 Image Tile Puzzle Mode (Fun times)
    puzzleGameScreen: document.getElementById("puzzle-game-screen"),
    startPuzzleGameBtn: document.getElementById("start-puzzle-game-btn"),

    // Pokémon Trivia Mode (Games & Anime Mixed, v3.7.0)
    triviaGameScreen: document.getElementById("trivia-game-screen"),
    triviaResultsScreen: document.getElementById("trivia-results-screen"),
    startTriviaGameBtn: document.getElementById("start-trivia-game-btn"),
    triviaHudCategory: document.getElementById("trivia-hud-category"),
    triviaHudQuestion: document.getElementById("trivia-hud-question"),
    triviaHudScore: document.getElementById("trivia-hud-score"),
    triviaQuitBtn: document.getElementById("trivia-quit-btn"),
    triviaProgressFill: document.getElementById("trivia-progress-fill"),
    triviaFilterButtons: document.querySelectorAll(".trivia-filter-btn"),
    triviaQCatPill: document.getElementById("trivia-q-cat-pill"),
    triviaQDiffPill: document.getElementById("trivia-q-diff-pill"),
    triviaArtworkImg: document.getElementById("trivia-artwork-img"),
    triviaQuestionText: document.getElementById("trivia-question-text"),
    triviaOptionsGrid: document.getElementById("trivia-options-grid"),
    triviaFeedback: document.getElementById("trivia-feedback"),
    triviaFeedbackIcon: document.getElementById("trivia-feedback-icon"),
    triviaFeedbackTitle: document.getElementById("trivia-feedback-title"),
    triviaFeedbackDetail: document.getElementById("trivia-feedback-detail"),
    triviaNextBtn: document.getElementById("trivia-next-btn"),
    triviaResultsFilter: document.getElementById("trivia-results-filter"),
    triviaResultsRank: document.getElementById("trivia-results-rank"),
    triviaResultsScore: document.getElementById("trivia-results-score"),
    triviaResultsMax: document.getElementById("trivia-results-max"),
    triviaResultsAccountNote: document.getElementById("trivia-results-account-note"),
    triviaResultsCorrect: document.getElementById("trivia-results-correct"),
    triviaResultsMissed: document.getElementById("trivia-results-missed"),
    triviaResultsAccuracy: document.getElementById("trivia-results-accuracy"),
    triviaResultsRecap: document.getElementById("trivia-results-recap"),
    triviaPlayAgainBtn: document.getElementById("trivia-play-again-btn"),
    triviaBackMenuBtn: document.getElementById("trivia-back-menu-btn"),
    puzzleHudPlaced: document.getElementById("puzzle-hud-placed"),
    puzzleHudMoves: document.getElementById("puzzle-hud-moves"),
    puzzleHudTime: document.getElementById("puzzle-hud-time"),
    puzzleQuitBtn: document.getElementById("puzzle-quit-btn"),
    puzzlePokeLabel: document.getElementById("puzzle-poke-label"),
    puzzlePeekBtn: document.getElementById("puzzle-peek-btn"),
    puzzleBoard: document.getElementById("puzzle-board"),
    puzzlePeekOverlay: document.getElementById("puzzle-peek-overlay"),
    puzzlePeekImg: document.getElementById("puzzle-peek-img"),
    puzzleSolvedBanner: document.getElementById("puzzle-solved-banner"),
    puzzleSolvedTitle: document.getElementById("puzzle-solved-title"),
    puzzleSolvedDetail: document.getElementById("puzzle-solved-detail"),
    puzzleNextBtn: document.getElementById("puzzle-next-btn"),
    puzzleReshuffleBtn: document.getElementById("puzzle-reshuffle-btn"),

    genFilterChips: document.getElementById("gen-filter-chips"),
    filterSummary: document.getElementById("filter-summary"),

    startButtons: document.querySelectorAll(".start-btn"),
    rankedPackPill: document.getElementById("ranked-pack-pill"),
    rankedStartButtons: document.querySelectorAll(".ranked-start-btn"),
    rankedCards: document.querySelectorAll("[data-ranked-card]"),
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
    hudTimerPill: document.getElementById("hud-timer-pill"),
    hudTimerVal: document.getElementById("hud-timer-val"),
    hudScoreLabel: document.getElementById("hud-score-label"),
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

    // Ranked Leaderboard Modal
    leaderboardModal: document.getElementById("leaderboard-modal"),
    leaderboardCloseBtn: document.getElementById("leaderboard-close-btn"),
    leaderboardDoneBtn: document.getElementById("leaderboard-done-btn"),
    leaderboardStatus: document.getElementById("leaderboard-status"),
    leaderboardList: document.getElementById("leaderboard-list"),

    // Settings Modal
    settingsModal: document.getElementById("settings-modal"),
    appVersionBadge: document.getElementById("app-version-badge"),
    settingsCloseBtn: document.getElementById("settings-close-btn"),
    settingsDoneBtn: document.getElementById("settings-done-btn"),
    settingsThemeLight: document.getElementById("settings-theme-light"),
    settingsThemeDark: document.getElementById("settings-theme-dark"),
    resetScoresBtn: document.getElementById("reset-scores-btn"),
    resetProfilePointsBtn: document.getElementById("reset-profile-points-btn"),
    deleteAccountBtn: document.getElementById("delete-account-btn"),
    settingsStatus: document.getElementById("settings-status"),

    // Profile Modal
    profileModal: document.getElementById("profile-modal"),
    profileCloseBtn: document.getElementById("profile-close-btn"),
    profileDoneBtn: document.getElementById("profile-done-btn"),
    profileAuthView: document.getElementById("profile-auth-view"),
    profileOtpView: document.getElementById("profile-otp-view"),
    profileOtpForm: document.getElementById("profile-otp-form"),
    otpEmailDisplay: document.getElementById("otp-email-display"),
    otpCodeInput: document.getElementById("otp-code-input"),
    otpMessage: document.getElementById("otp-message"),
    otpVerifyBtn: document.getElementById("otp-verify-btn"),
    otpResendBtn: document.getElementById("otp-resend-btn"),
    otpBackBtn: document.getElementById("otp-back-btn"),
    profileRecoveryView: document.getElementById("profile-recovery-view"),
    profileAccountView: document.getElementById("profile-account-view"),
    authTabs: document.getElementById("auth-tabs"),
    authTabLogin: document.getElementById("auth-tab-login"),
    authTabRegister: document.getElementById("auth-tab-register"),
    profileAuthForm: document.getElementById("profile-auth-form"),
    authUsernameField: document.getElementById("auth-username-field"),
    authUserId: document.getElementById("auth-userid"),
    authEmail: document.getElementById("auth-email"),
    authPasswordField: document.getElementById("auth-password-field"),
    authPassword: document.getElementById("auth-password"),
    authForgotBtn: document.getElementById("auth-forgot-btn"),
    authMessage: document.getElementById("auth-message"),
    authSubmitBtn: document.getElementById("auth-submit-btn"),
    profileRecoveryForm: document.getElementById("profile-recovery-form"),
    recoveryNewPassword: document.getElementById("recovery-new-password"),
    recoveryMessage: document.getElementById("recovery-message"),
    recoverySubmitBtn: document.getElementById("recovery-submit-btn"),
    profileUserIdDisplay: document.getElementById("profile-userid-display"),
    profileTierLabel: document.getElementById("profile-tier-label"),
    profileTotalPoints: document.getElementById("profile-total-points"),
    profilePcBalance: document.getElementById("profile-pc-balance"),
    tierProgressText: document.getElementById("tier-progress-text"),
    tierProgressPct: document.getElementById("tier-progress-pct"),
    tierProgressFill: document.getElementById("tier-progress-fill"),
    profileRankedPoints: document.getElementById("profile-ranked-points"),
    rankedBadgesGrid: document.getElementById("ranked-badges-grid"),
    profileCollectionTotal: document.getElementById("profile-collection-total"),
    profileRarityCounts: document.getElementById("profile-rarity-counts"),
    profileShowcaseHeading: document.getElementById("profile-showcase-heading"),
    profileEditShowcaseBtn: document.getElementById("profile-edit-showcase-btn"),
    profileShowcaseGrid: document.getElementById("profile-showcase-grid"),
    profileLogoutBtn: document.getElementById("profile-logout-btn"),

    // Unified Shop Modal (Eggs & Pokéballs)
    shopModal: document.getElementById("shop-modal"),
    shopTabs: document.getElementById("shop-tabs"),
    shopTabEggs: document.getElementById("shop-tab-eggs"),
    shopTabPokeballs: document.getElementById("shop-tab-pokeballs"),
    shopTabBanners: document.getElementById("shop-tab-banners"),
    shopPcBalance: document.getElementById("shop-pc-balance"),
    shopNotice: document.getElementById("shop-notice"),
    eggShopGrid: document.getElementById("egg-shop-grid"),
    pokeballShopGrid: document.getElementById("pokeball-shop-grid"),
    bannerShopGrid: document.getElementById("banner-shop-grid"),
    shopCloseBtn: document.getElementById("shop-close-btn"),
    shopDoneBtn: document.getElementById("shop-done-btn"),
    shopOpenCollectionBtn: document.getElementById("shop-open-collection-btn"),

    // Dedicated Collection Modal
    collectionModal: document.getElementById("collection-modal"),
    collectionCountLabel: document.getElementById("collection-count-label"),
    collectionFilterToggleBtn: document.getElementById("collection-filter-toggle-btn"),
    collectionCloseBtn: document.getElementById("collection-close-btn"),
    collectionDoneBtn: document.getElementById("collection-done-btn"),
    collectionPickerBanner: document.getElementById("collection-picker-banner"),
    collectionPickerText: document.getElementById("collection-picker-text"),
    collectionPickerDoneBtn: document.getElementById("collection-picker-done-btn"),
    collectionFilterPanel: document.getElementById("collection-filter-panel"),
    collectionTypeFilter: document.getElementById("collection-type-filter"),
    collectionGenFilter: document.getElementById("collection-gen-filter"),
    collectionRarityFilter: document.getElementById("collection-rarity-filter"),
    collectionClearFiltersBtn: document.getElementById("collection-clear-filters-btn"),
    collectionGuestNotice: document.getElementById("collection-guest-notice"),
    collectionGrid: document.getElementById("collection-grid"),

    // Egg Crack / Pokéball Open Modal
    eggCrackModal: document.getElementById("egg-crack-modal"),
    eggCrackRarityBadge: document.getElementById("egg-crack-rarity-badge"),
    eggCrackTitle: document.getElementById("egg-crack-title"),
    eggVisualBtn: document.getElementById("egg-visual-btn"),
    eggVisualIcon: document.getElementById("egg-visual-icon"),
    eggTapHint: document.getElementById("egg-tap-hint"),
    eggHatchResult: document.getElementById("egg-hatch-result"),
    hatchNewBadge: document.getElementById("hatch-new-badge"),
    hatchPokemonImg: document.getElementById("hatch-pokemon-img"),
    hatchPokemonName: document.getElementById("hatch-pokemon-name"),
    hatchTypeBadges: document.getElementById("hatch-type-badges"),
    hatchPokemonSub: document.getElementById("hatch-pokemon-sub"),
    eggMultiResult: document.getElementById("egg-multi-result"),
    eggMultiSummary: document.getElementById("egg-multi-summary"),
    eggMultiGrid: document.getElementById("egg-multi-grid"),
    crackEggBtn: document.getElementById("crack-egg-btn"),
    revealAllMultiBtn: document.getElementById("reveal-all-multi-btn"),
    openAnother10Btn: document.getElementById("open-another-10-btn"),
    collectionDismantleBar: document.getElementById("collection-dismantle-bar"),
    collectionDismantleInfo: document.getElementById("collection-dismantle-info"),
    collectionDupesOnlyBtn: document.getElementById("collection-dupes-only-btn"),
    collectionDismantleAllBtn: document.getElementById("collection-dismantle-all-btn"),
    dismantleConfirmModal: document.getElementById("dismantle-confirm-modal"),
    dismantleConfirmImg: document.getElementById("dismantle-confirm-img"),
    dismantleConfirmTitle: document.getElementById("dismantle-confirm-title"),
    dismantleConfirmDesc: document.getElementById("dismantle-confirm-desc"),
    dismantleConfirmCancelBtn: document.getElementById("dismantle-confirm-cancel-btn"),
    dismantleConfirmOkBtn: document.getElementById("dismantle-confirm-ok-btn"),
    eggCrackCard: document.querySelector("#egg-crack-modal .egg-crack-card"),
    hatchCollectBtn: document.getElementById("hatch-collect-btn")
  };

  const state = {
    selectedGen: "all",
    theme: "light",
    authMode: "login",
    shopTab: "eggs",
    currentUser: null,
    authUser: null,
    cloudAccount: null,
    isRecoveryMode: false,
    pendingOtpEmail: "",
    pendingOtpUsername: "",

    difficulty: null,
    isRanked: false,
    rankedTimerId: null,
    rankedTimeLeft: 30,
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

    pendingOpening: null, // { kind: "egg" | "pokeball", key: string, quantity?: number }
    myLeaderboardRank: null,
    multiRevealTimers: [],
    lastMultiOpening: null,
    collectionDupesOnly: false,
    pendingDismantleAction: null,
    eggCracking: false,
    returnToShopTab: null,

    collectionFilters: {
      type: "all",
      gen: "all",
      rarity: "all"
    },
    showcasePickerMode: false,
    lastCollectionSignature: null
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
    if (!state.cloudAccount || !state.cloudAccount.bestScores) return {};
    return state.cloudAccount.bestScores;
  }

  function saveBestScore(difficulty, genKey, score, maxScore) {
    // Guests can play freely, but no records are created or saved.
    if (!state.cloudAccount || !state.currentUser) return;
    if (!state.cloudAccount.bestScores || typeof state.cloudAccount.bestScores !== "object") {
      state.cloudAccount.bestScores = {};
    }
    const bucketKey = `${difficulty}_${genKey}`;
    const existing = state.cloudAccount.bestScores[bucketKey];
    if (!existing || score > existing.score) {
      state.cloudAccount.bestScores[bucketKey] = { score, maxScore };
      syncProfileToCloud(state.cloudAccount);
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
      !els.leaderboardModal.hidden ||
      (els.publicProfileModal && !els.publicProfileModal.hidden) ||
      !els.settingsModal.hidden ||
      !els.profileModal.hidden ||
      !els.shopModal.hidden ||
      !els.collectionModal.hidden ||
      !els.eggCrackModal.hidden;

    document.documentElement.classList.toggle("modal-open", anyOpen);
    document.body.classList.toggle("modal-open", anyOpen);

    if (els.appShell && "inert" in els.appShell) {
      els.appShell.inert = anyOpen;
    }
  }

  function openSettingsModal() {
    els.appVersionBadge.textContent = typeof APP_VERSION === "string" ? APP_VERSION : "v3.9.5";
    els.settingsStatus.hidden = true;
    els.settingsStatus.textContent = "";
    if (els.resetProfilePointsBtn) {
      els.resetProfilePointsBtn.disabled = !getActiveAccount();
    }
    if (els.deleteAccountBtn) {
      els.deleteAccountBtn.disabled = !getActiveAccount();
    }
    els.settingsModal.hidden = false;
    syncBodyScrollLock();
  }

  function closeSettingsModal() {
    els.settingsModal.hidden = true;
    syncBodyScrollLock();
  }

  function handleResetBestScores() {
    if (!state.cloudAccount) {
      els.settingsStatus.textContent = "Sign in to an account to manage saved best scores.";
      els.settingsStatus.hidden = false;
      return;
    }

    state.cloudAccount.bestScores = {};
    state.cloudAccount.sizeBestStreak = 0;
    syncProfileToCloud(state.cloudAccount);

    Object.values(els.bestBadges).forEach((badgeEl) => {
      if (badgeEl) {
        badgeEl.textContent = "";
        badgeEl.hidden = true;
      }
    });

    updateDifficultyCards();
    els.settingsStatus.textContent = "All saved best scores have been cleared for your account.";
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
      `Reset all accumulated XP, level, AND your Pokémon collection for "${account.userId}"?`
    );
    if (!firstConfirm) return;

    const secondConfirm = window.confirm(
      `Final confirmation: This will permanently reset your XP to 0 (Level 1) and delete all ${ownedCount} unique Pokémon from your collection. Continue?`
    );
    if (!secondConfirm) return;

    account.totalPoints = 0;
    account.rankedPoints = 0;
    account.collection = {};
    account.featuredIds = [];
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();
    renderProfileAccountView();

    els.settingsStatus.textContent = `XP reset to 0 (Level 1) and Pokémon collection cleared for ${account.userId}.`;
    els.settingsStatus.hidden = false;
  }

  async function handleDeleteAccount() {
    const account = getActiveAccount();
    if (!account || !supabaseClient) {
      els.settingsStatus.textContent = "Sign in to an account first to delete it.";
      els.settingsStatus.hidden = false;
      return;
    }

    const firstConfirm = window.confirm(
      `Permanently delete your account "${account.userId}"? This will erase your XP, Ranked Badges, Poké Coins, and Pokémon collection.`
    );
    if (!firstConfirm) return;

    const secondConfirm = window.confirm(
      `Final confirmation: This cannot be undone. Delete "${account.userId}" permanently?`
    );
    if (!secondConfirm) return;

    if (els.deleteAccountBtn) {
      els.deleteAccountBtn.disabled = true;
      els.deleteAccountBtn.textContent = "Deleting...";
    }

    try {
      const { error } = await supabaseClient.rpc("delete_own_account");
      if (error) {
        els.settingsStatus.textContent =
          error.message || "Could not delete account. Make sure the delete_own_account SQL function is installed in Supabase.";
        els.settingsStatus.hidden = false;
        if (els.deleteAccountBtn) {
          els.deleteAccountBtn.disabled = false;
          els.deleteAccountBtn.textContent = "Delete Account";
        }
        return;
      }

      try {
        await supabaseClient.auth.signOut();
      } catch {
        // Ignore signOut error since user was already deleted
      }

      state.authUser = null;
      state.currentUser = null;
      state.cloudAccount = null;
      state.myLeaderboardRank = null;
      state.isRecoveryMode = false;
      updateHeaderAccountUI();
      updateDifficultyCards();

      if (els.resetProfilePointsBtn) els.resetProfilePointsBtn.disabled = true;
      if (els.deleteAccountBtn) {
        els.deleteAccountBtn.disabled = true;
        els.deleteAccountBtn.textContent = "Delete Account";
      }

      els.settingsStatus.textContent = `Account "${account.userId}" has been permanently deleted.`;
      els.settingsStatus.hidden = false;
    } catch {
      els.settingsStatus.textContent = "Network error deleting account. Please try again.";
      els.settingsStatus.hidden = false;
      if (els.deleteAccountBtn) {
        els.deleteAccountBtn.disabled = false;
        els.deleteAccountBtn.textContent = "Delete Account";
      }
    }
  }

  /* ========================================================================
     Supabase Online Accounts, Poké Coins, Ranked Badges & Collection
     ======================================================================== */

  function getAuthRedirectUrl() {
    try {
      return `${window.location.origin}${window.location.pathname}`;
    } catch {
      return "https://abhinandbr.github.io/PokeNibba/";
    }
  }

  function mapProfileRowToAccount(row, user) {
    const fallbackName =
      user?.user_metadata?.username ||
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      (user?.email ? user.email.split("@")[0] : "Trainer");

    return normalizeAccount({
      id: row.id,
      userId: row.username || fallbackName,
      email: user?.email || "",
      totalPoints: Number(row.xp) || 0,
      rankedPoints: Number(row.ranked_xp) || 0,
      pokeCoins: Number(row.poke_coins) || 0,
      collection: row.collection && typeof row.collection === "object" ? row.collection : {},
      featuredIds: Array.isArray(row.featured_ids) ? row.featured_ids : [],
      bestScores: row.best_scores && typeof row.best_scores === "object" ? row.best_scores : {},
      sizeBestStreak: Math.max(0, Number(row.size_best_streak) || 0),
      avatarId: getValidAvatarId(row.avatar_id),
      ownedBanners: normalizeOwnedBanners(row.owned_banners),
      equippedBanner: getValidBannerKey(row.equipped_banner),
      createdAt: row.created_at || new Date().toISOString()
    });
  }

  async function syncProfileToCloud(account) {
    if (!supabaseClient || !state.authUser || !account) return;
    try {
      await supabaseClient
        .from("profiles")
        .upsert(
          {
            id: state.authUser.id,
            username: account.userId,
            xp: Math.max(0, Number(account.totalPoints) || 0),
            ranked_xp: Math.max(0, Number(account.rankedPoints) || 0),
            poke_coins: Math.max(0, Number(account.pokeCoins) || 0),
            collection: account.collection || {},
            featured_ids: Array.isArray(account.featuredIds) ? account.featuredIds : [],
            best_scores: account.bestScores && typeof account.bestScores === "object" ? account.bestScores : {},
            size_best_streak: Math.max(0, Number(account.sizeBestStreak) || 0),
            avatar_id: getValidAvatarId(account.avatarId),
            owned_banners: normalizeOwnedBanners(account.ownedBanners),
            equipped_banner: getValidBannerKey(account.equippedBanner),
            last_seen_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          },
          { onConflict: "id" }
        );
    } catch {
      // Silently ignore transient network sync issues
    }
  }

  let presenceTimerId = null;
  let presenceInFlight = false;

  async function touchOnlinePresence() {
    if (!supabaseClient || !state.authUser || presenceInFlight) return;
    presenceInFlight = true;
    try {
      await supabaseClient
        .from("profiles")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", state.authUser.id);
    } catch {
      // Silently ignore if offline or column migration not run yet
    } finally {
      presenceInFlight = false;
    }
  }

  function startPresenceHeartbeat() {
    stopPresenceHeartbeat();
    if (!state.authUser) return;
    touchOnlinePresence();
    presenceTimerId = setInterval(() => {
      if (state.authUser && (typeof document === "undefined" || document.visibilityState === "visible")) {
        touchOnlinePresence();
      }
    }, PRESENCE_HEARTBEAT_MS);
  }

  function stopPresenceHeartbeat() {
    if (presenceTimerId) {
      clearInterval(presenceTimerId);
      presenceTimerId = null;
    }
  }

  async function fetchOrCreateCloudProfile(user) {
    if (!supabaseClient || !user) return null;
    try {
      const { data, error } = await supabaseClient
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (!error && data) {
        return mapProfileRowToAccount(data, user);
      }

      const rawDefaultName =
        user.user_metadata?.username ||
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        (user.email ? user.email.split("@")[0] : "Trainer");
      const baseName = String(rawDefaultName).trim().slice(0, 22) || "Trainer";

      let candidateName = baseName;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const freshRow = {
          id: user.id,
          username: candidateName,
          xp: 0,
          ranked_xp: 0,
          poke_coins: 1000,
          collection: {},
          featured_ids: [],
          best_scores: {},
          size_best_streak: 0
        };

        const { data: inserted, error: insertError } = await supabaseClient
          .from("profiles")
          .upsert(freshRow, { onConflict: "id" })
          .select("*")
          .maybeSingle();

        if (!insertError) {
          return mapProfileRowToAccount(inserted || freshRow, user);
        }

        // If username collided with an existing case-insensitive Trainer Name, append a unique suffix
        if (insertError.code === "23505") {
          const suffix = Math.floor(100 + Math.random() * 900);
          candidateName = `${baseName.slice(0, 18)}_${suffix}`;
          continue;
        }
        return mapProfileRowToAccount(freshRow, user);
      }

      return mapProfileRowToAccount({ id: user.id, username: candidateName }, user);
    } catch {
      return mapProfileRowToAccount({ id: user.id }, user);
    }
  }

  const FEATURED_SLOT_COSTS = {
    2: 1000, // 3rd slot (0-based index 2)
    3: 2000  // 4th slot (0-based index 3)
  };

  function getMaxShowcaseSlots(accountOrXp) {
    if (accountOrXp && typeof accountOrXp === "object") {
      const saved = Number(accountOrXp.bestScores && accountOrXp.bestScores._featuredSlots);
      const fromFeatured = Array.isArray(accountOrXp.featuredIds) ? accountOrXp.featuredIds.length : 0;
      const base = Number.isInteger(saved) ? saved : 2;
      return Math.min(4, Math.max(2, base, fromFeatured));
    }
    return 2;
  }

  function handleBuyFeaturedSlot(slotIndex) {
    const cost = FEATURED_SLOT_COSTS[slotIndex];
    if (!cost || !state.currentUser) return;
    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account) return;
    const currentSlots = getMaxShowcaseSlots(account);
    if (slotIndex !== currentSlots) return; // Must unlock sequentially (3rd then 4th)
    if (account.pokeCoins < cost) return;

    account.pokeCoins -= cost;
    if (!account.bestScores || typeof account.bestScores !== "object") {
      account.bestScores = {};
    }
    account.bestScores._featuredSlots = currentSlots + 1;
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();
    renderProfileAccountView();
  }

  function getCatalogEntryForItem(item) {
    if (!item) return null;
    if (COLLECTIBLE_BY_ID[item.id]) return COLLECTIBLE_BY_ID[item.id];
    // Fallback metadata for any legacy Pokémon not in the new chain specs
    const fallbackTypes = Array.isArray(item.types) && item.types.length ? item.types : ["Normal"];
    const fallbackRarity = item.rarity === "rare" ? "epic" : (item.rarity || "common");
    return {
      id: item.id,
      name: item.name || `Pokémon #${item.id}`,
      gen: Number(item.gen) || 1,
      types: fallbackTypes,
      rarity: fallbackRarity,
      chainId: item.chainId || `legacy_${item.id}`,
      stage: Number(item.stage) || 1,
      maxStage: Number(item.maxStage) || 1,
      isFinal: true,
      evolvesTo: null
    };
  }

  function normalizeAccount(account) {
    if (!account) return null;
    account.totalPoints = Number(account.totalPoints) || 0;
    account.rankedPoints = Number(account.rankedPoints) || 0;
    account.pokeCoins = Number(account.pokeCoins) || 0;
    account.avatarId = getValidAvatarId(account.avatarId);
    account.ownedBanners = normalizeOwnedBanners(account.ownedBanners);
    const reqBanner = getValidBannerKey(account.equippedBanner);
    account.equippedBanner =
      reqBanner === "default" || account.ownedBanners.includes(reqBanner) ? reqBanner : "default";
    if (!account.collection || typeof account.collection !== "object") {
      account.collection = {};
    }

    // Enrich collection by evolution chainId; keep base & second forms once maxed
    const migrated = {};
    Object.values(account.collection).forEach((raw) => {
      if (!raw || !raw.id || raw.isKeptPreEvo) return;
      const meta = getCatalogEntryForItem(raw);
      const chainKey = meta.chainId;
      const obtainedAt = raw.obtainedAt || raw.firstHatchedAt || new Date(0).toISOString();
      const entry = {
        id: meta.id,
        name: meta.name,
        gen: meta.gen,
        types: meta.types,
        rarity: meta.rarity,
        chainId: chainKey,
        stage: meta.stage,
        maxStage: meta.maxStage,
        evolvesTo: meta.evolvesTo,
        count: Math.max(1, Number(raw.count) || 1),
        obtainedAt
      };
      const existing = migrated[chainKey];
      if (!existing || entry.stage > existing.stage) {
        migrated[chainKey] = entry;
      }
    });

    // For any chain evolved to its final stage, also keep its base & second forms in collection
    Object.values({ ...migrated }).forEach((topEntry) => {
      if (topEntry.stage >= topEntry.maxStage && topEntry.maxStage > 1 && typeof COLLECTIBLE_POKEMON !== "undefined") {
        const lowerForms = COLLECTIBLE_POKEMON.filter(
          (p) => p.chainId === topEntry.chainId && p.stage < topEntry.stage
        ).sort((a, b) => a.stage - b.stage);
        lowerForms.forEach((prev) => {
          const prevKey = `${topEntry.chainId}__s${prev.stage}`;
          if (!migrated[prevKey]) {
            migrated[prevKey] = {
              id: prev.id,
              name: prev.name,
              gen: prev.gen,
              types: prev.types,
              rarity: prev.rarity,
              chainId: prev.chainId,
              stage: prev.stage,
              maxStage: prev.maxStage,
              evolvesTo: prev.evolvesTo,
              count: 1,
              isKeptPreEvo: true,
              obtainedAt: topEntry.obtainedAt
            };
          }
        });
      }
    });
    account.collection = migrated;

    if (!Array.isArray(account.featuredIds)) {
      account.featuredIds = [];
    }
    const ownedIds = new Set(Object.values(account.collection).map((c) => c.id));
    const maxSlots = getMaxShowcaseSlots(account);
    account.featuredIds = account.featuredIds
      .map((id) => Number(id))
      .filter((id, idx, arr) => ownedIds.has(id) && arr.indexOf(id) === idx)
      .slice(0, maxSlots);

    return account;
  }

  function loadAccounts() {
    if (state.currentUser && state.cloudAccount) {
      return { [state.currentUser]: state.cloudAccount };
    }
    return {};
  }

  function saveAccounts(accounts) {
    if (state.currentUser && accounts && accounts[state.currentUser]) {
      state.cloudAccount = normalizeAccount(accounts[state.currentUser]);
      syncProfileToCloud(state.cloudAccount);
    }
  }

  function getActiveAccount() {
    if (!state.currentUser || !state.cloudAccount) return null;
    return normalizeAccount(state.cloudAccount);
  }

  function updateRankedModesAccess() {
    const isSignedIn = Boolean(getActiveAccount());
    const rankedLabels = {
      hard: "Start Ranked Hard",
      elite4: "Start Ranked Elite 4",
      odd: "Start Ranked Odd One Out",
      color: "Start Ranked Color Match"
    };

    if (els.rankedPackPill) {
      els.rankedPackPill.textContent = isSignedIn ? "4 Modes · Unlocked" : "🔒 Sign in to Unlock";
      els.rankedPackPill.className = `mode-pack__pill ${
        isSignedIn ? "mode-pack__pill--open" : "mode-pack__pill--locked"
      }`;
    }

    const packLockBadge = document.querySelector(".mode-packet__art-lock");
    if (packLockBadge) {
      packLockBadge.hidden = isSignedIn;
    }

    if (els.rankedCards) {
      els.rankedCards.forEach((card) => {
        card.classList.toggle("difficulty-card--locked", !isSignedIn);
        const lockOverlay = card.querySelector(".card-lock-overlay");
        if (lockOverlay) lockOverlay.hidden = isSignedIn;

        const pills = card.querySelectorAll(".difficulty-card__meta .meta-pill");
        if (pills.length >= 3) {
          pills[2].textContent = isSignedIn ? "🏆 Ranked" : "🔒 Locked";
        }
      });
    }

    if (els.rankedStartButtons) {
      els.rankedStartButtons.forEach((btn) => {
        const mode = btn.getAttribute("data-ranked-mode");
        btn.disabled = false;
        btn.classList.toggle("btn--locked", !isSignedIn);
        btn.classList.toggle("btn--ranked", isSignedIn);
        btn.textContent = isSignedIn
          ? rankedLabels[mode] || "Start Ranked"
          : "🔒 Sign in to Unlock";
      });
    }
  }

  function updateHeaderAccountUI() {
    const account = getActiveAccount();
    if (account) {
      const lvlInfo = getLevelInfo(account.totalPoints);
      markPermanentMasterIfEligible(account);
      const isMaster = isMyAccountMaster(account);
      const effectiveAvatar = getEffectiveAvatarId(account.avatarId);
      if (els.profileBtnAvatar) {
        els.profileBtnAvatar.innerHTML = renderAvatarInnerHtml(effectiveAvatar, "👤", "header-avatar-img");
        els.profileBtnAvatar.classList.toggle("is-master-avatar", isMaster);
      }
      els.profileBtnLabel.textContent = `${account.userId} · Lv.${lvlInfo.level}`;
      els.profileBtnLabel.classList.toggle("is-master-name", isMaster);
      els.profileBtn.title = `Signed in as ${account.userId} (Level ${lvlInfo.level} · ${account.totalPoints} XP, ${account.pokeCoins} PC)`;
      els.headerPcValue.textContent = String(account.pokeCoins);
    } else {
      if (els.profileBtnAvatar) {
        els.profileBtnAvatar.textContent = "👤";
        els.profileBtnAvatar.classList.remove("is-master-avatar");
      }
      els.profileBtnLabel.textContent = "Sign In";
      els.profileBtnLabel.classList.remove("is-master-name");
      els.profileBtn.title = "Sign in to save records & unlock Ranked Modes";
      els.headerPcValue.textContent = "0";
    }
    updateRankedModesAccess();
  }

  async function applySignedInSession(session) {
    if (!session || !session.user) {
      stopPresenceHeartbeat();
      state.authUser = null;
      state.currentUser = null;
      state.cloudAccount = null;
      updateHeaderAccountUI();
      updateDifficultyCards();
      if (!els.profileModal.hidden && !state.isRecoveryMode) {
        renderProfileAccountView();
      }
      return;
    }

    state.authUser = session.user;
    state.currentUser = session.user.id;
    state.cloudAccount = await fetchOrCreateCloudProfile(session.user);
    startPresenceHeartbeat();
    updateHeaderAccountUI();
    updateDifficultyCards();
    if (!els.profileModal.hidden && !state.isRecoveryMode) {
      renderProfileAccountView();
    }
  }

  function initProfile() {
    updateHeaderAccountUI();
    if (!supabaseClient) return;

    supabaseClient.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        state.isRecoveryMode = true;
        state.authUser = session?.user || null;
        openRecoveryModal();
        return;
      }

      if (event === "SIGNED_OUT") {
        state.isRecoveryMode = false;
        applySignedInSession(null);
        return;
      }

      if (session && session.user) {
        applySignedInSession(session);
      }
    });

    supabaseClient.auth
      .getSession()
      .then(({ data }) => {
        if (data && data.session) {
          applySignedInSession(data.session);
        }
      })
      .catch(() => {});
  }

  function setAuthMode(mode) {
    state.authMode = mode === "register" ? "register" : "login";
    const isRegister = state.authMode === "register";

    if (els.authTabs) {
      els.authTabs.classList.toggle("is-register", isRegister);
    }
    els.authTabLogin.classList.toggle("is-active", !isRegister);
    els.authTabLogin.setAttribute("aria-selected", String(!isRegister));
    els.authTabRegister.classList.toggle("is-active", isRegister);
    els.authTabRegister.setAttribute("aria-selected", String(isRegister));

    if (els.authUsernameField) {
      els.authUsernameField.classList.toggle("is-collapsed", !isRegister);
      els.authUsernameField.setAttribute("aria-hidden", String(!isRegister));
    }
    if (els.authForgotBtn) {
      els.authForgotBtn.hidden = isRegister;
    }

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

  function setAvatarPickerOpen(isOpen) {
    if (!els.profileAvatarPicker || !els.profileAvatarBtn) return;
    if (isOpen) setBannerPickerOpen(false);
    els.profileAvatarPicker.hidden = !isOpen;
    els.profileAvatarBtn.setAttribute("aria-expanded", String(isOpen));
  }

  function setBannerPickerOpen(isOpen) {
    if (!els.profileBannerPicker || !els.profileBannerBtn) return;
    if (isOpen && els.profileAvatarPicker) {
      els.profileAvatarPicker.hidden = true;
      if (els.profileAvatarBtn) els.profileAvatarBtn.setAttribute("aria-expanded", "false");
    }
    els.profileBannerPicker.hidden = !isOpen;
    els.profileBannerBtn.setAttribute("aria-expanded", String(isOpen));
  }

  function selectProfileBanner(bannerKey) {
    const clean = getValidBannerKey(bannerKey);
    const account = getActiveAccount();
    if (!account || !state.currentUser) return;
    const theme = BANNER_THEMES[clean];
    if (theme && theme.minRankedPoints && !hasPermanentMasterUnlocks(account)) return;
    if (clean !== "default" && !account.ownedBanners.includes(clean)) return;

    const accounts = loadAccounts();
    if (!accounts[state.currentUser]) return;
    accounts[state.currentUser].equippedBanner = clean;
    saveAccounts(accounts);
    renderProfileAccountView();
    if (els.shopModal && !els.shopModal.hidden) {
      renderBannerShop();
    }
    setBannerPickerOpen(false);
  }

  function renderProfileBannerOptions(account) {
    if (!els.profileBannerOptions || !account) return;
    els.profileBannerOptions.innerHTML = "";
    markPermanentMasterIfEligible(account);
    const isMaster = hasPermanentMasterUnlocks(account);
    const effectiveEquipped = getEffectiveBannerKey(account.equippedBanner);
    const available = ["default", ...account.ownedBanners];
    available.forEach((key) => {
      const theme = BANNER_THEMES[key];
      if (!theme) return;
      const isLockedMaster = Boolean(theme.minRankedPoints && !isMaster);
      const isSelected = !isLockedMaster && effectiveEquipped === key;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `banner-picker-option${isSelected ? " is-selected" : ""}${isLockedMaster ? " is-locked" : ""}`;
      btn.setAttribute("data-banner", key);
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(isSelected));
      btn.disabled = isLockedMaster;
      btn.title = isLockedMaster ? "Requires Master rank (5000+ pts & Top 10)" : `Equip ${theme.name}`;
      btn.innerHTML = `
        <span class="banner-gfx-layer" aria-hidden="true">${getBannerGraphicSvg(key)}</span>
        <span class="banner-picker-option__label">${isLockedMaster ? "🔒 " : ""}${theme.icon} ${escapeHtml(theme.name)}</span>
      `;
      if (!isLockedMaster) {
        btn.addEventListener("click", () => selectProfileBanner(key));
      }
      els.profileBannerOptions.appendChild(btn);
    });

    if (els.profileOpenBannerShopBtn) {
      const ownsAll = SHOP_BANNER_KEYS.every((k) => account.ownedBanners.includes(k));
      els.profileOpenBannerShopBtn.hidden = ownsAll;
    }
  }

  function selectProfileAvatar(avatarId) {
    const valid = getValidAvatarId(avatarId);
    const meta = getAvatarMeta(valid);
    const account = getActiveAccount();
    if (!valid || !meta || !account || !state.currentUser) return;
    const reqPts = Number(meta.minRankedPoints) || 0;
    if (meta.requiresMasterTop10 ? !hasPermanentMasterUnlocks(account) : (reqPts && (Number(account.rankedPoints) || 0) < reqPts)) return;

    const accounts = loadAccounts();
    if (!accounts[state.currentUser]) return;
    accounts[state.currentUser].avatarId = valid;
    saveAccounts(accounts);
    updateHeaderAccountUI();
    renderProfileAccountView();
    setAvatarPickerOpen(false);
  }

  function renderProfileAvatarOptions(selectedAvatarId, account) {
    if (!els.profileAvatarOptions) return;
    markPermanentMasterIfEligible(account);
    const isMaster = hasPermanentMasterUnlocks(account);
    const rankedPts = account ? (Number(account.rankedPoints) || 0) : 0;
    const effectiveSelected = getEffectiveAvatarId(selectedAvatarId);
    els.profileAvatarOptions.innerHTML = "";
    PROFILE_AVATARS.forEach((avatar) => {
      const reqPts = Number(avatar.minRankedPoints) || 0;
      const isLocked = Boolean(avatar.requiresMasterTop10 ? !isMaster : (reqPts && rankedPts < reqPts));
      const isSelected = !isLocked && Number(effectiveSelected) === avatar.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `avatar-picker-option${isSelected ? " is-selected" : ""}${reqPts ? " avatar-picker-option--master" : ""}${isLocked ? " is-locked" : ""}`;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(isSelected));
      btn.setAttribute("data-avatar-id", String(avatar.id));
      btn.disabled = isLocked;
      btn.title = isLocked
        ? `Requires Master rank (5000+ pts & Top 10) to unlock ${avatar.name}`
        : `Use ${avatar.name} as your profile icon`;
      btn.innerHTML = `
        <img class="avatar-picker-option__img" src="${getPokemonArtworkUrl(avatar.id)}" alt="${escapeHtml(avatar.name)}" />
        <span class="avatar-picker-option__name">${isLocked ? "🔒 " : reqPts ? "👑 " : ""}${escapeHtml(avatar.name)}</span>
        ${reqPts ? `<span class="avatar-picker-option__tag">${isLocked ? "5000+ & Top 10" : "Master"}</span>` : ""}
      `;
      if (!isLocked) {
        btn.addEventListener("click", () => selectProfileAvatar(avatar.id));
      }
      els.profileAvatarOptions.appendChild(btn);
    });
  }

  function renderProfileAccountView() {
    const account = getActiveAccount();
    if (!account) {
      setAvatarPickerOpen(false);
      setBannerPickerOpen(false);
      els.profileAuthView.hidden = false;
      els.profileAccountView.hidden = true;
      return;
    }

    els.profileAuthView.hidden = true;
    els.profileAccountView.hidden = false;

    const totalXp = account.totalPoints;
    const lvlInfo = getLevelInfo(totalXp);

    const isMaster = isMyAccountMaster(account);
    const effectiveAvatarId = getEffectiveAvatarId(account.avatarId, account.rankedPoints, state.myLeaderboardRank);
    const effectiveBanner = getEffectiveBannerKey(account.equippedBanner, account.rankedPoints, state.myLeaderboardRank);

    if (els.profileAvatarContent) {
      els.profileAvatarContent.innerHTML = renderAvatarInnerHtml(effectiveAvatarId, "🧢", "profile-avatar-img");
    }
    if (els.profileAvatarBtn) {
      els.profileAvatarBtn.classList.toggle("is-master-avatar", isMaster);
    }
    if (els.profileSummaryCard) {
      els.profileSummaryCard.setAttribute("data-banner", effectiveBanner);
    }
    if (els.profileSummaryGfx) {
      els.profileSummaryGfx.innerHTML = getBannerGraphicSvg(effectiveBanner);
    }
    renderProfileAvatarOptions(account.avatarId, account);
    renderProfileBannerOptions(account);

    els.profileUserIdDisplay.textContent = account.userId;
    els.profileUserIdDisplay.classList.toggle("is-master-name", isMaster);
    els.profileTierLabel.textContent = `Level ${lvlInfo.level}`;
    els.profileTotalPoints.textContent = String(totalXp);
    els.profilePcBalance.textContent = String(account.pokeCoins);

    if (!lvlInfo.isMaxLevel) {
      els.tierProgressText.textContent = `Level ${lvlInfo.level} → Level ${lvlInfo.level + 1} (${lvlInfo.xpIntoLevel} / ${lvlInfo.xpNeededForNext} XP)`;
      els.tierProgressPct.textContent = `${lvlInfo.progressPct}%`;
      els.tierProgressFill.style.width = `${lvlInfo.progressPct}%`;
      els.tierProgressFill.classList.remove("is-max-level");
    } else {
      els.tierProgressText.textContent = "Max Level 100 Reached!";
      els.tierProgressPct.textContent = "100%";
      els.tierProgressFill.style.width = "100%";
      els.tierProgressFill.classList.add("is-max-level");
    }

    // Ranked Badges (Only badge set in Profile)
    const rankedPts = Number(account.rankedPoints) || 0;
    if (els.profileRankedPoints) {
      els.profileRankedPoints.textContent = `${rankedPts} Ranked Points`;
    }
    if (els.rankedBadgesGrid && typeof RANKED_BADGES !== "undefined") {
      els.rankedBadgesGrid.innerHTML = "";
      RANKED_BADGES.forEach((badge) => {
        const reqPts = badge.minXp ?? badge.minPoints;
        const isMasterBadge = badge.key === "ranked-master";
        const unlocked = isMasterBadge ? isMaster : rankedPts >= reqPts;
        const reqText = unlocked ? "Unlocked" : isMasterBadge ? `${reqPts}+ & Top 10` : `${reqPts} pts`;
        const card = document.createElement("div");
        card.className = `tier-badge tier-badge--${badge.key} ${unlocked ? "is-unlocked" : "is-locked"}`;
        card.innerHTML = `
          <span class="tier-badge__icon" aria-hidden="true">${badge.icon}</span>
          <span class="tier-badge__name">${escapeHtml(badge.name)}</span>
          <span class="tier-badge__req">${reqText}</span>
        `;
        els.rankedBadgesGrid.appendChild(card);
      });
    }

    // Collection Summary by Rarity
    const entries = Object.values(account.collection);
    const countsByRarity = { common: 0, epic: 0, rare: 0, legendary: 0, mythical: 0 };
    entries.forEach((item) => {
      const r = countsByRarity[item.rarity] !== undefined ? item.rarity : "common";
      countsByRarity[r] += 1;
    });

    els.profileCollectionTotal.textContent = `${entries.length} Total`;
    els.profileRarityCounts.innerHTML = "";
    ["common", "epic", "rare", "legendary", "mythical"].forEach((rarityKey) => {
      const chip = document.createElement("span");
      chip.className = `rarity-stat-chip rarity-pill--${rarityKey}`;
      chip.textContent = `${RARITY_META[rarityKey].label}: ${countsByRarity[rarityKey]}`;
      els.profileRarityCounts.appendChild(chip);
    });

    // Tier-Gated 4-Slot Featured Pokémon Showcase (2 base, 3 Diamond, 4 Master)
    const maxSlots = getMaxShowcaseSlots(account);
    const byId = new Map(entries.map((e) => [e.id, e]));
    const featured = (account.featuredIds || [])
      .map((id) => byId.get(id))
      .filter(Boolean)
      .slice(0, maxSlots);

    if (els.profileShowcaseHeading) {
      els.profileShowcaseHeading.textContent = `Featured Pokémon (${maxSlots}/4)`;
    }
    els.profileEditShowcaseBtn.textContent = `Choose (${maxSlots})`;
    els.profileEditShowcaseBtn.disabled = entries.length === 0;
    els.profileShowcaseGrid.innerHTML = "";

    for (let i = 0; i < 4; i += 1) {
      const slot = document.createElement("button");
      slot.type = "button";

      if (i >= maxSlots) {
        const slotCost = FEATURED_SLOT_COSTS[i] || 1000;
        const isNextToUnlock = i === maxSlots;
        const canAffordSlot = isNextToUnlock && account.pokeCoins >= slotCost;
        slot.className = `showcase-slot showcase-slot--locked${canAffordSlot ? " showcase-slot--purchasable" : ""}`;
        slot.disabled = !canAffordSlot;
        slot.title = !isNextToUnlock
          ? `Unlock Slot 3 first`
          : canAffordSlot
            ? `Unlock Slot ${i + 1} for ${slotCost} PC`
            : `Need ${slotCost} PC to unlock Slot ${i + 1}`;
        slot.innerHTML = `
          <span class="showcase-slot__lock" aria-hidden="true">${canAffordSlot ? "🪙" : "🔒"}</span>
          <span class="showcase-slot__lock-tier">${!isNextToUnlock ? `Slot ${i + 1}` : canAffordSlot ? `Buy ${slotCost} PC` : `${slotCost} PC`}</span>
          <span class="showcase-slot__hint">${!isNextToUnlock ? "Unlock Slot 3 first" : canAffordSlot ? `Unlock Slot ${i + 1}` : `Need ${slotCost} PC`}</span>
        `;
        if (canAffordSlot) {
          slot.addEventListener("click", () => handleBuyFeaturedSlot(i));
        }
        els.profileShowcaseGrid.appendChild(slot);
        continue;
      }

      const poke = featured[i];
      if (poke) {
        const primaryType = (poke.types && poke.types[0] ? poke.types[0] : "Normal").toLowerCase();
        const typeClass = poke.rarity === "mythical" ? "type-bg--mythical" : `type-bg--${primaryType}`;
        const sheenClass =
          poke.rarity === "legendary" || poke.rarity === "mythical"
            ? " surface-sheen"
            : "";
        slot.className = `showcase-slot showcase-slot--filled ${typeClass} showcase-slot--${poke.rarity}${sheenClass}`;
        slot.title = `Change featured Pokémon (${poke.name})`;
        slot.innerHTML = `
          <img class="showcase-slot__img" src="${getPokemonArtworkUrl(poke.id)}" alt="${escapeHtml(poke.name)}" decoding="async" />
          <span class="showcase-slot__name">${escapeHtml(poke.name)}</span>
          <span class="rarity-dot rarity-pill--${poke.rarity}">${escapeHtml(RARITY_META[poke.rarity]?.label || poke.rarity)}</span>
        `;
      } else {
        slot.className = "showcase-slot showcase-slot--empty";
        slot.title = entries.length > 0 ? "Pick a Pokémon from your collection" : "Collect Pokémon first";
        slot.innerHTML = `
          <span class="showcase-slot__plus">+</span>
          <span class="showcase-slot__hint">${entries.length > 0 ? "Add" : "Empty"}</span>
        `;
      }
      slot.addEventListener("click", () => {
        if (entries.length === 0) return;
        closeProfileModal();
        openCollectionModal({ pickerMode: true });
      });
      els.profileShowcaseGrid.appendChild(slot);
    }
  }

  function showOtpMessage(msg, isError = true) {
    if (!els.otpMessage) return;
    els.otpMessage.textContent = msg;
    els.otpMessage.className = `auth-message ${isError ? "auth-message--error" : "auth-message--success"}`;
    els.otpMessage.hidden = false;
  }

  function clearOtpMessage() {
    if (!els.otpMessage) return;
    els.otpMessage.textContent = "";
    els.otpMessage.hidden = true;
  }

  function openOtpView(email) {
    if (els.profileAuthView) els.profileAuthView.hidden = true;
    if (els.profileAccountView) els.profileAccountView.hidden = true;
    if (els.profileRecoveryView) els.profileRecoveryView.hidden = true;
    if (els.profileOtpView) els.profileOtpView.hidden = false;
    if (els.otpEmailDisplay) els.otpEmailDisplay.textContent = email;
    if (els.otpCodeInput) {
      els.otpCodeInput.value = "";
      els.otpCodeInput.focus();
    }
    clearOtpMessage();
  }

  function openRecoveryModal() {
    if (els.profileAuthView) els.profileAuthView.hidden = true;
    if (els.profileOtpView) els.profileOtpView.hidden = true;
    if (els.profileAccountView) els.profileAccountView.hidden = true;
    if (els.profileRecoveryView) els.profileRecoveryView.hidden = false;
    if (els.recoveryMessage) {
      els.recoveryMessage.textContent = "";
      els.recoveryMessage.hidden = true;
    }
    if (els.recoveryNewPassword) els.recoveryNewPassword.value = "";
    els.profileModal.hidden = false;
    syncBodyScrollLock();
  }

  function openProfileModal(promptMessage) {
    refreshMyLeaderboardRank();
    clearAuthMessage();
    clearOtpMessage();
    if (els.profileRecoveryView) els.profileRecoveryView.hidden = true;
    if (els.profileOtpView) els.profileOtpView.hidden = true;
    state.isRecoveryMode = false;

    if (getActiveAccount()) {
      renderProfileAccountView();
    } else {
      setAuthMode(state.authMode);
      els.profileAuthView.hidden = false;
      els.profileAccountView.hidden = true;
      if (typeof promptMessage === "string" && promptMessage) {
        showAuthMessage(promptMessage, false);
      }
    }
    els.profileModal.hidden = false;
    syncBodyScrollLock();
  }

  function closeProfileModal() {
    els.profileModal.hidden = true;
    syncBodyScrollLock();
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();
    clearAuthMessage();

    if (!supabaseClient) {
      showAuthMessage("Online service is unavailable right now. Please refresh and try again.");
      return;
    }

    const email = els.authEmail ? els.authEmail.value.trim() : "";
    const password = els.authPassword.value;
    const rawUsername = els.authUserId ? els.authUserId.value.trim() : "";

    if (!email || !email.includes("@")) {
      showAuthMessage("Please enter a valid email address.");
      if (els.authEmail) els.authEmail.focus();
      return;
    }

    if (password.length < 6) {
      showAuthMessage("Password must be at least 6 characters.");
      els.authPassword.focus();
      return;
    }

    if (state.authMode === "register" && rawUsername.length < 2) {
      showAuthMessage("Trainer Name must be at least 2 characters.");
      if (els.authUserId) els.authUserId.focus();
      return;
    }

    els.authSubmitBtn.disabled = true;
    els.authSubmitBtn.textContent =
      state.authMode === "register" ? "Creating account..." : "Signing in...";

    try {
      if (state.authMode === "register") {
        // Check case-insensitive Trainer Name availability before creating account
        const { data: isAvailable, error: checkError } = await supabaseClient.rpc(
          "is_username_available",
          { requested_name: rawUsername }
        );

        if (!checkError && isAvailable === false) {
          showAuthMessage(
            `"${rawUsername}" is already taken (Trainer Names are not case-sensitive). Please choose a different name.`
          );
          if (els.authUserId) els.authUserId.focus();
          return;
        }

        const { data, error } = await supabaseClient.auth.signUp({
          email,
          password,
          options: {
            data: { username: rawUsername },
            emailRedirectTo: getAuthRedirectUrl()
          }
        });

        if (error) {
          showAuthMessage(error.message || "Could not create account.");
          return;
        }

        if (data && data.session) {
          await applySignedInSession(data.session);
          if (els.authUserId) els.authUserId.value = "";
          if (els.authEmail) els.authEmail.value = "";
          els.authPassword.value = "";
          renderProfileAccountView();
        } else {
          // Open inline OTP verification step for instant account creation
          state.pendingOtpEmail = email;
          state.pendingOtpUsername = rawUsername;
          els.authPassword.value = "";
          openOtpView(email);
        }
      } else {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email,
          password
        });

        if (error) {
          showAuthMessage(error.message || "Invalid email or password.");
          return;
        }

        if (data && data.session) {
          await applySignedInSession(data.session);
        }
        if (els.authEmail) els.authEmail.value = "";
        els.authPassword.value = "";
        renderProfileAccountView();
      }
    } catch {
      showAuthMessage("Network error. Please check your connection and try again.");
    } finally {
      els.authSubmitBtn.disabled = false;
      els.authSubmitBtn.textContent =
        state.authMode === "register" ? "Create Account" : "Sign In";
    }
  }

  async function handleOtpVerifySubmit(event) {
    event.preventDefault();
    clearOtpMessage();

    if (!supabaseClient || !state.pendingOtpEmail) {
      showOtpMessage("Session expired. Please go back and try signing up again.");
      return;
    }

    const cleanCode = (els.otpCodeInput ? els.otpCodeInput.value : "").replace(/\D/g, "");
    if (cleanCode.length < 4 || cleanCode.length > 10) {
      showOtpMessage("Please enter the verification code from your email.");
      if (els.otpCodeInput) els.otpCodeInput.focus();
      return;
    }

    els.otpVerifyBtn.disabled = true;
    els.otpVerifyBtn.textContent = "Verifying...";

    try {
      const { data, error } = await supabaseClient.auth.verifyOtp({
        email: state.pendingOtpEmail,
        token: cleanCode,
        type: "signup"
      });

      if (error) {
        showOtpMessage(error.message || "Invalid or expired code. Please try again.");
        return;
      }

      if (data && data.session) {
        await applySignedInSession(data.session);
        state.pendingOtpEmail = "";
        state.pendingOtpUsername = "";
        if (els.profileOtpView) els.profileOtpView.hidden = true;
        if (els.authUserId) els.authUserId.value = "";
        if (els.authEmail) els.authEmail.value = "";
        renderProfileAccountView();
      } else {
        showOtpMessage("Code verified! Please sign in with your email and password.", false);
      }
    } catch {
      showOtpMessage("Network error while verifying code. Please try again.");
    } finally {
      els.otpVerifyBtn.disabled = false;
      els.otpVerifyBtn.textContent = "Verify & Create Account";
    }
  }

  async function handleOtpResend() {
    clearOtpMessage();
    if (!supabaseClient || !state.pendingOtpEmail) return;

    els.otpResendBtn.disabled = true;
    try {
      const { error } = await supabaseClient.auth.resend({
        type: "signup",
        email: state.pendingOtpEmail
      });
      if (error) {
        showOtpMessage(error.message || "Could not resend code. Please wait a minute and try again.");
      } else {
        showOtpMessage(`A new verification code has been sent to ${state.pendingOtpEmail}.`, false);
      }
    } catch {
      showOtpMessage("Network error resending code. Please try again.");
    } finally {
      els.otpResendBtn.disabled = false;
    }
  }

  function handleOtpBack() {
    clearOtpMessage();
    if (els.profileOtpView) els.profileOtpView.hidden = true;
    if (els.profileAuthView) els.profileAuthView.hidden = false;
    setAuthMode("register");
  }



  async function handleForgotPassword() {
    clearAuthMessage();
    if (!supabaseClient) {
      showAuthMessage("Online service is unavailable right now.");
      return;
    }

    const email = els.authEmail ? els.authEmail.value.trim() : "";
    if (!email || !email.includes("@")) {
      showAuthMessage("Enter your account email above first, then click Forgot password.");
      if (els.authEmail) els.authEmail.focus();
      return;
    }

    if (els.authForgotBtn) els.authForgotBtn.disabled = true;
    try {
      const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo: getAuthRedirectUrl()
      });
      if (error) {
        showAuthMessage(error.message || "Could not send password reset email.");
      } else {
        showAuthMessage(
          `Password reset link sent to ${email}! Check your inbox to set a new password.`,
          false
        );
      }
    } catch {
      showAuthMessage("Network error sending reset email. Please try again.");
    } finally {
      if (els.authForgotBtn) els.authForgotBtn.disabled = false;
    }
  }

  async function handlePasswordRecoverySubmit(event) {
    event.preventDefault();
    if (!supabaseClient || !els.recoveryNewPassword) return;

    const newPassword = els.recoveryNewPassword.value;
    if (newPassword.length < 6) {
      els.recoveryMessage.textContent = "New password must be at least 6 characters.";
      els.recoveryMessage.className = "auth-message auth-message--error";
      els.recoveryMessage.hidden = false;
      els.recoveryNewPassword.focus();
      return;
    }

    els.recoverySubmitBtn.disabled = true;
    els.recoverySubmitBtn.textContent = "Updating...";
    try {
      const { error } = await supabaseClient.auth.updateUser({ password: newPassword });
      if (error) {
        els.recoveryMessage.textContent = error.message || "Could not update password.";
        els.recoveryMessage.className = "auth-message auth-message--error";
        els.recoveryMessage.hidden = false;
        return;
      }

      state.isRecoveryMode = false;
      if (els.profileRecoveryView) els.profileRecoveryView.hidden = true;
      const { data } = await supabaseClient.auth.getSession();
      if (data && data.session) {
        await applySignedInSession(data.session);
        renderProfileAccountView();
      } else {
        setAuthMode("login");
        els.profileAuthView.hidden = false;
        showAuthMessage("Password updated! You can now sign in with your new password.", false);
      }
    } catch {
      els.recoveryMessage.textContent = "Network error updating password. Please try again.";
      els.recoveryMessage.className = "auth-message auth-message--error";
      els.recoveryMessage.hidden = false;
    } finally {
      els.recoverySubmitBtn.disabled = false;
      els.recoverySubmitBtn.textContent = "Update Password";
    }
  }

  async function handleLogout() {
    if (supabaseClient) {
      try {
        await supabaseClient.auth.signOut();
      } catch {
        // Ignore signOut errors and clear client state anyway
      }
    }
    state.authUser = null;
    state.currentUser = null;
    state.cloudAccount = null;
    state.isRecoveryMode = false;
    updateHeaderAccountUI();
    updateDifficultyCards();
    setAuthMode("login");
    renderProfileAccountView();
  }

  function rewardActiveAccount(earnedXp, earnedPC, earnedRankedPoints = 0) {
    if (!state.currentUser || !state.cloudAccount) return null;
    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account) return null;

    const prevXp = account.totalPoints;
    const prevLevel = getLevelInfo(prevXp).level;

    const safeXp = Math.max(0, Number(earnedXp) || 0);
    const deltaRankedPts = Number(earnedRankedPoints) || 0;
    const safePc = Math.max(0, Number(earnedPC) || 0);

    account.totalPoints = Math.max(0, prevXp + safeXp);
    account.rankedPoints = Math.max(0, (Number(account.rankedPoints) || 0) + deltaRankedPts);
    account.pokeCoins += safePc;
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();

    const newLevel = getLevelInfo(account.totalPoints).level;

    return {
      userId: account.userId,
      earnedXp: safeXp,
      earnedRankedPoints: deltaRankedPts,
      totalXp: account.totalPoints,
      rankedPoints: account.rankedPoints,
      prevLevel,
      newLevel,
      leveledUp: newLevel > prevLevel,
      earnedPC: safePc,
      pokeCoins: account.pokeCoins
    };
  }

  let myRankFetchInFlight = false;
  async function refreshMyLeaderboardRank() {
    if (!supabaseClient || !state.authUser || myRankFetchInFlight) return;
    myRankFetchInFlight = true;
    try {
      const { data, error } = await supabaseClient.rpc("get_ranked_leaderboard");
      if (error || !Array.isArray(data)) return;
      const idx = data.findIndex((r) => r && r.id === state.authUser.id);
      const nextRank = idx >= 0 ? idx + 1 : null;
      const changed = state.myLeaderboardRank !== nextRank;
      state.myLeaderboardRank = nextRank;
      if (changed) {
        updateHeaderAccountUI();
        if (els.profileModal && !els.profileModal.hidden) renderProfileAccountView();
        if (els.shopModal && !els.shopModal.hidden) renderBannerShop();
      }
    } catch {
      // Ignore silent rank check errors
    } finally {
      myRankFetchInFlight = false;
    }
  }

  function getHighestRankedBadge(rankedPts, leaderboardRank) {
    if (typeof RANKED_BADGES === "undefined" || !Array.isArray(RANKED_BADGES)) return null;
    let best = null;
    RANKED_BADGES.forEach((b) => {
      const req = b.minXp ?? b.minPoints;
      if (b.key === "ranked-master") {
        if (isMasterRank(rankedPts, leaderboardRank)) best = b;
      } else if (rankedPts >= req) {
        best = b;
      }
    });
    return best;
  }

  let leaderboardTimerId = null;
  let leaderboardFetchInFlight = false;

  function stopLeaderboardAutoRefresh() {
    if (leaderboardTimerId) {
      clearInterval(leaderboardTimerId);
      leaderboardTimerId = null;
    }
  }

  async function renderLeaderboard(options = {}) {
    const silent = Boolean(options && options.silent);
    if (!els.leaderboardList || !els.leaderboardStatus) return;
    if (leaderboardFetchInFlight) return;

    if (!silent) {
      els.leaderboardList.innerHTML = "";
      els.leaderboardStatus.textContent = "Loading Top 20 Trainers...";
      els.leaderboardStatus.hidden = false;
    }

    if (!supabaseClient) {
      if (!silent) {
        els.leaderboardStatus.textContent = "Online service is unavailable right now.";
      }
      return;
    }

    leaderboardFetchInFlight = true;
    try {
      const { data, error } = await supabaseClient.rpc("get_ranked_leaderboard");
      if (error) {
        if (!silent) {
          els.leaderboardStatus.textContent =
            "Leaderboard not ready yet. Run the Leaderboard SQL in Supabase first.";
        }
        return;
      }

      const rows = Array.isArray(data) ? data : [];
      if (rows.length === 0) {
        els.leaderboardList.innerHTML = "";
        els.leaderboardStatus.textContent = "No Trainer accounts yet. Be the first on the board!";
        els.leaderboardStatus.hidden = false;
        return;
      }

      els.leaderboardStatus.hidden = true;
      const myId = state.authUser ? state.authUser.id : null;

      // In-place DOM reconciliation keyed by userId so animated banners never restart on 2s silent refresh
      const existingById = new Map();
      Array.from(els.leaderboardList.children).forEach((child) => {
        if (child.dataset && child.dataset.userId) {
          existingById.set(child.dataset.userId, child);
        }
      });

      const activeIds = new Set();

      rows.forEach((row, idx) => {
        const rowId = String(row.id || `row_${idx}`);
        activeIds.add(rowId);

        const rank = idx + 1;
        const pts = Math.max(0, Number(row.ranked_xp) || 0);
        const xp = Math.max(0, Number(row.xp) || 0);
        const lvl = getLevelInfo(xp).level;
        const isMe = Boolean(myId && row.id === myId);
        if (isMe) state.myLeaderboardRank = rank;
        const isMaster = isMasterRank(pts, rank);
        const badge = getHighestRankedBadge(pts, rank);
        const rankLabel = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;
        const rawAvatarId = isMe && state.cloudAccount
          ? (state.cloudAccount.avatarId ?? row.avatar_id)
          : row.avatar_id;
        const avatarId = getEffectiveAvatarId(rawAvatarId, pts, rank);
        const rawBanner = isMe && state.cloudAccount
          ? (state.cloudAccount.equippedBanner ?? row.equipped_banner)
          : row.equipped_banner;
        const rowBanner = getEffectiveBannerKey(rawBanner, pts, rank);
        const lastSeenMs = row.last_seen_at ? Date.parse(row.last_seen_at) : NaN;
        const isOnline = isMe || (Number.isFinite(lastSeenMs) && (Date.now() - lastSeenMs) <= ONLINE_THRESHOLD_MS);
        const avatarInner = renderAvatarInnerHtml(avatarId, "🧢", "leaderboard-avatar-img");
        const username = row.username || "Trainer";

        const profilePayload = {
          id: row.id,
          username,
          xp,
          ranked_xp: pts,
          avatar_id: avatarId,
          equipped_banner: rowBanner,
          isOnline,
          isMe
        };

        let li = existingById.get(rowId);
        const rowClass = `leaderboard-row leaderboard-row--clickable${rank <= 3 ? ` leaderboard-row--top${rank}` : ""}${isMe ? " is-me" : ""}`;

        if (!li) {
          li = document.createElement("li");
          li.dataset.userId = rowId;
          li.dataset.bannerKey = rowBanner;
          li.dataset.avatarKey = String(avatarId || "");
          li.className = rowClass;
          li.setAttribute("role", "button");
          li.setAttribute("tabindex", "0");
          li.setAttribute("aria-label", `View ${username}'s profile`);
          if (rowBanner !== "default") {
            li.setAttribute("data-banner", rowBanner);
          }
          li.innerHTML = `${
            rowBanner !== "default"
              ? `<span class="banner-gfx-layer" aria-hidden="true">${getBannerGraphicSvg(rowBanner)}</span>`
              : ""
          }
            <span class="leaderboard-rank">${rankLabel}</span>
            <span class="leaderboard-avatar-wrap">
              <span class="leaderboard-avatar${isMaster ? " is-master-avatar" : ""}" aria-hidden="true">${avatarInner}</span>
              <span class="leaderboard-online-dot" title="Active now" aria-label="Online"${isOnline ? "" : " hidden"}></span>
            </span>
            <div class="leaderboard-player">
              <span class="leaderboard-name${isMaster ? " is-master-name" : ""}">${escapeHtml(username)}${isMe ? ' <span class="leaderboard-you-tag">You</span>' : ""}</span>
              <span class="leaderboard-sub">Lv.${lvl}${badge ? ` · ${badge.icon} ${escapeHtml(badge.name)}` : ""}</span>
            </div>
            <div class="leaderboard-score">
              <span class="leaderboard-pts">${pts}</span>
              <span class="leaderboard-pts-unit">pts</span>
            </div>
          `;
          li._lbPayload = profilePayload;
          li._lbRank = rank;
          const openHandler = () => openPublicProfileModal(li._lbPayload, li._lbRank);
          li.addEventListener("click", openHandler);
          li.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openHandler();
            }
          });
        } else {
          // Update existing row in place WITHOUT touching animated banner SVG if banner is unchanged
          if (li.className !== rowClass) li.className = rowClass;
          li.setAttribute("aria-label", `View ${username}'s profile`);
          li._lbPayload = profilePayload;
          li._lbRank = rank;

          if (li.dataset.bannerKey !== rowBanner) {
            li.dataset.bannerKey = rowBanner;
            const oldLayer = li.querySelector(".banner-gfx-layer");
            if (rowBanner === "default") {
              li.removeAttribute("data-banner");
              if (oldLayer) oldLayer.remove();
            } else {
              li.setAttribute("data-banner", rowBanner);
              if (oldLayer) {
                oldLayer.innerHTML = getBannerGraphicSvg(rowBanner);
              } else {
                const layer = document.createElement("span");
                layer.className = "banner-gfx-layer";
                layer.setAttribute("aria-hidden", "true");
                layer.innerHTML = getBannerGraphicSvg(rowBanner);
                li.prepend(layer);
              }
            }
          }

          const rankEl = li.querySelector(".leaderboard-rank");
          if (rankEl && rankEl.textContent !== rankLabel) rankEl.textContent = rankLabel;

          const avatarEl = li.querySelector(".leaderboard-avatar");
          if (avatarEl) {
            avatarEl.classList.toggle("is-master-avatar", isMaster);
            const nextAvatarKey = String(avatarId || "");
            if (li.dataset.avatarKey !== nextAvatarKey) {
              li.dataset.avatarKey = nextAvatarKey;
              avatarEl.innerHTML = avatarInner;
            }
          }

          const dotEl = li.querySelector(".leaderboard-online-dot");
          if (dotEl) dotEl.hidden = !isOnline;

          const nameEl = li.querySelector(".leaderboard-name");
          const expectedNameHtml = `${escapeHtml(username)}${isMe ? ' <span class="leaderboard-you-tag">You</span>' : ""}`;
          if (nameEl) {
            nameEl.classList.toggle("is-master-name", isMaster);
            if (nameEl.innerHTML !== expectedNameHtml) nameEl.innerHTML = expectedNameHtml;
          }

          const subEl = li.querySelector(".leaderboard-sub");
          const expectedSub = `Lv.${lvl}${badge ? ` · ${badge.icon} ${badge.name}` : ""}`;
          if (subEl && subEl.textContent !== expectedSub) subEl.textContent = expectedSub;

          const ptsEl = li.querySelector(".leaderboard-pts");
          const ptsStr = String(pts);
          if (ptsEl && ptsEl.textContent !== ptsStr) ptsEl.textContent = ptsStr;
        }

        const currentAtIdx = els.leaderboardList.children[idx];
        if (currentAtIdx !== li) {
          els.leaderboardList.insertBefore(li, currentAtIdx || null);
        }
      });

      // Remove any rows no longer in Top 20
      Array.from(els.leaderboardList.children).forEach((child) => {
        if (!child.dataset || !activeIds.has(child.dataset.userId)) {
          child.remove();
        }
      });
      if (myId && !rows.some((r) => r.id === myId)) {
        state.myLeaderboardRank = null;
      }
      updateHeaderAccountUI();
    } catch {
      if (!silent) {
        els.leaderboardStatus.textContent = "Could not load leaderboard. Check your connection and try again.";
      }
    } finally {
      leaderboardFetchInFlight = false;
    }
  }

  function openLeaderboardModal() {
    els.leaderboardModal.hidden = false;
    syncBodyScrollLock();
    renderLeaderboard({ silent: false });
    stopLeaderboardAutoRefresh();
    leaderboardTimerId = setInterval(() => {
      if (!els.leaderboardModal.hidden) {
        renderLeaderboard({ silent: true });
      }
    }, LEADERBOARD_REFRESH_MS);
  }

  function closeLeaderboardModal() {
    stopLeaderboardAutoRefresh();
    els.leaderboardModal.hidden = true;
    syncBodyScrollLock();
  }

  function renderPublicProfileSummary(profile, rank) {
    const xp = Math.max(0, Number(profile.xp) || 0);
    const rankedPts = Math.max(0, Number(profile.ranked_xp) || 0);
    const lvlInfo = getLevelInfo(xp);
    const isMaster = isMasterRank(rankedPts, rank);
    const bannerKey = getEffectiveBannerKey(profile.equipped_banner, rankedPts, rank);
    const avatarId = getEffectiveAvatarId(profile.avatar_id, rankedPts, rank);
    const badge = getHighestRankedBadge(rankedPts, rank);
    const rankEmoji = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : "🏆";

    if (els.publicProfileSummaryCard) {
      els.publicProfileSummaryCard.setAttribute("data-banner", bannerKey);
    }
    if (els.publicProfileSummaryGfx) {
      els.publicProfileSummaryGfx.innerHTML = getBannerGraphicSvg(bannerKey);
    }
    if (els.publicProfileAvatar) {
      els.publicProfileAvatar.innerHTML = renderAvatarInnerHtml(avatarId, "🧢", "profile-avatar-img");
      els.publicProfileAvatar.classList.toggle("is-master-avatar", isMaster);
    }
    if (els.publicProfileOnlineDot) {
      els.publicProfileOnlineDot.hidden = !profile.isOnline;
    }
    if (els.publicProfileName) {
      els.publicProfileName.textContent = profile.username || "Trainer";
      els.publicProfileName.classList.toggle("is-master-name", isMaster);
    }
    if (els.publicProfileLevel) {
      els.publicProfileLevel.textContent = `Level ${lvlInfo.level}`;
    }
    if (els.publicProfileXp) {
      els.publicProfileXp.textContent = String(xp);
    }

    if (els.publicProfileBadgeRow) {
      const badgeIcon = badge ? badge.icon : "🛡️";
      const badgeName = badge ? badge.name : "Unranked";
      const badgeClass = badge ? `tier-badge--${badge.key} is-unlocked` : "is-unranked";
      els.publicProfileBadgeRow.className = `public-single-badge-row ${badgeClass}`;
      els.publicProfileBadgeRow.innerHTML = `
        <div class="public-single-badge-left">
          <span class="public-single-badge-icon" aria-hidden="true">${badgeIcon}</span>
          <div class="public-single-badge-meta">
            <span class="public-single-badge-name">${escapeHtml(badgeName)}</span>
            <span class="public-single-badge-pts">${rankedPts} Ranked Points</span>
          </div>
        </div>
        <div class="public-single-badge-rank">
          <span class="public-rank-pill">${rankEmoji} Rank #${rank}</span>
        </div>
      `;
    }
  }

  function renderPublicProfileCollection(rawCollection, rawFeaturedIds, xp) {
    if (!els.publicProfileExtra) return;
    const tempAccount = normalizeAccount({
      totalPoints: xp,
      collection: rawCollection && typeof rawCollection === "object" ? rawCollection : {},
      featuredIds: Array.isArray(rawFeaturedIds) ? rawFeaturedIds : []
    });

    const entries = Object.values(tempAccount.collection);
    const countsByRarity = { common: 0, epic: 0, rare: 0, legendary: 0, mythical: 0 };
    entries.forEach((item) => {
      const r = countsByRarity[item.rarity] !== undefined ? item.rarity : "common";
      countsByRarity[r] += 1;
    });

    if (els.publicProfileCollectionTotal) {
      els.publicProfileCollectionTotal.textContent = `${entries.length} Total`;
    }
    if (els.publicProfileRarityCounts) {
      els.publicProfileRarityCounts.innerHTML = "";
      ["common", "epic", "rare", "legendary", "mythical"].forEach((rarityKey) => {
        const chip = document.createElement("span");
        chip.className = `rarity-stat-chip rarity-pill--${rarityKey}`;
        chip.textContent = `${RARITY_META[rarityKey].label}: ${countsByRarity[rarityKey]}`;
        els.publicProfileRarityCounts.appendChild(chip);
      });
    }

    const byId = new Map(entries.map((e) => [e.id, e]));
    const allValidFeatured = (tempAccount.featuredIds || [])
      .map((id) => byId.get(id))
      .filter(Boolean)
      .slice(0, 4);
    const maxSlots = Math.max(2, allValidFeatured.length);
    const featured = allValidFeatured.slice(0, maxSlots);

    if (els.publicProfileShowcaseHeading) {
      els.publicProfileShowcaseHeading.textContent = `Featured Pokémon (${featured.length}/${maxSlots})`;
    }
    if (els.publicProfileShowcaseGrid) {
      els.publicProfileShowcaseGrid.innerHTML = "";
      for (let i = 0; i < 4; i += 1) {
        const slot = document.createElement("div");
        if (i >= maxSlots) {
          slot.className = "showcase-slot showcase-slot--locked";
          slot.innerHTML = `
            <span class="showcase-slot__lock" aria-hidden="true">🔒</span>
            <span class="showcase-slot__lock-tier">${i === 2 ? "1000 PC" : "2000 PC"}</span>
          `;
        } else if (featured[i]) {
          const poke = featured[i];
          const primaryType = (poke.types && poke.types[0] ? poke.types[0] : "Normal").toLowerCase();
          const typeClass = poke.rarity === "mythical" ? "type-bg--mythical" : `type-bg--${primaryType}`;
          const sheenClass =
            poke.rarity === "legendary" || poke.rarity === "mythical" ? " surface-sheen" : "";
          slot.className = `showcase-slot showcase-slot--filled ${typeClass} showcase-slot--${poke.rarity}${sheenClass}`;
          slot.innerHTML = `
            <img class="showcase-slot__img" src="${getPokemonArtworkUrl(poke.id)}" alt="${escapeHtml(poke.name)}" decoding="async" />
            <span class="showcase-slot__name">${escapeHtml(poke.name)}</span>
            <span class="rarity-dot rarity-pill--${poke.rarity}">${escapeHtml(RARITY_META[poke.rarity]?.label || poke.rarity)}</span>
          `;
        } else {
          slot.className = "showcase-slot showcase-slot--empty";
          slot.innerHTML = `<span class="showcase-slot__hint">Empty</span>`;
        }
        els.publicProfileShowcaseGrid.appendChild(slot);
      }
    }

    els.publicProfileExtra.hidden = false;
  }

  async function openPublicProfileModal(summaryRow, rank) {
    if (!els.publicProfileModal) return;
    renderPublicProfileSummary(summaryRow, rank);

    if (els.publicProfileExtra) els.publicProfileExtra.hidden = true;
    if (els.publicProfileLoading) {
      els.publicProfileLoading.textContent = "Loading Pokémon showcase...";
      els.publicProfileLoading.hidden = false;
    }

    els.publicProfileModal.hidden = false;
    syncBodyScrollLock();

    if (summaryRow.isMe && state.cloudAccount) {
      if (els.publicProfileLoading) els.publicProfileLoading.hidden = true;
      renderPublicProfileCollection(
        state.cloudAccount.collection,
        state.cloudAccount.featuredIds,
        state.cloudAccount.totalPoints
      );
      return;
    }

    if (!supabaseClient || !summaryRow.id) {
      if (els.publicProfileLoading) els.publicProfileLoading.hidden = true;
      return;
    }

    try {
      const { data, error } = await supabaseClient.rpc("get_public_trainer_profile", {
        target_id: summaryRow.id
      });
      if (els.publicProfileModal.hidden) return;
      const row = Array.isArray(data) ? data[0] : data;
      if (error || !row) {
        if (els.publicProfileLoading) els.publicProfileLoading.hidden = true;
        return;
      }

      const lastSeenMs = row.last_seen_at ? Date.parse(row.last_seen_at) : NaN;
      const isOnline = summaryRow.isMe || (Number.isFinite(lastSeenMs) && (Date.now() - lastSeenMs) <= ONLINE_THRESHOLD_MS);
      renderPublicProfileSummary(
        {
          ...summaryRow,
          username: row.username || summaryRow.username,
          xp: row.xp,
          ranked_xp: row.ranked_xp,
          avatar_id: row.avatar_id,
          equipped_banner: row.equipped_banner,
          isOnline
        },
        rank
      );
      if (els.publicProfileLoading) els.publicProfileLoading.hidden = true;
      renderPublicProfileCollection(row.collection, row.featured_ids, Math.max(0, Number(row.xp) || 0));
    } catch {
      if (els.publicProfileLoading) els.publicProfileLoading.hidden = true;
    }
  }

  function closePublicProfileModal() {
    if (!els.publicProfileModal) return;
    els.publicProfileModal.hidden = true;
    syncBodyScrollLock();
  }

  /* ========================================================================
     Egg Shop, Pokéball Shop, Auto-Evolution & Dedicated Collection Window
     ======================================================================== */

  function rollWeightedPokemon(oddsList) {
    const totalWeight = oddsList.reduce((sum, o) => sum + o.weight, 0);
    let roll = Math.random() * totalWeight;
    let chosenBucket = oddsList[oddsList.length - 1];
    for (const bucket of oddsList) {
      roll -= bucket.weight;
      if (roll <= 0) {
        chosenBucket = bucket;
        break;
      }
    }
    let pool = COLLECTIBLE_POKEMON.filter(chosenBucket.filter);
    if (pool.length === 0) {
      pool = COLLECTIBLE_POKEMON.filter((p) => p.rarity === "common" && p.stage === 1);
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /**
   * Grants a Pokémon to the player's account following v2.8.2 Evolution Rules:
   * - No duplicates across the same evolution chain (higher stage replaces lower stage).
   * - Collecting 3 duplicates of a baby/stage-1 Pokémon evolves it to stage 2 (or final if 2-stage).
   * - Collecting 3 duplicates of a stage-2 Pokémon evolves it to its final stage.
   */
  function grantPokemonToAccount(account, pokemon) {
    const now = new Date().toISOString();
    const chainKey = pokemon.chainId;
    const existing = account.collection[chainKey];

    const replaceFeaturedId = (oldId, newId) => {
      if (!Array.isArray(account.featuredIds)) return;
      const idx = account.featuredIds.indexOf(oldId);
      if (idx !== -1) {
        account.featuredIds[idx] = newId;
      }
    };

    const makeRecord = (p, count = 1) => ({
      id: p.id,
      name: p.name,
      gen: p.gen,
      types: p.types,
      rarity: p.rarity,
      chainId: p.chainId,
      stage: p.stage,
      maxStage: p.maxStage,
      evolvesTo: p.evolvesTo,
      count,
      obtainedAt: now
    });

    // 1. Brand new evolution chain
    if (!existing) {
      account.collection[chainKey] = makeRecord(pokemon, 1);
      return { outcome: "new", pokemon, count: 1 };
    }

    // 2. Obtained a HIGHER stage of an existing chain -> replace lower stage!
    if (pokemon.stage > existing.stage) {
      const oldName = existing.name;
      const oldId = existing.id;
      account.collection[chainKey] = makeRecord(pokemon, 1);
      replaceFeaturedId(oldId, pokemon.id);
      return {
        outcome: "upgraded",
        pokemon,
        fromName: oldName,
        count: 1
      };
    }

    // 3. Obtained a LOWER stage when player already owns a higher stage -> keep higher stage!
    if (pokemon.stage < existing.stage) {
      existing.obtainedAt = now;
      return {
        outcome: "already_higher",
        pokemon,
        ownedPokemon: COLLECTIBLE_BY_ID[existing.id] || existing,
        count: existing.count
      };
    }

    // 4. Obtained the EXACT SAME stage -> increment count & check 3-duplicate auto-evolution!
    existing.count = (existing.count || 1) + 1;
    existing.obtainedAt = now;

    if (pokemon.evolvesTo && existing.count >= 3) {
      const evolved = COLLECTIBLE_BY_ID[pokemon.evolvesTo];
      if (evolved) {
        const oldId = existing.id;
        account.collection[chainKey] = makeRecord(evolved, 1);
        replaceFeaturedId(oldId, evolved.id);
        return {
          outcome: "evolved",
          fromName: pokemon.name,
          pokemon: evolved,
          count: 1
        };
      }
    }

    return {
      outcome: "duplicate",
      pokemon,
      count: existing.count,
      needsForEvo: pokemon.evolvesTo ? Math.max(0, 3 - existing.count) : 0
    };
  }

  function renderEggShop() {
    const account = getActiveAccount();
    const balance = account ? account.pokeCoins : 0;
    els.shopPcBalance.textContent = `🪙 ${balance} PC`;

    if (!account) {
      els.shopNotice.textContent =
        "Sign in or create an account in Profile to earn Poké Coins and shop for Eggs & Pokéballs.";
      els.shopNotice.hidden = false;
    } else {
      els.shopNotice.hidden = true;
    }

    els.eggShopGrid.innerHTML = "";

    ["common", "mystery"].forEach((eggKey) => {
      const egg = EGG_SHOP_CONFIG[eggKey];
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
      buyBtn.addEventListener("click", () => handleBuyShopItem("egg", egg.key));
      els.eggShopGrid.appendChild(card);
    });
  }

  function setShopTab(tab) {
    const normalized = tab === "pokeballs" || tab === "banners" ? tab : "eggs";
    state.shopTab = normalized;
    const tabIndex = normalized === "eggs" ? "0" : normalized === "pokeballs" ? "1" : "2";

    if (els.shopTabs) {
      els.shopTabs.setAttribute("data-tab-index", tabIndex);
    }
    if (els.shopTabEggs) {
      els.shopTabEggs.classList.toggle("is-active", normalized === "eggs");
      els.shopTabEggs.setAttribute("aria-selected", String(normalized === "eggs"));
    }
    if (els.shopTabPokeballs) {
      els.shopTabPokeballs.classList.toggle("is-active", normalized === "pokeballs");
      els.shopTabPokeballs.setAttribute("aria-selected", String(normalized === "pokeballs"));
    }
    if (els.shopTabBanners) {
      els.shopTabBanners.classList.toggle("is-active", normalized === "banners");
      els.shopTabBanners.setAttribute("aria-selected", String(normalized === "banners"));
    }
    if (els.eggShopGrid) els.eggShopGrid.hidden = normalized !== "eggs";
    if (els.pokeballShopGrid) els.pokeballShopGrid.hidden = normalized !== "pokeballs";
    if (els.bannerShopGrid) els.bannerShopGrid.hidden = normalized !== "banners";
  }

  function renderBannerShop() {
    if (!els.bannerShopGrid) return;
    const account = getActiveAccount();
    const balance = account ? account.pokeCoins : 0;
    els.shopPcBalance.textContent = `🪙 ${balance} PC`;

    els.bannerShopGrid.innerHTML = "";
    SHOP_BANNER_KEYS.forEach((key) => {
      const theme = BANNER_THEMES[key];
      const isOwned = Boolean(account && account.ownedBanners.includes(key));
      const reqRankPts = Number(theme.minRankedPoints) || 0;
      const meetsRank = !reqRankPts || hasPermanentMasterUnlocks(account);
      const effectiveEquipped = account
        ? getEffectiveBannerKey(account.equippedBanner, account.rankedPoints, state.myLeaderboardRank)
        : "default";
      const isEquipped = Boolean(account && meetsRank && effectiveEquipped === key);
      const canAfford = Boolean(account && balance >= theme.cost);

      let btnText = reqRankPts ? `🔒 Master (5000+ & Top 10)` : "Sign In to Buy";
      let btnDisabled = true;
      let btnClass = "btn btn--sm btn--block btn--primary";
      if (account) {
        if (!meetsRank) {
          btnText = `🔒 Master (5000+ & Top 10)`;
          btnDisabled = true;
          btnClass = "btn btn--sm btn--block btn--locked";
        } else if (isEquipped) {
          btnText = "✓ Equipped";
          btnDisabled = true;
          btnClass = "btn btn--sm btn--block btn--secondary";
        } else if (isOwned) {
          btnText = "Equip Banner";
          btnDisabled = false;
          btnClass = "btn btn--sm btn--block btn--primary";
        } else if (theme.cost === 0) {
          btnText = "Claim & Equip";
          btnDisabled = false;
          btnClass = "btn btn--sm btn--block btn--primary";
        } else if (canAfford) {
          btnText = `Buy (${theme.cost} PC)`;
          btnDisabled = false;
          btnClass = "btn btn--sm btn--block btn--primary";
        } else {
          btnText = `Need ${theme.cost} PC`;
          btnDisabled = true;
        }
      }

      const priceLabel = !meetsRank
        ? "🔒 Master (5000+ pts & Top 10)"
        : isOwned
          ? "Owned"
          : reqRankPts
            ? "Master Unlocked!"
            : `🪙 ${theme.cost} PC`;

      const card = document.createElement("div");
      card.className = `egg-card banner-shop-card${key === "eclipse" ? " banner-shop-card--master" : ""}`;
      card.innerHTML = `
        <div class="banner-shop-preview" data-banner="${key}">
          <span class="banner-gfx-layer" aria-hidden="true">${getBannerGraphicSvg(key)}</span>
          <span class="banner-shop-preview__badge">${theme.icon} ${escapeHtml(theme.name)}</span>
        </div>
        <h3 class="egg-card__title">${escapeHtml(theme.name)} Banner</h3>
        <p class="egg-card__desc">${escapeHtml(theme.description)}</p>
        <div class="egg-card__price">${priceLabel}</div>
        <button
          type="button"
          class="${btnClass}"
          data-buy-banner="${key}"
          ${btnDisabled ? "disabled" : ""}
        >
          ${btnText}
        </button>
      `;
      const actionBtn = card.querySelector(`[data-buy-banner="${key}"]`);
      actionBtn.addEventListener("click", () => handleBuyOrEquipBanner(key));
      els.bannerShopGrid.appendChild(card);
    });
  }

  function handleBuyOrEquipBanner(bannerKey) {
    const theme = BANNER_THEMES[bannerKey];
    if (!theme || bannerKey === "default" || !state.currentUser) return;

    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account) return;

    const reqRankPts = Number(theme.minRankedPoints) || 0;
    if (reqRankPts && !hasPermanentMasterUnlocks(account)) return;

    if (account.ownedBanners.includes(bannerKey)) {
      account.equippedBanner = bannerKey;
    } else {
      if (account.pokeCoins < theme.cost) return;
      account.pokeCoins -= theme.cost;
      account.ownedBanners.push(bannerKey);
      account.equippedBanner = bannerKey;
    }

    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();
    renderEggShop();
    renderPokeballShop();
    renderBannerShop();
    if (!els.profileModal.hidden) {
      renderProfileAccountView();
    }
  }

  function openShopModal(initialTab) {
    refreshMyLeaderboardRank();
    renderEggShop();
    renderPokeballShop();
    renderBannerShop();
    setShopTab(initialTab || state.shopTab || "eggs");
    els.shopModal.hidden = false;
    syncBodyScrollLock();
  }

  function closeShopModal() {
    els.shopModal.hidden = true;
    syncBodyScrollLock();
  }

  function getPokeballBundleCost(singleCost, quantity = 1) {
    if (quantity === 10) return Math.round(singleCost * 10 * 0.8); // 20% discount on 10x
    return singleCost * quantity;
  }

  function renderPokeballShop() {
    const account = getActiveAccount();
    const balance = account ? account.pokeCoins : 0;
    els.shopPcBalance.textContent = `🪙 ${balance} PC`;

    if (!account) {
      els.shopNotice.textContent =
        "Sign in or create an account in Profile to earn Poké Coins and shop for Eggs & Pokéballs.";
      els.shopNotice.hidden = false;
    } else {
      els.shopNotice.hidden = true;
    }

    els.pokeballShopGrid.innerHTML = "";

    // Mystery Pokéball placed at the end of the list
    ["common", "epic", "legendary", "mystery"].forEach((ballKey) => {
      const ball = POKEBALL_SHOP_CONFIG[ballKey];
      const tenCost = getPokeballBundleCost(ball.cost, 10);
      const canAfford1 = Boolean(account && balance >= ball.cost);
      const canAfford10 = Boolean(account && balance >= tenCost);

      const card = document.createElement("div");
      card.className = `egg-card egg-card--${ball.key}`;
      card.innerHTML = `
        <div class="egg-card__art egg-card__art--${ball.key}" aria-hidden="true">
          <span class="shop-pokeball shop-pokeball--${ball.key}"></span>
        </div>
        <span class="rarity-pill rarity-pill--${ball.key}">${escapeHtml(ball.rarityLabel)}</span>
        <h3 class="egg-card__title">${escapeHtml(ball.name)}</h3>
        <p class="egg-card__desc">${escapeHtml(ball.description)}</p>
        <div class="egg-card__price">🪙 ${ball.cost} PC</div>
        <div class="ball-buy-actions">
          <button
            type="button"
            class="btn btn--sm btn--block btn--egg-${ball.key}"
            data-buy-ball="${ball.key}"
            data-buy-qty="1"
            ${canAfford1 ? "" : "disabled"}
          >
            ${!account ? "Sign In" : canAfford1 ? `Buy 1× (${ball.cost} PC)` : `1× · Need ${ball.cost} PC`}
          </button>
          <button
            type="button"
            class="btn btn--sm btn--block btn--ball-bundle"
            data-buy-ball="${ball.key}"
            data-buy-qty="10"
            ${canAfford10 ? "" : "disabled"}
          >
            ${!account
              ? `10× (${tenCost} PC)`
              : canAfford10
                ? `Buy 10× (${tenCost} PC) <span class="bundle-discount-tag">-20%</span>`
                : `10× · Need ${tenCost} PC <span class="bundle-discount-tag">-20%</span>`}
          </button>
        </div>
      `;

      const buy1Btn = card.querySelector(`[data-buy-ball="${ball.key}"][data-buy-qty="1"]`);
      const buy10Btn = card.querySelector(`[data-buy-ball="${ball.key}"][data-buy-qty="10"]`);
      buy1Btn.addEventListener("click", () => handleBuyShopItem("pokeball", ball.key, 1));
      buy10Btn.addEventListener("click", () => handleBuyShopItem("pokeball", ball.key, 10));
      els.pokeballShopGrid.appendChild(card);
    });
  }

  function handleBuyShopItem(kind, itemKey, quantity = 1) {
    const config = kind === "pokeball" ? POKEBALL_SHOP_CONFIG[itemKey] : EGG_SHOP_CONFIG[itemKey];
    if (!config || !state.currentUser) return;

    const qty = kind === "pokeball" && quantity === 10 ? 10 : 1;
    const totalCost = kind === "pokeball" ? getPokeballBundleCost(config.cost, qty) : config.cost;

    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account || account.pokeCoins < totalCost) return;

    account.pokeCoins -= totalCost;
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();

    state.returnToShopTab = kind === "pokeball" ? "pokeballs" : "eggs";
    closeShopModal();
    openCrackModal(kind, itemKey, qty);
  }

  function clearMultiRevealTimers() {
    if (Array.isArray(state.multiRevealTimers)) {
      state.multiRevealTimers.forEach((id) => clearTimeout(id));
    }
    state.multiRevealTimers = [];
  }

  function revealAllMultiCardsNow() {
    clearMultiRevealTimers();
    if (!els.eggMultiGrid) return;
    let hasRare = false;
    els.eggMultiGrid.querySelectorAll(".multi-catch-card").forEach((card) => {
      card.classList.remove("is-spinning-gold");
      card.classList.add("is-flipped");
      if (card.dataset.isRare === "true") hasRare = true;
    });
    if (hasRare && els.eggCrackCard) {
      els.eggCrackCard.classList.add("is-rare-pull-red");
    }
    if (els.revealAllMultiBtn) els.revealAllMultiBtn.hidden = true;
    if (els.openAnother10Btn) els.openAnother10Btn.hidden = true;
    els.hatchCollectBtn.textContent = "Awesome! Close";
    els.hatchCollectBtn.className = "btn btn--easy btn--block";
    els.hatchCollectBtn.hidden = false;
    state.pendingOpening = null;
    state.eggCracking = false;
  }

  function handleOpenAnother10() {
    if (!state.lastMultiOpening || !state.currentUser) return;
    const { key } = state.lastMultiOpening;
    const config = POKEBALL_SHOP_CONFIG[key];
    if (!config) return;
    const totalCost = getPokeballBundleCost(config.cost, 10);

    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account || account.pokeCoins < totalCost) return;

    account.pokeCoins -= totalCost;
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();

    clearMultiRevealTimers();
    openCrackModal("pokeball", key, 10);
    handleCrackEgg();
  }

  function openCrackModal(kind, itemKey, quantity = 1) {
    clearMultiRevealTimers();
    const config = kind === "pokeball" ? POKEBALL_SHOP_CONFIG[itemKey] : EGG_SHOP_CONFIG[itemKey];
    const qty = kind === "pokeball" && quantity === 10 ? 10 : 1;
    state.pendingOpening = { kind, key: itemKey, quantity: qty };
    state.eggCracking = false;

    const isBall = kind === "pokeball";
    if (els.eggCrackCard) {
      els.eggCrackCard.classList.remove("is-rare-pull-red");
      els.eggCrackCard.classList.toggle("egg-crack-card--multi", qty === 10);
    }
    els.eggCrackRarityBadge.className = `rarity-pill rarity-pill--${config.key}`;
    els.eggCrackRarityBadge.textContent = qty === 10 ? `${config.name} ×10` : config.name;
    els.eggCrackTitle.textContent = isBall
      ? (qty === 10 ? "Tap to Open 10 Pokéballs!" : "Tap to Open Your Pokéball!")
      : "Tap to Crack Your Egg!";

    els.eggVisualBtn.className = `egg-visual egg-visual--${config.key}`;
    if (isBall) {
      els.eggVisualIcon.className = `shop-pokeball shop-pokeball--lg shop-pokeball--${config.key}`;
      els.eggVisualIcon.textContent = "";
      els.eggTapHint.textContent = qty === 10 ? "Tap to Open ×10!" : "Tap to Open!";
      els.crackEggBtn.textContent = qty === 10 ? "Open 10 Pokéballs!" : "Open Pokéball!";
    } else {
      els.eggVisualIcon.className = "egg-emoji";
      els.eggVisualIcon.textContent = "🥚";
      els.eggTapHint.textContent = "Tap to Crack!";
      els.crackEggBtn.textContent = "Crack Egg!";
    }

    els.eggVisualBtn.hidden = false;
    els.eggVisualBtn.disabled = false;
    els.eggHatchResult.hidden = true;
    if (els.eggMultiResult) els.eggMultiResult.hidden = true;
    if (els.revealAllMultiBtn) els.revealAllMultiBtn.hidden = true;
    els.crackEggBtn.hidden = false;
    els.crackEggBtn.disabled = false;
    els.hatchCollectBtn.hidden = true;

    els.eggCrackModal.hidden = false;
    syncBodyScrollLock();
  }

  function handleCrackEgg() {
    if (!state.pendingOpening || state.eggCracking) return;
    state.eggCracking = true;

    const { kind, key, quantity = 1 } = state.pendingOpening;
    const isBall = kind === "pokeball";
    const qty = isBall && quantity === 10 ? 10 : 1;
    const config = isBall ? POKEBALL_SHOP_CONFIG[key] : EGG_SHOP_CONFIG[key];

    els.eggVisualBtn.classList.add("is-cracking");
    els.eggVisualBtn.disabled = true;
    els.crackEggBtn.disabled = true;
    els.eggCrackTitle.textContent = isBall
      ? (qty === 10 ? "Opening 10 Pokéballs..." : "Catching...")
      : "Cracking...";

    setTimeout(() => {
      if (qty === 10) {
        const results = [];
        let leveledUpOnOpen = false;
        let newLevelOnOpen = null;
        const totalXpGain = SHOP_OPEN_XP_REWARD * 10;

        if (state.currentUser) {
          const accounts = loadAccounts();
          const account = normalizeAccount(accounts[state.currentUser]);
          if (account) {
            const prevLvl = getLevelInfo(account.totalPoints).level;
            for (let i = 0; i < 10; i++) {
              const rolled = rollWeightedPokemon(config.odds);
              const grantResult = grantPokemonToAccount(account, rolled);
              results.push({ rolled, grantResult });
            }
            account.totalPoints = (Number(account.totalPoints) || 0) + totalXpGain;
            const nextLvl = getLevelInfo(account.totalPoints).level;
            leveledUpOnOpen = nextLvl > prevLvl;
            newLevelOnOpen = nextLvl;
            accounts[state.currentUser] = account;
            saveAccounts(accounts);
            updateHeaderAccountUI();
          }
        } else {
          for (let i = 0; i < 10; i++) {
            const rolled = rollWeightedPokemon(config.odds);
            results.push({ rolled, grantResult: { outcome: "new", pokemon: rolled, count: 1 } });
          }
        }

        els.eggCrackRarityBadge.className = `rarity-pill rarity-pill--${config.key}`;
        els.eggCrackRarityBadge.textContent = `${config.name} ×10`;
        els.eggCrackTitle.textContent = "10× Pokéball Catch Results!";
        els.eggVisualBtn.hidden = true;
        els.eggHatchResult.hidden = true;

        if (els.eggMultiSummary) {
          const newCount = results.filter((r) => r.grantResult.outcome === "new").length;
          const evoCount = results.filter((r) => r.grantResult.outcome === "evolved" || r.grantResult.outcome === "upgraded").length;
          const xpText = leveledUpOnOpen
            ? `+${totalXpGain} XP · 🎉 Level ${newLevelOnOpen}!`
            : `+${totalXpGain} XP`;
          const highlights = [];
          if (newCount > 0) highlights.push(`${newCount} New`);
          if (evoCount > 0) highlights.push(`${evoCount} Evolved`);
          els.eggMultiSummary.textContent = `${highlights.length ? `${highlights.join(" · ")} · ` : ""}${xpText}`;
        }

        const cards = [];
        if (els.eggMultiGrid) {
          els.eggMultiGrid.innerHTML = "";
          results.forEach(({ grantResult }) => {
            const poke = grantResult.pokemon;
            const rarity = poke.rarity || "common";
            const isRare = rarity === "legendary" || rarity === "mythical";
            const tagText =
              grantResult.outcome === "evolved"
                ? "✨ EVOLVED"
                : grantResult.outcome === "upgraded"
                  ? "⬆️ UPGRADED"
                  : grantResult.outcome === "new"
                    ? "NEW!"
                    : "DUP";
            const tagClass =
              grantResult.outcome === "evolved" || grantResult.outcome === "upgraded"
                ? "multi-catch-tag--evolved"
                : grantResult.outcome === "new"
                  ? "multi-catch-tag--new"
                  : "multi-catch-tag--dup";

            const card = document.createElement("div");
            card.className = `multi-catch-card${isRare ? " multi-catch-card--gold-back" : ""}`;
            card.dataset.isRare = String(isRare);
            card.innerHTML = `
              <div class="multi-catch-inner">
                <div class="multi-catch-face multi-catch-back${isRare ? " multi-catch-back--gold" : ""}" aria-hidden="true">
                  <span class="card-back-pokeball${isRare ? " card-back-pokeball--gold" : ""}"></span>
                </div>
                <div class="multi-catch-face multi-catch-front multi-catch-item--${rarity}${isRare ? " surface-sheen" : ""}">
                  <span class="multi-catch-tag ${tagClass}">${tagText}</span>
                  <img class="multi-catch-img" src="${getPokemonArtworkUrl(poke.id)}" alt="${escapeHtml(poke.name)}" loading="eager" decoding="async" />
                  <span class="multi-catch-name">${escapeHtml(poke.name)}</span>
                  <span class="multi-catch-rarity">${escapeHtml(RARITY_META[rarity]?.label || rarity)}</span>
                </div>
              </div>
            `;
            card.addEventListener("click", () => {
              if (!card.classList.contains("is-flipped")) {
                card.classList.remove("is-spinning-gold");
                card.classList.add("is-flipped");
                if (isRare && els.eggCrackCard) {
                  els.eggCrackCard.classList.add("is-rare-pull-red");
                }
              }
            });
            els.eggMultiGrid.appendChild(card);
            cards.push({ card, isRare });
          });
        }

        if (els.eggMultiResult) els.eggMultiResult.hidden = false;
        els.crackEggBtn.hidden = true;
        if (els.revealAllMultiBtn) els.revealAllMultiBtn.hidden = false;
        state.lastMultiOpening = { kind: "pokeball", key };
        if (els.openAnother10Btn) {
          const nextCost = getPokeballBundleCost(config.cost, 10);
          const freshAcc = getActiveAccount();
          const canAgain = Boolean(freshAcc && freshAcc.pokeCoins >= nextCost);
          els.openAnother10Btn.disabled = !canAgain;
          els.openAnother10Btn.innerHTML = canAgain
            ? `Open Another 10 (${nextCost} PC) <span class="bundle-discount-tag">-20%</span>`
            : `Open Another 10 · Need ${nextCost} PC`;
          els.openAnother10Btn.hidden = false;
        }
        els.hatchCollectBtn.textContent = "Close";
        els.hatchCollectBtn.className = "btn btn--secondary btn--block";
        els.hatchCollectBtn.hidden = false;
        state.pendingOpening = null;
        state.eggCracking = false;

        // Feature B & B.a: Slower uniform 3D card-back -> flip reveal (keeps golden back for Legendary/Mythical, no extra spin)
        let cursorMs = 520;
        cards.forEach(({ card, isRare }) => {
          const flipAt = cursorMs;
          state.multiRevealTimers.push(
            setTimeout(() => {
              card.classList.add("is-flipped");
              if (isRare && els.eggCrackCard) {
                els.eggCrackCard.classList.add("is-rare-pull-red");
              }
            }, flipAt)
          );
          cursorMs += 380;
        });

        state.multiRevealTimers.push(
          setTimeout(() => {
            if (els.revealAllMultiBtn) els.revealAllMultiBtn.hidden = true;
          }, cursorMs + 150)
        );
        return;
      }

      const rolled = rollWeightedPokemon(config.odds);

      let grantResult = { outcome: "new", pokemon: rolled, count: 1 };
      let leveledUpOnOpen = false;
      let newLevelOnOpen = null;
      if (state.currentUser) {
        const accounts = loadAccounts();
        const account = normalizeAccount(accounts[state.currentUser]);
        if (account) {
          const prevLvl = getLevelInfo(account.totalPoints).level;
          grantResult = grantPokemonToAccount(account, rolled);
          account.totalPoints = (Number(account.totalPoints) || 0) + SHOP_OPEN_XP_REWARD;
          const nextLvl = getLevelInfo(account.totalPoints).level;
          leveledUpOnOpen = nextLvl > prevLvl;
          newLevelOnOpen = nextLvl;
          accounts[state.currentUser] = account;
          saveAccounts(accounts);
          updateHeaderAccountUI();
        }
      }

      const displayPokemon = grantResult.pokemon;
      const rarityLabel = RARITY_META[displayPokemon.rarity]?.label || displayPokemon.rarity;
      const isRarePull = displayPokemon.rarity === "legendary" || displayPokemon.rarity === "mythical";

      if (els.eggCrackCard) {
        els.eggCrackCard.classList.toggle("is-rare-pull-red", isRarePull);
      }

      els.eggCrackRarityBadge.className = `rarity-pill rarity-pill--${displayPokemon.rarity}`;
      els.eggCrackRarityBadge.textContent = rarityLabel;

      els.eggVisualBtn.hidden = true;
      els.hatchPokemonImg.src = getPokemonArtworkUrl(displayPokemon.id);
      els.hatchPokemonImg.alt = displayPokemon.name;
      els.hatchPokemonName.textContent = displayPokemon.name;

      // Render colored type pills
      els.hatchTypeBadges.innerHTML = "";
      (displayPokemon.types || []).forEach((t) => {
        const pill = document.createElement("span");
        pill.className = `type-pill type-pill--${t.toLowerCase()}`;
        pill.textContent = t;
        els.hatchTypeBadges.appendChild(pill);
      });

      if (grantResult.outcome === "evolved") {
        els.eggCrackTitle.textContent = `✨ Evolved into ${displayPokemon.name}!`;
        els.hatchNewBadge.textContent = "✨ EVOLVED!";
        els.hatchNewBadge.className = "hatch-new-badge hatch-new-badge--evolved";
        els.hatchNewBadge.hidden = false;
        els.hatchPokemonSub.textContent = `3× ${grantResult.fromName} evolved into ${displayPokemon.name}!`;
      } else if (grantResult.outcome === "upgraded") {
        els.eggCrackTitle.textContent = `⬆️ Upgraded to ${displayPokemon.name}!`;
        els.hatchNewBadge.textContent = "⬆️ UPGRADED!";
        els.hatchNewBadge.className = "hatch-new-badge hatch-new-badge--evolved";
        els.hatchNewBadge.hidden = false;
        els.hatchPokemonSub.textContent = `Replaced ${grantResult.fromName} in your collection!`;
      } else if (grantResult.outcome === "already_higher") {
        els.eggCrackTitle.textContent = isBall
          ? `You caught ${rolled.name}!`
          : `You hatched ${rolled.name}!`;
        els.hatchNewBadge.hidden = true;
        els.hatchPokemonSub.textContent = `Kept your evolved ${grantResult.ownedPokemon.name} (no chain duplicates).`;
      } else if (grantResult.outcome === "duplicate") {
        els.eggCrackTitle.textContent = isBall
          ? `You caught ${displayPokemon.name}!`
          : `You hatched ${displayPokemon.name}!`;
        els.hatchNewBadge.hidden = true;
        els.hatchPokemonSub.textContent =
          grantResult.needsForEvo > 0
            ? `Duplicate (${grantResult.count}/3) — ${grantResult.needsForEvo} more to evolve!`
            : `Duplicate added! You now own x${grantResult.count}.`;
      } else {
        els.eggCrackTitle.textContent = isBall
          ? `You caught ${displayPokemon.name}!`
          : `You hatched ${displayPokemon.name}!`;
        els.hatchNewBadge.textContent = "NEW!";
        els.hatchNewBadge.className = "hatch-new-badge";
        els.hatchNewBadge.hidden = false;
        els.hatchPokemonSub.textContent = displayPokemon.evolvesTo
          ? `Added to collection! Collect 3 to evolve (1/3).`
          : `Added to your collection (${rarityLabel})!`;
      }

      if (state.currentUser && els.hatchPokemonSub) {
        const xpNote = leveledUpOnOpen
          ? ` (+${SHOP_OPEN_XP_REWARD} XP · 🎉 Level ${newLevelOnOpen}!)`
          : ` (+${SHOP_OPEN_XP_REWARD} XP)`;
        els.hatchPokemonSub.textContent += xpNote;
      }

      els.eggHatchResult.hidden = false;
      els.crackEggBtn.hidden = true;
      els.hatchCollectBtn.hidden = false;
      state.pendingOpening = null;
      state.eggCracking = false;
    }, 650);
  }

  function closeEggCrackModal() {
    if (state.pendingOpening) return;
    clearMultiRevealTimers();
    if (els.eggCrackCard) els.eggCrackCard.classList.remove("is-rare-pull-red", "egg-crack-card--multi");
    els.eggCrackModal.hidden = true;
    const returnTab = state.returnToShopTab;
    state.returnToShopTab = null;
    if (returnTab) {
      openShopModal(returnTab);
      return;
    }
    syncBodyScrollLock();
  }

  /* ---- Dedicated Collection Modal ---- */

  function populateCollectionFilterDropdowns() {
    if (els.collectionTypeFilter.options.length <= 1) {
      POKEMON_TYPES.forEach((t) => {
        const opt = document.createElement("option");
        opt.value = t.toLowerCase();
        opt.textContent = t;
        els.collectionTypeFilter.appendChild(opt);
      });
    }
    if (els.collectionGenFilter.options.length <= 1) {
      GENERATIONS.filter((g) => g.key !== "all").forEach((g) => {
        const opt = document.createElement("option");
        opt.value = g.key;
        opt.textContent = g.label;
        els.collectionGenFilter.appendChild(opt);
      });
    }
  }

  const DISMANTLE_PC_BY_RARITY = {
    common: 200,
    epic: 500,
    rare: 1000,
    legendary: 3000,
    mythical: 5000
  };

  function getDismantlePcValue(rarity) {
    return DISMANTLE_PC_BY_RARITY[rarity] || 200;
  }

  function closeDismantleConfirmModal() {
    state.pendingDismantleAction = null;
    if (els.dismantleConfirmModal) els.dismantleConfirmModal.hidden = true;
    syncBodyScrollLock();
  }

  function openDismantleConfirmModal(config) {
    if (!els.dismantleConfirmModal) {
      if (config && typeof config.onConfirm === "function") config.onConfirm();
      return;
    }
    state.pendingDismantleAction = config.onConfirm;
    if (els.dismantleConfirmImg) {
      if (config.imgUrl) {
        els.dismantleConfirmImg.src = config.imgUrl;
        els.dismantleConfirmImg.alt = config.imgAlt || "";
        els.dismantleConfirmImg.hidden = false;
      } else {
        els.dismantleConfirmImg.hidden = true;
      }
    }
    if (els.dismantleConfirmTitle) els.dismantleConfirmTitle.textContent = config.title;
    if (els.dismantleConfirmDesc) els.dismantleConfirmDesc.textContent = config.desc;
    if (els.dismantleConfirmOkBtn) els.dismantleConfirmOkBtn.textContent = config.okLabel || "Confirm Dismantle";
    els.dismantleConfirmModal.hidden = false;
    syncBodyScrollLock();
  }

  function executeDismantleDuplicate(pokemonId) {
    if (!state.currentUser) return;
    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account || !account.collection) return;

    // Collection is keyed by chainId, so match by numeric pokemon id
    const entry = Object.values(account.collection).find(
      (e) => e && Number(e.id) === Number(pokemonId) && !e.isKeptPreEvo && (Number(e.count) || 1) > 1
    );
    if (!entry) return;

    const pcGain = getDismantlePcValue(entry.rarity);
    entry.count = Math.max(1, (Number(entry.count) || 1) - 1);
    account.pokeCoins = (Number(account.pokeCoins) || 0) + pcGain;
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();

    const prevScroll = els.collectionGrid ? els.collectionGrid.scrollTop : 0;
    renderCollectionModal(true);
    if (els.collectionGrid) els.collectionGrid.scrollTop = prevScroll;
  }

  function handleDismantleDuplicate(pokemonId) {
    const account = getActiveAccount();
    if (!account || !account.collection) return;
    const entry = Object.values(account.collection).find(
      (e) => e && Number(e.id) === Number(pokemonId) && !e.isKeptPreEvo && (Number(e.count) || 1) > 1
    );
    if (!entry) return;

    const pcGain = getDismantlePcValue(entry.rarity);
    const currentCount = Number(entry.count) || 1;
    openDismantleConfirmModal({
      imgUrl: getPokemonArtworkUrl(entry.id),
      imgAlt: entry.name,
      title: `Dismantle 1× ${entry.name}?`,
      desc: `Convert 1 duplicate into +${pcGain} PC (owned: x${currentCount} → x${currentCount - 1}).`,
      okLabel: `♻️ Dismantle (+${pcGain} PC)`,
      onConfirm: () => executeDismantleDuplicate(entry.id)
    });
  }

  function executeDismantleAllDuplicates() {
    if (!state.currentUser) return;
    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account || !account.collection) return;

    let totalPc = 0;
    let totalDupes = 0;
    Object.values(account.collection).forEach((entry) => {
      if (!entry || entry.isKeptPreEvo) return;
      const cnt = Number(entry.count) || 1;
      if (cnt > 1) {
        const dupes = cnt - 1;
        totalDupes += dupes;
        totalPc += dupes * getDismantlePcValue(entry.rarity);
        entry.count = 1;
      }
    });
    if (totalDupes === 0) return;

    account.pokeCoins = (Number(account.pokeCoins) || 0) + totalPc;
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    updateHeaderAccountUI();

    const prevScroll = els.collectionGrid ? els.collectionGrid.scrollTop : 0;
    renderCollectionModal(true);
    if (els.collectionGrid) els.collectionGrid.scrollTop = prevScroll;
  }

  function handleDismantleAllDuplicates() {
    const account = getActiveAccount();
    if (!account || !account.collection) return;
    let totalPc = 0;
    let totalDupes = 0;
    Object.values(account.collection).forEach((entry) => {
      if (!entry || entry.isKeptPreEvo) return;
      const cnt = Number(entry.count) || 1;
      if (cnt > 1) {
        totalDupes += cnt - 1;
        totalPc += (cnt - 1) * getDismantlePcValue(entry.rarity);
      }
    });
    if (totalDupes === 0) return;

    openDismantleConfirmModal({
      imgUrl: null,
      title: `Dismantle All ${totalDupes} Duplicates?`,
      desc: `Convert all ${totalDupes} extra duplicate Pokémon into +${totalPc} PC. You will keep 1 copy of every Pokémon.`,
      okLabel: `♻️ Dismantle All (+${totalPc} PC)`,
      onConfirm: executeDismantleAllDuplicates
    });
  }

  function toggleFeaturedPokemon(pokemonId) {
    if (!state.currentUser) return;
    const accounts = loadAccounts();
    const account = normalizeAccount(accounts[state.currentUser]);
    if (!account) return;

    const maxSlots = getMaxShowcaseSlots(account);
    const list = [...(account.featuredIds || [])].slice(0, maxSlots);
    const idx = list.indexOf(pokemonId);
    if (idx !== -1) {
      list.splice(idx, 1);
    } else {
      if (list.length >= maxSlots) {
        list.shift();
      }
      list.push(pokemonId);
    }
    account.featuredIds = list;
    accounts[state.currentUser] = account;
    saveAccounts(accounts);
    renderCollectionModal(true);
  }

  function renderCollectionModal(forceRebuild = false) {
    populateCollectionFilterDropdowns();
    const account = getActiveAccount();

    if (!account) {
      state.lastCollectionSignature = null;
      els.collectionCountLabel.textContent = "0 Pokémon";
      els.collectionGuestNotice.textContent =
        "Sign in or create an account in Profile to save and view your Pokémon Collection.";
      els.collectionGuestNotice.hidden = false;
      els.collectionPickerBanner.hidden = true;
      if (els.collectionDismantleBar) els.collectionDismantleBar.hidden = true;
      els.collectionGrid.innerHTML = "";
      return;
    }

    els.collectionGuestNotice.hidden = true;

    const allEntries = Object.values(account.collection);
    const maxSlots = getMaxShowcaseSlots(account);
    const signature = JSON.stringify({
      user: state.currentUser,
      picker: state.showcasePickerMode,
      maxSlots,
      filters: state.collectionFilters,
      dupesOnly: state.collectionDupesOnly,
      featured: account.featuredIds || [],
      items: allEntries.map((e) => `${e.id}:${e.count}:${e.obtainedAt}`).sort()
    });

    if (!forceRebuild && state.lastCollectionSignature === signature && els.collectionGrid.childElementCount > 0) {
      return;
    }
    state.lastCollectionSignature = signature;
    // Default sort: newest obtained first
    allEntries.sort((a, b) => {
      const ta = Date.parse(a.obtainedAt || 0) || 0;
      const tb = Date.parse(b.obtainedAt || 0) || 0;
      return tb - ta || a.name.localeCompare(b.name);
    });

    const filtered = allEntries.filter((item) => {
      if (state.collectionFilters.type !== "all") {
        const typesLower = (item.types || []).map((t) => t.toLowerCase());
        if (!typesLower.includes(state.collectionFilters.type)) return false;
      }
      if (state.collectionFilters.gen !== "all") {
        if (String(item.gen) !== String(state.collectionFilters.gen)) return false;
      }
      if (state.collectionFilters.rarity !== "all") {
        if (item.rarity !== state.collectionFilters.rarity) return false;
      }
      if (state.collectionDupesOnly && !state.showcasePickerMode) {
        if ((Number(item.count) || 1) <= 1) return false;
      }
      return true;
    });

    const hasActiveFilter =
      state.collectionFilters.type !== "all" ||
      state.collectionFilters.gen !== "all" ||
      state.collectionFilters.rarity !== "all" ||
      (state.collectionDupesOnly && !state.showcasePickerMode);

    els.collectionCountLabel.textContent = hasActiveFilter
      ? `Showing ${filtered.length} of ${allEntries.length} Pokémon`
      : `${allEntries.length} Pokémon`;

    const featuredSet = new Set(account.featuredIds || []);
    if (state.showcasePickerMode) {
      els.collectionPickerBanner.hidden = false;
      els.collectionPickerText.textContent = `Tap Pokémon to feature on your Profile (${featuredSet.size}/${maxSlots} selected)`;
    } else {
      els.collectionPickerBanner.hidden = true;
    }

    if (els.collectionDismantleBar) {
      let totalDupes = 0;
      let totalPc = 0;
      allEntries.forEach((item) => {
        const cnt = Number(item.count) || 1;
        if (cnt > 1) {
          const dupes = cnt - 1;
          totalDupes += dupes;
          totalPc += dupes * getDismantlePcValue(item.rarity);
        }
      });
      if (!state.showcasePickerMode && totalDupes > 0) {
        if (els.collectionDismantleInfo) {
          els.collectionDismantleInfo.textContent = `${totalDupes} duplicate${totalDupes === 1 ? "" : "s"} · Tap a card's button or dismantle all`;
        }
        if (els.collectionDupesOnlyBtn) {
          els.collectionDupesOnlyBtn.classList.toggle("is-active-filter", state.collectionDupesOnly);
          els.collectionDupesOnlyBtn.setAttribute("aria-pressed", String(state.collectionDupesOnly));
          els.collectionDupesOnlyBtn.textContent = state.collectionDupesOnly ? "Showing Dupes" : "Dupes Only";
        }
        if (els.collectionDismantleAllBtn) {
          els.collectionDismantleAllBtn.textContent = `♻️ Dismantle All (+${totalPc} PC)`;
        }
        els.collectionDismantleBar.hidden = false;
      } else {
        if (state.collectionDupesOnly && totalDupes === 0) {
          state.collectionDupesOnly = false;
        }
        els.collectionDismantleBar.hidden = true;
      }
    }

    els.collectionGrid.innerHTML = "";

    if (allEntries.length === 0) {
      const empty = document.createElement("p");
      empty.className = "collection-empty";
      empty.textContent =
        "No Pokémon collected yet. Earn Poké Coins and open Eggs or Pokéballs to build your collection!";
      els.collectionGrid.appendChild(empty);
      return;
    }

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "collection-empty";
      empty.textContent = "No Pokémon match your current filters.";
      els.collectionGrid.appendChild(empty);
      return;
    }

    filtered.forEach((item) => {
      const primaryType = (item.types && item.types[0] ? item.types[0] : "Normal").toLowerCase();
      const bgClass =
        item.rarity === "mythical" ? "type-bg--mythical" : `type-bg--${primaryType}`;
      const isSelected = featuredSet.has(item.id);
      const countText = item.evolvesTo ? `${item.count}/3` : `x${item.count || 1}`;

      const tile = document.createElement("div");
      const sheenClass =
        item.rarity === "legendary" || item.rarity === "mythical"
          ? " surface-sheen"
          : "";
      const dupeCount = Math.max(0, (Number(item.count) || 1) - 1);
      const dismantlePc = getDismantlePcValue(item.rarity);
      const showDismantle = !state.showcasePickerMode && dupeCount > 0;

      tile.className = `collection-tile ${bgClass} collection-tile--${item.rarity}${sheenClass}${
        state.showcasePickerMode ? " is-selectable" : ""
      }${isSelected && state.showcasePickerMode ? " is-selected" : ""}${
        showDismantle ? " has-dismantle" : ""
      }`;

      const typePillsHtml = (item.types || [])
        .map((t) => `<span class="type-pill type-pill--xs type-pill--${t.toLowerCase()}">${escapeHtml(t)}</span>`)
        .join("");

      tile.innerHTML = `
        ${showDismantle ? `<button type="button" class="collection-dismantle-btn" data-dismantle-id="${item.id}" title="Dismantle 1 duplicate for ${dismantlePc} PC" aria-label="Dismantle 1 duplicate for ${dismantlePc} PC">♻️ +${dismantlePc}</button>` : ""}
        <span class="collection-tile__count" title="${item.evolvesTo ? "Duplicates toward evolution" : "Owned count"}">${countText}</span>
        ${isSelected ? `<span class="collection-tile__star" title="Featured on Profile">★</span>` : ""}
        <img class="collection-tile__img" src="${getPokemonArtworkUrl(item.id)}" alt="${escapeHtml(item.name)}" decoding="async" />
        <span class="collection-tile__name">${escapeHtml(item.name)}</span>
        <div class="collection-tile__types">${typePillsHtml}</div>
        <span class="collection-tile__meta">Gen ${item.gen} • ${escapeHtml(RARITY_META[item.rarity]?.label || item.rarity)}</span>
      `;

      if (state.showcasePickerMode) {
        tile.setAttribute("role", "button");
        tile.tabIndex = 0;
        tile.addEventListener("click", () => toggleFeaturedPokemon(item.id));
      } else if (showDismantle) {
        const dBtn = tile.querySelector(`[data-dismantle-id="${item.id}"]`);
        if (dBtn) {
          dBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            handleDismantleDuplicate(item.id);
          });
        }
      }

      els.collectionGrid.appendChild(tile);
    });
  }

  function openCollectionModal(options = {}) {
    state.showcasePickerMode = Boolean(options.pickerMode);
    renderCollectionModal(true);
    els.collectionModal.hidden = false;
    syncBodyScrollLock();
  }

  function closeCollectionModal() {
    const wasPicker = state.showcasePickerMode;
    state.showcasePickerMode = false;
    els.collectionModal.hidden = true;
    syncBodyScrollLock();
    if (wasPicker) {
      openProfileModal();
    }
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
      els.maxBadges[mode].textContent = `Max ${maxScore} XP`;

      const bestRecord = scores[`${mode}_${state.selectedGen}`];
      const bestEl = els.bestBadges[mode];
      if (bestRecord && typeof bestRecord.score === "number") {
        bestEl.textContent = `Best: ${bestRecord.score}/${bestRecord.maxScore} XP`;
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
      els.filterSummary.textContent = `${getGenLabel(state.selectedGen)}: ${totalUnique} Pokémon available in Unranked modes`;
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
    if (els.colorGameScreen) els.colorGameScreen.hidden = screenName !== "color-game";
    if (els.colorResultsScreen) els.colorResultsScreen.hidden = screenName !== "color-results";
    if (els.pixelGameScreen) els.pixelGameScreen.hidden = screenName !== "pixel-game";
    if (els.pixelResultsScreen) els.pixelResultsScreen.hidden = screenName !== "pixel-results";
    if (els.sizeGameScreen) els.sizeGameScreen.hidden = screenName !== "size-game";
    if (els.sizeResultsScreen) els.sizeResultsScreen.hidden = screenName !== "size-results";
    if (els.oddGameScreen) els.oddGameScreen.hidden = screenName !== "odd-game";
    if (els.oddResultsScreen) els.oddResultsScreen.hidden = screenName !== "odd-results";
    if (els.puzzleGameScreen) els.puzzleGameScreen.hidden = screenName !== "puzzle-game";
    if (els.triviaGameScreen) els.triviaGameScreen.hidden = screenName !== "trivia-game";
    if (els.triviaResultsScreen) els.triviaResultsScreen.hidden = screenName !== "trivia-results";
    if (screenName !== "puzzle-game" && typeof stopPuzzleTimer === "function") {
      stopPuzzleTimer();
    }
    if (screenName !== "game" && typeof stopMainRankedTimer === "function") {
      stopMainRankedTimer();
    }
    if (screenName !== "odd-game" && typeof stopOddRankedTimer === "function") {
      stopOddRankedTimer();
    }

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

  function stopMainRankedTimer() {
    if (state.rankedTimerId) {
      clearInterval(state.rankedTimerId);
      state.rankedTimerId = null;
    }
  }

  function updateMainTimerDisplay() {
    if (!els.hudTimerPill || !els.hudTimerVal) return;
    if (!state.isRanked) {
      els.hudTimerPill.hidden = true;
      return;
    }
    els.hudTimerPill.hidden = false;
    els.hudTimerVal.textContent = `${state.rankedTimeLeft}s`;
    els.hudTimerPill.classList.toggle("is-urgent", state.rankedTimeLeft <= 10);
  }

  function startMainRankedTimer() {
    stopMainRankedTimer();
    if (!state.isRanked) {
      updateMainTimerDisplay();
      return;
    }
    state.rankedTimeLeft = RANKED_TIMER_SECONDS;
    updateMainTimerDisplay();
    state.rankedTimerId = setInterval(() => {
      if (state.answered) {
        stopMainRankedTimer();
        return;
      }
      state.rankedTimeLeft -= 1;
      updateMainTimerDisplay();
      if (state.rankedTimeLeft <= 0) {
        stopMainRankedTimer();
        handleSkip({ autoTimedOut: true });
      }
    }, 1000);
  }

  function startGame(difficultyKey, options = {}) {
    const isRanked = Boolean(options && options.isRanked);
    if (isRanked && !getActiveAccount()) {
      openProfileModal("Sign in or create an account to unlock Ranked Modes!");
      return;
    }

    const config = DIFFICULTY_CONFIG[difficultyKey];
    const genKey = isRanked ? "all" : state.selectedGen;
    const filteredPool = getFilteredPool(difficultyKey, genKey);
    if (!config || filteredPool.length === 0) return;

    const selectedQuestions = shuffleArray(filteredPool).slice(0, config.questionsPerRound);
    const rankedRule = RANKED_RULES[difficultyKey] || RANKED_RULES.hard;
    const ptsPerQuestion = isRanked ? rankedRule.correct : config.pointsPerQuestion;

    state.difficulty = difficultyKey;
    state.isRanked = isRanked;
    state.questions = selectedQuestions;
    state.currentIndex = 0;
    state.score = 0;
    state.maxPossibleScore = selectedQuestions.length * ptsPerQuestion;
    state.correctCount = 0;
    state.incorrectCount = 0;
    state.hintsRemaining = HINTS_PER_GAME;
    state.hintUsedOnCurrent = false;
    state.answered = false;
    state.history = [];
    state.selectedPokemonName = null;

    els.hudDifficulty.textContent = isRanked ? `Ranked ${config.label}` : config.label;
    els.hudDifficulty.className = `mode-badge mode-badge--${difficultyKey}`;
    els.hudGenBadge.textContent = isRanked ? "Ranked · All Gens" : getGenLabel(state.selectedGen);
    if (els.hudScoreLabel) {
      els.hudScoreLabel.textContent = isRanked ? "Points" : "XP";
    }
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
    startMainRankedTimer();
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

    stopMainRankedTimer();
    const rankedRule = RANKED_RULES[state.difficulty] || RANKED_RULES.hard;
    const correctDelta = state.isRanked ? rankedRule.correct : config.pointsPerQuestion;
    const wrongDelta = state.isRanked ? rankedRule.wrong : 0;

    if (isCorrect) {
      state.score += correctDelta;
      state.correctCount += 1;
      state.history.push({
        id: currentPokemon.id,
        name: currentPokemon.name,
        status: "correct",
        points: correctDelta
      });
      lockQuestionAndShowFeedback(
        "correct",
        state.isRanked ? `Correct! +${correctDelta} pts` : `Correct! +${correctDelta} XP`,
        `It's ${currentPokemon.name}!`
      );
    } else {
      state.score += wrongDelta;
      state.incorrectCount += 1;
      state.history.push({
        id: currentPokemon.id,
        name: currentPokemon.name,
        status: "incorrect",
        guess: resolvedGuess,
        points: wrongDelta
      });
      lockQuestionAndShowFeedback(
        "incorrect",
        state.isRanked ? `Wrong! ${wrongDelta} pts` : "Not quite!",
        `You guessed ${resolvedGuess}. The correct answer was ${currentPokemon.name}.`
      );
    }
  }

  function handleSkip(options = {}) {
    if (state.answered) return;
    stopMainRankedTimer();

    const autoTimedOut = Boolean(options && options.autoTimedOut);
    const rankedRule = RANKED_RULES[state.difficulty] || RANKED_RULES.hard;
    const skipDelta = state.isRanked ? rankedRule.skip : 0;
    const currentPokemon = state.questions[state.currentIndex];

    state.score += skipDelta;
    state.incorrectCount += 1;
    state.history.push({
      id: currentPokemon.id,
      name: currentPokemon.name,
      status: "skipped",
      points: skipDelta
    });

    if (autoTimedOut) {
      state.answered = true;
      els.hudScore.textContent = String(state.score);
      handleNext();
      return;
    }

    revealPokemonArtwork(currentPokemon);
    lockQuestionAndShowFeedback(
      "skipped",
      state.isRanked ? `Skipped (${skipDelta} pts)` : "Question skipped",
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

    if (state.isRanked) {
      saveBestScore(`ranked_${state.difficulty}`, "all", state.score, state.maxPossibleScore);
    } else {
      saveBestScore(state.difficulty, state.selectedGen, state.score, state.maxPossibleScore);
    }

    const passedForPC =
      total >= config.questionsPerRound && state.correctCount >= config.minCorrectForPC;
    const earnedPC = passedForPC ? config.pcReward : 0;
    const earnedXp = state.isRanked ? Math.max(0, state.correctCount * 2) : Math.max(0, state.score);
    const earnedRankedPoints = state.isRanked ? state.score : 0;

    const accountUpdate = rewardActiveAccount(earnedXp, earnedPC, earnedRankedPoints);

    if (passedForPC) {
      els.resultsPcBanner.className = "results-pc-banner results-pc-banner--earned";
      els.resultsPcBanner.textContent = accountUpdate
        ? `🪙 Mode Cleared! +${earnedPC} PC added (Balance: ${accountUpdate.pokeCoins} PC)`
        : `🪙 Mode Cleared! Sign in to save records & claim ${earnedPC} PC rewards.`;
    } else {
      els.resultsPcBanner.className = "results-pc-banner results-pc-banner--missed";
      els.resultsPcBanner.textContent = `Score at least ${config.minCorrectForPC}/${config.questionsPerRound} in ${config.label} to earn 🪙 ${config.pcReward} PC.`;
    }
    els.resultsPcBanner.hidden = false;

    if (accountUpdate) {
      const signedPts = accountUpdate.earnedRankedPoints >= 0
        ? `+${accountUpdate.earnedRankedPoints}`
        : String(accountUpdate.earnedRankedPoints);
      let note = state.isRanked
        ? `🏆 ${signedPts} Ranked Points for ${accountUpdate.userId} (Total: ${accountUpdate.rankedPoints} pts · Level ${accountUpdate.newLevel})`
        : `+${accountUpdate.earnedXp} XP added to ${accountUpdate.userId} (Total: ${accountUpdate.totalXp} XP · Level ${accountUpdate.newLevel})`;
      if (accountUpdate.leveledUp) {
        note += ` — 🎉 Level Up! Reached Level ${accountUpdate.newLevel}!`;
      }
      els.resultsAccountNote.textContent = note;
      els.resultsAccountNote.hidden = false;
    } else {
      els.resultsAccountNote.textContent =
        "Guest mode: no records saved. Sign in to save scores, earn XP & unlock Ranked Modes.";
      els.resultsAccountNote.hidden = false;
    }

    els.resultsModeBadge.textContent = state.isRanked ? `Ranked ${config.label}` : config.label;
    els.resultsModeBadge.className = `mode-badge mode-badge--${state.difficulty}`;
    els.resultsGenBadge.textContent = state.isRanked ? "Ranked · All Gens" : getGenLabel(state.selectedGen);
    els.resultsRank.textContent = getPerformanceMessage(accuracy);
    els.resultsScore.textContent = String(state.score);
    els.resultsMaxScore.textContent = state.isRanked
      ? `/ ${state.maxPossibleScore} pts`
      : `/ ${state.maxPossibleScore} XP`;
    els.resultsCorrect.textContent = String(state.correctCount);
    els.resultsIncorrect.textContent = String(state.incorrectCount);
    els.resultsAccuracy.textContent = `${accuracy}%`;

    els.resultsRecapList.innerHTML = "";
    state.history.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = `recap-item recap-item--${item.status}`;

      const unit = state.isRanked ? "pts" : "XP";
      const statusLabel =
        item.status === "correct"
          ? `+${item.points} ${unit}`
          : item.status === "skipped"
          ? (state.isRanked && item.points < 0 ? `Skipped (${item.points} pts)` : "Skipped")
          : (state.isRanked && item.points < 0 ? `Missed (${item.points} pts)` : "Missed");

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
     Fun times — Color Match Mode (v2.8.2)
     ======================================================================== */

  const colorState = {
    questions: [],
    currentIndex: 0,
    locked: false,
    targetHue: 0,
    targetSat: 100,
    targetBri: 100,
    history: [],
    isRanked: false
  };

  function getColorRating(pct) {
    if (pct >= 95) return { label: "Perfect!", tier: "perfect" };
    if (pct >= 85) return { label: "Excellent!", tier: "excellent" };
    if (pct >= 70) return { label: "Good!", tier: "good" };
    if (pct >= 50) return { label: "Close!", tier: "close" };
    return { label: "Keep practising!", tier: "practice" };
  }

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function getColorFilterCss(sliderHue, sliderSat, sliderBri) {
    const deltaHue = ((sliderHue - colorState.targetHue) % 360 + 360) % 360;
    const effectiveSat = Math.max(0, 100 + (sliderSat - colorState.targetSat));
    const effectiveBri = Math.max(20, 100 + (sliderBri - colorState.targetBri));
    return `hue-rotate(${deltaHue}deg) saturate(${effectiveSat}%) brightness(${effectiveBri}%)`;
  }

  function updateColorPreview() {
    const h = Number(els.sliderHue.value);
    const s = Number(els.sliderSat.value);
    const b = Number(els.sliderBri.value);
    els.valHue.textContent = `${h}°`;
    els.valSat.textContent = `${s}%`;
    els.valBri.textContent = `${b}%`;
    els.colorLiveImg.style.filter = getColorFilterCss(h, s, b);
  }

  function calculateColorAccuracy(sliderHue, sliderSat, sliderBri) {
    const rawHueDiff = Math.abs(sliderHue - colorState.targetHue);
    const hueDiff = Math.min(rawHueDiff, 360 - rawHueDiff);
    const satDiff = Math.abs(sliderSat - colorState.targetSat);
    const briDiff = Math.abs(sliderBri - colorState.targetBri);

    if (hueDiff <= 2 && satDiff <= 2 && briDiff <= 2) {
      return 100;
    }

    const hueAcc = Math.max(0, 1 - hueDiff / 140);
    const satAcc = Math.max(0, 1 - satDiff / 120);
    const briAcc = Math.max(0, 1 - briDiff / 100);

    return Math.max(0, Math.min(100, Math.round((hueAcc * 0.5 + satAcc * 0.25 + briAcc * 0.25) * 100)));
  }

  function startColorMatchGame(options = {}) {
    const isRanked = Boolean(options && options.isRanked);
    if (isRanked && !getActiveAccount()) {
      openProfileModal("Sign in or create an account to play Ranked Color Match!");
      return;
    }

    const pool = getFilteredPool("elite4", "all");
    if (!pool.length) return;

    colorState.questions = shuffleArray(pool).slice(0, Math.min(10, pool.length));
    colorState.currentIndex = 0;
    colorState.history = [];
    colorState.locked = false;
    colorState.isRanked = isRanked;

    if (els.colorHudBadge) {
      els.colorHudBadge.textContent = isRanked ? "🏆 Ranked Color Match" : "Color Match";
      els.colorHudBadge.className = `mode-badge ${isRanked ? "mode-badge--ranked" : "mode-badge--fun"}`;
    }
    els.colorHudGen.textContent = "All Gens";
    els.colorHudAvg.textContent = "--%";
    showScreen("color-game");
    renderColorQuestion();
  }

  function renderColorQuestion() {
    const total = colorState.questions.length;
    const poke = colorState.questions[colorState.currentIndex];
    colorState.locked = false;

    // Pick a hidden true-colour target slider position so players match by eye
    colorState.targetHue = randomInt(0, 359);
    colorState.targetSat = randomInt(40, 160);
    colorState.targetBri = randomInt(55, 145);

    // Pick an initial scrambled position noticeably away from the target
    const hueOffset = randomInt(65, 295);
    const startHue = (colorState.targetHue + hueOffset) % 360;
    const satDir = colorState.targetSat > 100 ? -1 : 1;
    const startSat = Math.max(10, Math.min(190, colorState.targetSat + satDir * randomInt(35, 65)));
    const briDir = colorState.targetBri > 100 ? -1 : 1;
    const startBri = Math.max(35, Math.min(165, colorState.targetBri + briDir * randomInt(22, 42)));

    els.colorHudQuestion.textContent = `${colorState.currentIndex + 1} / ${total}`;
    els.colorProgressFill.style.width = `${((colorState.currentIndex + 1) / total) * 100}%`;
    els.colorPokeName.textContent = poke.name;
    els.colorStagePrompt.textContent = "Adjust Hue, Saturation & Brightness to match its true colour";

    const artworkUrl = getPokemonArtworkUrl(poke.id);
    els.colorLiveImg.src = artworkUrl;
    els.colorLiveImg.alt = poke.name;
    els.colorLiveStage.hidden = false;
    els.colorCompareStage.hidden = true;
    els.colorFeedbackBanner.hidden = true;

    els.sliderHue.disabled = false;
    els.sliderSat.disabled = false;
    els.sliderBri.disabled = false;
    els.sliderHue.value = String(startHue);
    els.sliderSat.value = String(startSat);
    els.sliderBri.value = String(startBri);
    updateColorPreview();

    els.colorSubmitBtn.hidden = false;
    els.colorNextBtn.hidden = true;
  }

  function handleColorSubmit() {
    if (colorState.locked) return;
    colorState.locked = true;

    const poke = colorState.questions[colorState.currentIndex];
    const h = Number(els.sliderHue.value);
    const s = Number(els.sliderSat.value);
    const b = Number(els.sliderBri.value);
    const filterCss = getColorFilterCss(h, s, b);

    const accuracy = calculateColorAccuracy(h, s, b);
    const rating = getColorRating(accuracy);

    colorState.history.push({
      id: poke.id,
      name: poke.name,
      accuracy,
      rating: rating.label,
      tier: rating.tier
    });

    const avg = Math.round(
      colorState.history.reduce((sum, item) => sum + item.accuracy, 0) / colorState.history.length
    );
    els.colorHudAvg.textContent = `${avg}%`;

    els.sliderHue.disabled = true;
    els.sliderSat.disabled = true;
    els.sliderBri.disabled = true;

    const artworkUrl = getPokemonArtworkUrl(poke.id);
    els.colorUserImg.src = artworkUrl;
    els.colorUserImg.style.filter = filterCss;
    els.colorRealImg.src = artworkUrl;
    els.colorRealImg.style.filter = "none";

    els.colorLiveStage.hidden = true;
    els.colorCompareStage.hidden = false;
    els.colorStagePrompt.textContent = "Compare your match with the real colour";

    els.colorFeedbackPct.textContent = `${accuracy}%`;
    els.colorFeedbackRating.textContent = rating.label;
    els.colorFeedbackBanner.className = `color-feedback-banner color-feedback-banner--${rating.tier}`;
    els.colorFeedbackBanner.hidden = false;

    const isLast = colorState.currentIndex >= colorState.questions.length - 1;
    els.colorSubmitBtn.hidden = true;
    els.colorNextBtn.textContent = isLast ? "View Summary →" : "Next Pokémon →";
    els.colorNextBtn.hidden = false;
  }

  function handleColorNext() {
    if (colorState.currentIndex < colorState.questions.length - 1) {
      colorState.currentIndex += 1;
      renderColorQuestion();
    } else {
      showColorResults();
    }
  }

  function showColorResults() {
    const items = colorState.history;
    const avg = items.length
      ? Math.round(items.reduce((sum, i) => sum + i.accuracy, 0) / items.length)
      : 0;
    const perfects = items.filter((i) => i.accuracy >= 95).length;
    const best = items.length ? Math.max(...items.map((i) => i.accuracy)) : 0;
    const overall = getColorRating(avg);

    if (els.colorResultsBadge) {
      els.colorResultsBadge.textContent = colorState.isRanked ? "🏆 Ranked Color Match" : "Color Match";
      els.colorResultsBadge.className = `mode-badge ${colorState.isRanked ? "mode-badge--ranked" : "mode-badge--fun"}`;
    }
    els.colorResultsGen.textContent = "All Gens";
    els.colorResultsRatingMsg.textContent = overall.label;
    els.colorResultsAvg.textContent = `${avg}%`;
    els.colorResultsPerfects.textContent = String(perfects);
    els.colorResultsBest.textContent = `${best}%`;
    els.colorResultsTier.textContent = overall.label;

    const FUN_MODE_COMPLETION_PC = 50;
    if (els.colorResultsAccountNote) {
      if (colorState.isRanked) {
        const rankedDelta = avg >= 90 ? 20 : avg >= 80 ? 10 : -10;
        const accountUpdate = rewardActiveAccount(0, FUN_MODE_COMPLETION_PC, rankedDelta);
        if (accountUpdate) {
          const signedPts = rankedDelta >= 0 ? `+${rankedDelta}` : String(rankedDelta);
          els.colorResultsAccountNote.textContent =
            `🏆 ${signedPts} Ranked Points (${avg}% avg accuracy) · 🪙 +${FUN_MODE_COMPLETION_PC} PC for ${accountUpdate.userId} (Total: ${accountUpdate.rankedPoints} pts · Balance: ${accountUpdate.pokeCoins} PC)`;
          els.colorResultsAccountNote.hidden = false;
        } else {
          els.colorResultsAccountNote.hidden = true;
        }
      } else {
        const accountUpdate = rewardActiveAccount(0, FUN_MODE_COMPLETION_PC, 0);
        if (accountUpdate) {
          els.colorResultsAccountNote.textContent =
            `🪙 Mode Completed! +${FUN_MODE_COMPLETION_PC} PC added for ${accountUpdate.userId} (Balance: ${accountUpdate.pokeCoins} PC)`;
          els.colorResultsAccountNote.hidden = false;
        } else {
          els.colorResultsAccountNote.textContent =
            `🪙 Sign in to claim +${FUN_MODE_COMPLETION_PC} PC for completing Fun modes!`;
          els.colorResultsAccountNote.hidden = false;
        }
      }
    }

    els.colorResultsRecap.innerHTML = "";
    items.forEach((item, idx) => {
      const li = document.createElement("li");
      li.className = `recap-item recap-item--color-${item.tier}`;
      li.innerHTML = `
        <span class="recap-item__left">
          <img class="recap-thumb" src="${getPokemonArtworkUrl(item.id)}" alt="" loading="lazy" />
          <span>${idx + 1}. ${escapeHtml(item.name)}</span>
        </span>
        <span class="color-recap-badge color-recap-badge--${item.tier}">${item.accuracy}% · ${escapeHtml(item.rating)}</span>
      `;
      els.colorResultsRecap.appendChild(li);
    });

    showScreen("color-results");
  }


  /* ========================================================================
     Fun times — Pixel Reveal Mode (v2.8.2)
     ======================================================================== */

  const PIXEL_STAGES = [
    { pixels: 10, blurPx: 18, points: 100 },
    { pixels: 16, blurPx: 13, points: 80 },
    { pixels: 24, blurPx: 8, points: 60 },
    { pixels: 36, blurPx: 5, points: 40 },
    { pixels: 52, blurPx: 2.5, points: 20 }
  ];

  const pixelState = {
    questions: [],
    currentIndex: 0,
    stageIndex: 0,
    score: 0,
    answered: false,
    loadedImg: null,
    useFallback: false,
    suggestions: [],
    activeSuggestionIndex: -1,
    history: []
  };

  function drawPixelatedCanvas(img, pixelCount, revealFull = false) {
    const canvas = els.pixelCanvas;
    if (!canvas) return false;
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return false;

    const size = canvas.width || 240;
    ctx.clearRect(0, 0, size, size);

    if (revealFull) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, 0, 0, size, size);
      return true;
    }

    const off = document.createElement("canvas");
    off.width = pixelCount;
    off.height = pixelCount;
    const offCtx = off.getContext && off.getContext("2d");
    if (!offCtx) return false;

    offCtx.imageSmoothingEnabled = true;
    offCtx.drawImage(img, 0, 0, pixelCount, pixelCount);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, pixelCount, pixelCount, 0, 0, size, size);
    return true;
  }

  function renderPixelStageVisual(revealFull = false) {
    const stage = PIXEL_STAGES[pixelState.stageIndex] || PIXEL_STAGES[PIXEL_STAGES.length - 1];
    if (pixelState.useFallback || !pixelState.loadedImg) {
      els.pixelCanvas.hidden = true;
      els.pixelFallbackImg.hidden = false;
      els.pixelFallbackImg.style.filter = revealFull ? "none" : `blur(${stage.blurPx}px)`;
      return;
    }

    els.pixelFallbackImg.hidden = true;
    els.pixelCanvas.hidden = false;
    try {
      const ok = drawPixelatedCanvas(pixelState.loadedImg, stage.pixels, revealFull);
      if (!ok) {
        pixelState.useFallback = true;
        els.pixelCanvas.hidden = true;
        els.pixelFallbackImg.hidden = false;
        els.pixelFallbackImg.style.filter = revealFull ? "none" : `blur(${stage.blurPx}px)`;
      }
    } catch {
      pixelState.useFallback = true;
      els.pixelCanvas.hidden = true;
      els.pixelFallbackImg.hidden = false;
      els.pixelFallbackImg.style.filter = revealFull ? "none" : `blur(${stage.blurPx}px)`;
    }
  }

  function updatePixelStageUI() {
    const stage = PIXEL_STAGES[pixelState.stageIndex];
    const totalStages = PIXEL_STAGES.length;
    els.pixelStagePill.textContent = `Stage ${pixelState.stageIndex + 1} / ${totalStages} · ${stage.points} pts`;
    els.pixelEnhanceBtn.disabled = pixelState.answered || pixelState.stageIndex >= totalStages - 1;
    els.pixelEnhanceBtn.textContent =
      pixelState.stageIndex >= totalStages - 1 ? "Max Clarity" : "🔍 Enhance (-20)";
    if (els.pixelStageDots) {
      const dots = els.pixelStageDots.querySelectorAll(".pixel-stage-dot");
      dots.forEach((dot, idx) => {
        dot.classList.toggle("is-active", idx <= pixelState.stageIndex);
      });
    }
  }

  function clearPixelSuggestions() {
    pixelState.suggestions = [];
    pixelState.activeSuggestionIndex = -1;
    els.pixelSuggestionsList.innerHTML = "";
    els.pixelSuggestionsList.hidden = true;
    if (els.pixelGuessInput) els.pixelGuessInput.setAttribute("aria-expanded", "false");
  }

  function renderPixelSuggestions(query) {
    if (pixelState.answered) {
      clearPixelSuggestions();
      return;
    }
    const matches = findSuggestions(query);
    pixelState.suggestions = matches;
    pixelState.activeSuggestionIndex = -1;

    if (!matches.length) {
      els.pixelSuggestionsList.innerHTML = "";
      els.pixelSuggestionsList.hidden = true;
      return;
    }

    els.pixelSuggestionsList.innerHTML = "";
    matches.forEach((entry, idx) => {
      const li = document.createElement("li");
      li.className = "suggestion-item";
      li.setAttribute("role", "option");
      li.innerHTML = `<span>${escapeHtml(entry.name)}</span><span class="suggestion-gen">Gen ${entry.gen}</span>`;

      const selectThis = () => {
        els.pixelGuessInput.value = entry.name;
        els.pixelInputHint.hidden = true;
        clearPixelSuggestions();
        els.pixelGuessInput.focus();
      };
      li.addEventListener("mousedown", (e) => {
        e.preventDefault();
        selectThis();
      });
      li.addEventListener("click", selectThis);
      els.pixelSuggestionsList.appendChild(li);
    });
    els.pixelSuggestionsList.hidden = false;
    if (els.pixelGuessInput) els.pixelGuessInput.setAttribute("aria-expanded", "true");
  }

  function startPixelRevealGame() {
    const pool = getFilteredPool("elite4", "all");
    if (!pool.length) return;

    pixelState.questions = shuffleArray(pool).slice(0, Math.min(10, pool.length));
    pixelState.currentIndex = 0;
    pixelState.score = 0;
    pixelState.history = [];
    pixelState.answered = false;

    els.pixelHudGen.textContent = "All Gens";
    els.pixelHudScore.textContent = "0";
    showScreen("pixel-game");
    renderPixelQuestion();
  }

  function renderPixelQuestion() {
    const total = pixelState.questions.length;
    const poke = pixelState.questions[pixelState.currentIndex];
    pixelState.stageIndex = 0;
    pixelState.answered = false;
    pixelState.loadedImg = null;
    pixelState.useFallback = false;

    els.pixelHudQuestion.textContent = `${pixelState.currentIndex + 1} / ${total}`;
    els.pixelProgressFill.style.width = `${((pixelState.currentIndex + 1) / total) * 100}%`;
    els.pixelFeedback.hidden = true;
    if (els.pixelTryToast) els.pixelTryToast.hidden = true;
    els.pixelInputHint.hidden = true;
    els.pixelGuessForm.hidden = false;
    els.pixelGuessInput.disabled = false;
    els.pixelGuessInput.value = "";
    els.pixelSubmitBtn.disabled = false;
    els.pixelSkipBtn.disabled = false;
    els.pixelNextBtn.hidden = true;
    clearPixelSuggestions();
    updatePixelStageUI();

    const artworkUrl = getPokemonArtworkUrl(poke.id);
    els.pixelFallbackImg.src = artworkUrl;
    els.pixelFallbackImg.alt = poke.name;

    // Clear canvas while loading
    if (els.pixelCanvas && els.pixelCanvas.getContext) {
      const ctx = els.pixelCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, els.pixelCanvas.width, els.pixelCanvas.height);
    }

    const questionToken = pixelState.currentIndex;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (pixelState.currentIndex !== questionToken) return;
      pixelState.loadedImg = img;
      renderPixelStageVisual(pixelState.answered);
    };
    img.onerror = () => {
      if (pixelState.currentIndex !== questionToken) return;
      pixelState.useFallback = true;
      renderPixelStageVisual(pixelState.answered);
    };
    img.src = artworkUrl;
  }

  function handlePixelEnhance() {
    if (pixelState.answered) return;
    if (pixelState.stageIndex < PIXEL_STAGES.length - 1) {
      pixelState.stageIndex += 1;
      updatePixelStageUI();
      renderPixelStageVisual(false);
    }
  }

  function finishPixelQuestion(status, pointsEarned, title, detail) {
    pixelState.answered = true;
    clearPixelSuggestions();
    renderPixelStageVisual(true);
    updatePixelStageUI();

    const poke = pixelState.questions[pixelState.currentIndex];
    pixelState.score += pointsEarned;
    els.pixelHudScore.textContent = String(pixelState.score);

    pixelState.history.push({
      id: poke.id,
      name: poke.name,
      status,
      stage: pixelState.stageIndex + 1,
      points: pointsEarned
    });

    if (els.pixelTryToast) els.pixelTryToast.hidden = true;
    const iconMap = { correct: "✅", incorrect: "❌", skipped: "⏭️" };
    if (els.pixelFeedbackIcon) {
      els.pixelFeedbackIcon.textContent = iconMap[status] || "✨";
    }
    els.pixelFeedback.className = `feedback-box feedback-box--${status}`;
    els.pixelFeedbackTitle.textContent = title;
    els.pixelFeedbackDetail.textContent = detail;
    els.pixelFeedback.hidden = false;

    els.pixelGuessForm.hidden = true;
    const isLast = pixelState.currentIndex >= pixelState.questions.length - 1;
    els.pixelNextBtn.textContent = isLast ? "View Results →" : "Next Pokémon →";
    els.pixelNextBtn.hidden = false;
  }

  function handlePixelGuessSubmit(event) {
    event.preventDefault();
    if (pixelState.answered) return;

    const raw = els.pixelGuessInput.value.trim();
    if (!raw) {
      els.pixelInputHint.textContent = "Type a Pokémon name first.";
      els.pixelInputHint.hidden = false;
      return;
    }

    const resolved = resolveValidPokemonName(raw);
    if (!resolved) {
      els.pixelInputHint.textContent = "Select a valid Pokémon name from the suggestions.";
      els.pixelInputHint.hidden = false;
      return;
    }

    els.pixelInputHint.hidden = true;
    const poke = pixelState.questions[pixelState.currentIndex];

    if (normalizeName(resolved) === normalizeName(poke.name)) {
      const stage = PIXEL_STAGES[pixelState.stageIndex];
      finishPixelQuestion(
        "correct",
        stage.points,
        `Spot on! +${stage.points} pts`,
        `You identified ${poke.name} at Stage ${pixelState.stageIndex + 1}!`
      );
      return;
    }

    // Wrong guess: auto-sharpen to next stage if available, otherwise reveal
    if (pixelState.stageIndex < PIXEL_STAGES.length - 1) {
      pixelState.stageIndex += 1;
      updatePixelStageUI();
      renderPixelStageVisual(false);
      els.pixelGuessInput.value = "";
      clearPixelSuggestions();
      if (els.pixelTryToast) {
        els.pixelTryToast.textContent = `Not ${resolved} — clarity enhanced to Stage ${pixelState.stageIndex + 1} (${PIXEL_STAGES[pixelState.stageIndex].points} pts remaining).`;
        els.pixelTryToast.hidden = false;
      }
      els.pixelGuessInput.focus();
    } else {
      finishPixelQuestion(
        "incorrect",
        0,
        "Out of stages!",
        `You guessed ${resolved}. It was ${poke.name}!`
      );
    }
  }

  function handlePixelSkip() {
    if (pixelState.answered) return;
    const poke = pixelState.questions[pixelState.currentIndex];
    finishPixelQuestion("skipped", 0, "Skipped", `It was ${poke.name}!`);
  }

  function handlePixelNext() {
    if (pixelState.currentIndex < pixelState.questions.length - 1) {
      pixelState.currentIndex += 1;
      renderPixelQuestion();
    } else {
      showPixelResults();
    }
  }

  function showPixelResults() {
    const items = pixelState.history;
    const total = items.length;
    const maxScore = total * 100;
    const solved = items.filter((i) => i.status === "correct").length;
    const instant = items.filter((i) => i.status === "correct" && i.stage === 1).length;
    const accuracy = total ? Math.round((solved / total) * 100) : 0;

    els.pixelResultsGen.textContent = "All Gens";
    els.pixelResultsRank.textContent = getPerformanceMessage(accuracy);
    els.pixelResultsScore.textContent = String(pixelState.score);
    els.pixelResultsMax.textContent = `/ ${maxScore}`;
    els.pixelResultsSolved.textContent = `${solved} / ${total}`;
    els.pixelResultsInstant.textContent = String(instant);
    els.pixelResultsAccuracy.textContent = `${accuracy}%`;

    const pixelReward = rewardActiveAccount(0, 50, 0);
    if (els.pixelResultsAccountNote) {
      if (pixelReward) {
        els.pixelResultsAccountNote.textContent =
          `🪙 Mode Completed! +50 PC added for ${pixelReward.userId} (Balance: ${pixelReward.pokeCoins} PC)`;
      } else {
        els.pixelResultsAccountNote.textContent =
          "🪙 Sign in to claim +50 PC for completing Fun modes!";
      }
      els.pixelResultsAccountNote.hidden = false;
    }

    els.pixelResultsRecap.innerHTML = "";
    items.forEach((item, idx) => {
      const li = document.createElement("li");
      li.className = `recap-item recap-item--${item.status}`;
      const label =
        item.status === "correct"
          ? `Stage ${item.stage} · +${item.points}`
          : item.status === "skipped"
          ? "Skipped"
          : "Missed";
      li.innerHTML = `
        <span class="recap-item__left">
          <img class="recap-thumb" src="${getPokemonArtworkUrl(item.id)}" alt="" loading="lazy" />
          <span>${idx + 1}. ${escapeHtml(item.name)}</span>
        </span>
        <span class="recap-status">${label}</span>
      `;
      els.pixelResultsRecap.appendChild(li);
    });

    showScreen("pixel-results");
  }


  /* ========================================================================
     Fun times — Heavier or Taller Mixed Mode (v2.8.2)
     ======================================================================== */

  const sizeState = {
    pool: [],
    streak: 0,
    bestStreak: 0,
    newBest: false,
    answered: false,
    lost: false,
    metric: "weight", // "weight" | "height"
    left: null,
    right: null,
    history: []
  };

  function getSizeBestStreak() {
    if (!state.cloudAccount) return 0;
    return Math.max(0, Number(state.cloudAccount.sizeBestStreak) || 0);
  }

  function saveSizeBestStreak(val) {
    if (!state.cloudAccount || !state.currentUser) return;
    const nextVal = Math.max(0, Number(val) || 0);
    if (nextVal > (Number(state.cloudAccount.sizeBestStreak) || 0)) {
      state.cloudAccount.sizeBestStreak = nextVal;
      syncProfileToCloud(state.cloudAccount);
    }
  }

  function getPokemonMeasure(poke) {
    if (typeof POKEMON_MEASUREMENTS === "undefined" || !poke) return null;
    const pair = POKEMON_MEASUREMENTS[poke.id];
    if (!pair) return null;
    return { height: pair[0], weight: pair[1] };
  }

  function formatMeasure(val, metric) {
    return metric === "weight" ? `${val} kg` : `${val} m`;
  }

  function startSizeGame() {
    const rawPool = getFilteredPool("elite4", "all");
    const validPool = rawPool.filter((p) => Boolean(getPokemonMeasure(p)));
    if (validPool.length < 2) return;

    sizeState.pool = validPool;
    sizeState.streak = 0;
    sizeState.bestStreak = getSizeBestStreak();
    sizeState.newBest = false;
    sizeState.answered = false;
    sizeState.lost = false;
    sizeState.history = [];

    els.sizeHudGen.textContent = "All Gens";
    els.sizeHudStreak.textContent = "0";
    els.sizeHudBest.textContent = String(sizeState.bestStreak);

    showScreen("size-game");
    renderNextSizeMatchup();
  }

  function pickNonTyingPair(pool, metric) {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const idxA = Math.floor(Math.random() * pool.length);
      let idxB = Math.floor(Math.random() * pool.length);
      if (idxB === idxA) idxB = (idxA + 1) % pool.length;
      const a = pool[idxA];
      const b = pool[idxB];
      const mA = getPokemonMeasure(a);
      const mB = getPokemonMeasure(b);
      if (mA && mB && mA[metric] !== mB[metric]) {
        return [a, b];
      }
    }
    return [pool[0], pool[1]];
  }

  function renderNextSizeMatchup() {
    sizeState.answered = false;
    sizeState.lost = false;
    sizeState.metric = Math.random() < 0.5 ? "weight" : "height";

    const [leftPoke, rightPoke] = pickNonTyingPair(sizeState.pool, sizeState.metric);
    sizeState.left = leftPoke;
    sizeState.right = rightPoke;

    const isWeight = sizeState.metric === "weight";
    els.sizePromptBanner.className = `size-prompt-banner size-prompt-banner--${sizeState.metric}`;
    els.sizePromptIcon.textContent = isWeight ? "⚖️" : "📏";
    els.sizePromptText.textContent = isWeight
      ? "Which Pokémon is HEAVIER?"
      : "Which Pokémon is TALLER?";

    const placeholder = isWeight ? "??? kg" : "??? m";

    els.sizeImgLeft.src = getPokemonArtworkUrl(leftPoke.id);
    els.sizeImgLeft.alt = leftPoke.name;
    els.sizeNameLeft.textContent = leftPoke.name;
    els.sizeStatLeft.textContent = placeholder;

    els.sizeImgRight.src = getPokemonArtworkUrl(rightPoke.id);
    els.sizeImgRight.alt = rightPoke.name;
    els.sizeNameRight.textContent = rightPoke.name;
    els.sizeStatRight.textContent = placeholder;

    els.sizeCardLeft.className = "size-choice-card";
    els.sizeCardRight.className = "size-choice-card";
    els.sizeCardLeft.disabled = false;
    els.sizeCardRight.disabled = false;
    els.sizeFeedback.hidden = true;
  }

  function handleSizeChoice(side) {
    if (sizeState.answered) return;
    sizeState.answered = true;

    const metric = sizeState.metric;
    const leftVal = getPokemonMeasure(sizeState.left)[metric];
    const rightVal = getPokemonMeasure(sizeState.right)[metric];
    const winnerSide = leftVal >= rightVal ? "left" : "right";
    const isCorrect = side === winnerSide;

    els.sizeStatLeft.textContent = formatMeasure(leftVal, metric);
    els.sizeStatRight.textContent = formatMeasure(rightVal, metric);
    els.sizeCardLeft.disabled = true;
    els.sizeCardRight.disabled = true;

    if (winnerSide === "left") {
      els.sizeCardLeft.classList.add("is-winner");
      if (!isCorrect) els.sizeCardRight.classList.add("is-wrong");
    } else {
      els.sizeCardRight.classList.add("is-winner");
      if (!isCorrect) els.sizeCardLeft.classList.add("is-wrong");
    }

    const winnerPoke = winnerSide === "left" ? sizeState.left : sizeState.right;
    const loserPoke = winnerSide === "left" ? sizeState.right : sizeState.left;
    const winnerVal = winnerSide === "left" ? leftVal : rightVal;
    const loserVal = winnerSide === "left" ? rightVal : leftVal;

    sizeState.history.push({
      metric,
      leftName: sizeState.left.name,
      rightName: sizeState.right.name,
      leftVal,
      rightVal,
      winnerId: winnerPoke.id,
      winnerName: winnerPoke.name,
      correct: isCorrect
    });

    if (isCorrect) {
      sizeState.streak += 1;
      if (sizeState.streak > sizeState.bestStreak) {
        sizeState.bestStreak = sizeState.streak;
        sizeState.newBest = true;
        saveSizeBestStreak(sizeState.bestStreak);
      }
      els.sizeHudStreak.textContent = String(sizeState.streak);
      els.sizeHudBest.textContent = String(sizeState.bestStreak);

      els.sizeFeedback.className = "feedback-box feedback-box--correct";
      els.sizeFeedbackIcon.textContent = "✅";
      els.sizeFeedbackTitle.textContent = `Correct! Streak: ${sizeState.streak}`;
      els.sizeFeedbackDetail.textContent = `${winnerPoke.name} (${formatMeasure(winnerVal, metric)}) beats ${loserPoke.name} (${formatMeasure(loserVal, metric)}).`;
      els.sizeNextBtn.textContent = "Next Matchup →";
    } else {
      sizeState.lost = true;
      els.sizeFeedback.className = "feedback-box feedback-box--incorrect";
      els.sizeFeedbackIcon.textContent = "❌";
      els.sizeFeedbackTitle.textContent = "Streak Over!";
      els.sizeFeedbackDetail.textContent = `${winnerPoke.name} (${formatMeasure(winnerVal, metric)}) was ${metric === "weight" ? "heavier" : "taller"} than ${loserPoke.name} (${formatMeasure(loserVal, metric)}).`;
      els.sizeNextBtn.textContent = "View Summary →";
    }
    els.sizeFeedback.hidden = false;
  }

  function handleSizeNext() {
    if (sizeState.lost) {
      showSizeResults();
    } else {
      renderNextSizeMatchup();
    }
  }

  function showSizeResults() {
    els.sizeResultsGen.textContent = "All Gens";
    els.sizeResultsStreak.textContent = String(sizeState.streak);

    let msg = "Nice warm-up — Pokédex sizes can be wild!";
    if (sizeState.streak >= 15) msg = "Unstoppable Pokédex encyclopedia!";
    else if (sizeState.streak >= 8) msg = "Impressive eye for Pokémon sizes!";
    else if (sizeState.streak >= 4) msg = "Solid streak! Keep pushing it higher.";
    els.sizeResultsMsg.textContent = msg;

    const sizeReward = rewardActiveAccount(0, 50, 0);
    if (sizeReward) {
      const streakLabel = sizeState.newBest
        ? `🏆 New Personal Best Streak: ${sizeState.bestStreak}!`
        : `🏆 Best Streak: ${sizeState.bestStreak}`;
      els.sizeResultsBestNote.textContent =
        `${streakLabel} · 🪙 +50 PC (Balance: ${sizeReward.pokeCoins} PC)`;
    } else {
      els.sizeResultsBestNote.textContent =
        "Guest mode: sign in to save your streak & claim +50 PC!";
    }
    els.sizeResultsBestNote.hidden = false;

    els.sizeResultsRecap.innerHTML = "";
    sizeState.history.forEach((item, idx) => {
      const li = document.createElement("li");
      li.className = `recap-item recap-item--${item.correct ? "correct" : "incorrect"}`;
      const icon = item.metric === "weight" ? "⚖️" : "📏";
      li.innerHTML = `
        <span class="recap-item__left">
          <img class="recap-thumb" src="${getPokemonArtworkUrl(item.winnerId)}" alt="" loading="lazy" />
          <span>${idx + 1}. ${icon} ${escapeHtml(item.leftName)} (${formatMeasure(item.leftVal, item.metric)}) vs ${escapeHtml(item.rightName)} (${formatMeasure(item.rightVal, item.metric)})</span>
        </span>
        <span class="recap-status">${item.correct ? "✓" : "✕"}</span>
      `;
      els.sizeResultsRecap.appendChild(li);
    });

    showScreen("size-results");
  }


  /* ========================================================================
     Fun times — Odd One Out Mode (v2.8.2)
     ======================================================================== */

  const oddState = {
    puzzles: [],
    currentIndex: 0,
    score: 0,
    hintsLeft: 3,
    hintUsedThisRound: false,
    answered: false,
    isRanked: false,
    rankedPoints: 0,
    timerId: null,
    timeLeft: 30,
    history: []
  };

  function generateTypeOddPuzzle() {
    const allTypes = Array.from(
      new Set(COLLECTIBLE_POKEMON.flatMap((p) => p.types || []))
    );
    const shuffledTypes = shuffleArray(allTypes);

    for (const targetType of shuffledTypes) {
      const matching = shuffleArray(
        COLLECTIBLE_POKEMON.filter((p) => (p.types || []).includes(targetType))
      );
      if (matching.length < 3) continue;

      const trio = matching.slice(0, 3);
      const trioIds = new Set(trio.map((p) => p.id));
      const nonMatching = shuffleArray(
        COLLECTIBLE_POKEMON.filter(
          (p) => !trioIds.has(p.id) && !(p.types || []).includes(targetType)
        )
      );

      for (const odd of nonMatching) {
        // Ensure no other single type accidentally creates a competing 3-vs-1 split
        const four = [...trio, odd];
        const typeCounts = {};
        four.forEach((p) => {
          (p.types || []).forEach((t) => {
            typeCounts[t] = (typeCounts[t] || 0) + 1;
          });
        });
        const threeWayTypes = Object.entries(typeCounts).filter(([, c]) => c === 3);
        if (threeWayTypes.length === 1 && threeWayTypes[0][0] === targetType) {
          return {
            options: shuffleArray(four),
            oddId: odd.id,
            oddName: odd.name,
            hint: "Think about their Pokémon Type!",
            ruleShort: `${targetType}-type`,
            explanation: `${trio.map((p) => p.name).join(", ")} are all ${targetType}-type, while ${odd.name} is ${(odd.types || []).join("/")}.`
          };
        }
      }
    }
    return null;
  }

  function generateGenOddPuzzle() {
    const gens = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const pool = getFilteredPool("elite4", "all");

    for (const targetGen of gens) {
      const inGen = shuffleArray(pool.filter((p) => p.gen === targetGen));
      const outGen = shuffleArray(pool.filter((p) => p.gen !== targetGen));
      if (inGen.length < 3 || outGen.length < 1) continue;

      const trio = inGen.slice(0, 3);
      const odd = outGen[0];
      return {
        options: shuffleArray([...trio, odd]),
        oddId: odd.id,
        oddName: odd.name,
        hint: "Think about which Generation each Pokémon is from!",
        ruleShort: `Gen ${targetGen}`,
        explanation: `${trio.map((p) => p.name).join(", ")} are all from Gen ${targetGen}, while ${odd.name} is from Gen ${odd.gen}.`
      };
    }
    return null;
  }

  function generateStageOddPuzzle() {
    const basePool = shuffleArray(
      COLLECTIBLE_POKEMON.filter((p) => p.stage === 1 && p.maxStage >= 2)
    );
    const finalPool = shuffleArray(
      COLLECTIBLE_POKEMON.filter((p) => p.isFinal && p.maxStage >= 2)
    );
    if (basePool.length < 3 || finalPool.length < 3) return null;

    const threeBase = Math.random() < 0.5;
    if (threeBase) {
      const trio = basePool.slice(0, 3);
      const trioChains = new Set(trio.map((p) => p.chainId));
      const odd = finalPool.find((p) => !trioChains.has(p.chainId));
      if (!odd) return null;
      return {
        options: shuffleArray([...trio, odd]),
        oddId: odd.id,
        oddName: odd.name,
        hint: "Look at their Evolution Stage (base form vs fully evolved)!",
        ruleShort: "Base forms",
        explanation: `${trio.map((p) => p.name).join(", ")} are all first-stage base forms, while ${odd.name} is fully evolved.`
      };
    } else {
      const trio = finalPool.slice(0, 3);
      const trioChains = new Set(trio.map((p) => p.chainId));
      const odd = basePool.find((p) => !trioChains.has(p.chainId));
      if (!odd) return null;
      return {
        options: shuffleArray([...trio, odd]),
        oddId: odd.id,
        oddName: odd.name,
        hint: "Look at their Evolution Stage (base form vs fully evolved)!",
        ruleShort: "Final evolutions",
        explanation: `${trio.map((p) => p.name).join(", ")} are all fully evolved Pokémon, while ${odd.name} is still a base form.`
      };
    }
  }

  function generateLegendaryOddPuzzle() {
    const legends = shuffleArray(
      COLLECTIBLE_POKEMON.filter((p) => p.rarity === "legendary" || p.rarity === "mythical")
    );
    const regulars = shuffleArray(
      COLLECTIBLE_POKEMON.filter((p) => p.rarity === "common" || p.rarity === "epic")
    );
    if (legends.length < 3 || regulars.length < 3) return null;

    const threeLegends = Math.random() < 0.5;
    if (threeLegends) {
      const trio = legends.slice(0, 3);
      const odd = regulars[0];
      return {
        options: shuffleArray([...trio, odd]),
        oddId: odd.id,
        oddName: odd.name,
        hint: "Think about Legendary & Mythical status!",
        ruleShort: "Legendary/Mythical",
        explanation: `${trio.map((p) => p.name).join(", ")} are all Legendary/Mythical Pokémon, while ${odd.name} is a regular Pokémon.`
      };
    } else {
      const trio = regulars.slice(0, 3);
      const odd = legends[0];
      return {
        options: shuffleArray([...trio, odd]),
        oddId: odd.id,
        oddName: odd.name,
        hint: "Think about Legendary & Mythical status!",
        ruleShort: "Non-Legendary",
        explanation: `${odd.name} is a Legendary/Mythical Pokémon, while ${trio.map((p) => p.name).join(", ")} are regular Pokémon.`
      };
    }
  }

  function buildOddOneOutDeck(count = 10) {
    const generators = [
      generateTypeOddPuzzle,
      generateGenOddPuzzle,
      generateStageOddPuzzle,
      generateLegendaryOddPuzzle
    ];
    const puzzles = [];
    let guard = 0;
    while (puzzles.length < count && guard < 80) {
      guard += 1;
      const genFn = generators[puzzles.length % generators.length];
      const puzzle = genFn();
      if (puzzle) puzzles.push(puzzle);
    }
    return shuffleArray(puzzles);
  }

  function stopOddRankedTimer() {
    if (oddState.timerId) {
      clearInterval(oddState.timerId);
      oddState.timerId = null;
    }
  }

  function updateOddTimerDisplay() {
    if (!els.oddTimerPill || !els.oddTimerVal) return;
    if (!oddState.isRanked) {
      els.oddTimerPill.hidden = true;
      return;
    }
    els.oddTimerPill.hidden = false;
    els.oddTimerVal.textContent = `${oddState.timeLeft}s`;
    els.oddTimerPill.classList.toggle("is-urgent", oddState.timeLeft <= 10);
  }

  function startOddRankedTimer() {
    stopOddRankedTimer();
    if (!oddState.isRanked) {
      updateOddTimerDisplay();
      return;
    }
    oddState.timeLeft = RANKED_TIMER_SECONDS;
    updateOddTimerDisplay();
    oddState.timerId = setInterval(() => {
      if (oddState.answered) {
        stopOddRankedTimer();
        return;
      }
      oddState.timeLeft -= 1;
      updateOddTimerDisplay();
      if (oddState.timeLeft <= 0) {
        stopOddRankedTimer();
        handleOddTimeout();
      }
    }, 1000);
  }

  function handleOddTimeout() {
    if (oddState.answered) return;
    oddState.answered = true;
    const puzzle = oddState.puzzles[oddState.currentIndex];
    oddState.rankedPoints += RANKED_RULES.odd.skip;
    els.oddHudScore.textContent = String(oddState.rankedPoints);
    oddState.history.push({
      oddId: puzzle.oddId,
      oddName: puzzle.oddName,
      ruleShort: puzzle.ruleShort,
      correct: false,
      points: RANKED_RULES.odd.skip
    });
    handleOddNext();
  }

  function startOddGame(options = {}) {
    const isRanked = Boolean(options && options.isRanked);
    if (isRanked && !getActiveAccount()) {
      openProfileModal("Sign in or create an account to unlock Ranked Modes!");
      return;
    }

    oddState.puzzles = buildOddOneOutDeck(10);
    if (!oddState.puzzles.length) return;
    oddState.currentIndex = 0;
    oddState.score = 0;
    oddState.rankedPoints = 0;
    oddState.hintsLeft = isRanked ? 0 : 3;
    oddState.hintUsedThisRound = false;
    oddState.answered = false;
    oddState.isRanked = isRanked;
    oddState.history = [];

    if (els.oddHudScoreLabel) {
      els.oddHudScoreLabel.textContent = isRanked ? "Points" : "Score";
    }
    els.oddHudScore.textContent = "0";
    showScreen("odd-game");
    renderOddPuzzle();
  }

  function renderOddPuzzle() {
    const total = oddState.puzzles.length;
    const puzzle = oddState.puzzles[oddState.currentIndex];
    oddState.answered = false;
    oddState.hintUsedThisRound = false;

    els.oddHudQuestion.textContent = `${oddState.currentIndex + 1} / ${total}`;
    els.oddProgressFill.style.width = `${((oddState.currentIndex + 1) / total) * 100}%`;
    els.oddHintsLeft.textContent = String(oddState.hintsLeft);
    els.oddHintBtn.hidden = oddState.isRanked;
    els.oddHintBtn.disabled = oddState.isRanked || oddState.hintsLeft <= 0;
    els.oddHintBanner.hidden = true;
    els.oddHintBanner.textContent = "";
    els.oddFeedback.hidden = true;

    els.oddGrid.innerHTML = "";
    puzzle.options.forEach((poke) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "odd-card";
      btn.dataset.pokeId = String(poke.id);
      btn.innerHTML = `
        <img class="odd-card__img" src="${getPokemonArtworkUrl(poke.id)}" alt="${escapeHtml(poke.name)}" decoding="async" />
        <span class="odd-card__name">${escapeHtml(poke.name)}</span>
      `;
      btn.addEventListener("click", () => handleOddPick(poke.id));
      els.oddGrid.appendChild(btn);
    });

    startOddRankedTimer();
  }

  function handleOddHint() {
    if (oddState.isRanked || oddState.answered || oddState.hintUsedThisRound || oddState.hintsLeft <= 0) return;
    const puzzle = oddState.puzzles[oddState.currentIndex];
    oddState.hintsLeft -= 1;
    oddState.hintUsedThisRound = true;
    els.oddHintsLeft.textContent = String(oddState.hintsLeft);
    els.oddHintBtn.disabled = true;
    els.oddHintBanner.textContent = `💡 ${puzzle.hint}`;
    els.oddHintBanner.hidden = false;
  }

  function handleOddPick(pickedId) {
    if (oddState.answered) return;
    oddState.answered = true;
    stopOddRankedTimer();
    els.oddHintBtn.disabled = true;

    const puzzle = oddState.puzzles[oddState.currentIndex];
    const isCorrect = pickedId === puzzle.oddId;

    const cards = els.oddGrid.querySelectorAll(".odd-card");
    cards.forEach((card) => {
      card.disabled = true;
      const cid = Number(card.dataset.pokeId);
      if (cid === puzzle.oddId) {
        card.classList.add("is-odd-winner");
      } else if (cid === pickedId && !isCorrect) {
        card.classList.add("is-odd-wrong");
      }
    });

    const ptsDelta = oddState.isRanked
      ? (isCorrect ? RANKED_RULES.odd.correct : RANKED_RULES.odd.wrong)
      : (isCorrect ? 1 : 0);

    if (isCorrect) {
      oddState.score += 1;
    }
    if (oddState.isRanked) {
      oddState.rankedPoints += ptsDelta;
      els.oddHudScore.textContent = String(oddState.rankedPoints);
    } else {
      els.oddHudScore.textContent = String(oddState.score);
    }

    oddState.history.push({
      oddId: puzzle.oddId,
      oddName: puzzle.oddName,
      ruleShort: puzzle.ruleShort,
      correct: isCorrect,
      points: ptsDelta
    });

    els.oddFeedback.className = `feedback-box feedback-box--${isCorrect ? "correct" : "incorrect"}`;
    els.oddFeedbackIcon.textContent = isCorrect ? "✅" : "❌";
    els.oddFeedbackTitle.textContent = isCorrect
      ? (oddState.isRanked
          ? `Correct! +${RANKED_RULES.odd.correct} pts — ${puzzle.oddName} is the Odd One Out.`
          : `Correct! ${puzzle.oddName} is the Odd One Out.`)
      : (oddState.isRanked
          ? `Wrong! ${RANKED_RULES.odd.wrong} pts — ${puzzle.oddName} was the Odd One Out.`
          : `Not quite! ${puzzle.oddName} was the Odd One Out.`);
    els.oddFeedbackDetail.textContent = puzzle.explanation;
    els.oddFeedback.hidden = false;

    const isLast = oddState.currentIndex >= oddState.puzzles.length - 1;
    els.oddNextBtn.textContent = isLast ? "View Results →" : "Next Puzzle →";
  }

  function handleOddNext() {
    stopOddRankedTimer();
    if (oddState.currentIndex < oddState.puzzles.length - 1) {
      oddState.currentIndex += 1;
      renderOddPuzzle();
    } else {
      showOddResults();
    }
  }

  function showOddResults() {
    stopOddRankedTimer();
    const items = oddState.history;
    const total = items.length;
    const correct = oddState.score;
    const missed = total - correct;
    const accuracy = total ? Math.round((correct / total) * 100) : 0;

    els.oddResultsRank.textContent = getPerformanceMessage(accuracy);
    els.oddResultsScore.textContent = oddState.isRanked ? String(oddState.rankedPoints) : String(correct);
    els.oddResultsMax.textContent = oddState.isRanked ? `/ ${total * RANKED_RULES.odd.correct} pts` : `/ ${total}`;
    els.oddResultsCorrect.textContent = String(correct);
    els.oddResultsMissed.textContent = String(missed);
    els.oddResultsAccuracy.textContent = `${accuracy}%`;

    if (els.oddResultsAccountNote) {
      if (oddState.isRanked) {
        const earnedXp = Math.max(0, correct * 2);
        const accountUpdate = rewardActiveAccount(earnedXp, 50, oddState.rankedPoints);
        if (accountUpdate) {
          const signedPts = accountUpdate.earnedRankedPoints >= 0
            ? `+${accountUpdate.earnedRankedPoints}`
            : String(accountUpdate.earnedRankedPoints);
          let note = `🏆 ${signedPts} Ranked Points · 🪙 +50 PC for ${accountUpdate.userId} (Total: ${accountUpdate.rankedPoints} pts · Balance: ${accountUpdate.pokeCoins} PC · Level ${accountUpdate.newLevel})`;
          if (accountUpdate.leveledUp) {
            note += ` — 🎉 Level Up! Reached Level ${accountUpdate.newLevel}!`;
          }
          els.oddResultsAccountNote.textContent = note;
          els.oddResultsAccountNote.hidden = false;
        } else {
          els.oddResultsAccountNote.hidden = true;
        }
      } else {
        const accountUpdate = rewardActiveAccount(0, 50, 0);
        if (accountUpdate) {
          els.oddResultsAccountNote.textContent =
            `🪙 Mode Completed! +50 PC added for ${accountUpdate.userId} (Balance: ${accountUpdate.pokeCoins} PC)`;
          els.oddResultsAccountNote.hidden = false;
        } else {
          els.oddResultsAccountNote.textContent =
            "🪙 Sign in to claim +50 PC for completing Fun modes!";
          els.oddResultsAccountNote.hidden = false;
        }
      }
    }

    els.oddResultsRecap.innerHTML = "";
    items.forEach((item, idx) => {
      const li = document.createElement("li");
      li.className = `recap-item recap-item--${item.correct ? "correct" : "incorrect"}`;
      li.innerHTML = `
        <span class="recap-item__left">
          <img class="recap-thumb" src="${getPokemonArtworkUrl(item.oddId)}" alt="" loading="lazy" />
          <span>${idx + 1}. ${escapeHtml(item.oddName)} (${escapeHtml(item.ruleShort)})</span>
        </span>
        <span class="recap-status">${item.correct ? "✓" : "✕"}</span>
      `;
      els.oddResultsRecap.appendChild(li);
    });

    showScreen("odd-results");
  }


  /* ========================================================================
     Fun times — 3x3 Image Tile Puzzle Mode (v3.1.0)
     ======================================================================== */

  const PUZZLE_GRID_SIZE = 3;
  const PUZZLE_TILE_COUNT = PUZZLE_GRID_SIZE * PUZZLE_GRID_SIZE;

  const puzzleState = {
    pokemon: null,
    tiles: [], // tiles[slotIndex] = originalTileIndex (0..15)
    blankTileSet: new Set(), // tile indices that are completely empty/transparent
    selectedSlot: null,
    moves: 0,
    elapsedSeconds: 0,
    timerId: null,
    peekTimeoutId: null,
    solved: false
  };

  function formatPuzzleTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  }

  function stopPuzzleTimer() {
    if (puzzleState.timerId) {
      clearInterval(puzzleState.timerId);
      puzzleState.timerId = null;
    }
    if (puzzleState.peekTimeoutId) {
      clearTimeout(puzzleState.peekTimeoutId);
      puzzleState.peekTimeoutId = null;
    }
  }

  function startPuzzleTimer() {
    stopPuzzleTimer();
    puzzleState.elapsedSeconds = 0;
    els.puzzleHudTime.textContent = "0:00";
    puzzleState.timerId = setInterval(() => {
      puzzleState.elapsedSeconds += 1;
      els.puzzleHudTime.textContent = formatPuzzleTime(puzzleState.elapsedSeconds);
    }, 1000);
  }

  function isTileCorrectAtSlot(origIdx, slotIdx, blankSet = puzzleState.blankTileSet) {
    if (origIdx === slotIdx) return true;
    // Any completely blank/transparent tile placed in any blank slot is visually identical & valid
    return blankSet.has(origIdx) && blankSet.has(slotIdx);
  }

  function countPlacedTiles(tiles, blankSet = puzzleState.blankTileSet) {
    let placed = 0;
    for (let i = 0; i < tiles.length; i += 1) {
      if (isTileCorrectAtSlot(tiles[i], i, blankSet)) placed += 1;
    }
    return placed;
  }

  function detectBlankTiles(artworkUrl, pokemonId) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!puzzleState.pokemon || puzzleState.pokemon.id !== pokemonId) return;
      try {
        const size = 160; // 40x40 per tile
        const tilePx = size / PUZZLE_GRID_SIZE;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext && canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, size, size);

        const blanks = new Set();
        for (let idx = 0; idx < PUZZLE_TILE_COUNT; idx += 1) {
          const r = Math.floor(idx / PUZZLE_GRID_SIZE);
          const c = idx % PUZZLE_GRID_SIZE;
          const data = ctx.getImageData(c * tilePx, r * tilePx, tilePx, tilePx).data;
          let visiblePixels = 0;
          for (let p = 3; p < data.length; p += 4) {
            if (data[p] > 18) {
              visiblePixels += 1;
              if (visiblePixels >= 6) break;
            }
          }
          if (visiblePixels < 6) {
            blanks.add(idx);
          }
        }
        puzzleState.blankTileSet = blanks;
        if (!puzzleState.solved && countPlacedTiles(puzzleState.tiles) === PUZZLE_TILE_COUNT) {
          puzzleState.solved = true;
          stopPuzzleTimer();
          els.puzzleBoard.classList.add("is-solved");
          els.puzzlePeekBtn.disabled = true;
          els.puzzlePokeLabel.textContent = `✨ ${puzzleState.pokemon.name}!`;
          els.puzzleSolvedTitle.textContent = `Solved — It's ${puzzleState.pokemon.name}!`;
          const puzzleReward = rewardActiveAccount(0, 50, 0);
          els.puzzleSolvedDetail.textContent = puzzleReward
            ? `Completed in ${puzzleState.moves} moves (${formatPuzzleTime(puzzleState.elapsedSeconds)}) · 🪙 +50 PC (Balance: ${puzzleReward.pokeCoins} PC)!`
            : `Completed in ${puzzleState.moves} moves (${formatPuzzleTime(puzzleState.elapsedSeconds)}). Sign in to claim +50 PC!`;
          els.puzzleSolvedBanner.hidden = false;
        }
        renderPuzzleBoard();
      } catch {
        // Ignore if canvas pixel inspection is unavailable
      }
    };
    const sep = artworkUrl.includes("?") ? "&" : "?";
    img.src = `${artworkUrl}${sep}cors=1`;
  }

  function generateScrambledTiles() {
    const ordered = Array.from({ length: PUZZLE_TILE_COUNT }, (_, i) => i);
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const shuffled = shuffleArray(ordered);
      if (countPlacedTiles(shuffled) <= 3) return shuffled;
    }
    return shuffleArray(ordered);
  }

  function startPuzzleGame() {
    const pool = getFilteredPool("elite4", "all");
    if (!pool.length) return;

    const chosen = pool[Math.floor(Math.random() * pool.length)];
    puzzleState.pokemon = chosen;
    puzzleState.blankTileSet = new Set();
    puzzleState.tiles = generateScrambledTiles();
    puzzleState.selectedSlot = null;
    puzzleState.moves = 0;
    puzzleState.solved = false;

    const artworkUrl = getPokemonArtworkUrl(chosen.id);
    els.puzzlePeekImg.src = artworkUrl;
    els.puzzlePeekOverlay.hidden = true;
    els.puzzlePeekBtn.disabled = false;
    els.puzzleSolvedBanner.hidden = true;
    els.puzzlePokeLabel.textContent = "Tap two tiles to swap them";
    els.puzzleHudMoves.textContent = "0";
    els.puzzleBoard.classList.remove("is-solved");

    showScreen("puzzle-game");
    renderPuzzleBoard();
    detectBlankTiles(artworkUrl, chosen.id);
    startPuzzleTimer();
  }

  function renderPuzzleBoard() {
    const artworkUrl = getPokemonArtworkUrl(puzzleState.pokemon.id);
    const placed = countPlacedTiles(puzzleState.tiles);
    els.puzzleHudPlaced.textContent = `${placed} / ${PUZZLE_TILE_COUNT}`;

    els.puzzleBoard.innerHTML = "";
    puzzleState.tiles.forEach((origIdx, slotIdx) => {
      const tileBtn = document.createElement("button");
      tileBtn.type = "button";
      tileBtn.className = "puzzle-tile";
      if (puzzleState.selectedSlot === slotIdx) {
        tileBtn.classList.add("is-selected");
      }
      if (isTileCorrectAtSlot(origIdx, slotIdx) && !puzzleState.solved) {
        tileBtn.classList.add("is-correct-slot");
      }
      tileBtn.disabled = puzzleState.solved;

      const origRow = Math.floor(origIdx / PUZZLE_GRID_SIZE);
      const origCol = origIdx % PUZZLE_GRID_SIZE;
      const posX = (origCol / (PUZZLE_GRID_SIZE - 1)) * 100;
      const posY = (origRow / (PUZZLE_GRID_SIZE - 1)) * 100;

      tileBtn.style.backgroundImage = `url("${artworkUrl}")`;
      tileBtn.style.backgroundSize = `${PUZZLE_GRID_SIZE * 100}% ${PUZZLE_GRID_SIZE * 100}%`;
      tileBtn.style.backgroundPosition = `${posX}% ${posY}%`;
      tileBtn.setAttribute("aria-label", `Puzzle tile ${slotIdx + 1}`);
      tileBtn.addEventListener("click", () => handlePuzzleTileTap(slotIdx));
      els.puzzleBoard.appendChild(tileBtn);
    });
  }

  function handlePuzzleTileTap(slotIdx) {
    if (puzzleState.solved) return;

    if (puzzleState.selectedSlot === null) {
      puzzleState.selectedSlot = slotIdx;
      renderPuzzleBoard();
      return;
    }

    if (puzzleState.selectedSlot === slotIdx) {
      puzzleState.selectedSlot = null;
      renderPuzzleBoard();
      return;
    }

    // Swap the two tiles
    const a = puzzleState.selectedSlot;
    const b = slotIdx;
    [puzzleState.tiles[a], puzzleState.tiles[b]] = [puzzleState.tiles[b], puzzleState.tiles[a]];
    puzzleState.selectedSlot = null;
    puzzleState.moves += 1;
    els.puzzleHudMoves.textContent = String(puzzleState.moves);

    if (countPlacedTiles(puzzleState.tiles) === PUZZLE_TILE_COUNT) {
      puzzleState.solved = true;
      stopPuzzleTimer();
      els.puzzleBoard.classList.add("is-solved");
      els.puzzlePeekBtn.disabled = true;
      els.puzzlePokeLabel.textContent = `✨ ${puzzleState.pokemon.name}!`;
      els.puzzleSolvedTitle.textContent = `Solved — It's ${puzzleState.pokemon.name}!`;
      const puzzleReward = rewardActiveAccount(0, 50, 0);
      els.puzzleSolvedDetail.textContent = puzzleReward
        ? `Completed in ${puzzleState.moves} moves (${formatPuzzleTime(puzzleState.elapsedSeconds)}) · 🪙 +50 PC (Balance: ${puzzleReward.pokeCoins} PC)!`
        : `Completed in ${puzzleState.moves} moves (${formatPuzzleTime(puzzleState.elapsedSeconds)}). Sign in to claim +50 PC!`;
      els.puzzleSolvedBanner.hidden = false;
    }

    renderPuzzleBoard();
  }

  function handlePuzzlePeek() {
    if (puzzleState.solved) return;
    if (puzzleState.peekTimeoutId) {
      clearTimeout(puzzleState.peekTimeoutId);
    }
    els.puzzlePeekOverlay.hidden = false;
    els.puzzlePeekBtn.disabled = true;
    puzzleState.peekTimeoutId = setTimeout(() => {
      els.puzzlePeekOverlay.hidden = true;
      els.puzzlePeekBtn.disabled = puzzleState.solved;
      puzzleState.peekTimeoutId = null;
    }, 2000);
  }

  /* ========================================================================
     Event Listeners
     ======================================================================== */

  // Openable Mode Packets (Accordion toggle for compact mobile navigation)
  const packetTriggers = document.querySelectorAll(".mode-packet__trigger");
  packetTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const packet = trigger.closest(".mode-packet");
      const contentId = trigger.getAttribute("aria-controls");
      const content = contentId ? document.getElementById(contentId) : null;
      if (!packet || !content) return;

      const willOpen = trigger.getAttribute("aria-expanded") !== "true";

      // Close other packets so mobile stays compact
      packetTriggers.forEach((otherTrigger) => {
        if (otherTrigger === trigger) return;
        const otherPacket = otherTrigger.closest(".mode-packet");
        const otherId = otherTrigger.getAttribute("aria-controls");
        const otherContent = otherId ? document.getElementById(otherId) : null;
        otherTrigger.setAttribute("aria-expanded", "false");
        if (otherPacket) otherPacket.classList.remove("is-open");
        if (otherContent) otherContent.hidden = true;
      });

      trigger.setAttribute("aria-expanded", String(willOpen));
      packet.classList.toggle("is-open", willOpen);
      content.hidden = !willOpen;
    });
  });

  // Color Match Mode Listeners
  if (els.startColorMatchBtn) {
    els.startColorMatchBtn.addEventListener("click", () => startColorMatchGame({ isRanked: false }));
  }
  if (els.sliderHue && els.sliderSat && els.sliderBri) {
    [els.sliderHue, els.sliderSat, els.sliderBri].forEach((slider) => {
      slider.addEventListener("input", updateColorPreview);
    });
  }
  if (els.colorSubmitBtn) {
    els.colorSubmitBtn.addEventListener("click", handleColorSubmit);
  }
  if (els.colorNextBtn) {
    els.colorNextBtn.addEventListener("click", handleColorNext);
  }
  if (els.colorQuitBtn) {
    els.colorQuitBtn.addEventListener("click", () => showScreen("menu"));
  }
  if (els.colorPlayAgainBtn) {
    els.colorPlayAgainBtn.addEventListener("click", () => startColorMatchGame({ isRanked: colorState.isRanked }));
  }
  if (els.colorBackMenuBtn) {
    els.colorBackMenuBtn.addEventListener("click", () => showScreen("menu"));
  }

  // Pixel Reveal Mode Listeners
  if (els.startPixelRevealBtn) {
    els.startPixelRevealBtn.addEventListener("click", startPixelRevealGame);
  }
  if (els.pixelEnhanceBtn) {
    els.pixelEnhanceBtn.addEventListener("click", handlePixelEnhance);
  }
  if (els.pixelGuessInput) {
    els.pixelGuessInput.addEventListener("input", () => {
      renderPixelSuggestions(els.pixelGuessInput.value);
    });
    els.pixelGuessInput.addEventListener("blur", () => {
      setTimeout(clearPixelSuggestions, 160);
    });
  }
  if (els.pixelGuessForm) {
    els.pixelGuessForm.addEventListener("submit", handlePixelGuessSubmit);
  }
  if (els.pixelSkipBtn) {
    els.pixelSkipBtn.addEventListener("click", handlePixelSkip);
  }
  if (els.pixelNextBtn) {
    els.pixelNextBtn.addEventListener("click", handlePixelNext);
  }
  if (els.pixelQuitBtn) {
    els.pixelQuitBtn.addEventListener("click", () => showScreen("menu"));
  }
  if (els.pixelPlayAgainBtn) {
    els.pixelPlayAgainBtn.addEventListener("click", startPixelRevealGame);
  }
  if (els.pixelBackMenuBtn) {
    els.pixelBackMenuBtn.addEventListener("click", () => showScreen("menu"));
  }

  // Heavier or Taller Mode Listeners
  if (els.startSizeGameBtn) {
    els.startSizeGameBtn.addEventListener("click", startSizeGame);
  }
  if (els.sizeCardLeft) {
    els.sizeCardLeft.addEventListener("click", () => handleSizeChoice("left"));
  }
  if (els.sizeCardRight) {
    els.sizeCardRight.addEventListener("click", () => handleSizeChoice("right"));
  }
  if (els.sizeNextBtn) {
    els.sizeNextBtn.addEventListener("click", handleSizeNext);
  }
  if (els.sizeQuitBtn) {
    els.sizeQuitBtn.addEventListener("click", () => showScreen("menu"));
  }
  if (els.sizePlayAgainBtn) {
    els.sizePlayAgainBtn.addEventListener("click", startSizeGame);
  }
  if (els.sizeBackMenuBtn) {
    els.sizeBackMenuBtn.addEventListener("click", () => showScreen("menu"));
  }

  // Odd One Out Mode Listeners
  if (els.startOddGameBtn) {
    els.startOddGameBtn.addEventListener("click", startOddGame);
  }
  if (els.oddHintBtn) {
    els.oddHintBtn.addEventListener("click", handleOddHint);
  }
  if (els.oddNextBtn) {
    els.oddNextBtn.addEventListener("click", handleOddNext);
  }
  if (els.oddQuitBtn) {
    els.oddQuitBtn.addEventListener("click", () => showScreen("menu"));
  }
  if (els.oddPlayAgainBtn) {
    els.oddPlayAgainBtn.addEventListener("click", () => startOddGame({ isRanked: oddState.isRanked }));
  }
  if (els.oddBackMenuBtn) {
    els.oddBackMenuBtn.addEventListener("click", () => showScreen("menu"));
  }

  // 4x4 Tile Puzzle Mode Listeners
  if (els.startPuzzleGameBtn) {
    els.startPuzzleGameBtn.addEventListener("click", startPuzzleGame);
  }
  if (els.puzzlePeekBtn) {
    els.puzzlePeekBtn.addEventListener("click", handlePuzzlePeek);
  }
  if (els.puzzleNextBtn) {
    els.puzzleNextBtn.addEventListener("click", startPuzzleGame);
  }
  if (els.puzzleReshuffleBtn) {
    els.puzzleReshuffleBtn.addEventListener("click", startPuzzleGame);
  }
  if (els.puzzleQuitBtn) {
    els.puzzleQuitBtn.addEventListener("click", () => showScreen("menu"));
  }

  // Ranked Leaderboard Modal
  if (els.leaderboardBtn) {
    els.leaderboardBtn.addEventListener("click", openLeaderboardModal);
  }
  if (els.leaderboardCloseBtn) {
    els.leaderboardCloseBtn.addEventListener("click", closeLeaderboardModal);
  }
  if (els.leaderboardDoneBtn) {
    els.leaderboardDoneBtn.addEventListener("click", closeLeaderboardModal);
  }
  if (els.leaderboardModal) {
    els.leaderboardModal.addEventListener("click", (event) => {
      if (event.target === els.leaderboardModal) closeLeaderboardModal();
    });
  }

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
  if (els.deleteAccountBtn) {
    els.deleteAccountBtn.addEventListener("click", handleDeleteAccount);
  }
  els.settingsModal.addEventListener("click", (event) => {
    if (event.target === els.settingsModal) closeSettingsModal();
  });

  // Profile Modal
  els.profileBtn.addEventListener("click", openProfileModal);
  if (els.profileAvatarBtn) {
    els.profileAvatarBtn.addEventListener("click", () => {
      if (!els.profileAvatarPicker) return;
      setAvatarPickerOpen(els.profileAvatarPicker.hidden);
    });
  }
  if (els.profileAvatarPickerClose) {
    els.profileAvatarPickerClose.addEventListener("click", () => setAvatarPickerOpen(false));
  }
  if (els.profileBannerBtn) {
    els.profileBannerBtn.addEventListener("click", () => {
      if (!els.profileBannerPicker) return;
      setBannerPickerOpen(els.profileBannerPicker.hidden);
    });
  }
  if (els.profileBannerPickerClose) {
    els.profileBannerPickerClose.addEventListener("click", () => setBannerPickerOpen(false));
  }
  if (els.profileOpenBannerShopBtn) {
    els.profileOpenBannerShopBtn.addEventListener("click", () => {
      closeProfileModal();
      openShopModal("banners");
    });
  }
  if (els.publicProfileCloseBtn) {
    els.publicProfileCloseBtn.addEventListener("click", closePublicProfileModal);
  }
  if (els.publicProfileDoneBtn) {
    els.publicProfileDoneBtn.addEventListener("click", closePublicProfileModal);
  }
  if (els.publicProfileModal) {
    els.publicProfileModal.addEventListener("click", (event) => {
      if (event.target === els.publicProfileModal) closePublicProfileModal();
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.authUser) {
      touchOnlinePresence();
    }
  });
  els.profileCloseBtn.addEventListener("click", closeProfileModal);
  els.profileDoneBtn.addEventListener("click", closeProfileModal);
  els.authTabLogin.addEventListener("click", () => setAuthMode("login"));
  els.authTabRegister.addEventListener("click", () => setAuthMode("register"));
  els.profileAuthForm.addEventListener("submit", handleAuthSubmit);

  if (els.authForgotBtn) {
    els.authForgotBtn.addEventListener("click", handleForgotPassword);
  }
  if (els.profileOtpForm) {
    els.profileOtpForm.addEventListener("submit", handleOtpVerifySubmit);
  }
  if (els.otpResendBtn) {
    els.otpResendBtn.addEventListener("click", handleOtpResend);
  }
  if (els.otpBackBtn) {
    els.otpBackBtn.addEventListener("click", handleOtpBack);
  }
  if (els.profileRecoveryForm) {
    els.profileRecoveryForm.addEventListener("submit", handlePasswordRecoverySubmit);
  }
  els.profileLogoutBtn.addEventListener("click", handleLogout);
  els.profileEditShowcaseBtn.addEventListener("click", () => {
    closeProfileModal();
    openCollectionModal({ pickerMode: true });
  });
  els.profileModal.addEventListener("click", (event) => {
    if (event.target === els.profileModal) closeProfileModal();
  });

  // Unified Shop Modal (Eggs & Pokéballs)
  els.shopBtn.addEventListener("click", () => openShopModal(state.shopTab || "eggs"));
  els.shopCloseBtn.addEventListener("click", closeShopModal);
  els.shopDoneBtn.addEventListener("click", closeShopModal);
  if (els.shopTabEggs) {
    els.shopTabEggs.addEventListener("click", () => setShopTab("eggs"));
  }
  if (els.shopTabPokeballs) {
    els.shopTabPokeballs.addEventListener("click", () => setShopTab("pokeballs"));
  }
  if (els.shopTabBanners) {
    els.shopTabBanners.addEventListener("click", () => setShopTab("banners"));
  }
  els.shopOpenCollectionBtn.addEventListener("click", () => {
    closeShopModal();
    openCollectionModal();
  });
  els.shopModal.addEventListener("click", (event) => {
    if (event.target === els.shopModal) closeShopModal();
  });

  // Dedicated Collection Modal
  els.collectionBtn.addEventListener("click", () => openCollectionModal());
  els.collectionCloseBtn.addEventListener("click", closeCollectionModal);
  els.collectionDoneBtn.addEventListener("click", closeCollectionModal);
  els.collectionPickerDoneBtn.addEventListener("click", closeCollectionModal);
  els.collectionFilterToggleBtn.addEventListener("click", () => {
    const willOpen = els.collectionFilterPanel.hidden;
    els.collectionFilterPanel.hidden = !willOpen;
    els.collectionFilterToggleBtn.setAttribute("aria-expanded", String(willOpen));
  });
  els.collectionTypeFilter.addEventListener("change", (event) => {
    state.collectionFilters.type = event.target.value;
    renderCollectionModal();
  });
  els.collectionGenFilter.addEventListener("change", (event) => {
    state.collectionFilters.gen = event.target.value;
    renderCollectionModal();
  });
  els.collectionRarityFilter.addEventListener("change", (event) => {
    state.collectionFilters.rarity = event.target.value;
    renderCollectionModal();
  });
  els.collectionClearFiltersBtn.addEventListener("click", () => {
    state.collectionFilters = { type: "all", gen: "all", rarity: "all" };
    els.collectionTypeFilter.value = "all";
    els.collectionGenFilter.value = "all";
    els.collectionRarityFilter.value = "all";
    renderCollectionModal();
  });
  els.collectionModal.addEventListener("click", (event) => {
    if (event.target === els.collectionModal) closeCollectionModal();
  });

  // Egg Crack / Pokéball Open Modal
  els.eggVisualBtn.addEventListener("click", handleCrackEgg);
  els.crackEggBtn.addEventListener("click", handleCrackEgg);
  if (els.revealAllMultiBtn) {
    els.revealAllMultiBtn.addEventListener("click", revealAllMultiCardsNow);
  }
  if (els.openAnother10Btn) {
    els.openAnother10Btn.addEventListener("click", handleOpenAnother10);
  }
  if (els.collectionDismantleAllBtn) {
    els.collectionDismantleAllBtn.addEventListener("click", handleDismantleAllDuplicates);
  }
  if (els.collectionDupesOnlyBtn) {
    els.collectionDupesOnlyBtn.addEventListener("click", () => {
      state.collectionDupesOnly = !state.collectionDupesOnly;
      renderCollectionModal(true);
    });
  }
  if (els.dismantleConfirmCancelBtn) {
    els.dismantleConfirmCancelBtn.addEventListener("click", closeDismantleConfirmModal);
  }
  if (els.dismantleConfirmOkBtn) {
    els.dismantleConfirmOkBtn.addEventListener("click", () => {
      const fn = state.pendingDismantleAction;
      closeDismantleConfirmModal();
      if (typeof fn === "function") fn();
    });
  }
  if (els.dismantleConfirmModal) {
    els.dismantleConfirmModal.addEventListener("click", (e) => {
      if (e.target === els.dismantleConfirmModal) closeDismantleConfirmModal();
    });
  }
  els.hatchCollectBtn.addEventListener("click", closeEggCrackModal);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (els.publicProfileModal && !els.publicProfileModal.hidden) {
        closePublicProfileModal();
        return;
      }
      if (els.leaderboardModal && !els.leaderboardModal.hidden) closeLeaderboardModal();
      if (!els.settingsModal.hidden) closeSettingsModal();
      if (!els.profileModal.hidden) closeProfileModal();
      if (!els.shopModal.hidden) closeShopModal();
      if (!els.collectionModal.hidden) closeCollectionModal();
      if (!els.eggCrackModal.hidden && !state.pendingOpening) closeEggCrackModal();
    }
  });

  els.startButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.getAttribute("data-difficulty");
      startGame(mode, { isRanked: false });
    });
  });

  if (els.rankedStartButtons) {
    els.rankedStartButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const mode = button.getAttribute("data-ranked-mode");
        if (!getActiveAccount()) {
          openProfileModal("Sign in or create an account to unlock Ranked Modes!");
          return;
        }
        if (mode === "odd") {
          startOddGame({ isRanked: true });
        } else if (mode === "color") {
          startColorMatchGame({ isRanked: true });
        } else if (mode === "hard" || mode === "elite4") {
          startGame(mode, { isRanked: true });
        }
      });
    });
  }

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
      startGame(state.difficulty, { isRanked: state.isRanked });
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

  // Prevent pinch-zoom gestures on iOS Safari
  document.addEventListener("gesturestart", (event) => {
    event.preventDefault();
  });

  initTheme();
  initProfile();
  renderGenerationChips();
  updateDifficultyCards();
  showScreen("menu");

  /* ========================================================================
     Fun times — Pokémon Trivia Mode (Games & Anime Mixed, v3.7.0)
     ======================================================================== */

  const TRIVIA_ROUND_SIZE = 10;
  const triviaState = {
    filter: "all",
    questions: [],
    currentIndex: 0,
    score: 0,
    locked: false,
    history: []
  };

  function getTriviaFilterLabel(filter) {
    if (filter === "Anime") return "Anime";
    if (filter === "Games") return "Games";
    return "Mixed";
  }

  function startTriviaGame(filterOverride) {
    const bank = typeof POKEMON_TRIVIA_BANK !== "undefined" && Array.isArray(POKEMON_TRIVIA_BANK)
      ? POKEMON_TRIVIA_BANK
      : [];
    if (!bank.length) return;

    if (typeof filterOverride === "string") {
      triviaState.filter = filterOverride;
    }

    const pool =
      triviaState.filter === "all"
        ? bank
        : bank.filter((q) => q.category === triviaState.filter);

    triviaState.questions = shuffleArray(pool.length ? pool : bank).slice(
      0,
      Math.min(TRIVIA_ROUND_SIZE, pool.length || bank.length)
    );
    triviaState.currentIndex = 0;
    triviaState.score = 0;
    triviaState.locked = false;
    triviaState.history = [];

    if (els.triviaHudCategory) {
      els.triviaHudCategory.textContent = getTriviaFilterLabel(triviaState.filter);
    }
    if (els.triviaFilterButtons) {
      els.triviaFilterButtons.forEach((btn) => {
        const key = btn.getAttribute("data-trivia-filter");
        btn.classList.toggle("is-active", key === triviaState.filter);
      });
    }
    if (els.triviaHudScore) {
      els.triviaHudScore.textContent = "0";
    }

    showScreen("trivia-game");
    renderTriviaQuestion();
  }

  function renderTriviaQuestion() {
    const total = triviaState.questions.length;
    const item = triviaState.questions[triviaState.currentIndex];
    if (!item) return;

    triviaState.locked = false;
    if (els.triviaHudQuestion) {
      els.triviaHudQuestion.textContent = `${triviaState.currentIndex + 1} / ${total}`;
    }
    if (els.triviaProgressFill) {
      els.triviaProgressFill.style.width = `${((triviaState.currentIndex + 1) / total) * 100}%`;
    }
    if (els.triviaQCatPill) {
      const isAnime = item.category === "Anime";
      els.triviaQCatPill.textContent = isAnime ? "📺 Anime" : "🎮 Games";
      els.triviaQCatPill.className = `trivia-cat-pill trivia-cat-pill--${isAnime ? "anime" : "games"}`;
    }
    if (els.triviaQDiffPill) {
      const diffKey = String(item.difficulty || "Easy").toLowerCase();
      els.triviaQDiffPill.textContent = item.difficulty || "Easy";
      els.triviaQDiffPill.className = `trivia-diff-pill trivia-diff-pill--${diffKey}`;
    }
    if (els.triviaArtworkImg) {
      els.triviaArtworkImg.src = getPokemonArtworkUrl(item.pokemonId || 25);
      els.triviaArtworkImg.alt = "";
    }
    if (els.triviaQuestionText) {
      els.triviaQuestionText.textContent = item.question;
    }
    if (els.triviaFeedback) {
      els.triviaFeedback.hidden = true;
    }

    if (els.triviaOptionsGrid) {
      els.triviaOptionsGrid.innerHTML = "";
      const shuffledOptions = shuffleArray(item.options);
      const letters = ["A", "B", "C", "D"];
      shuffledOptions.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "trivia-option-btn";
        btn.setAttribute("data-option", opt);
        btn.innerHTML = `
          <span class="trivia-option-letter">${letters[idx] || idx + 1}</span>
          <span class="trivia-option-text">${escapeHtml(opt)}</span>
        `;
        btn.addEventListener("click", () => handleTriviaAnswer(opt, btn));
        els.triviaOptionsGrid.appendChild(btn);
      });
    }
  }

  function handleTriviaAnswer(selectedOption, clickedBtn) {
    if (triviaState.locked) return;
    triviaState.locked = true;

    const item = triviaState.questions[triviaState.currentIndex];
    const isCorrect = selectedOption === item.answer;
    if (isCorrect) {
      triviaState.score += 1;
      if (els.triviaHudScore) {
        els.triviaHudScore.textContent = String(triviaState.score);
      }
    }

    triviaState.history.push({
      question: item.question,
      category: item.category,
      pokemonId: item.pokemonId || 25,
      selected: selectedOption,
      answer: item.answer,
      correct: isCorrect
    });

    if (els.triviaOptionsGrid) {
      const buttons = els.triviaOptionsGrid.querySelectorAll(".trivia-option-btn");
      buttons.forEach((btn) => {
        btn.disabled = true;
        const val = btn.getAttribute("data-option");
        if (val === item.answer) {
          btn.classList.add("is-correct");
        } else if (btn === clickedBtn && !isCorrect) {
          btn.classList.add("is-wrong");
        }
      });
    }

    if (els.triviaFeedback) {
      els.triviaFeedback.className = `feedback-box feedback-box--${isCorrect ? "correct" : "incorrect"}`;
      if (els.triviaFeedbackIcon) els.triviaFeedbackIcon.textContent = isCorrect ? "✅" : "❌";
      if (els.triviaFeedbackTitle) {
        els.triviaFeedbackTitle.textContent = isCorrect ? "Correct! +2 XP" : `Not quite — ${item.answer}`;
      }
      if (els.triviaFeedbackDetail) {
        els.triviaFeedbackDetail.textContent = item.fact || "";
      }
      if (els.triviaNextBtn) {
        const isLast = triviaState.currentIndex >= triviaState.questions.length - 1;
        els.triviaNextBtn.textContent = isLast ? "View Results →" : "Next Question →";
      }
      els.triviaFeedback.hidden = false;
    }
  }

  function handleTriviaNext() {
    if (triviaState.currentIndex < triviaState.questions.length - 1) {
      triviaState.currentIndex += 1;
      renderTriviaQuestion();
    } else {
      showTriviaResults();
    }
  }

  function showTriviaResults() {
    const items = triviaState.history;
    const total = items.length;
    const correct = triviaState.score;
    const missed = total - correct;
    const accuracy = total ? Math.round((correct / total) * 100) : 0;

    if (els.triviaResultsFilter) {
      els.triviaResultsFilter.textContent = getTriviaFilterLabel(triviaState.filter);
    }
    if (els.triviaResultsRank) els.triviaResultsRank.textContent = getPerformanceMessage(accuracy);
    if (els.triviaResultsScore) els.triviaResultsScore.textContent = String(correct);
    if (els.triviaResultsMax) els.triviaResultsMax.textContent = `/ ${total}`;
    if (els.triviaResultsCorrect) els.triviaResultsCorrect.textContent = String(correct);
    if (els.triviaResultsMissed) els.triviaResultsMissed.textContent = String(missed);
    if (els.triviaResultsAccuracy) els.triviaResultsAccuracy.textContent = `${accuracy}%`;

    if (els.triviaResultsAccountNote) {
      const earnedXp = correct * 2;
      const accountUpdate = rewardActiveAccount(earnedXp, 50, 0);
      if (accountUpdate) {
        let note = earnedXp > 0
          ? `✨ +${earnedXp} XP · 🪙 +50 PC earned for ${accountUpdate.userId} (Balance: ${accountUpdate.pokeCoins} PC · Level ${accountUpdate.newLevel})`
          : `🪙 Mode Completed! +50 PC earned for ${accountUpdate.userId} (Balance: ${accountUpdate.pokeCoins} PC)`;
        if (accountUpdate.leveledUp) {
          note += ` — 🎉 Level Up! Reached Level ${accountUpdate.newLevel}!`;
        }
        els.triviaResultsAccountNote.textContent = note;
        els.triviaResultsAccountNote.hidden = false;
      } else {
        els.triviaResultsAccountNote.textContent =
          "🪙 Sign in to claim +50 PC for completing Fun modes!";
        els.triviaResultsAccountNote.hidden = false;
      }
    }

    if (els.triviaResultsRecap) {
      els.triviaResultsRecap.innerHTML = "";
      items.forEach((entry, idx) => {
        const li = document.createElement("li");
        li.className = `recap-item recap-item--${entry.correct ? "correct" : "incorrect"}`;
        li.innerHTML = `
          <span class="recap-item__left">
            <img class="recap-thumb" src="${getPokemonArtworkUrl(entry.pokemonId)}" alt="" loading="lazy" />
            <span>${idx + 1}. [${escapeHtml(entry.category)}] ${escapeHtml(entry.answer)}</span>
          </span>
          <span class="recap-status">${entry.correct ? "✅ Correct" : "❌ Missed"}</span>
        `;
        els.triviaResultsRecap.appendChild(li);
      });
    }

    showScreen("trivia-results");
  }

  // Trivia Mode Listeners
  if (els.startTriviaGameBtn) {
    els.startTriviaGameBtn.addEventListener("click", () => startTriviaGame("all"));
  }
  if (els.triviaFilterButtons) {
    els.triviaFilterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.getAttribute("data-trivia-filter") || "all";
        startTriviaGame(filter);
      });
    });
  }
  if (els.triviaNextBtn) {
    els.triviaNextBtn.addEventListener("click", handleTriviaNext);
  }
  if (els.triviaQuitBtn) {
    els.triviaQuitBtn.addEventListener("click", () => showScreen("menu"));
  }
  if (els.triviaPlayAgainBtn) {
    els.triviaPlayAgainBtn.addEventListener("click", () => startTriviaGame(triviaState.filter));
  }
  if (els.triviaBackMenuBtn) {
    els.triviaBackMenuBtn.addEventListener("click", () => showScreen("menu"));
  }

})();
