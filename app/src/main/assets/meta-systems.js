/* ============================================================================
 * Prism Pop: Jungle Saga — Phase 1 Meta Progression & Persistence Engine
 * Versioned Save Migration, Coins, Power-Up Inventory, Daily Login (7-Day),
 * Daily Missions (3/day), 22 Achievements, Treasure Chests & Daily Spin Wheel.
 * Zero external dependencies. Safe for Android WebView & Node.js unit testing.
 * ============================================================================ */
(function (root) {
  'use strict';

  const SAVE_VERSION = 4;
  const LEGACY_KEYS = {
    PROGRESS: 'prismPopJungle_progress_v2',
    PREFS: 'prismPopJungle_prefs_v2',
  };
  const PREV_META_STORAGE_KEY = 'prismPopJungle_meta_v3';
  const META_STORAGE_KEY = 'prismPopJungle_meta_v4';
  const META_BACKUP_KEY = 'prismPopJungle_meta_v4_bak';

  const POWERUP_TYPES = ['fireball', 'rainbow', 'lightning', 'bomb'];

  function getEconomy() {
    if (root && root.PrismEconomy) return root.PrismEconomy;
    if (typeof require === 'function') {
      try { return require('./phase3-economy.js'); } catch (_) {}
    }
    return null;
  }

  // 7-Day Daily Login Reward Calendar (balanced progressive rewards)
  const DAILY_LOGIN_REWARDS = [
    { day: 1, title: 'Day 1', label: '75 Coins', icon: '🪙', coins: 75, boosters: {} },
    { day: 2, title: 'Day 2', label: '150 Coins', icon: '🪙', coins: 150, boosters: {} },
    { day: 3, title: 'Day 3', label: 'Fire + Rainbow', icon: '🔥', coins: 50, boosters: { fireball: 1, rainbow: 1 } },
    { day: 4, title: 'Day 4', label: '250 Coins', icon: '💰', coins: 250, boosters: {} },
    { day: 5, title: 'Day 5', label: 'Bolt + Bomb', icon: '⚡', coins: 75, boosters: { lightning: 1, bomb: 1 } },
    { day: 6, title: 'Day 6', label: '400 Coins', icon: '💰', coins: 400, boosters: {} },
    { day: 7, title: 'Day 7', label: 'Grand Jungle Pack', icon: '👑', coins: 600, boosters: { fireball: 1, rainbow: 1, lightning: 1, bomb: 1 } },
  ];

  // Daily Mission Pool (3 distinct missions generated deterministically per calendar day)
  const MISSION_POOL = [
    { id: 'pop_100',     title: 'Pop 100 Bubbles',       icon: '🫧', stat: 'bubblesPopped',   target: 100,  coins: 120, booster: null },
    { id: 'clear_3',     title: 'Complete 3 Stages',     icon: '🏆', stat: 'stagesCleared',   target: 3,    coins: 180, booster: 'rainbow' },
    { id: 'combo_5',     title: 'Achieve a 5x Combo',    icon: '🔥', stat: 'maxCombo',        target: 5,    coins: 160, booster: 'fireball' },
    { id: 'gems_8',      title: 'Rescue 8 Firefly Gems', icon: '✨', stat: 'gemsRescued',     target: 8,    coins: 140, booster: null },
    { id: 'drop_25',     title: 'Drop 25 Floating Orbs', icon: '🌿', stat: 'floatingDropped', target: 25,   coins: 130, booster: null },
    { id: 'powerup_3',   title: 'Use 3 Power-Ups',       icon: '⚡', stat: 'powerupsUsed',    target: 3,    coins: 150, booster: 'lightning' },
    { id: 'ice_10',      title: 'Crack 10 Ice Bubbles',  icon: '❄️', stat: 'iceCracked',      target: 10,   coins: 140, booster: 'bomb' },
    { id: 'score_6000',  title: 'Score 6,000 Points',    icon: '⭐', stat: 'scoreEarned',     target: 6000, coins: 150, booster: null },
  ];

  // 22 Achievements spanning skill, mastery, bosses, combos, power-ups & exploration
  const ACHIEVEMENTS = [
    { id: 'first_victory',      title: 'First Victory',     desc: 'Complete Stage 1',                     icon: '🏆', metric: 'stagesCleared',     target: 1,    coins: 100, boosters: {} },
    { id: 'bubble_popper_100',  title: 'Bubble Popper',     desc: 'Pop 100 bubbles total',                icon: '🫧', metric: 'bubblesPopped',     target: 100,  coins: 80,  boosters: {} },
    { id: 'bubble_master_1000', title: 'Bubble Master',     desc: 'Pop 1,000 bubbles total',              icon: '💎', metric: 'bubblesPopped',     target: 1000, coins: 250, boosters: { rainbow: 1 } },
    { id: 'bubble_legend_5000', title: 'Jungle Legend',     desc: 'Pop 5,000 bubbles total',              icon: '🌟', metric: 'bubblesPopped',     target: 5000, coins: 500, boosters: { fireball: 1, lightning: 1 } },
    { id: 'combo_spark',        title: 'Combo Spark',       desc: 'Reach a 3x combo streak',              icon: '✨', metric: 'maxCombo',          target: 3,    coins: 80,  boosters: {} },
    { id: 'combo_king',         title: 'Combo King',        desc: 'Reach a 5x combo streak',              icon: '👑', metric: 'maxCombo',          target: 5,    coins: 220, boosters: { fireball: 1 } },
    { id: 'chain_reaction',     title: 'Cascade Wizard',    desc: 'Drop 30 floating bubbles',             icon: '🌿', metric: 'floatingDropped',   target: 30,   coins: 120, boosters: {} },
    { id: 'avalanche_master',   title: 'Avalanche Master',  desc: 'Drop 8+ bubbles in a single shot',     icon: '🌊', metric: 'bestSingleDrop',    target: 8,    coins: 180, boosters: { bomb: 1 } },
    { id: 'jungle_explorer',    title: 'Jungle Explorer',   desc: 'Unlock Crystal Falls (Stage 6)',       icon: '🗺️', metric: 'unlockedStage',     target: 6,    coins: 160, boosters: { lightning: 1 } },
    { id: 'temple_seeker',      title: 'Temple Seeker',     desc: 'Unlock Ancient Temple (Stage 11)',     icon: '🏛️', metric: 'unlockedStage',     target: 11,   coins: 260, boosters: { bomb: 1 } },
    { id: 'infinite_voyager',   title: 'Infinite Voyager',  desc: 'Reach Unlimited Saga (Stage 16)',      icon: '🧭', metric: 'unlockedStage',     target: 16,   coins: 400, boosters: { fireball: 1, rainbow: 1 } },
    { id: 'boss_slayer',        title: 'Boss Slayer',       desc: 'Defeat your first Jungle Boss',        icon: '⚔️', metric: 'bossesDefeated',    target: 1,    coins: 250, boosters: { bomb: 1 } },
    { id: 'boss_hunter',        title: 'Boss Hunter',       desc: 'Defeat 3 Jungle Bosses',               icon: '🛡️', metric: 'bossesDefeated',    target: 3,    coins: 450, boosters: { lightning: 1, bomb: 1 } },
    { id: 'perfect_shooter',    title: 'Perfect Shooter',   desc: 'Win a stage without missing a shot',   icon: '🎯', metric: 'perfectStages',     target: 1,    coins: 250, boosters: { rainbow: 1 } },
    { id: 'star_collector_15',  title: 'Star Collector',    desc: 'Earn 15 total stage stars',            icon: '⭐', metric: 'totalStars',        target: 15,   coins: 150, boosters: {} },
    { id: 'star_hoarder_45',    title: 'Golden Canopy',     desc: 'Earn 45 total stage stars',            icon: '🌠', metric: 'totalStars',        target: 45,   coins: 400, boosters: { fireball: 1, rainbow: 1 } },
    { id: 'powerup_novice',     title: 'Magic Initiate',    desc: 'Use 5 power-ups in battle',            icon: '🪄', metric: 'powerupsUsed',      target: 5,    coins: 100, boosters: {} },
    { id: 'powerup_expert',     title: 'Power-Up Expert',   desc: 'Use 25 power-ups in battle',           icon: '⚡', metric: 'powerupsUsed',      target: 25,   coins: 280, boosters: { lightning: 1, fireball: 1 } },
    { id: 'gem_rescuer',        title: 'Firefly Friend',    desc: 'Rescue 20 Firefly Gems',               icon: '🦋', metric: 'gemsRescued',       target: 20,   coins: 180, boosters: { rainbow: 1 } },
    { id: 'ice_breaker',        title: 'Ice Breaker',       desc: 'Crack 25 frozen ice bubbles',          icon: '❄️', metric: 'iceCracked',        target: 25,   coins: 180, boosters: { fireball: 1 } },
    { id: 'treasure_hunter',    title: 'Treasure Hunter',   desc: 'Open 3 Jungle Treasure Chests',        icon: '🧰', metric: 'chestsOpened',      target: 3,    coins: 220, boosters: { bomb: 1 } },
    { id: 'lucky_spinner',      title: 'Lucky Spinner',     desc: 'Spin the Daily Wheel 3 times',         icon: '🎡', metric: 'spinsUsed',         target: 3,    coins: 200, boosters: { rainbow: 1 } },
  ];

  // Daily Spin Wheel — 8 balanced wedges
  const SPIN_WHEEL_SEGMENTS = [
    { id: 'coins_80',   label: '80',      sub: 'Coins',     icon: '🪙', color: '#22C55E', textColor: '#FFFFFF', coins: 80,  boosters: {},                  weight: 20 },
    { id: 'fire_1',     label: '+1',      sub: 'Fireball',  icon: '🔥', color: '#F97316', textColor: '#FFFFFF', coins: 0,   boosters: { fireball: 1 },     weight: 14 },
    { id: 'coins_150',  label: '150',     sub: 'Coins',     icon: '🪙', color: '#0EA5E9', textColor: '#FFFFFF', coins: 150, boosters: {},                  weight: 18 },
    { id: 'bolt_1',     label: '+1',      sub: 'Lightning', icon: '⚡', color: '#6366F1', textColor: '#FFFFFF', coins: 0,   boosters: { lightning: 1 },    weight: 12 },
    { id: 'coins_250',  label: '250',     sub: 'Coins',     icon: '💰', color: '#EAB308', textColor: '#451A03', coins: 250, boosters: {},                  weight: 12 },
    { id: 'bomb_1',     label: '+1',      sub: 'Bomb',      icon: '💣', color: '#EF4444', textColor: '#FFFFFF', coins: 0,   boosters: { bomb: 1 },         weight: 10 },
    { id: 'rain_1',     label: '+1',      sub: 'Rainbow',   icon: '🌈', color: '#A855F7', textColor: '#FFFFFF', coins: 0,   boosters: { rainbow: 1 },      weight: 10 },
    { id: 'jackpot',    label: '500+',    sub: 'Jackpot!',  icon: '👑', color: '#F59E0B', textColor: '#451A03', coins: 500, boosters: { fireball: 1, rainbow: 1 }, weight: 4 },
  ];

  // Reliable Local Calendar Date Helpers (immune to UTC midnight shifts)
  function getLocalDateKey(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function parseDateKey(key) {
    if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
    const parts = key.split('-');
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const dt = new Date(y, m, d, 12, 0, 0, 0);
    if (isNaN(dt.getTime())) return null;
    return dt;
  }

  function daysBetweenKeys(oldKey, newKey) {
    const a = parseDateKey(oldKey);
    const b = parseDateKey(newKey);
    if (!a || !b) return null;
    const msPerDay = 86400000;
    return Math.round((b.getTime() - a.getTime()) / msPerDay);
  }

  function safeNonNegInt(val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) return fallback;
    return Math.floor(n);
  }

  function hashDateSeed(dateKey) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < dateKey.length; i++) {
      h ^= dateKey.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function generateDailyMissionsForDate(dateKey) {
    // Always include at least one core accessible mission, plus 2 varied missions from pool
    let seed = hashDateSeed(dateKey);
    function nextRand() {
      seed = (seed + 0x6D2B79F5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    const indices = MISSION_POOL.map(function (_, idx) { return idx; });
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }
    // Guarantee deterministic 3 distinct missions
    const chosen = indices.slice(0, 3).map(function (idx) {
      const tmpl = MISSION_POOL[idx];
      return {
        id: tmpl.id,
        title: tmpl.title,
        icon: tmpl.icon,
        stat: tmpl.stat,
        target: tmpl.target,
        progress: 0,
        coins: tmpl.coins,
        booster: tmpl.booster,
        claimed: false,
      };
    });
    return chosen;
  }

  function createDefaultMeta(todayKey) {
    const econ = getEconomy();
    const startCoins = econ ? econ.ECONOMY_CONFIG.startingCoins : 150;
    const playerId = econ ? econ.generatePlayerId() : ('PP-' + String(Math.floor(100000 + Math.random() * 899999)));
    return {
      version: SAVE_VERSION,
      coins: startCoins,
      profile: {
        playerId: playerId,
        nickname: 'Jungle Explorer',
        avatarId: 'av_pip',
        createdAt: Date.now(),
        playTimeSeconds: 0,
      },
      cosmetics: {
        ownedSkins: ['skin_classic'],
        equippedSkin: 'skin_classic',
        ownedAvatars: ['av_pip', 'av_toucan'],
        ownedFx: ['fx_classic'],
        equippedFx: 'fx_classic',
        ownedThemes: ['theme_classic'],
        equippedTheme: 'theme_classic',
      },
      transactions: [],
      processedRewards: {},
      inventory: {
        fireball: 2,
        rainbow: 2,
        lightning: 2,
        bomb: 2,
      },
      dailyLogin: {
        streakDay: 0,      // 0..7 (number of days claimed in current 7-day cycle)
        lastClaimDate: null,
      },
      dailyMissions: {
        date: todayKey,
        missions: generateDailyMissionsForDate(todayKey),
      },
      achievements: {
        unlocked: {},      // id -> true
        claimed: {},       // id -> true
      },
      bossProgress: {
        defeatedStages: {}, // stageId -> count
        totalDefeated: 0,
      },
      treasureChests: {
        claimedStages: {},  // stageId -> true
        totalOpened: 0,
      },
      spinWheel: {
        lastSpinDate: null,
        totalSpins: 0,
      },
      stats: {
        bubblesPopped: 0,
        floatingDropped: 0,
        bestSingleDrop: 0,
        gemsRescued: 0,
        iceCracked: 0,
        powerupsUsed: 0,
        stagesCleared: 0,
        gamesPlayed: 0,
        gamesWon: 0,
        gamesLost: 0,
        highestScore: 0,
        bossesDefeated: 0,
        maxCombo: 0,
        perfectStages: 0,
        chestsOpened: 0,
        spinsUsed: 0,
        totalCoinsEarned: startCoins,
        totalCoinsSpent: 0,
        playTimeSeconds: 0,
      },
    };
  }

  // Sanitize & migrate raw stored data without EVER corrupting or wiping valid fields
  function sanitizeMeta(raw, legacyProgress, todayKey) {
    const base = createDefaultMeta(todayKey);
    const src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : null;

    if (src) {
      base.version = SAVE_VERSION;
      base.coins = safeNonNegInt(src.coins, base.coins);

      if (src.inventory && typeof src.inventory === 'object') {
        for (let i = 0; i < POWERUP_TYPES.length; i++) {
          const k = POWERUP_TYPES[i];
          base.inventory[k] = Math.min(99, safeNonNegInt(src.inventory[k], base.inventory[k]));
        }
      }

      if (src.dailyLogin && typeof src.dailyLogin === 'object') {
        base.dailyLogin.streakDay = Math.min(7, safeNonNegInt(src.dailyLogin.streakDay, 0));
        base.dailyLogin.lastClaimDate = parseDateKey(src.dailyLogin.lastClaimDate) ? src.dailyLogin.lastClaimDate : null;
      }

      if (src.dailyMissions && typeof src.dailyMissions === 'object' && src.dailyMissions.date === todayKey && Array.isArray(src.dailyMissions.missions) && src.dailyMissions.missions.length === 3) {
        base.dailyMissions.date = todayKey;
        base.dailyMissions.missions = src.dailyMissions.missions.map(function (m, idx) {
          const fallbackM = base.dailyMissions.missions[idx];
          if (!m || typeof m !== 'object') return fallbackM;
          return {
            id: typeof m.id === 'string' ? m.id : fallbackM.id,
            title: typeof m.title === 'string' ? m.title : fallbackM.title,
            icon: typeof m.icon === 'string' ? m.icon : fallbackM.icon,
            stat: typeof m.stat === 'string' ? m.stat : fallbackM.stat,
            target: Math.max(1, safeNonNegInt(m.target, fallbackM.target)),
            progress: safeNonNegInt(m.progress, 0),
            coins: safeNonNegInt(m.coins, fallbackM.coins),
            booster: POWERUP_TYPES.indexOf(m.booster) >= 0 ? m.booster : null,
            claimed: Boolean(m.claimed),
          };
        });
      }

      if (src.achievements && typeof src.achievements === 'object') {
        if (src.achievements.unlocked && typeof src.achievements.unlocked === 'object') {
          Object.keys(src.achievements.unlocked).forEach(function (k) {
            if (src.achievements.unlocked[k]) base.achievements.unlocked[k] = true;
          });
        }
        if (src.achievements.claimed && typeof src.achievements.claimed === 'object') {
          Object.keys(src.achievements.claimed).forEach(function (k) {
            if (src.achievements.claimed[k]) base.achievements.claimed[k] = true;
          });
        }
      }

      if (src.bossProgress && typeof src.bossProgress === 'object') {
        if (src.bossProgress.defeatedStages && typeof src.bossProgress.defeatedStages === 'object') {
          Object.keys(src.bossProgress.defeatedStages).forEach(function (k) {
            const c = safeNonNegInt(src.bossProgress.defeatedStages[k], 0);
            if (c > 0) base.bossProgress.defeatedStages[k] = c;
          });
        }
        base.bossProgress.totalDefeated = safeNonNegInt(src.bossProgress.totalDefeated, Object.keys(base.bossProgress.defeatedStages).length);
      }

      if (src.treasureChests && typeof src.treasureChests === 'object') {
        if (src.treasureChests.claimedStages && typeof src.treasureChests.claimedStages === 'object') {
          Object.keys(src.treasureChests.claimedStages).forEach(function (k) {
            if (src.treasureChests.claimedStages[k]) base.treasureChests.claimedStages[k] = true;
          });
        }
        base.treasureChests.totalOpened = safeNonNegInt(src.treasureChests.totalOpened, Object.keys(base.treasureChests.claimedStages).length);
      }

      if (src.spinWheel && typeof src.spinWheel === 'object') {
        base.spinWheel.lastSpinDate = parseDateKey(src.spinWheel.lastSpinDate) ? src.spinWheel.lastSpinDate : null;
        base.spinWheel.totalSpins = safeNonNegInt(src.spinWheel.totalSpins, 0);
      }

      if (src.stats && typeof src.stats === 'object') {
        Object.keys(base.stats).forEach(function (k) {
          base.stats[k] = safeNonNegInt(src.stats[k], base.stats[k]);
        });
        // Migrate v3 wins into gamesWon / gamesPlayed cleanly
        if (base.stats.gamesWon < base.stats.stagesCleared) {
          base.stats.gamesWon = base.stats.stagesCleared;
        }
        if (base.stats.gamesPlayed < base.stats.gamesWon + base.stats.gamesLost) {
          base.stats.gamesPlayed = base.stats.gamesWon + base.stats.gamesLost;
        }
      }

      // Sanitize Phase 3 Profile
      const econ = getEconomy();
      if (src.profile && typeof src.profile === 'object') {
        if (typeof src.profile.playerId === 'string' && /^PP-[A-Z0-9]{4,10}$/.test(src.profile.playerId)) {
          base.profile.playerId = src.profile.playerId;
        }
        const cleanNick = econ ? econ.sanitizeNickname(src.profile.nickname) : null;
        if (cleanNick) base.profile.nickname = cleanNick;
        if (Number.isFinite(Number(src.profile.createdAt)) && Number(src.profile.createdAt) > 0) {
          base.profile.createdAt = Math.floor(Number(src.profile.createdAt));
        }
        base.profile.playTimeSeconds = Math.max(
          safeNonNegInt(src.profile.playTimeSeconds, 0),
          base.stats.playTimeSeconds
        );
        base.stats.playTimeSeconds = base.profile.playTimeSeconds;
      }

      // Sanitize Phase 3 Cosmetics & Ownership (never allow equipping unowned items!)
      function sanitizeOwnedList(rawList, validIds, starters) {
        const set = new Set(starters);
        if (Array.isArray(rawList)) {
          rawList.forEach(function (id) {
            if (typeof id === 'string' && (!validIds || validIds.has(id))) set.add(id);
          });
        }
        return Array.from(set);
      }
      if (src.cosmetics && typeof src.cosmetics === 'object') {
        const validSkins = econ ? new Set(econ.BUBBLE_SKINS.map(function (s) { return s.id; })) : null;
        const validAvatars = econ ? new Set(econ.AVATARS.map(function (a) { return a.id; })) : null;
        const validFx = econ ? new Set(econ.POP_EFFECTS.map(function (f) { return f.id; })) : null;
        const validThemes = econ ? new Set(econ.COSMETIC_THEMES.map(function (t) { return t.id; })) : null;

        base.cosmetics.ownedSkins = sanitizeOwnedList(src.cosmetics.ownedSkins, validSkins, ['skin_classic']);
        base.cosmetics.ownedAvatars = sanitizeOwnedList(src.cosmetics.ownedAvatars, validAvatars, ['av_pip', 'av_toucan']);
        base.cosmetics.ownedFx = sanitizeOwnedList(src.cosmetics.ownedFx, validFx, ['fx_classic']);
        base.cosmetics.ownedThemes = sanitizeOwnedList(src.cosmetics.ownedThemes, validThemes, ['theme_classic']);

        if (base.cosmetics.ownedSkins.indexOf(src.cosmetics.equippedSkin) >= 0) {
          base.cosmetics.equippedSkin = src.cosmetics.equippedSkin;
        }
        if (base.cosmetics.ownedFx.indexOf(src.cosmetics.equippedFx) >= 0) {
          base.cosmetics.equippedFx = src.cosmetics.equippedFx;
        }
        if (base.cosmetics.ownedThemes.indexOf(src.cosmetics.equippedTheme) >= 0) {
          base.cosmetics.equippedTheme = src.cosmetics.equippedTheme;
        }
      }
      if (src.profile && typeof src.profile.avatarId === 'string' && base.cosmetics.ownedAvatars.indexOf(src.profile.avatarId) >= 0) {
        base.profile.avatarId = src.profile.avatarId;
      }

      // Sanitize Transaction History (capped)
      if (Array.isArray(src.transactions)) {
        const maxTx = econ ? econ.ECONOMY_CONFIG.maxTransactionHistory : 60;
        base.transactions = src.transactions
          .filter(function (tx) { return tx && typeof tx === 'object' && (tx.type === 'earn' || tx.type === 'spend'); })
          .slice(0, maxTx)
          .map(function (tx) {
            return {
              id: typeof tx.id === 'string' ? tx.id : ('tx_' + Date.now()),
              ts: safeNonNegInt(tx.ts, Date.now()),
              type: tx.type,
              amount: safeNonNegInt(tx.amount, 0),
              balanceAfter: safeNonNegInt(tx.balanceAfter, base.coins),
              source: typeof tx.source === 'string' ? tx.source.slice(0, 40) : 'Jungle',
              note: typeof tx.note === 'string' ? tx.note.slice(0, 80) : '',
            };
          });
      }

      if (src.processedRewards && typeof src.processedRewards === 'object') {
        const keys = Object.keys(src.processedRewards).slice(-80);
        keys.forEach(function (k) {
          if (src.processedRewards[k]) base.processedRewards[k] = true;
        });
      }
    } else if (legacyProgress && typeof legacyProgress === 'object') {
      // Safe migration from existing v2 save — award fair retroactive coins & stats without losing progress!
      const clearedCount = legacyProgress.stars && typeof legacyProgress.stars === 'object'
        ? Object.keys(legacyProgress.stars).filter(function (k) { return (legacyProgress.stars[k] || 0) > 0; }).length
        : 0;
      if (clearedCount > 0) {
        base.stats.stagesCleared = clearedCount;
        base.stats.gamesWon = clearedCount;
        base.stats.gamesPlayed = clearedCount;
        base.coins = 150 + clearedCount * 40;
        base.stats.totalCoinsEarned = base.coins;
      }
    }

    // Also inherit highest best score from legacy progress if higher
    if (legacyProgress && legacyProgress.bestScores && typeof legacyProgress.bestScores === 'object') {
      Object.keys(legacyProgress.bestScores).forEach(function (k) {
        const sc = safeNonNegInt(legacyProgress.bestScores[k], 0);
        if (sc > base.stats.highestScore) base.stats.highestScore = sc;
      });
    }

    return base;
  }

  // Safely sanitize existing v2 progress so corrupted values never reset unlockedStage or stars
  function sanitizeLegacyProgress(raw) {
    const out = {
      unlockedStage: 1,
      stars: {},
      bestScores: {},
      endlessBestScore: 0,
      endlessBestWave: 1,
    };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    out.unlockedStage = Math.max(1, safeNonNegInt(raw.unlockedStage, 1));
    if (raw.stars && typeof raw.stars === 'object') {
      Object.keys(raw.stars).forEach(function (k) {
        const s = Math.min(3, safeNonNegInt(raw.stars[k], 0));
        if (s > 0) out.stars[k] = s;
      });
    }
    if (raw.bestScores && typeof raw.bestScores === 'object') {
      Object.keys(raw.bestScores).forEach(function (k) {
        const sc = safeNonNegInt(raw.bestScores[k], 0);
        if (sc > 0) out.bestScores[k] = sc;
      });
    }
    // Guarantee unlockedStage is at least 1 + highest starred stage
    let maxCleared = 0;
    Object.keys(out.stars).forEach(function (k) {
      const id = parseInt(k, 10);
      if (Number.isFinite(id) && id > maxCleared) maxCleared = id;
    });
    if (maxCleared >= out.unlockedStage) {
      out.unlockedStage = maxCleared + 1;
    }
    out.endlessBestScore = safeNonNegInt(raw.endlessBestScore, 0);
    out.endlessBestWave = Math.max(1, safeNonNegInt(raw.endlessBestWave, 1));
    return out;
  }

  function createMetaController(options) {
    const opts = options || {};
    const storage = opts.storage || (typeof window !== 'undefined' && window.localStorage ? window.localStorage : null);
    const getNow = typeof opts.getNow === 'function' ? opts.getNow : function () { return new Date(); };
    const getProgress = typeof opts.getProgress === 'function' ? opts.getProgress : function () { return { unlockedStage: 1, stars: {} }; };
    const onAchievementUnlocked = typeof opts.onAchievementUnlocked === 'function' ? opts.onAchievementUnlocked : function () {};
    const onStateChanged = typeof opts.onStateChanged === 'function' ? opts.onStateChanged : function () {};
    const onCoinsEarned = typeof opts.onCoinsEarned === 'function' ? opts.onCoinsEarned : function () {};
    const onAvatarUnlocked = typeof opts.onAvatarUnlocked === 'function' ? opts.onAvatarUnlocked : function () {};

    function readRaw(key) {
      if (!storage) return null;
      try {
        const str = storage.getItem(key);
        if (!str) return null;
        const parsed = JSON.parse(str);
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : null;
      } catch (_) {
        return null;
      }
    }

    function readMetaWithRecovery() {
      // 1) Primary v4 save
      const v4 = readRaw(META_STORAGE_KEY);
      if (v4) return v4;
      // 2) Atomic backup v4 save (recovers from interrupted/corrupted primary write)
      const bak = readRaw(META_BACKUP_KEY);
      if (bak) return bak;
      // 3) Seamless migration from Phase 1/2 v3 save
      const v3 = readRaw(PREV_META_STORAGE_KEY);
      if (v3) return v3;
      return null;
    }

    function writeMetaAtomic(obj) {
      if (!storage) return false;
      try {
        const serialized = JSON.stringify(obj);
        if (!serialized || serialized.length < 2) return false;
        // Write backup first, then primary, so a sudden crash always leaves at least one valid copy
        storage.setItem(META_BACKUP_KEY, serialized);
        storage.setItem(META_STORAGE_KEY, serialized);
        return true;
      } catch (_) {
        return false;
      }
    }

    const initialProg = opts.legacyProgress || getProgress();
    let state = sanitizeMeta(readMetaWithRecovery(), initialProg, getLocalDateKey(getNow()));

    function save() {
      const saved = writeMetaAtomic(state);
      onStateChanged(state);
      return saved;
    }

    // Ensure freshly migrated v3/v2 saves are immediately persisted in v4 format
    writeMetaAtomic(state);

    function appendTransaction(type, amount, source, note) {
      const econ = getEconomy();
      const maxTx = econ ? econ.ECONOMY_CONFIG.maxTransactionHistory : 60;
      const tx = {
        id: 'tx_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
        ts: getNow().getTime(),
        type: type,
        amount: amount,
        balanceAfter: state.coins,
        source: source || 'Jungle',
        note: note || '',
      };
      state.transactions.unshift(tx);
      if (state.transactions.length > maxTx) {
        state.transactions.length = maxTx;
      }
      return tx;
    }

    function ensureCurrentDate() {
      const today = getLocalDateKey(getNow());
      if (state.dailyMissions.date !== today) {
        state.dailyMissions = {
          date: today,
          missions: generateDailyMissionsForDate(today),
        };
        save();
      }
      return today;
    }

    function creditCoins(amount, source, note, dedupeKey, silentToast) {
      const amt = safeNonNegInt(amount, 0);
      if (amt <= 0) return { ok: false, amount: 0, reason: 'invalid_amount' };
      if (dedupeKey) {
        const dk = String(dedupeKey);
        if (state.processedRewards[dk]) {
          return { ok: false, amount: 0, reason: 'duplicate_reward' };
        }
        state.processedRewards[dk] = true;
        // Keep processedRewards bounded
        const rk = Object.keys(state.processedRewards);
        if (rk.length > 100) delete state.processedRewards[rk[0]];
      }
      state.coins += amt;
      state.stats.totalCoinsEarned += amt;
      const tx = appendTransaction('earn', amt, source || 'Reward', note || '');
      save();
      if (!silentToast) {
        onCoinsEarned({ amount: amt, source: source || 'Reward', note: note || '', balance: state.coins });
      }
      return { ok: true, amount: amt, balance: state.coins, transaction: tx };
    }

    function addCoins(amount, source, note) {
      const res = creditCoins(amount, source || 'Jungle Reward', note || '', null, false);
      return res.amount;
    }

    function spendCoins(amount, source, note) {
      const amt = safeNonNegInt(amount, 0);
      if (amt <= 0 || state.coins < amt) return false;
      state.coins = Math.max(0, state.coins - amt);
      state.stats.totalCoinsSpent += amt;
      appendTransaction('spend', amt, source || 'Shop', note || '');
      save();
      return true;
    }

    function addBoosters(map) {
      if (!map || typeof map !== 'object') return;
      const econ = getEconomy();
      const cap = econ ? econ.ECONOMY_CONFIG.maxBoosterStack : 99;
      let changed = false;
      for (let i = 0; i < POWERUP_TYPES.length; i++) {
        const k = POWERUP_TYPES[i];
        const add = safeNonNegInt(map[k], 0);
        if (add > 0) {
          state.inventory[k] = Math.min(cap, state.inventory[k] + add);
          changed = true;
        }
      }
      if (changed) save();
    }

    function consumeBooster(kind) {
      if (POWERUP_TYPES.indexOf(kind) === -1) return false;
      if (state.inventory[kind] <= 0) return false;
      state.inventory[kind]--;
      save();
      return true;
    }

    // ---- PHASE 3: PROFILE, AVATARS, SKINS, SHOP PURCHASES & INVENTORY ----
    function ownsItem(itemId) {
      const econ = getEconomy();
      const item = econ ? econ.getItemById(itemId) : null;
      if (!item || !item.unique) return false;
      if (item.kind === 'skin') return state.cosmetics.ownedSkins.indexOf(itemId) >= 0;
      if (item.kind === 'avatar') return state.cosmetics.ownedAvatars.indexOf(itemId) >= 0;
      if (item.kind === 'fx') return state.cosmetics.ownedFx.indexOf(itemId) >= 0;
      if (item.kind === 'theme') return state.cosmetics.ownedThemes.indexOf(itemId) >= 0;
      return false;
    }

    function purchaseItem(itemId) {
      const econ = getEconomy();
      if (!econ) return { ok: false, reason: 'economy_unavailable', message: 'Shop catalog is unavailable.' };
      if (typeof itemId !== 'string' || !itemId.trim()) {
        return { ok: false, reason: 'invalid_item_id', message: 'Invalid item.' };
      }
      const item = econ.getItemById(itemId);
      if (!item) return { ok: false, reason: 'not_found', message: 'Item not found in shop.' };

      if (item.unique && ownsItem(itemId)) {
        return { ok: false, reason: 'already_owned', message: 'You already own this item.' };
      }

      const rawPrice = Number(item.price);
      if (!Number.isFinite(rawPrice) || rawPrice < 0) {
        return { ok: false, reason: 'invalid_price', message: 'Invalid item price.' };
      }
      const price = Math.floor(rawPrice);

      // Validate booster stack cap BEFORE deducting coins so players are never charged at max stack
      const cap = econ.ECONOMY_CONFIG.maxBoosterStack || 99;
      if (item.kind === 'powerup') {
        const boosterMap = item.boosters || {};
        const keys = Object.keys(boosterMap).filter(function (k) {
          return POWERUP_TYPES.indexOf(k) >= 0 && safeNonNegInt(boosterMap[k], 0) > 0;
        });
        if (keys.length === 0) {
          return { ok: false, reason: 'invalid_item', message: 'Invalid booster pack.' };
        }
        const canReceiveAny = keys.some(function (k) { return (state.inventory[k] || 0) < cap; });
        if (!canReceiveAny) {
          return { ok: false, reason: 'max_stack_reached', message: 'Booster bag is full (' + cap + ' max)!' };
        }
      }

      if (price > 0 && state.coins < price) {
        return {
          ok: false,
          reason: 'insufficient_coins',
          needed: price - state.coins,
          message: 'Need ' + (price - state.coins).toLocaleString() + ' more coins.',
        };
      }

      // Snapshot mutable economy fields for atomic rollback if persistence fails
      const prevCoins = state.coins;
      const prevSpent = state.stats.totalCoinsSpent;
      const prevInventory = Object.assign({}, state.inventory);
      const prevCosmetics = {
        ownedSkins: state.cosmetics.ownedSkins.slice(),
        equippedSkin: state.cosmetics.equippedSkin,
        ownedAvatars: state.cosmetics.ownedAvatars.slice(),
        ownedFx: state.cosmetics.ownedFx.slice(),
        equippedFx: state.cosmetics.equippedFx,
        ownedThemes: state.cosmetics.ownedThemes.slice(),
        equippedTheme: state.cosmetics.equippedTheme,
      };
      const prevTxLen = state.transactions.length;

      try {
        // 1) Deduct coins atomically (prevents negative balance)
        if (price > 0) {
          state.coins = Math.max(0, state.coins - price);
          state.stats.totalCoinsSpent += price;
        }

        // 2) Grant item with strict deduplication
        if (item.kind === 'powerup') {
          Object.keys(item.boosters || {}).forEach(function (k) {
            if (POWERUP_TYPES.indexOf(k) >= 0) {
              state.inventory[k] = Math.min(cap, (state.inventory[k] || 0) + safeNonNegInt(item.boosters[k], 0));
            }
          });
        } else if (item.kind === 'skin') {
          if (state.cosmetics.ownedSkins.indexOf(item.id) === -1) state.cosmetics.ownedSkins.push(item.id);
        } else if (item.kind === 'avatar') {
          if (state.cosmetics.ownedAvatars.indexOf(item.id) === -1) state.cosmetics.ownedAvatars.push(item.id);
        } else if (item.kind === 'fx') {
          if (state.cosmetics.ownedFx.indexOf(item.id) === -1) state.cosmetics.ownedFx.push(item.id);
        } else if (item.kind === 'theme') {
          if (state.cosmetics.ownedThemes.indexOf(item.id) === -1) state.cosmetics.ownedThemes.push(item.id);
        } else {
          throw new Error('Unsupported item kind');
        }

        // 3) Record transaction exactly once
        const tx = price > 0 ? appendTransaction('spend', price, 'Jungle Shop', 'Bought ' + item.name) : null;

        // 4) Persist atomically (if storage exists and write fails, roll back completely)
        if (storage) {
          const persisted = writeMetaAtomic(state);
          if (!persisted) {
            throw new Error('Storage write failed');
          }
        }
        onStateChanged(state);
        return { ok: true, item: item, coinsRemaining: state.coins, transaction: tx };
      } catch (_) {
        // Atomic rollback — never leave coins deducted on failure!
        state.coins = prevCoins;
        state.stats.totalCoinsSpent = prevSpent;
        state.inventory = prevInventory;
        state.cosmetics = prevCosmetics;
        if (state.transactions.length > prevTxLen) {
          state.transactions.shift();
        }
        onStateChanged(state);
        return { ok: false, reason: 'save_failed', message: 'Could not save purchase. No coins were deducted.' };
      }
    }

    function equipItem(kind, itemId) {
      if (kind === 'skin') {
        if (state.cosmetics.ownedSkins.indexOf(itemId) === -1) return { ok: false, reason: 'not_owned' };
        state.cosmetics.equippedSkin = itemId;
        save();
        return { ok: true, kind: kind, itemId: itemId };
      }
      if (kind === 'avatar') {
        if (state.cosmetics.ownedAvatars.indexOf(itemId) === -1) return { ok: false, reason: 'not_owned' };
        state.profile.avatarId = itemId;
        save();
        return { ok: true, kind: kind, itemId: itemId };
      }
      if (kind === 'fx') {
        if (state.cosmetics.ownedFx.indexOf(itemId) === -1) return { ok: false, reason: 'not_owned' };
        state.cosmetics.equippedFx = itemId;
        save();
        return { ok: true, kind: kind, itemId: itemId };
      }
      if (kind === 'theme') {
        if (state.cosmetics.ownedThemes.indexOf(itemId) === -1) return { ok: false, reason: 'not_owned' };
        state.cosmetics.equippedTheme = itemId;
        save();
        return { ok: true, kind: kind, itemId: itemId };
      }
      return { ok: false, reason: 'invalid_kind' };
    }

    function setNickname(rawName) {
      const econ = getEconomy();
      const cleaned = econ ? econ.sanitizeNickname(rawName) : (typeof rawName === 'string' ? rawName.trim().slice(0, 18) : null);
      if (!cleaned) return { ok: false, reason: 'invalid_nickname' };
      state.profile.nickname = cleaned;
      save();
      return { ok: true, nickname: cleaned };
    }

    function addPlayTime(seconds) {
      const s = safeNonNegInt(seconds, 0);
      if (s <= 0) return;
      state.profile.playTimeSeconds += s;
      state.stats.playTimeSeconds = state.profile.playTimeSeconds;
      save();
    }

    function evaluateAvatarUnlocks() {
      const econ = getEconomy();
      if (!econ) return [];
      const unlockedNow = [];
      for (let i = 0; i < econ.AVATARS.length; i++) {
        const av = econ.AVATARS[i];
        if (!av.unlockRule) continue;
        if (state.cosmetics.ownedAvatars.indexOf(av.id) >= 0) continue;
        const val = getAchievementMetricValue(av.unlockRule.metric);
        if (val >= av.unlockRule.target) {
          state.cosmetics.ownedAvatars.push(av.id);
          unlockedNow.push(av);
        }
      }
      if (unlockedNow.length > 0) {
        save();
        for (let i = 0; i < unlockedNow.length; i++) {
          onAvatarUnlocked(unlockedNow[i]);
        }
      }
      return unlockedNow;
    }

    function getProfileSummary() {
      const econ = getEconomy();
      const prog = getProgress() || { unlockedStage: 1, stars: {}, bestScores: {} };
      let totalStars = 0;
      let completedStages = 0;
      let highestScore = state.stats.highestScore || 0;
      const starKeys = Object.keys(prog.stars || {});
      for (let i = 0; i < starKeys.length; i++) {
        const st = safeNonNegInt(prog.stars[starKeys[i]], 0);
        if (st > 0) {
          totalStars += st;
          completedStages++;
        }
      }
      const bestKeys = Object.keys(prog.bestScores || {});
      for (let i = 0; i < bestKeys.length; i++) {
        const sc = safeNonNegInt(prog.bestScores[bestKeys[i]], 0);
        if (sc > highestScore) highestScore = sc;
      }
      const gamesWon = Math.max(state.stats.gamesWon, state.stats.stagesCleared);
      const gamesLost = state.stats.gamesLost;
      const gamesPlayed = Math.max(state.stats.gamesPlayed, gamesWon + gamesLost);
      const winRate = gamesPlayed > 0 ? Math.round((gamesWon / gamesPlayed) * 100) : 0;
      const avatar = econ ? econ.getAvatarById(state.profile.avatarId) : { id: state.profile.avatarId, icon: '🦊', name: 'Pip the Fox' };
      return {
        playerId: state.profile.playerId,
        nickname: state.profile.nickname,
        avatarId: state.profile.avatarId,
        avatar: avatar,
        coins: state.coins,
        totalStars: totalStars,
        completedStages: completedStages,
        highestStage: Math.max(1, safeNonNegInt(prog.unlockedStage, 1)),
        highestScore: highestScore,
        highestCombo: state.stats.maxCombo,
        bubblesDestroyed: state.stats.bubblesPopped,
        gamesPlayed: gamesPlayed,
        totalVictories: gamesWon,
        totalLosses: gamesLost,
        winRate: winRate,
        totalCoinsEarned: state.stats.totalCoinsEarned,
        totalCoinsSpent: state.stats.totalCoinsSpent,
        bossesDefeated: state.stats.bossesDefeated,
        playTimeSeconds: state.profile.playTimeSeconds,
        playTimeFormatted: econ ? econ.formatPlayTime(state.profile.playTimeSeconds) : (state.profile.playTimeSeconds + 's'),
        equippedSkin: state.cosmetics.equippedSkin,
        equippedFx: state.cosmetics.equippedFx,
        equippedTheme: state.cosmetics.equippedTheme,
      };
    }

    function getTransactions(limit) {
      const n = safeNonNegInt(limit, 0);
      const list = n > 0 ? state.transactions.slice(0, n) : state.transactions.slice();
      return list;
    }

    // ---- 7-DAY DAILY LOGIN REWARD CALENDAR ----
    function getDailyLoginStatus() {
      const today = ensureCurrentDate();
      const dl = state.dailyLogin;
      if (!dl.lastClaimDate) {
        return { canClaim: true, nextDay: 1, streakDay: 0, claimedToday: false, missedReset: false };
      }
      const diff = daysBetweenKeys(dl.lastClaimDate, today);
      if (diff === 0) {
        return { canClaim: false, nextDay: Math.min(7, dl.streakDay), streakDay: dl.streakDay, claimedToday: true, missedReset: false };
      }
      if (diff === 1) {
        // Consecutive day! If Day 7 was just claimed yesterday, wrap cleanly to Day 1
        const nextDay = dl.streakDay >= 7 ? 1 : dl.streakDay + 1;
        return { canClaim: true, nextDay: nextDay, streakDay: dl.streakDay >= 7 ? 0 : dl.streakDay, claimedToday: false, missedReset: false };
      }
      // Missed one or more days (or clock moved backwards): reset streak safely to Day 1
      return { canClaim: true, nextDay: 1, streakDay: 0, claimedToday: false, missedReset: diff > 1 };
    }

    function claimDailyLogin() {
      const today = ensureCurrentDate();
      const status = getDailyLoginStatus();
      if (!status.canClaim) return { ok: false, reason: 'already_claimed' };

      const reward = DAILY_LOGIN_REWARDS[status.nextDay - 1];
      state.dailyLogin.streakDay = status.nextDay;
      state.dailyLogin.lastClaimDate = today;
      if (reward.coins > 0) {
        creditCoins(reward.coins, 'Daily Login', 'Day ' + status.nextDay + ' Login Bonus', 'login:' + today, false);
      }
      addBoosters(reward.boosters);
      save();
      return { ok: true, day: status.nextDay, reward: reward };
    }

    // ---- DAILY MISSIONS ----
    function getDailyMissions() {
      ensureCurrentDate();
      return state.dailyMissions.missions;
    }

    function advanceMissionStat(statName, delta, isMaxMetric) {
      ensureCurrentDate();
      let changed = false;
      const list = state.dailyMissions.missions;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (m.stat !== statName || m.claimed) continue;
        const nextVal = isMaxMetric ? Math.max(m.progress, delta) : m.progress + delta;
        const clamped = Math.min(m.target, nextVal);
        if (clamped !== m.progress) {
          m.progress = clamped;
          changed = true;
        }
      }
      if (changed) save();
    }

    function claimDailyMission(missionId) {
      ensureCurrentDate();
      const list = state.dailyMissions.missions;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (m.id === missionId) {
          if (m.claimed) return { ok: false, reason: 'already_claimed' };
          if (m.progress < m.target) return { ok: false, reason: 'incomplete' };
          m.claimed = true;
          if (m.coins > 0) {
            creditCoins(m.coins, 'Daily Mission', m.title, 'mission:' + state.dailyMissions.date + ':' + m.id, false);
          }
          if (m.booster) {
            const b = {};
            b[m.booster] = 1;
            addBoosters(b);
          }
          save();
          return { ok: true, mission: m };
        }
      }
      return { ok: false, reason: 'not_found' };
    }

    // ---- ACHIEVEMENTS (22) ----
    function getAchievementMetricValue(metric) {
      const prog = getProgress() || {};
      if (metric === 'unlockedStage') {
        return Math.max(1, safeNonNegInt(prog.unlockedStage, 1));
      }
      if (metric === 'totalStars') {
        let total = 0;
        const st = prog.stars || {};
        Object.keys(st).forEach(function (k) { total += safeNonNegInt(st[k], 0); });
        return total;
      }
      return safeNonNegInt(state.stats[metric], 0);
    }

    function evaluateAchievements() {
      const newlyUnlocked = [];
      for (let i = 0; i < ACHIEVEMENTS.length; i++) {
        const a = ACHIEVEMENTS[i];
        if (state.achievements.unlocked[a.id]) continue;
        const val = getAchievementMetricValue(a.metric);
        if (val >= a.target) {
          state.achievements.unlocked[a.id] = true;
          newlyUnlocked.push(a);
        }
      }
      if (newlyUnlocked.length > 0) {
        save();
        for (let i = 0; i < newlyUnlocked.length; i++) {
          onAchievementUnlocked(newlyUnlocked[i]);
        }
      }
      return newlyUnlocked;
    }

    function claimAchievement(achId) {
      const a = ACHIEVEMENTS.find(function (item) { return item.id === achId; });
      if (!a) return { ok: false, reason: 'not_found' };
      if (!state.achievements.unlocked[achId]) return { ok: false, reason: 'locked' };
      if (state.achievements.claimed[achId]) return { ok: false, reason: 'already_claimed' };
      state.achievements.claimed[achId] = true;
      if (a.coins > 0) {
        creditCoins(a.coins, 'Achievement', a.title, 'ach:' + achId, false);
      }
      addBoosters(a.boosters);
      save();
      return { ok: true, achievement: a };
    }

    function getAchievementListWithStatus() {
      return ACHIEVEMENTS.map(function (a) {
        const value = Math.min(a.target, getAchievementMetricValue(a.metric));
        const unlocked = Boolean(state.achievements.unlocked[a.id]);
        const claimed = Boolean(state.achievements.claimed[a.id]);
        return {
          id: a.id,
          title: a.title,
          desc: a.desc,
          icon: a.icon,
          target: a.target,
          progress: unlocked ? a.target : value,
          coins: a.coins,
          boosters: a.boosters,
          unlocked: unlocked,
          claimed: claimed,
        };
      });
    }

    // ---- TREASURE CHESTS (After selected stages: every 3rd stage + every Boss 5th stage) ----
    function getChestTierForStage(stageId) {
      const id = safeNonNegInt(stageId, 0);
      if (id <= 0) return null;
      if (id % 5 === 0) return 'golden';   // Boss victory Golden Chest
      if (id % 6 === 0) return 'emerald';  // Mid-chapter Emerald Chest
      if (id % 3 === 0) return 'wooden';   // Early-chapter Wooden Chest
      return null;
    }

    function canOpenStageChest(stageId) {
      const tier = getChestTierForStage(stageId);
      if (!tier) return false;
      return !state.treasureChests.claimedStages[String(stageId)];
    }

    function openStageChest(stageId) {
      const key = String(stageId);
      const tier = getChestTierForStage(stageId);
      if (!tier) return { ok: false, reason: 'no_chest' };
      if (state.treasureChests.claimedStages[key]) return { ok: false, reason: 'already_claimed' };

      const boosters = {};
      let coins = 120;
      let title = 'Wooden Jungle Chest';
      if (tier === 'golden') {
        title = 'Golden Boss Chest';
        coins = 320 + Math.min(280, Math.floor(stageId / 5) * 35);
        boosters[POWERUP_TYPES[(stageId / 5) % POWERUP_TYPES.length]] = 1;
        boosters[POWERUP_TYPES[((stageId / 5) + 2) % POWERUP_TYPES.length]] = 1;
      } else if (tier === 'emerald') {
        title = 'Emerald Canopy Chest';
        coins = 200 + Math.min(150, Math.floor(stageId / 6) * 20);
        boosters[POWERUP_TYPES[stageId % POWERUP_TYPES.length]] = 1;
      } else {
        title = 'Wooden Jungle Chest';
        coins = 110 + Math.min(90, Math.floor(stageId / 3) * 10);
        boosters[POWERUP_TYPES[stageId % POWERUP_TYPES.length]] = 1;
      }

      state.treasureChests.claimedStages[key] = true;
      state.treasureChests.totalOpened++;
      state.stats.chestsOpened++;
      creditCoins(coins, 'Treasure Chest', title + ' (Stage ' + stageId + ')', 'chest:' + key, false);
      addBoosters(boosters);
      save();
      evaluateAchievements();
      return { ok: true, tier: tier, title: title, coins: coins, boosters: boosters };
    }

    // ---- DAILY SPIN WHEEL (1 Free Spin Per Calendar Day) ----
    function canSpinToday() {
      const today = ensureCurrentDate();
      return state.spinWheel.lastSpinDate !== today;
    }

    function spinDailyWheel(rngOverride) {
      const today = ensureCurrentDate();
      if (!canSpinToday()) return { ok: false, reason: 'already_spun' };

      const rngVal = typeof rngOverride === 'number' ? Math.max(0, Math.min(0.999999, rngOverride)) : Math.random();
      let totalWeight = 0;
      for (let i = 0; i < SPIN_WHEEL_SEGMENTS.length; i++) totalWeight += SPIN_WHEEL_SEGMENTS[i].weight;
      let pick = rngVal * totalWeight;
      let segIndex = 0;
      for (let i = 0; i < SPIN_WHEEL_SEGMENTS.length; i++) {
        pick -= SPIN_WHEEL_SEGMENTS[i].weight;
        if (pick <= 0) { segIndex = i; break; }
      }
      const segment = SPIN_WHEEL_SEGMENTS[segIndex];

      state.spinWheel.lastSpinDate = today;
      state.spinWheel.totalSpins++;
      state.stats.spinsUsed++;
      if (segment.coins > 0) {
        creditCoins(segment.coins, 'Daily Spin', 'Prize Wheel: ' + segment.label + ' ' + segment.sub, 'spin:' + today, false);
      }
      addBoosters(segment.boosters);
      save();
      evaluateAchievements();
      return { ok: true, segmentIndex: segIndex, segment: segment };
    }

    // ---- GAMEPLAY EVENT RECORDERS ----
    function recordBubblesPopped(count) {
      const n = safeNonNegInt(count, 0);
      if (n <= 0) return;
      state.stats.bubblesPopped += n;
      advanceMissionStat('bubblesPopped', n, false);
      save();
      evaluateAchievements();
    }

    function recordFloatingDropped(count) {
      const n = safeNonNegInt(count, 0);
      if (n <= 0) return;
      state.stats.floatingDropped += n;
      if (n > state.stats.bestSingleDrop) state.stats.bestSingleDrop = n;
      advanceMissionStat('floatingDropped', n, false);
      save();
      evaluateAchievements();
    }

    function recordGemRescued() {
      state.stats.gemsRescued++;
      advanceMissionStat('gemsRescued', 1, false);
      save();
      evaluateAchievements();
    }

    function recordIceCracked(count) {
      const n = safeNonNegInt(count, 0);
      if (n <= 0) return;
      state.stats.iceCracked += n;
      advanceMissionStat('iceCracked', n, false);
      save();
      evaluateAchievements();
    }

    function recordPowerupUsed() {
      state.stats.powerupsUsed++;
      advanceMissionStat('powerupsUsed', 1, false);
      save();
      evaluateAchievements();
    }

    function recordComboMultiplier(mult) {
      const m = safeNonNegInt(mult, 1);
      if (m > state.stats.maxCombo) state.stats.maxCombo = m;
      advanceMissionStat('maxCombo', m, true);
      save();
      evaluateAchievements();
    }

    function recordStageStarted() {
      state.stats.gamesPlayed++;
      save();
    }

    function recordStageLoss(stageScore) {
      const sc = safeNonNegInt(stageScore, 0);
      state.stats.gamesLost++;
      if (sc > state.stats.highestScore) state.stats.highestScore = sc;
      if (state.stats.gamesPlayed < state.stats.gamesWon + state.stats.gamesLost) {
        state.stats.gamesPlayed = state.stats.gamesWon + state.stats.gamesLost;
      }
      save();
    }

    function recordStageVictory(optsWin) {
      const info = optsWin || {};
      const stageId = safeNonNegInt(info.stageId, 1);
      const earnedStars = Math.min(3, Math.max(1, safeNonNegInt(info.stars, 1)));
      const stageScore = safeNonNegInt(info.score, 0);
      const bestCombo = Math.min(5, Math.max(1, safeNonNegInt(info.bestCombo, 1)));
      const isBoss = Boolean(info.isBoss);
      const hadMiss = Boolean(info.hadMiss);
      const runId = info.runId ? ('win:' + String(info.runId)) : null;

      // Duplicate reward guard for the exact same completed run
      if (runId && state.processedRewards[runId]) {
        return { coinsEarned: 0, breakdown: null, hasChest: canOpenStageChest(stageId), duplicate: true };
      }

      state.stats.stagesCleared++;
      state.stats.gamesWon++;
      if (state.stats.gamesPlayed < state.stats.gamesWon + state.stats.gamesLost) {
        state.stats.gamesPlayed = state.stats.gamesWon + state.stats.gamesLost;
      }
      if (stageScore > state.stats.highestScore) state.stats.highestScore = stageScore;
      if (!hadMiss) state.stats.perfectStages++;

      const econ = getEconomy();
      let coinReward = 35 + earnedStars * 20;
      let breakdown = null;
      if (econ && typeof econ.calculateStageCoinReward === 'function') {
        const calc = econ.calculateStageCoinReward({
          stageId: stageId,
          stars: earnedStars,
          bestCombo: bestCombo,
          isBoss: isBoss,
          hadMiss: hadMiss,
        });
        coinReward = calc.total;
        breakdown = calc.breakdown;
      } else if (isBoss) {
        coinReward += 150 + Math.min(200, Math.floor(stageId / 5) * 25);
      }

      if (isBoss) {
        const key = String(stageId);
        state.bossProgress.defeatedStages[key] = (state.bossProgress.defeatedStages[key] || 0) + 1;
        state.bossProgress.totalDefeated++;
        state.stats.bossesDefeated++;
      }

      const noteParts = ['Stage ' + stageId + ' (' + earnedStars + '★)'];
      if (isBoss) noteParts.push('Boss Victory');
      if (bestCombo >= 2) noteParts.push(bestCombo + 'x Combo');
      creditCoins(coinReward, isBoss ? 'Boss Victory' : 'Stage Clear', noteParts.join(' • '), runId, false);

      advanceMissionStat('stagesCleared', 1, false);
      advanceMissionStat('scoreEarned', stageScore, false);
      save();
      evaluateAchievements();
      evaluateAvatarUnlocks();
      return { coinsEarned: coinReward, breakdown: breakdown, hasChest: canOpenStageChest(stageId) };
    }

    function getNotificationCounts() {
      ensureCurrentDate();
      const loginReady = getDailyLoginStatus().canClaim ? 1 : 0;
      let missionsReady = 0;
      for (let i = 0; i < state.dailyMissions.missions.length; i++) {
        const m = state.dailyMissions.missions[i];
        if (!m.claimed && m.progress >= m.target) missionsReady++;
      }
      let achReady = 0;
      for (let i = 0; i < ACHIEVEMENTS.length; i++) {
        const id = ACHIEVEMENTS[i].id;
        if (state.achievements.unlocked[id] && !state.achievements.claimed[id]) achReady++;
      }
      const spinReady = canSpinToday() ? 1 : 0;
      return {
        login: loginReady,
        missions: missionsReady,
        achievements: achReady,
        spin: spinReady,
        total: loginReady + missionsReady + achReady + spinReady,
      };
    }

    return {
      getState: function () { return state; },
      save: save,
      ensureCurrentDate: ensureCurrentDate,
      creditCoins: creditCoins,
      addCoins: addCoins,
      spendCoins: spendCoins,
      addBoosters: addBoosters,
      consumeBooster: consumeBooster,
      ownsItem: ownsItem,
      purchaseItem: purchaseItem,
      equipItem: equipItem,
      setNickname: setNickname,
      addPlayTime: addPlayTime,
      evaluateAvatarUnlocks: evaluateAvatarUnlocks,
      getProfileSummary: getProfileSummary,
      getTransactions: getTransactions,
      getDailyLoginStatus: getDailyLoginStatus,
      claimDailyLogin: claimDailyLogin,
      getDailyMissions: getDailyMissions,
      claimDailyMission: claimDailyMission,
      evaluateAchievements: evaluateAchievements,
      claimAchievement: claimAchievement,
      getAchievementListWithStatus: getAchievementListWithStatus,
      getChestTierForStage: getChestTierForStage,
      canOpenStageChest: canOpenStageChest,
      openStageChest: openStageChest,
      canSpinToday: canSpinToday,
      spinDailyWheel: spinDailyWheel,
      recordBubblesPopped: recordBubblesPopped,
      recordFloatingDropped: recordFloatingDropped,
      recordGemRescued: recordGemRescued,
      recordIceCracked: recordIceCracked,
      recordPowerupUsed: recordPowerupUsed,
      recordComboMultiplier: recordComboMultiplier,
      recordStageStarted: recordStageStarted,
      recordStageLoss: recordStageLoss,
      recordStageVictory: recordStageVictory,
      getNotificationCounts: getNotificationCounts,
    };
  }

  const exported = {
    SAVE_VERSION: SAVE_VERSION,
    LEGACY_KEYS: LEGACY_KEYS,
    PREV_META_STORAGE_KEY: PREV_META_STORAGE_KEY,
    META_STORAGE_KEY: META_STORAGE_KEY,
    META_BACKUP_KEY: META_BACKUP_KEY,
    POWERUP_TYPES: POWERUP_TYPES,
    DAILY_LOGIN_REWARDS: DAILY_LOGIN_REWARDS,
    MISSION_POOL: MISSION_POOL,
    ACHIEVEMENTS: ACHIEVEMENTS,
    SPIN_WHEEL_SEGMENTS: SPIN_WHEEL_SEGMENTS,
    getLocalDateKey: getLocalDateKey,
    daysBetweenKeys: daysBetweenKeys,
    sanitizeLegacyProgress: sanitizeLegacyProgress,
    sanitizeMeta: sanitizeMeta,
    createMetaController: createMetaController,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.PrismMeta = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
