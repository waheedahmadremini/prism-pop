/* ============================================================================
 * Prism Pop: Jungle Saga — Phase 3 Configurable Game Economy & Catalog
 * Single source of truth for prices, reward tuning, 14 Jungle Avatars,
 * 6 Bubble Skins (incl. animated), Pop FX, Cosmetic Themes & Power-Up SKUs.
 * Zero external dependencies. Safe for Android WebView & Node.js unit testing.
 * ============================================================================ */
(function (root) {
  'use strict';

  // Centralized configurable economy balance settings (never hardcoded in UI!)
  const ECONOMY_CONFIG = {
    startingCoins: 150,
    maxBoosterStack: 99,
    maxTransactionHistory: 60,
    nicknameMinLen: 2,
    nicknameMaxLen: 18,
    rewards: {
      stageClearBase: 30,
      perStarCoins: 18,
      comboBonusByMult: {
        1: 0,
        2: 6,
        3: 14,
        4: 24,
        5: 38,
      },
      flawlessStageBonus: 25,
      bossBaseBonus: 140,
      bossStageScaleBonus: 25,
      bossScaleCap: 200,
    },
  };

  // 14 Jungle-Themed Avatars (2 free starters, 3 milestone-unlockable, 9 shop avatars)
  const AVATARS = [
    {
      id: 'av_pip',
      name: 'Pip the Fox',
      icon: '🦊',
      bg: 'linear-gradient(135deg, #FB923C, #EA580C)',
      border: '#FEF08A',
      desc: 'Your loyal jungle slingshot partner!',
      price: 0,
      freeStarter: true,
    },
    {
      id: 'av_toucan',
      name: 'Tiki Toucan',
      icon: '🦜',
      bg: 'linear-gradient(135deg, #22C55E, #0D9488)',
      border: '#86EFAC',
      desc: 'Bright canopy scout with sharp eyes.',
      price: 0,
      freeStarter: true,
    },
    {
      id: 'av_frog',
      name: 'Emerald Frog',
      icon: '🐸',
      bg: 'linear-gradient(135deg, #4ADE80, #15803D)',
      border: '#BBF7D0',
      desc: 'Unlocks free after clearing 3 stages (or buy early).',
      price: 180,
      unlockRule: { metric: 'stagesCleared', target: 3, label: 'Clear 3 Stages' },
    },
    {
      id: 'av_monkey',
      name: 'Canopy Monkey',
      icon: '🐒',
      bg: 'linear-gradient(135deg, #D97706, #92400E)',
      border: '#FDE68A',
      desc: 'Unlocks free at 15 total Stars (or buy early).',
      price: 260,
      unlockRule: { metric: 'totalStars', target: 15, label: 'Earn 15 Stars' },
    },
    {
      id: 'av_gorilla',
      name: 'Bramble Kong',
      icon: '🦍',
      bg: 'linear-gradient(135deg, #64748B, #1E293B)',
      border: '#FBBF24',
      desc: 'Unlocks free after defeating 1 Jungle Boss!',
      price: 420,
      unlockRule: { metric: 'bossesDefeated', target: 1, label: 'Defeat 1 Boss' },
    },
    {
      id: 'av_sloth',
      name: 'Chill Sloth',
      icon: '🦥',
      bg: 'linear-gradient(135deg, #A16207, #713F12)',
      border: '#FEF08A',
      desc: 'Never rushes a tricky bank shot.',
      price: 240,
    },
    {
      id: 'av_butterfly',
      name: 'Firefly Morpho',
      icon: '🦋',
      bg: 'linear-gradient(135deg, #38BDF8, #2563EB)',
      border: '#BAE6FD',
      desc: 'Guardian of the glowing Firefly Gems.',
      price: 290,
    },
    {
      id: 'av_tiger',
      name: 'Jungle Tiger',
      icon: '🐯',
      bg: 'linear-gradient(135deg, #F59E0B, #B45309)',
      border: '#FEF08A',
      desc: 'Fierce combo hunter of the deep canopy.',
      price: 340,
    },
    {
      id: 'av_lizard',
      name: 'Prism Chameleon',
      icon: '🦎',
      bg: 'linear-gradient(135deg, #10B981, #047857)',
      border: '#A7F3D0',
      desc: 'Matches every bubble color with ease.',
      price: 360,
    },
    {
      id: 'av_flamingo',
      name: 'Lagoon Flamingo',
      icon: '🦩',
      bg: 'linear-gradient(135deg, #F472B6, #DB2777)',
      border: '#FBCFE8',
      desc: 'Graceful champion of the Emerald Lagoon.',
      price: 380,
    },
    {
      id: 'av_elephant',
      name: 'Temple Tusker',
      icon: '🐘',
      bg: 'linear-gradient(135deg, #94A3B8, #475569)',
      border: '#E2E8F0',
      desc: 'Ancient protector of the Golden Temple.',
      price: 450,
    },
    {
      id: 'av_panther',
      name: 'Shadow Panther',
      icon: '🐆',
      bg: 'linear-gradient(135deg, #7C3AED, #3B0764)',
      border: '#DDD6FE',
      desc: 'Silent precision shooter of the twilight vines.',
      price: 520,
    },
    {
      id: 'av_shaman',
      name: 'Sun Shaman',
      icon: '👑',
      bg: 'linear-gradient(135deg, #FACC15, #B45309)',
      border: '#FEF9C3',
      desc: 'Crowned master of the Prism Pop Saga.',
      price: 680,
    },
    {
      id: 'av_dragon',
      name: 'Volcano Drake',
      icon: '🐉',
      bg: 'linear-gradient(135deg, #EF4444, #991B1B)',
      border: '#FDE047',
      desc: 'Mythic dragon forged in Volcano Peak!',
      price: 850,
    },
  ];

  // 6 Bubble Skins (all maintain sharp color readability during fast gameplay!)
  const BUBBLE_SKINS = [
    {
      id: 'skin_classic',
      name: 'Classic Prism Glass',
      desc: 'Polished 3D glass-candy bubbles with bright reflections.',
      price: 0,
      freeStarter: true,
      animated: false,
      badge: 'Starter',
    },
    {
      id: 'skin_golden',
      name: 'Golden Sunburst',
      desc: 'Gilded golden rims & sunlit temple glow around every color.',
      price: 450,
      animated: false,
      badge: 'Gold',
    },
    {
      id: 'skin_jungle',
      name: 'Jungle Leaf Crown',
      desc: 'Lush emerald leaf accents & morning dewdrops on every bubble.',
      price: 520,
      animated: false,
      badge: 'Jungle',
    },
    {
      id: 'skin_rainbow',
      name: 'Iridescent Rainbow',
      desc: 'Shimmering holographic rainbow rim sheen & star sparkle.',
      price: 620,
      animated: true,
      badge: 'Animated',
    },
    {
      id: 'skin_diamond',
      name: 'Cut Diamond Facet',
      desc: 'Precision-cut crystal facets with bright diamond glints.',
      price: 760,
      animated: false,
      badge: 'Crystal',
    },
    {
      id: 'skin_nebula',
      name: 'Firefly Magic Aura',
      desc: 'Live animated firefly orbits twinkling around every orb!',
      price: 920,
      animated: true,
      badge: 'Animated',
    },
  ];

  // 4 Special Pop Visual Effects
  const POP_EFFECTS = [
    {
      id: 'fx_classic',
      name: 'Classic Splash',
      desc: 'Crisp color-matched bubble bursts and clean rings.',
      icon: '🫧',
      swatch: 'linear-gradient(135deg, #38BDF8, #22C55E)',
      price: 0,
      freeStarter: true,
    },
    {
      id: 'fx_starburst',
      name: 'Golden Starburst',
      desc: 'Radiant golden shockwave rings and warm sunlit flashes.',
      icon: '🌟',
      swatch: 'linear-gradient(135deg, #FEF08A, #F59E0B)',
      price: 460,
    },
    {
      id: 'fx_petals',
      name: 'Tropical Petals',
      desc: 'Vibrant orchid-pink & emerald blossom particle trails.',
      icon: '🌺',
      swatch: 'linear-gradient(135deg, #F472B6, #4ADE80)',
      price: 540,
    },
    {
      id: 'fx_aurora',
      name: 'Prism Aurora',
      desc: 'Luminous violet-cyan prismatic double rings on every pop!',
      icon: '🌌',
      swatch: 'linear-gradient(135deg, #A855F7, #22D3EE)',
      price: 720,
    },
  ];

  // 4 Cosmetic Themes (Menu & Canopy Mood Accents)
  const COSMETIC_THEMES = [
    {
      id: 'theme_classic',
      name: 'Sunlit Canopy',
      desc: 'Original warm mahogany wood and emerald jungle accents.',
      icon: '🌿',
      swatch: 'linear-gradient(135deg, #166534, #D97706)',
      price: 0,
      freeStarter: true,
    },
    {
      id: 'theme_sunset',
      name: 'Golden Sunset',
      desc: 'Warm sunset amber ribbons, golden wood sheen & sunlit glow.',
      icon: '🌅',
      swatch: 'linear-gradient(135deg, #F59E0B, #EA580C)',
      price: 520,
    },
    {
      id: 'theme_emerald',
      name: 'Royal Emerald',
      desc: 'Deep temple jade frames with shimmering emerald-gold trim.',
      icon: '💎',
      swatch: 'linear-gradient(135deg, #059669, #10B981)',
      price: 620,
    },
    {
      id: 'theme_twilight',
      name: 'Firefly Twilight',
      desc: 'Enchanted midnight canopy with glowing indigo-teal accents.',
      icon: '🌙',
      swatch: 'linear-gradient(135deg, #4338CA, #0EA5E9)',
      price: 760,
    },
  ];

  // Power-Up Consumable SKUs (balanced so free players earn enough through play)
  const POWERUP_SKUS = [
    {
      id: 'pu_fireball',
      category: 'powerups',
      name: 'Fireball Orb',
      icon: '🔥',
      desc: 'Blazes straight through bubbles & stone blockers.',
      price: 120,
      boosters: { fireball: 1 },
      boosterKey: 'fireball',
    },
    {
      id: 'pu_rainbow',
      category: 'powerups',
      name: 'Rainbow Prism',
      icon: '🌈',
      desc: 'Matches any neighboring bubble color for chain pops.',
      price: 110,
      boosters: { rainbow: 1 },
      boosterKey: 'rainbow',
    },
    {
      id: 'pu_lightning',
      category: 'powerups',
      name: 'Lightning Bolt',
      icon: '⚡',
      desc: 'Obliterates a complete vertical column of bubbles.',
      price: 130,
      boosters: { lightning: 1 },
      boosterKey: 'lightning',
    },
    {
      id: 'pu_bomb',
      category: 'powerups',
      name: 'Jungle Bomb',
      icon: '💣',
      desc: 'Explodes all nearby bubbles within a wide blast radius.',
      price: 140,
      boosters: { bomb: 1 },
      boosterKey: 'bomb',
    },
    {
      id: 'pu_bundle',
      category: 'powerups',
      name: 'Jungle Mega Pack',
      icon: '🎒',
      desc: '+1 Fireball, +1 Rainbow, +1 Lightning & +1 Bomb (Save 110!).',
      price: 390,
      boosters: { fireball: 1, rainbow: 1, lightning: 1, bomb: 1 },
      isBundle: true,
    },
  ];

  // Unified Canonical Item Lookup Table (used internally by meta-systems for secure validation)
  const ALL_SHOP_ITEMS = {};

  POWERUP_SKUS.forEach(function (it) {
    ALL_SHOP_ITEMS[it.id] = Object.assign({ kind: 'powerup', unique: false }, it);
  });
  BUBBLE_SKINS.forEach(function (it) {
    ALL_SHOP_ITEMS[it.id] = Object.assign({ kind: 'skin', category: 'skins', unique: true }, it);
  });
  AVATARS.forEach(function (it) {
    ALL_SHOP_ITEMS[it.id] = Object.assign({ kind: 'avatar', category: 'cosmetics', subCategory: 'avatars', unique: true }, it);
  });
  POP_EFFECTS.forEach(function (it) {
    ALL_SHOP_ITEMS[it.id] = Object.assign({ kind: 'fx', category: 'cosmetics', subCategory: 'fx', unique: true }, it);
  });
  COSMETIC_THEMES.forEach(function (it) {
    ALL_SHOP_ITEMS[it.id] = Object.assign({ kind: 'theme', category: 'cosmetics', subCategory: 'themes', unique: true }, it);
  });

  function getItemById(id) {
    return Object.prototype.hasOwnProperty.call(ALL_SHOP_ITEMS, id) ? ALL_SHOP_ITEMS[id] : null;
  }

  function getAvatarById(id) {
    for (let i = 0; i < AVATARS.length; i++) {
      if (AVATARS[i].id === id) return AVATARS[i];
    }
    return AVATARS[0];
  }

  function getSkinById(id) {
    for (let i = 0; i < BUBBLE_SKINS.length; i++) {
      if (BUBBLE_SKINS[i].id === id) return BUBBLE_SKINS[i];
    }
    return BUBBLE_SKINS[0];
  }

  function getFxById(id) {
    for (let i = 0; i < POP_EFFECTS.length; i++) {
      if (POP_EFFECTS[i].id === id) return POP_EFFECTS[i];
    }
    return POP_EFFECTS[0];
  }

  function getThemeById(id) {
    for (let i = 0; i < COSMETIC_THEMES.length; i++) {
      if (COSMETIC_THEMES[i].id === id) return COSMETIC_THEMES[i];
    }
    return COSMETIC_THEMES[0];
  }

  function sanitizeNickname(raw) {
    if (typeof raw !== 'string') return null;
    // Strip control chars, angle brackets, and collapse spaces safely
    const cleaned = raw.replace(/[<>"'`\r\n\t]/g, '').replace(/\s+/g, ' ').trim();
    if (cleaned.length < ECONOMY_CONFIG.nicknameMinLen) return null;
    return cleaned.slice(0, ECONOMY_CONFIG.nicknameMaxLen);
  }

  function generatePlayerId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'PP-';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  function formatPlayTime(totalSeconds) {
    const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return h + 'h ' + m + 'm';
    if (m > 0) return m + 'm ' + s + 's';
    return s + 's';
  }

  function calculateStageCoinReward(opts) {
    const cfg = ECONOMY_CONFIG.rewards;
    const stars = Math.min(3, Math.max(1, Math.floor(Number(opts.stars) || 1)));
    const bestCombo = Math.min(5, Math.max(1, Math.floor(Number(opts.bestCombo) || 1)));
    const stageId = Math.max(1, Math.floor(Number(opts.stageId) || 1));
    const isBoss = Boolean(opts.isBoss);
    const hadMiss = Boolean(opts.hadMiss);

    const baseCoins = cfg.stageClearBase;
    const starCoins = stars * cfg.perStarCoins;
    const comboCoins = cfg.comboBonusByMult[bestCombo] || 0;
    const flawlessCoins = !hadMiss ? cfg.flawlessStageBonus : 0;
    const bossCoins = isBoss
      ? (cfg.bossBaseBonus + Math.min(cfg.bossScaleCap, Math.floor(stageId / 5) * cfg.bossStageScaleBonus))
      : 0;

    return {
      total: baseCoins + starCoins + comboCoins + flawlessCoins + bossCoins,
      breakdown: {
        base: baseCoins,
        stars: starCoins,
        combo: comboCoins,
        flawless: flawlessCoins,
        boss: bossCoins,
      },
    };
  }

  const exported = {
    ECONOMY_CONFIG: ECONOMY_CONFIG,
    AVATARS: AVATARS,
    BUBBLE_SKINS: BUBBLE_SKINS,
    POP_EFFECTS: POP_EFFECTS,
    COSMETIC_THEMES: COSMETIC_THEMES,
    POWERUP_SKUS: POWERUP_SKUS,
    ALL_SHOP_ITEMS: ALL_SHOP_ITEMS,
    getItemById: getItemById,
    getAvatarById: getAvatarById,
    getSkinById: getSkinById,
    getFxById: getFxById,
    getThemeById: getThemeById,
    sanitizeNickname: sanitizeNickname,
    generatePlayerId: generatePlayerId,
    formatPlayTime: formatPlayTime,
    calculateStageCoinReward: calculateStageCoinReward,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.PrismEconomy = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
