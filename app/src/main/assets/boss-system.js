/* ============================================================================
 * Prism Pop: Jungle Saga — Phase 1 Jungle Boss Encounter Engine
 * Unique Jungle Bosses every 5 stages (5, 10, 15, 20, 25...), progressive HP,
 * telegraphed attack patterns, safe board mutations & animated canvas crests.
 * ============================================================================ */
(function (root) {
  'use strict';

  const BOSS_ROSTER = [
    {
      id: 'chief_bramble',
      name: 'Chief Bramble',
      title: 'Canopy Vine Guardian',
      icon: '🦍',
      primary: '#16A34A',
      accent: '#FDE047',
      dark: '#14532D',
      baseHp: 110,
      attackInterval: 4,
      attackName: 'Vine Frost!',
      pattern: 'frost', // Freezes 2 unlocked bubbles
    },
    {
      id: 'cryo_caiman',
      name: 'Cryo-Caiman',
      title: 'Crystal Falls Stalker',
      icon: '🐊',
      primary: '#0284C7',
      accent: '#BAE6FD',
      dark: '#0C4A6E',
      baseHp: 145,
      attackInterval: 4,
      attackName: 'Glacier Shield!',
      pattern: 'frost_stone', // Freezes 2 bubbles & creates 1 safe stone blocker
    },
    {
      id: 'sol_mask_idol',
      name: 'Sol-Mask Idol',
      title: 'Ancient Temple Golem',
      icon: '🗿',
      primary: '#D97706',
      accent: '#FEF08A',
      dark: '#78350F',
      baseHp: 185,
      attackInterval: 3,
      attackName: 'Solar Curse!',
      pattern: 'scramble_frost', // Scrambles 3 colors + freezes 1 bubble
    },
    {
      id: 'lagoon_leviathan',
      name: 'Lagoon Leviathan',
      title: 'Mystic Reef Monarch',
      icon: '🐸',
      primary: '#0D9488',
      accent: '#99F6E4',
      dark: '#134E4A',
      baseHp: 215,
      attackInterval: 3,
      attackName: 'Tidal Freeze!',
      pattern: 'tidal', // Freezes 2 bubbles + scrambles 2 colors
    },
    {
      id: 'magma_mandrill',
      name: 'Magma Mandrill',
      title: 'Volcanic Ruins Titan',
      icon: '👹',
      primary: '#DC2626',
      accent: '#FDBA74',
      dark: '#7F1D1D',
      baseHp: 245,
      attackInterval: 3,
      attackName: 'Volcanic Slam!',
      pattern: 'volcano', // Freezes 2, stones 1 safe cell, scrambles 2
    },
  ];

  function isBossStage(stageId) {
    const id = Math.floor(Number(stageId) || 0);
    return id > 0 && id % 5 === 0;
  }

  function getBossConfigForStage(stageId) {
    if (!isBossStage(stageId)) return null;
    const bossIndex = Math.floor(stageId / 5) - 1; // 0 for Stage 5, 1 for Stage 10...
    const template = BOSS_ROSTER[bossIndex % BOSS_ROSTER.length];
    const cycle = Math.floor(bossIndex / BOSS_ROSTER.length);
    const maxHp = template.baseHp + cycle * 45;
    return {
      id: template.id,
      stageId: stageId,
      name: cycle > 0 ? template.name + ' Lv.' + (cycle + 1) : template.name,
      title: template.title,
      icon: template.icon,
      primary: template.primary,
      accent: template.accent,
      dark: template.dark,
      maxHp: maxHp,
      attackInterval: Math.max(3, template.attackInterval - (cycle >= 2 ? 1 : 0)),
      attackName: template.attackName,
      pattern: template.pattern,
      bonusScore: 1200 + bossIndex * 250,
    };
  }

  function createBossState(stageId) {
    const cfg = getBossConfigForStage(stageId);
    if (!cfg) return null;
    return {
      cfg: cfg,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      shotsUntilAttack: cfg.attackInterval,
      hitFlash: 0,
      attackFlash: 0,
      defeated: false,
      lastAttackText: '',
    };
  }

  function applyBossDamage(boss, rawDamage) {
    if (!boss || boss.defeated) return { dealt: 0, defeatedNow: false };
    const dmg = Math.max(0, Math.round(rawDamage));
    if (dmg <= 0) return { dealt: 0, defeatedNow: false };
    boss.hp = Math.max(0, boss.hp - dmg);
    boss.hitFlash = 1;
    if (boss.hp <= 0) {
      boss.defeated = true;
      return { dealt: dmg, defeatedNow: true };
    }
    return { dealt: dmg, defeatedNow: false };
  }

  // Safely execute a boss's signature attack without creating impossible boards
  function tickBossTurn(boss, grid, colorCount, COLOR_STONE, onEffect) {
    if (!boss || boss.defeated) return { attacked: false };
    boss.shotsUntilAttack--;
    if (boss.shotsUntilAttack > 0) {
      return { attacked: false, remaining: boss.shotsUntilAttack };
    }
    boss.shotsUntilAttack = boss.cfg.attackInterval;
    boss.attackFlash = 1;

    const normalCells = [];
    const stoneSafeCells = [];
    for (let r = 0; r < grid.length; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        if (!cell || cell.color < 0) continue;
        if (!cell.hasGem) {
          if (!cell.locked) normalCells.push([r, c]);
          if (r >= 1 && r <= 4 && c > 0 && c < row.length - 1 && !cell.locked) {
            stoneSafeCells.push([r, c]);
          }
        }
      }
    }

    function pickRandom(arr) {
      if (arr.length === 0) return null;
      const idx = Math.floor(Math.random() * arr.length);
      return arr.splice(idx, 1)[0];
    }

    const pat = boss.cfg.pattern;
    const freezeCount = pat === 'scramble_frost' ? 1 : 2;
    const scrambleCount = (pat === 'scramble_frost') ? 3 : (pat === 'tidal' || pat === 'volcano') ? 2 : 0;
    const stoneCount = (pat === 'frost_stone' || pat === 'volcano') && normalCells.length > 10 ? 1 : 0;

    const affected = [];

    for (let i = 0; i < freezeCount; i++) {
      const target = pickRandom(normalCells);
      if (!target) break;
      const cell = grid[target[0]][target[1]];
      if (cell) {
        cell.locked = true;
        cell.scale = 1.26;
        affected.push({ r: target[0], c: target[1], kind: 'freeze' });
      }
    }

    for (let i = 0; i < stoneCount; i++) {
      const target = pickRandom(stoneSafeCells);
      if (!target) break;
      const cell = grid[target[0]][target[1]];
      if (cell && !cell.hasGem && !cell.locked) {
        cell.color = COLOR_STONE;
        cell.scale = 1.28;
        affected.push({ r: target[0], c: target[1], kind: 'stone' });
      }
    }

    const maxCols = Math.max(4, Math.min(6, colorCount || 5));
    for (let i = 0; i < scrambleCount; i++) {
      const target = pickRandom(normalCells);
      if (!target) break;
      const cell = grid[target[0]][target[1]];
      if (cell && cell.color >= 0 && !cell.locked) {
        cell.color = (cell.color + 1 + Math.floor(Math.random() * (maxCols - 1))) % maxCols;
        cell.scale = 1.24;
        affected.push({ r: target[0], c: target[1], kind: 'scramble' });
      }
    }

    if (typeof onEffect === 'function') {
      onEffect(boss.cfg.attackName, affected);
    }
    return { attacked: true, attackName: boss.cfg.attackName, affected: affected };
  }

  function updateBossTimers(boss, dt) {
    if (!boss) return;
    if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt * 3.8);
    if (boss.attackFlash > 0) boss.attackFlash = Math.max(0, boss.attackFlash - dt * 2.4);
  }

  const exported = {
    BOSS_ROSTER: BOSS_ROSTER,
    isBossStage: isBossStage,
    getBossConfigForStage: getBossConfigForStage,
    createBossState: createBossState,
    applyBossDamage: applyBossDamage,
    tickBossTurn: tickBossTurn,
    updateBossTimers: updateBossTimers,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.PrismBoss = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
