/* ============================================================================
 * Prism Pop: Jungle Saga — Phase 2 Premium Graphics & Animation Engine
 * Modular 2D/2.5D visual layer separated cleanly from gameplay & physics:
 *  - Adaptive Performance Manager (High / Medium / Low tier auto-scaling)
 *  - Premium 3D Glass-Candy Bubble, Stone, Ice & Firefly Gem Sprite Renderers
 *  - Animated Power-Up Orbs (Fireball flames, Rainbow prism, Lightning arcs, Bomb fuse)
 *  - 5-Chapter Parallax Tropical Jungle Environment (cached layers, sunbeams, leaves)
 *  - Pooled Light Flashes, Pop Rings, Smoke Puffs & Victory Confetti Engine
 *  - Reusable Pip the Jungle Fox Portrait Renderer (Loading, Victory, Defeat)
 * ============================================================================ */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. ADAPTIVE PERFORMANCE MANAGER (Zero GC, Smooth on Low-End Android)
  // ---------------------------------------------------------------------------
  function createPerfManager() {
    let quality = 'high'; // 'high' | 'medium' | 'low'
    let slowFrames = 0;
    let fastFrames = 0;
    let avgDt = 0.0167;

    // Detect conservative starting tier on low-core devices
    try {
      const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
      if (cores <= 2) quality = 'low';
      else if (cores <= 4) quality = 'medium';
    } catch (_) {}

    function sampleFrame(dt) {
      if (dt <= 0 || dt > 0.2) return;
      avgDt = avgDt * 0.92 + dt * 0.08;
      if (avgDt > 0.028) {
        slowFrames++;
        fastFrames = 0;
        if (slowFrames > 45) {
          if (quality === 'high') quality = 'medium';
          else if (quality === 'medium') quality = 'low';
          slowFrames = 0;
        }
      } else if (avgDt < 0.019) {
        fastFrames++;
        slowFrames = 0;
        if (fastFrames > 140) {
          if (quality === 'low') quality = 'medium';
          else if (quality === 'medium') quality = 'high';
          fastFrames = 0;
        }
      }
    }

    function getScale() {
      if (quality === 'low') return 0.52;
      if (quality === 'medium') return 0.78;
      return 1.0;
    }

    return {
      sampleFrame: sampleFrame,
      getQuality: function () { return quality; },
      getScale: getScale,
      maxFireflies: function () { return quality === 'low' ? 7 : quality === 'medium' ? 12 : 18; },
      maxLeaves: function () { return quality === 'low' ? 2 : quality === 'medium' ? 4 : 7; },
      showSunbeams: function () { return quality !== 'low'; },
    };
  }

  // ---------------------------------------------------------------------------
  // 2. CHAPTER VISUAL ENVIRONMENT THEMES (5 Distinct Tropical Biomes)
  // ---------------------------------------------------------------------------
  const CHAPTER_THEMES = {
    canopy: {
      id: 'canopy',
      skyTop: '#0E4D37',
      skyMid: '#1C7454',
      skyBot: '#0B3526',
      tintOverlay: 'rgba(18, 72, 48, 0.22)',
      beamColor: 'rgba(254, 249, 195, 0.11)',
      farSil: 'rgba(8, 44, 31, 0.56)',
      midSil: 'rgba(12, 58, 40, 0.68)',
      frondDark: '#0F4C32',
      frondLight: '#228B54',
      moteColor: '254, 240, 138',
      leafColors: ['#4ADE80', '#22C55E', '#86EFAC'],
    },
    falls: {
      id: 'falls',
      skyTop: '#0B465F',
      skyMid: '#136F8A',
      skyBot: '#092F45',
      tintOverlay: 'rgba(12, 68, 96, 0.30)',
      beamColor: 'rgba(186, 230, 253, 0.13)',
      farSil: 'rgba(8, 42, 62, 0.55)',
      midSil: 'rgba(11, 58, 82, 0.65)',
      frondDark: '#0C4A5E',
      frondLight: '#0E7490',
      moteColor: '186, 230, 253',
      leafColors: ['#67E8F9', '#38BDF8', '#A5F3FC'],
    },
    temple: {
      id: 'temple',
      skyTop: '#4A2B0E',
      skyMid: '#7C4716',
      skyBot: '#2E1907',
      tintOverlay: 'rgba(74, 40, 12, 0.30)',
      beamColor: 'rgba(253, 224, 71, 0.13)',
      farSil: 'rgba(46, 24, 8, 0.58)',
      midSil: 'rgba(69, 34, 10, 0.68)',
      frondDark: '#365314',
      frondLight: '#65A30D',
      moteColor: '253, 224, 71',
      leafColors: ['#FDE047', '#FBBF24', '#A3E635'],
    },
    lagoon: {
      id: 'lagoon',
      skyTop: '#0C4A47',
      skyMid: '#117A6F',
      skyBot: '#072E30',
      tintOverlay: 'rgba(13, 78, 74, 0.28)',
      beamColor: 'rgba(153, 246, 228, 0.12)',
      farSil: 'rgba(7, 46, 46, 0.58)',
      midSil: 'rgba(12, 66, 63, 0.66)',
      frondDark: '#115E59',
      frondLight: '#14B8A6',
      moteColor: '94, 234, 212',
      leafColors: ['#5EEAD4', '#2DD4BF', '#99F6E4'],
    },
    volcano: {
      id: 'volcano',
      skyTop: '#4C1414',
      skyMid: '#7F2316',
      skyBot: '#2A0A0A',
      tintOverlay: 'rgba(76, 20, 16, 0.34)',
      beamColor: 'rgba(253, 186, 116, 0.12)',
      farSil: 'rgba(42, 10, 10, 0.62)',
      midSil: 'rgba(68, 18, 12, 0.70)',
      frondDark: '#3F1D1D',
      frondLight: '#9A3412',
      moteColor: '253, 186, 116',
      leafColors: ['#FB923C', '#FDBA74', '#F87171'],
    },
  };

  function getThemeForZone(zoneId) {
    return CHAPTER_THEMES[zoneId] || CHAPTER_THEMES.canopy;
  }

  // ---------------------------------------------------------------------------
  // 3. PREMIUM 3D GLASS-CANDY BUBBLE SPRITE RENDERERS (Offscreen Cached)
  // ---------------------------------------------------------------------------
  function renderPremiumBubble(tCtx, x, y, drawR, pal, drawSymbolFn, showSymbols, skinId) {
    const skin = skinId || 'skin_classic';

    // 1) Grounded soft contact shadow
    tCtx.beginPath();
    tCtx.arc(x + drawR * 0.03, y + drawR * 0.10, drawR * 0.95, 0, Math.PI * 2);
    tCtx.fillStyle = 'rgba(7, 24, 16, 0.36)';
    tCtx.fill();

    // 2) Luminous 3D translucent glass-candy sphere gradient (keeps original color readability!)
    const baseGrad = tCtx.createRadialGradient(
      x - drawR * 0.32, y - drawR * 0.34, drawR * 0.05,
      x + drawR * 0.05, y + drawR * 0.08, drawR * 1.04
    );
    baseGrad.addColorStop(0.00, '#FFFFFF');
    baseGrad.addColorStop(0.15, pal.light);
    baseGrad.addColorStop(0.54, pal.mid);
    baseGrad.addColorStop(0.86, pal.dark);
    baseGrad.addColorStop(1.00, pal.rim);

    tCtx.beginPath();
    tCtx.arc(x, y, drawR - 0.7, 0, Math.PI * 2);
    tCtx.fillStyle = baseGrad;
    tCtx.fill();

    // 3) Subtle internal lower caustic glow (makes sphere feel like polished glass!)
    const caustic = tCtx.createRadialGradient(
      x + drawR * 0.20, y + drawR * 0.42, drawR * 0.04,
      x + drawR * 0.14, y + drawR * 0.38, drawR * 0.62
    );
    caustic.addColorStop(0, skin === 'skin_golden' ? 'rgba(254, 240, 138, 0.58)' : 'rgba(255, 255, 255, 0.46)');
    caustic.addColorStop(0.55, pal.light + '44');
    caustic.addColorStop(1, 'rgba(255, 255, 255, 0)');
    tCtx.save();
    tCtx.beginPath();
    tCtx.arc(x, y, drawR - 1.2, 0, Math.PI * 2);
    tCtx.clip();
    tCtx.fillStyle = caustic;
    tCtx.fillRect(x - drawR, y - drawR, drawR * 2, drawR * 2);

    // Skin-specific internal polish (clipped cleanly inside sphere)
    if (skin === 'skin_diamond') {
      // Precision-cut crystal facets
      tCtx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 - Math.PI / 6;
        const px = x + Math.cos(ang) * drawR * 0.66;
        const py = y + Math.sin(ang) * drawR * 0.66;
        if (i === 0) tCtx.moveTo(px, py); else tCtx.lineTo(px, py);
      }
      tCtx.closePath();
      tCtx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
      tCtx.lineWidth = Math.max(1.1, drawR * 0.065);
      tCtx.stroke();
      tCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      tCtx.fill();

      // Radial facet spokes to rim
      tCtx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 - Math.PI / 6;
        tCtx.moveTo(x + Math.cos(ang) * drawR * 0.66, y + Math.sin(ang) * drawR * 0.66);
        tCtx.lineTo(x + Math.cos(ang) * drawR * 1.02, y + Math.sin(ang) * drawR * 1.02);
      }
      tCtx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      tCtx.lineWidth = Math.max(0.9, drawR * 0.05);
      tCtx.stroke();
    } else if (skin === 'skin_nebula') {
      // Enchanted starry constellation glints
      const dots = [[-0.36, 0.24, 0.075], [0.32, -0.26, 0.085], [0.22, 0.34, 0.065], [-0.08, -0.44, 0.06]];
      for (let i = 0; i < dots.length; i++) {
        tCtx.beginPath();
        tCtx.arc(x + dots[i][0] * drawR, y + dots[i][1] * drawR, dots[i][2] * drawR, 0, Math.PI * 2);
        tCtx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.90)' : 'rgba(224, 242, 254, 0.88)';
        tCtx.fill();
      }
    }

    // Upper rim skylight reflection
    tCtx.beginPath();
    tCtx.arc(x, y, drawR * 0.86, Math.PI * 1.08, Math.PI * 1.82);
    tCtx.lineWidth = Math.max(1.3, drawR * 0.08);
    tCtx.lineCap = 'round';
    tCtx.strokeStyle = skin === 'skin_golden' ? 'rgba(254, 240, 138, 0.65)' : 'rgba(255, 255, 255, 0.34)';
    tCtx.stroke();
    tCtx.restore();

    // 4) Rim outline (enhanced per skin while preserving color separation!)
    if (skin === 'skin_golden') {
      tCtx.beginPath();
      tCtx.arc(x, y, drawR - 0.8, 0, Math.PI * 2);
      const goldRim = tCtx.createLinearGradient(x - drawR, y - drawR, x + drawR, y + drawR);
      goldRim.addColorStop(0, '#FEF08A');
      goldRim.addColorStop(0.5, '#F59E0B');
      goldRim.addColorStop(1, '#92400E');
      tCtx.lineWidth = Math.max(2.1, drawR * 0.145);
      tCtx.strokeStyle = goldRim;
      tCtx.stroke();
    } else if (skin === 'skin_rainbow') {
      const cols = ['#FF3B6B', '#FDE047', '#4ADE80', '#38BDF8', '#C084FC', '#FB923C'];
      const seg = (Math.PI * 2) / cols.length;
      tCtx.lineWidth = Math.max(2.0, drawR * 0.135);
      for (let i = 0; i < cols.length; i++) {
        tCtx.beginPath();
        tCtx.arc(x, y, drawR - 0.9, i * seg, (i + 1) * seg + 0.05);
        tCtx.strokeStyle = cols[i];
        tCtx.stroke();
      }
    } else if (skin === 'skin_diamond') {
      tCtx.beginPath();
      tCtx.arc(x, y, drawR - 0.7, 0, Math.PI * 2);
      tCtx.lineWidth = Math.max(1.7, drawR * 0.11);
      tCtx.strokeStyle = '#E0F2FE';
      tCtx.stroke();
    } else if (skin === 'skin_nebula') {
      tCtx.beginPath();
      tCtx.arc(x, y, drawR - 0.7, 0, Math.PI * 2);
      tCtx.lineWidth = Math.max(1.8, drawR * 0.115);
      tCtx.strokeStyle = '#C4B5FD';
      tCtx.stroke();
    } else {
      tCtx.beginPath();
      tCtx.arc(x, y, drawR - 0.7, 0, Math.PI * 2);
      tCtx.lineWidth = Math.max(1.5, drawR * 0.092);
      tCtx.strokeStyle = pal.rim;
      tCtx.stroke();
    }

    // Jungle Leaf Crown accent on upper-right edge
    if (skin === 'skin_jungle') {
      tCtx.save();
      tCtx.translate(x + drawR * 0.44, y - drawR * 0.62);
      tCtx.rotate(0.42);
      tCtx.beginPath();
      tCtx.ellipse(0, 0, drawR * 0.34, drawR * 0.15, 0, 0, Math.PI * 2);
      tCtx.fillStyle = '#22C55E';
      tCtx.fill();
      tCtx.lineWidth = Math.max(1.0, drawR * 0.06);
      tCtx.strokeStyle = '#14532D';
      tCtx.stroke();
      // Second tiny leaf bud
      tCtx.beginPath();
      tCtx.ellipse(-drawR * 0.24, drawR * 0.08, drawR * 0.22, drawR * 0.10, -0.5, 0, Math.PI * 2);
      tCtx.fillStyle = '#4ADE80';
      tCtx.fill();
      tCtx.stroke();
      tCtx.restore();
    }

    // 5) Primary glossy curved specular highlight
    tCtx.save();
    tCtx.translate(x - drawR * 0.30, y - drawR * 0.34);
    tCtx.rotate(-Math.PI / 4.2);
    tCtx.beginPath();
    tCtx.ellipse(0, 0, drawR * 0.33, drawR * 0.16, 0, 0, Math.PI * 2);
    const specGrad = tCtx.createLinearGradient(0, -drawR * 0.16, 0, drawR * 0.16);
    specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    specGrad.addColorStop(1, 'rgba(255, 255, 255, 0.25)');
    tCtx.fillStyle = specGrad;
    tCtx.fill();
    tCtx.restore();

    // 6) Crisp pinpoint secondary sparkle dot (or 4-point star glint on Gold/Diamond/Rainbow)
    if (skin === 'skin_golden' || skin === 'skin_diamond' || skin === 'skin_rainbow') {
      const gx = x + drawR * 0.42;
      const gy = y - drawR * 0.40;
      const gs = drawR * 0.20;
      tCtx.beginPath();
      tCtx.moveTo(gx, gy - gs);
      tCtx.lineTo(gx + gs * 0.32, gy - gs * 0.32);
      tCtx.lineTo(gx + gs, gy);
      tCtx.lineTo(gx + gs * 0.32, gy + gs * 0.32);
      tCtx.lineTo(gx, gy + gs);
      tCtx.lineTo(gx - gs * 0.32, gy + gs * 0.32);
      tCtx.lineTo(gx - gs, gy);
      tCtx.lineTo(gx - gs * 0.32, gy - gs * 0.32);
      tCtx.closePath();
      tCtx.fillStyle = skin === 'skin_golden' ? '#FEF08A' : '#FFFFFF';
      tCtx.fill();
    }
    tCtx.beginPath();
    tCtx.arc(x - drawR * 0.50, y - drawR * 0.04, drawR * 0.088, 0, Math.PI * 2);
    tCtx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    tCtx.fill();

    // 7) Bottom-right curved bounce reflection arc
    tCtx.beginPath();
    tCtx.arc(x, y, drawR * 0.74, Math.PI * 0.14, Math.PI * 0.44);
    tCtx.lineWidth = Math.max(1.4, drawR * 0.095);
    tCtx.lineCap = 'round';
    tCtx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
    tCtx.stroke();

    if (showSymbols && typeof drawSymbolFn === 'function') {
      drawSymbolFn(tCtx, x, y + drawR * 0.04, drawR * 0.38, pal.symbol);
    }
  }

  // Lightweight live animated overlay for animated skins (skin_rainbow & skin_nebula)
  function drawBubbleSkinOverlay(tCtx, x, y, drawR, skinId, clock, seedOffset) {
    if (skinId === 'skin_rainbow') {
      const ang = clock * 2.1 + (seedOffset || 0);
      const sx = x + Math.cos(ang) * drawR * 0.72;
      const sy = y + Math.sin(ang) * drawR * 0.72;
      tCtx.beginPath();
      tCtx.arc(sx, sy, Math.max(1.5, drawR * 0.13), 0, Math.PI * 2);
      tCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      tCtx.fill();
    } else if (skinId === 'skin_nebula') {
      const ang = clock * 2.5 + (seedOffset || 0);
      const pulse = 0.65 + 0.35 * Math.sin(clock * 6 + (seedOffset || 0));
      const fx = x + Math.cos(ang) * drawR * 0.78;
      const fy = y + Math.sin(ang) * drawR * 0.78;
      tCtx.beginPath();
      tCtx.arc(fx, fy, Math.max(1.8, drawR * 0.16 * pulse), 0, Math.PI * 2);
      tCtx.fillStyle = 'rgba(254, 240, 138, 0.92)';
      tCtx.fill();
    }
  }

  // Renders a crisp 3-bubble visual preview for Shop & Inventory skin cards
  function renderSkinPreviewCanvas(canvasEl, skinId) {
    if (!canvasEl) return;
    const dpr = Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, 2);
    const w = 96;
    const h = 42;
    canvasEl.width = Math.round(w * dpr);
    canvasEl.height = Math.round(h * dpr);
    const c = canvasEl.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);

    const samplePals = [
      { light: '#FF8BA7', mid: '#FF2E63', dark: '#A80B39', rim: '#690321' },
      { light: '#7CE8FF', mid: '#00C2FF', dark: '#0067A3', rim: '#003F66' },
      { light: '#86EFAC', mid: '#22C55E', dark: '#15803D', rim: '#0B4621' },
    ];
    const r = 13.5;
    renderPremiumBubble(c, 22, 22, r, samplePals[0], null, false, skinId);
    renderPremiumBubble(c, 48, 20, r + 1.5, samplePals[1], null, false, skinId);
    renderPremiumBubble(c, 74, 22, r, samplePals[2], null, false, skinId);
  }

  function renderPremiumStone(tCtx, x, y, drawR) {
    // Contact shadow
    tCtx.beginPath();
    tCtx.arc(x + drawR * 0.03, y + drawR * 0.10, drawR * 0.96, 0, Math.PI * 2);
    tCtx.fillStyle = 'rgba(7, 16, 24, 0.40)';
    tCtx.fill();

    // Sculpted basalt stone sphere
    const grad = tCtx.createRadialGradient(x - drawR * 0.30, y - drawR * 0.30, drawR * 0.08, x, y, drawR);
    grad.addColorStop(0, '#E2E8F0');
    grad.addColorStop(0.24, '#94A3B8');
    grad.addColorStop(0.68, '#475569');
    grad.addColorStop(1, '#1E293B');

    tCtx.beginPath();
    tCtx.arc(x, y, drawR - 0.8, 0, Math.PI * 2);
    tCtx.fillStyle = grad;
    tCtx.fill();
    tCtx.lineWidth = Math.max(1.8, drawR * 0.11);
    tCtx.strokeStyle = '#0F172A';
    tCtx.stroke();

    // Subtle stone chiseling cracks
    tCtx.beginPath();
    tCtx.moveTo(x - drawR * 0.52, y + drawR * 0.12);
    tCtx.lineTo(x - drawR * 0.24, y + drawR * 0.28);
    tCtx.lineTo(x - drawR * 0.36, y + drawR * 0.54);
    tCtx.lineWidth = Math.max(1.0, drawR * 0.055);
    tCtx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    tCtx.stroke();

    // Layered lush emerald moss crown
    tCtx.beginPath();
    tCtx.arc(x, y, drawR * 0.83, Math.PI * 1.10, Math.PI * 1.90);
    tCtx.lineWidth = Math.max(3.0, drawR * 0.21);
    tCtx.lineCap = 'round';
    tCtx.strokeStyle = '#15803D';
    tCtx.stroke();
    tCtx.beginPath();
    tCtx.arc(x, y - drawR * 0.04, drawR * 0.80, Math.PI * 1.18, Math.PI * 1.82);
    tCtx.lineWidth = Math.max(1.8, drawR * 0.12);
    tCtx.strokeStyle = '#4ADE80';
    tCtx.stroke();

    // Glowing carved golden temple rune
    const s = drawR * 0.39;
    tCtx.beginPath();
    tCtx.moveTo(x, y - s);
    tCtx.lineTo(x + s, y);
    tCtx.lineTo(x, y + s);
    tCtx.lineTo(x - s, y);
    tCtx.closePath();
    tCtx.fillStyle = 'rgba(251, 191, 36, 0.24)';
    tCtx.fill();
    tCtx.lineWidth = Math.max(1.7, drawR * 0.105);
    tCtx.strokeStyle = '#FDE047';
    tCtx.stroke();
  }

  function renderPremiumIce(tCtx, x, y, drawR) {
    const grad = tCtx.createRadialGradient(x - drawR * 0.28, y - drawR * 0.28, drawR * 0.06, x, y, drawR);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.40)');
    grad.addColorStop(0.55, 'rgba(186, 230, 253, 0.32)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0.72)');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR - 0.4, 0, Math.PI * 2);
    tCtx.fillStyle = grad;
    tCtx.fill();

    // Prismatic crystalline hexagon shell
    tCtx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = ((i * 60 + 30) * Math.PI) / 180;
      const px = x + Math.cos(ang) * drawR * 0.89;
      const py = y + Math.sin(ang) * drawR * 0.89;
      if (i === 0) tCtx.moveTo(px, py); else tCtx.lineTo(px, py);
    }
    tCtx.closePath();
    tCtx.lineWidth = Math.max(1.9, drawR * 0.115);
    tCtx.strokeStyle = 'rgba(240, 249, 255, 0.96)';
    tCtx.stroke();

    // Facet glint lines
    tCtx.beginPath();
    tCtx.moveTo(x - drawR * 0.50, y - drawR * 0.34);
    tCtx.lineTo(x + drawR * 0.10, y - drawR * 0.04);
    tCtx.lineTo(x + drawR * 0.46, y + drawR * 0.38);
    tCtx.moveTo(x + drawR * 0.10, y - drawR * 0.04);
    tCtx.lineTo(x - drawR * 0.32, y + drawR * 0.44);
    tCtx.lineWidth = Math.max(1.2, drawR * 0.075);
    tCtx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
    tCtx.stroke();
  }

  function renderPremiumGem(tCtx, x, y, drawR) {
    tCtx.beginPath();
    tCtx.arc(x, y, drawR * 0.86, 0, Math.PI * 2);
    tCtx.lineWidth = Math.max(2.1, drawR * 0.125);
    tCtx.strokeStyle = '#FEF08A';
    tCtx.stroke();

    const halo = tCtx.createRadialGradient(x, y, drawR * 0.05, x, y, drawR * 0.66);
    halo.addColorStop(0, '#FFFFFF');
    halo.addColorStop(0.45, 'rgba(253, 224, 71, 0.82)');
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR * 0.66, 0, Math.PI * 2);
    tCtx.fillStyle = halo;
    tCtx.fill();

    const s = drawR * 0.48;
    tCtx.beginPath();
    tCtx.moveTo(x, y - s);
    tCtx.lineTo(x + s * 0.74, y);
    tCtx.lineTo(x, y + s);
    tCtx.lineTo(x - s * 0.74, y);
    tCtx.closePath();
    const gemGrad = tCtx.createLinearGradient(x - s, y - s, x + s, y + s);
    gemGrad.addColorStop(0, '#FFFFFF');
    gemGrad.addColorStop(0.42, '#FEF08A');
    gemGrad.addColorStop(1, '#F59E0B');
    tCtx.fillStyle = gemGrad;
    tCtx.fill();
    tCtx.lineWidth = Math.max(1.4, drawR * 0.09);
    tCtx.strokeStyle = '#92400E';
    tCtx.stroke();
  }

  // ---------------------------------------------------------------------------
  // 4. PREMIUM ANIMATED POWER-UP ORBS (Fireball, Rainbow, Lightning, Bomb)
  // ---------------------------------------------------------------------------
  function drawFireballOrb(tCtx, x, y, drawR, alpha, clock) {
    tCtx.save();
    if (alpha !== undefined && alpha < 1) tCtx.globalAlpha = Math.max(0, alpha);
    const pulse = 1 + 0.09 * Math.sin(clock * 16);

    // Radiant heat aura
    const halo = tCtx.createRadialGradient(x, y, drawR * 0.22, x, y, drawR * 1.55 * pulse);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    halo.addColorStop(0.50, 'rgba(251, 146, 60, 0.52)');
    halo.addColorStop(1, 'rgba(220, 38, 38, 0)');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR * 1.55 * pulse, 0, Math.PI * 2);
    tCtx.fillStyle = halo;
    tCtx.fill();

    // Animated licking flame tongues around perimeter
    for (let i = 0; i < 6; i++) {
      const ang = clock * 4.5 + (i * Math.PI * 2) / 6;
      const flicker = 0.85 + 0.25 * Math.sin(clock * 22 + i * 2.1);
      const fx = x + Math.cos(ang) * drawR * 0.78;
      const fy = y + Math.sin(ang) * drawR * 0.78;
      tCtx.beginPath();
      tCtx.arc(fx, fy, drawR * 0.34 * flicker, 0, Math.PI * 2);
      tCtx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.78)' : 'rgba(254, 240, 138, 0.72)';
      tCtx.fill();
    }

    // Molten glowing core
    const core = tCtx.createRadialGradient(x - drawR * 0.24, y - drawR * 0.24, drawR * 0.06, x, y, drawR);
    core.addColorStop(0, '#FFFFFF');
    core.addColorStop(0.28, '#FEF08A');
    core.addColorStop(0.65, '#FB923C');
    core.addColorStop(1, '#B91C1C');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR - 0.5, 0, Math.PI * 2);
    tCtx.fillStyle = core;
    tCtx.fill();
    tCtx.lineWidth = 1.6;
    tCtx.strokeStyle = '#7F1D1D';
    tCtx.stroke();
    tCtx.restore();
  }

  function drawRainbowOrb(tCtx, x, y, drawR, alpha, clock) {
    tCtx.save();
    if (alpha !== undefined && alpha < 1) tCtx.globalAlpha = Math.max(0, alpha);

    // Shifting magical prism glow
    const hue = (clock * 140) % 360;
    const aura = tCtx.createRadialGradient(x, y, drawR * 0.3, x, y, drawR * 1.48);
    aura.addColorStop(0, 'hsla(' + hue + ', 95%, 78%, 0.72)');
    aura.addColorStop(1, 'hsla(' + ((hue + 80) % 360) + ', 95%, 62%, 0)');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR * 1.48, 0, Math.PI * 2);
    tCtx.fillStyle = aura;
    tCtx.fill();

    // Rotating saturated jewel slices
    const rot = clock * 3.4;
    const colors = ['#FF2E63', '#FFB703', '#16DB65', '#00C2FF', '#A855F7', '#FF6B35'];
    for (let i = 0; i < 6; i++) {
      const a0 = rot + (i * Math.PI) / 3;
      const a1 = a0 + Math.PI / 3 + 0.06;
      tCtx.beginPath();
      tCtx.moveTo(x, y);
      tCtx.arc(x, y, drawR - 0.6, a0, a1);
      tCtx.closePath();
      tCtx.fillStyle = colors[i];
      tCtx.fill();
    }

    // Glass dome specular polish
    const gloss = tCtx.createRadialGradient(x - drawR * 0.28, y - drawR * 0.30, drawR * 0.05, x, y, drawR);
    gloss.addColorStop(0, 'rgba(255,255,255,0.95)');
    gloss.addColorStop(0.44, 'rgba(255,255,255,0.22)');
    gloss.addColorStop(1, 'rgba(40,12,68,0.34)');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR - 0.6, 0, Math.PI * 2);
    tCtx.fillStyle = gloss;
    tCtx.fill();
    tCtx.lineWidth = 1.8;
    tCtx.strokeStyle = '#FFFFFF';
    tCtx.stroke();

    // Spinning crystal star core
    tCtx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? drawR * 0.44 : drawR * 0.18;
      const a = -rot * 1.3 + (i * Math.PI) / 4;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) tCtx.moveTo(px, py); else tCtx.lineTo(px, py);
    }
    tCtx.closePath();
    tCtx.fillStyle = '#FFFFFF';
    tCtx.fill();
    tCtx.restore();
  }

  function drawLightningOrb(tCtx, x, y, drawR, alpha, clock) {
    tCtx.save();
    if (alpha !== undefined && alpha < 1) tCtx.globalAlpha = Math.max(0, alpha);
    const pulse = 1 + 0.09 * Math.sin(clock * 22);

    const halo = tCtx.createRadialGradient(x, y, drawR * 0.2, x, y, drawR * 1.54 * pulse);
    halo.addColorStop(0, 'rgba(224, 242, 254, 0.94)');
    halo.addColorStop(0.52, 'rgba(56, 189, 248, 0.50)');
    halo.addColorStop(1, 'rgba(37, 99, 235, 0)');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR * 1.54 * pulse, 0, Math.PI * 2);
    tCtx.fillStyle = halo;
    tCtx.fill();

    // Crackling outer electric ring arcs
    tCtx.beginPath();
    const arcBase = clock * 9;
    tCtx.arc(x, y, drawR * 1.15, arcBase, arcBase + 1.1);
    tCtx.moveTo(x + Math.cos(arcBase + 3.1) * drawR * 1.15, y + Math.sin(arcBase + 3.1) * drawR * 1.15);
    tCtx.arc(x, y, drawR * 1.15, arcBase + 3.1, arcBase + 4.3);
    tCtx.lineWidth = 1.8;
    tCtx.strokeStyle = '#E0F2FE';
    tCtx.stroke();

    const core = tCtx.createRadialGradient(x - drawR * 0.22, y - drawR * 0.24, drawR * 0.06, x, y, drawR);
    core.addColorStop(0, '#FFFFFF');
    core.addColorStop(0.32, '#BAE6FD');
    core.addColorStop(0.70, '#0284C7');
    core.addColorStop(1, '#1E3A8A');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR - 0.6, 0, Math.PI * 2);
    tCtx.fillStyle = core;
    tCtx.fill();
    tCtx.lineWidth = 1.7;
    tCtx.strokeStyle = '#E0F2FE';
    tCtx.stroke();

    // Glowing bolt emblem
    const s = drawR * 0.58;
    tCtx.beginPath();
    tCtx.moveTo(x + s * 0.14, y - s);
    tCtx.lineTo(x - s * 0.45, y + s * 0.08);
    tCtx.lineTo(x + s * 0.06, y + s * 0.08);
    tCtx.lineTo(x - s * 0.14, y + s);
    tCtx.lineTo(x + s * 0.48, y - s * 0.08);
    tCtx.lineTo(x - s * 0.02, y - s * 0.08);
    tCtx.closePath();
    tCtx.fillStyle = '#FEF08A';
    tCtx.fill();
    tCtx.restore();
  }

  function drawBombOrb(tCtx, x, y, drawR, alpha, clock) {
    tCtx.save();
    if (alpha !== undefined && alpha < 1) tCtx.globalAlpha = Math.max(0, alpha);
    const pulse = 1 + 0.07 * Math.sin(clock * 18);

    const halo = tCtx.createRadialGradient(x, y, drawR * 0.28, x, y, drawR * 1.44 * pulse);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    halo.addColorStop(0.52, 'rgba(239, 68, 68, 0.42)');
    halo.addColorStop(1, 'rgba(185, 28, 28, 0)');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR * 1.44 * pulse, 0, Math.PI * 2);
    tCtx.fillStyle = halo;
    tCtx.fill();

    // Metallic obsidian bomb casing
    const core = tCtx.createRadialGradient(x - drawR * 0.30, y - drawR * 0.30, drawR * 0.06, x, y, drawR);
    core.addColorStop(0, '#CBD5E1');
    core.addColorStop(0.28, '#475569');
    core.addColorStop(0.72, '#0F172A');
    core.addColorStop(1, '#020617');
    tCtx.beginPath();
    tCtx.arc(x, y, drawR - 0.6, 0, Math.PI * 2);
    tCtx.fillStyle = core;
    tCtx.fill();
    tCtx.lineWidth = 1.9;
    tCtx.strokeStyle = '#EF4444';
    tCtx.stroke();

    // Specular metallic sheen
    tCtx.save();
    tCtx.translate(x - drawR * 0.32, y - drawR * 0.32);
    tCtx.rotate(-Math.PI / 4);
    tCtx.beginPath();
    tCtx.ellipse(0, 0, drawR * 0.26, drawR * 0.12, 0, 0, Math.PI * 2);
    tCtx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    tCtx.fill();
    tCtx.restore();

    // Animated sizzling burning fuse
    const tipX = x + drawR * 0.74;
    const tipY = y - drawR * 0.62 + Math.sin(clock * 20) * drawR * 0.05;
    tCtx.beginPath();
    tCtx.moveTo(x + drawR * 0.24, y - drawR * 0.48);
    tCtx.quadraticCurveTo(x + drawR * 0.56, y - drawR * 0.84, tipX, tipY);
    tCtx.lineWidth = 2.2;
    tCtx.lineCap = 'round';
    tCtx.strokeStyle = '#FDE68A';
    tCtx.stroke();

    // Star-shaped sizzling fuse spark
    const spR = drawR * (0.28 + 0.08 * Math.sin(clock * 32));
    tCtx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? spR : spR * 0.38;
      const a = clock * 12 + (i * Math.PI) / 4;
      const sx = tipX + Math.cos(a) * r;
      const sy = tipY + Math.sin(a) * r;
      if (i === 0) tCtx.moveTo(sx, sy); else tCtx.lineTo(sx, sy);
    }
    tCtx.closePath();
    tCtx.fillStyle = '#FEF08A';
    tCtx.fill();

    // Pulsing crimson core emblem
    tCtx.beginPath();
    tCtx.arc(x, y + drawR * 0.08, drawR * 0.34, 0, Math.PI * 2);
    tCtx.fillStyle = '#EF4444';
    tCtx.fill();
    tCtx.beginPath();
    tCtx.arc(x, y + drawR * 0.08, drawR * (0.14 + 0.04 * Math.sin(clock * 16)), 0, Math.PI * 2);
    tCtx.fillStyle = '#FEF08A';
    tCtx.fill();
    tCtx.restore();
  }

  // ---------------------------------------------------------------------------
  // 5. CHAPTER-AWARE PARALLAX TROPICAL JUNGLE ENVIRONMENT
  // ---------------------------------------------------------------------------
  function createJungleEnv() {
    let cachedLayer = null;
    let cacheKey = '';
    let parallaxX = 0;
    let targetParallaxX = 0;

    // Pooled floating jungle leaves (zero GC)
    const MAX_LEAVES = 8;
    const leaves = [];
    for (let i = 0; i < MAX_LEAVES; i++) {
      leaves.push({
        x: Math.random(),
        y: Math.random(),
        size: 6 + Math.random() * 6,
        vy: 0.025 + Math.random() * 0.032,
        swayAmp: 0.03 + Math.random() * 0.04,
        swayFreq: 1.2 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        colorIdx: i % 3,
      });
    }

    function rebuildStaticCanopyLayer(W, H, dpr, theme) {
      const key = W + 'x' + H + '@' + dpr + ':' + theme.id;
      if (cacheKey === key && cachedLayer) return;
      if (!cachedLayer && typeof document !== 'undefined') {
        cachedLayer = document.createElement('canvas');
      }
      if (!cachedLayer) return;
      cachedLayer.width = Math.round(W * dpr);
      cachedLayer.height = Math.round(H * dpr);
      const g = cachedLayer.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);

      // Subtle atmospheric chapter tint vignette (keeps center super readable!)
      const rad = g.createRadialGradient(W * 0.5, H * 0.42, W * 0.18, W * 0.5, H * 0.48, Math.max(W, H) * 0.78);
      rad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      rad.addColorStop(1, theme.tintOverlay);
      g.fillStyle = rad;
      g.fillRect(0, 0, W, H);

      // Distant silhouetted jungle canopy mounds along lower sides (never blocks bubble playfield)
      g.fillStyle = theme.farSil;
      g.beginPath();
      g.moveTo(0, H);
      g.quadraticCurveTo(W * 0.14, H * 0.78, W * 0.32, H * 0.90);
      g.quadraticCurveTo(W * 0.50, H * 0.96, W * 0.68, H * 0.88);
      g.quadraticCurveTo(W * 0.86, H * 0.76, W, H * 0.86);
      g.lineTo(W, H);
      g.closePath();
      g.fill();

      // Side trunk silhouettes softly framing left & right edges
      g.fillStyle = theme.midSil;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(W * 0.055, H * 0.35, W * 0.025, H);
      g.lineTo(0, H);
      g.closePath();
      g.fill();

      g.beginPath();
      g.moveTo(W, 0);
      g.quadraticCurveTo(W * 0.945, H * 0.35, W * 0.975, H);
      g.lineTo(W, H);
      g.closePath();
      g.fill();

      cacheKey = key;
    }

    function drawCornerFrond(ctx, ox, oy, scale, flipX, sway, darkCol, lightCol) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(flipX, 1);
      ctx.rotate(sway);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(scale * 0.55, -scale * 0.18, scale, scale * 0.22);
      ctx.quadraticCurveTo(scale * 0.48, scale * 0.36, 0, scale * 0.12);
      ctx.closePath();
      ctx.fillStyle = darkCol;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(scale * 0.08, scale * 0.05);
      ctx.quadraticCurveTo(scale * 0.52, -scale * 0.04, scale * 0.90, scale * 0.20);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = lightCol;
      ctx.stroke();
      ctx.restore();
    }

    function update(dt, aimAngle) {
      // Smooth subtle parallax shift following player aim
      const normAim = Math.cos(aimAngle || Math.PI / 2); // -1..1
      targetParallaxX = -normAim * 10;
      parallaxX += (targetParallaxX - parallaxX) * Math.min(1, dt * 4.5);

      for (let i = 0; i < leaves.length; i++) {
        const lf = leaves[i];
        lf.phase += dt * lf.swayFreq;
        lf.y += lf.vy * dt;
        lf.rot += dt * 0.9 * Math.sin(lf.phase);
        if (lf.y > 1.06) {
          lf.y = -0.06;
          lf.x = Math.random();
        }
      }
    }

    function drawBackground(ctx, W, H, dpr, zoneId, bgImg, bgReady, clock, perf) {
      const theme = getThemeForZone(zoneId);
      rebuildStaticCanopyLayer(W, H, dpr, theme);

      // 1) Illustrated Jungle Backdrop with subtle parallax drift
      if (bgReady && bgImg) {
        const iw = bgImg.naturalWidth || 9;
        const ih = bgImg.naturalHeight || 16;
        const scale = Math.max((W + 28) / iw, (H + 10) / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(bgImg, (W - dw) * 0.5 + parallaxX * 0.55, (H - dh) * 0.5, dw, dh);
        ctx.fillStyle = theme.tintOverlay;
        ctx.fillRect(0, 0, W, H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, theme.skyTop);
        grad.addColorStop(0.55, theme.skyMid);
        grad.addColorStop(1, theme.skyBot);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // 2) Cached distant canopy silhouette layer (with mid parallax)
      if (cachedLayer) {
        ctx.drawImage(cachedLayer, parallaxX * 0.25, 0, W, H);
      }

      // 3) Soft drifting volumetric sunlight beams (High & Medium quality)
      if (!perf || perf.showSunbeams()) {
        ctx.save();
        const beamShift = Math.sin(clock * 0.35) * 18 + parallaxX * 0.7;
        ctx.fillStyle = theme.beamColor;
        for (let i = 0; i < 3; i++) {
          const bx = W * (0.16 + i * 0.34) + beamShift;
          const bw = W * 0.14;
          ctx.beginPath();
          ctx.moveTo(bx, 0);
          ctx.lineTo(bx + bw, 0);
          ctx.lineTo(bx + bw * 1.9 + 34, H * 0.72);
          ctx.lineTo(bx + 34, H * 0.72);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 4) Drifting animated jungle leaves (scaled to device tier)
      const leafCount = perf ? perf.maxLeaves() : 5;
      for (let i = 0; i < leafCount; i++) {
        const lf = leaves[i];
        const lx = (lf.x + Math.sin(lf.phase) * lf.swayAmp) * W + parallaxX * 0.85;
        const ly = lf.y * H;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(lf.rot);
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = theme.leafColors[lf.colorIdx % theme.leafColors.length];
        ctx.beginPath();
        ctx.ellipse(0, 0, lf.size, lf.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5) Gently swaying corner tropical fronds framing top corners (zero obstruction!)
      const swayL = Math.sin(clock * 1.45) * 0.06;
      const swayR = Math.sin(clock * 1.35 + 1.4) * 0.06;
      const frondSize = Math.min(54, W * 0.14);
      drawCornerFrond(ctx, -6 + parallaxX * 0.3, 6, frondSize, 1, swayL, theme.frondDark, theme.frondLight);
      drawCornerFrond(ctx, W + 6 + parallaxX * 0.3, 6, frondSize, -1, -swayR, theme.frondDark, theme.frondLight);

      return theme;
    }

    return {
      update: update,
      drawBackground: drawBackground,
      getThemeForZone: getThemeForZone,
    };
  }

  // ---------------------------------------------------------------------------
  // 6. POOLED POP RINGS, LIGHT FLASHES, SMOKE PUFFS & CONFETTI ENGINE
  // ---------------------------------------------------------------------------
  function createFxEngine() {
    const MAX_FLASHES = 24;
    const MAX_RINGS = 28;
    const MAX_SMOKE = 26;

    const flashes = [];
    const popRings = [];
    const smokePuffs = [];
    for (let i = 0; i < MAX_FLASHES; i++) flashes.push({ x: 0, y: 0, r: 10, maxR: 30, color: '#FFF', life: 0, maxLife: 0.2 });
    for (let i = 0; i < MAX_RINGS; i++) popRings.push({ x: 0, y: 0, r: 10, maxR: 26, color: '#FFF', life: 0, maxLife: 0.24, width: 3 });
    for (let i = 0; i < MAX_SMOKE; i++) smokePuffs.push({ x: 0, y: 0, vx: 0, vy: 0, r: 8, grow: 18, life: 0, maxLife: 0.65, color: 'rgba(203,213,225,0.45)' });

    let activeFlashes = 0;
    let activeRings = 0;
    let activeSmoke = 0;

    function spawnLightFlash(x, y, maxR, color, dur) {
      const f = activeFlashes < MAX_FLASHES ? flashes[activeFlashes++] : flashes[0];
      f.x = x; f.y = y; f.r = maxR * 0.28; f.maxR = maxR;
      f.color = color || '#FEF08A';
      f.life = dur || 0.20; f.maxLife = f.life;
    }

    function spawnPopRing(x, y, startR, maxR, color, width) {
      const pr = activeRings < MAX_RINGS ? popRings[activeRings++] : popRings[0];
      pr.x = x; pr.y = y; pr.r = startR; pr.maxR = maxR;
      pr.color = color || '#FFFFFF';
      pr.width = width || 3.2;
      pr.life = 0.24; pr.maxLife = 0.24;
    }

    function spawnSmokePuff(x, y, vx, vy, r, color) {
      const sm = activeSmoke < MAX_SMOKE ? smokePuffs[activeSmoke++] : smokePuffs[0];
      sm.x = x; sm.y = y; sm.vx = vx; sm.vy = vy;
      sm.r = r || 8; sm.grow = (r || 8) * 2.2;
      sm.color = color || 'rgba(148, 163, 184, 0.52)';
      sm.life = 0.55 + Math.random() * 0.25; sm.maxLife = sm.life;
    }

    function reset() {
      activeFlashes = 0;
      activeRings = 0;
      activeSmoke = 0;
    }

    function update(dt) {
      for (let i = activeFlashes - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life -= dt;
        if (f.life <= 0) {
          activeFlashes--;
          if (i < activeFlashes) { const t = flashes[activeFlashes]; flashes[i] = t; flashes[activeFlashes] = f; }
        }
      }
      for (let i = activeRings - 1; i >= 0; i--) {
        const pr = popRings[i];
        pr.life -= dt;
        if (pr.life <= 0) {
          activeRings--;
          if (i < activeRings) { const t = popRings[activeRings]; popRings[i] = t; popRings[activeRings] = pr; }
        }
      }
      for (let i = activeSmoke - 1; i >= 0; i--) {
        const sm = smokePuffs[i];
        sm.life -= dt;
        if (sm.life <= 0) {
          activeSmoke--;
          if (i < activeSmoke) { const t = smokePuffs[activeSmoke]; smokePuffs[i] = t; smokePuffs[activeSmoke] = sm; }
          continue;
        }
        sm.x += sm.vx * dt;
        sm.y += sm.vy * dt;
        sm.vx *= Math.exp(-3.2 * dt);
        sm.vy -= 14 * dt; // Gentle rising smoke
        sm.r += sm.grow * dt;
      }
    }

    function render(ctx) {
      // Soft rising smoke puffs (Bomb explosions)
      for (let i = 0; i < activeSmoke; i++) {
        const sm = smokePuffs[i];
        const ratio = Math.max(0, sm.life / sm.maxLife);
        ctx.save();
        ctx.globalAlpha = ratio * 0.62;
        ctx.fillStyle = sm.color;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Crisp elastic pop rings
      for (let i = 0; i < activeRings; i++) {
        const pr = popRings[i];
        const t = 1 - Math.max(0, pr.life / pr.maxLife);
        const curR = pr.r + (pr.maxR - pr.r) * (1 - Math.pow(1 - t, 2));
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - t) * 0.92);
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = Math.max(1.2, pr.width * (1 - t * 0.7));
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Soft luminous light flashes (cheap radial burst, no shadowBlur!)
      for (let i = 0; i < activeFlashes; i++) {
        const f = flashes[i];
        const ratio = Math.max(0, f.life / f.maxLife);
        const curR = f.r + (f.maxR - f.r) * (1 - ratio);
        ctx.save();
        ctx.globalAlpha = ratio * 0.65;
        const g = ctx.createRadialGradient(f.x, f.y, curR * 0.05, f.x, f.y, curR);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.42, f.color);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, curR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    return {
      spawnLightFlash: spawnLightFlash,
      spawnPopRing: spawnPopRing,
      spawnSmokePuff: spawnSmokePuff,
      reset: reset,
      update: update,
      render: render,
      getCounts: function () { return { flashes: activeFlashes, rings: activeRings, smoke: activeSmoke }; },
    };
  }

  // ---------------------------------------------------------------------------
  // 7. REUSABLE PIP THE JUNGLE FOX PORTRAIT RENDERER (Loading / Victory / Defeat)
  // ---------------------------------------------------------------------------
  function drawPipPortrait(ctx, cx, cy, s, mood, clock) {
    const isVictory = mood === 'victory';
    const isSad = mood === 'sad';
    const isLoading = mood === 'loading';

    const bounce = isVictory
      ? Math.abs(Math.sin(clock * 6.5)) * s * 0.24
      : isLoading
        ? Math.sin(clock * 4.2) * s * 0.08
        : Math.sin(clock * 2.2) * s * 0.03;

    ctx.save();
    ctx.translate(cx, cy - bounce);

    // Warm celebratory golden glow behind Pip on victory/loading
    if (isVictory || isLoading) {
      const aura = ctx.createRadialGradient(0, 0, s * 0.15, 0, 0, s * 1.45);
      aura.addColorStop(0, isVictory ? 'rgba(254, 240, 138, 0.72)' : 'rgba(134, 239, 172, 0.42)');
      aura.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, s * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fluffy wagging tail
    const tailSpeed = isVictory ? 15 : isSad ? 1.8 : 6;
    const wag = Math.sin(clock * tailSpeed) * (isSad ? 0.08 : 0.26);
    ctx.save();
    ctx.translate(-s * 0.70, s * 0.32);
    ctx.rotate((isSad ? -0.15 : -0.48) + wag);
    ctx.beginPath();
    ctx.ellipse(-s * 0.26, 0, s * 0.56, s * 0.27, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#F97316';
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, s * 0.075);
    ctx.strokeStyle = '#7C2D12';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-s * 0.62, 0, s * 0.22, s * 0.18, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();
    ctx.restore();

    // Body
    ctx.beginPath();
    ctx.ellipse(0, s * 0.48, s * 0.62, s * 0.56, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FB923C';
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, s * 0.075);
    ctx.strokeStyle = '#7C2D12';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, s * 0.55, s * 0.36, s * 0.38, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();

    // Perky / droopy fox ears
    const earDroop = isSad ? s * 0.24 : 0;
    const earOut = isSad ? s * 0.22 : 0;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.22, -s * 0.50);
      ctx.lineTo(side * (s * 0.78 + earOut), -s * 1.15 + earDroop);
      ctx.lineTo(side * s * 0.76, -s * 0.20 + earDroop * 0.3);
      ctx.closePath();
      ctx.fillStyle = '#F97316';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(side * s * 0.34, -s * 0.54);
      ctx.lineTo(side * (s * 0.66 + earOut * 0.7), -s * 0.92 + earDroop * 0.85);
      ctx.lineTo(side * s * 0.65, -s * 0.34 + earDroop * 0.25);
      ctx.closePath();
      ctx.fillStyle = '#FDE68A';
      ctx.fill();
    }

    // Head
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.16, s * 0.78, s * 0.66, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FB923C';
    ctx.fill();
    ctx.stroke();

    // Cream cheeks
    ctx.beginPath();
    ctx.ellipse(-s * 0.36, s * 0.06, s * 0.38, s * 0.26, 0.2, 0, Math.PI * 2);
    ctx.ellipse(s * 0.36, s * 0.06, s * 0.38, s * 0.26, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();

    // Rosy blush
    if (!isSad) {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-s * 0.44, s * 0.03, s * 0.13, s * 0.075, 0, 0, Math.PI * 2);
      ctx.ellipse(s * 0.44, s * 0.03, s * 0.13, s * 0.075, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes — gentle, controlled natural blink (disabled under prefers-reduced-motion)
    const reducedMotion = (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const safeClock = Number.isFinite(clock) && clock >= 0 ? clock : 0;
    const blinkCycle = safeClock % 5.2;
    const blink = !reducedMotion && !isLoading && blinkCycle > 5.06 && blinkCycle < 5.18;
    for (let side = -1; side <= 1; side += 2) {
      const ex = side * s * 0.30;
      const ey = -s * 0.20;
      if (isVictory || blink) {
        ctx.beginPath();
        ctx.arc(ex, ey, s * 0.15, Math.PI * 1.1, Math.PI * 1.9);
        ctx.lineWidth = Math.max(2.0, s * 0.09);
        ctx.strokeStyle = '#3B1F0A';
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(ex, ey, s * 0.16, 0, Math.PI * 2);
        ctx.fillStyle = '#291408';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex - s * 0.05, ey - s * 0.06, s * 0.055, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        if (isSad) {
          // Gentle worried/encouraging eyebrows
          ctx.beginPath();
          ctx.moveTo(ex - side * s * 0.14, ey - s * 0.26);
          ctx.lineTo(ex + side * s * 0.14, ey - s * 0.18);
          ctx.lineWidth = Math.max(1.8, s * 0.08);
          ctx.strokeStyle = '#7C2D12';
          ctx.stroke();
        }
      }
    }

    // Cute button nose
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.02, s * 0.11, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3B1F0A';
    ctx.fill();

    // Smile or gentle determined pout
    ctx.beginPath();
    ctx.lineWidth = Math.max(1.7, s * 0.075);
    ctx.strokeStyle = '#3B1F0A';
    if (isVictory) {
      ctx.arc(0, s * 0.08, s * 0.18, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.fillStyle = '#FB7185';
      ctx.fill();
      ctx.stroke();
    } else if (isSad) {
      ctx.arc(0, s * 0.22, s * 0.12, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    } else {
      ctx.arc(0, s * 0.08, s * 0.15, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    // Cheering raised paws on victory / waving paw on loading
    if (isVictory) {
      const pawWave = Math.sin(clock * 14) * s * 0.08;
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.ellipse(side * s * 0.68, s * 0.14 + side * pawWave, s * 0.17, s * 0.13, side * -0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#FB923C';
        ctx.fill();
        ctx.stroke();
      }
    } else if (isLoading) {
      const wave = Math.sin(clock * 9) * s * 0.12;
      ctx.beginPath();
      ctx.ellipse(s * 0.68, s * 0.18 + wave, s * 0.16, s * 0.12, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FB923C';
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 8. VICTORY CONFETTI CELEBRATION CONTROLLER (Pooled Canvas Ribbons)
  // ---------------------------------------------------------------------------
  function createConfettiRunner(canvasEl) {
    if (!canvasEl) {
      return { start: function () {}, stop: function () {} };
    }
    const cCtx = canvasEl.getContext('2d');
    const COLORS = ['#FDE047', '#4ADE80', '#FF2E63', '#00C2FF', '#A855F7', '#FB923C', '#FFFFFF'];
    const MAX_PIECES = 68;
    const pieces = [];
    for (let i = 0; i < MAX_PIECES; i++) {
      pieces.push({ x: 0, y: 0, vx: 0, vy: 0, w: 6, h: 4, rot: 0, vr: 0, color: COLORS[i % COLORS.length], star: false });
    }
    let rafId = null;
    let lastTs = 0;
    let activeCount = 0;

    function resetPieces(isPerfect, perf) {
      const rect = canvasEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(260, Math.floor(rect.width || 360));
      const h = Math.max(360, Math.floor(rect.height || 600));
      canvasEl.width = Math.round(w * dpr);
      canvasEl.height = Math.round(h * dpr);
      cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const scale = perf ? perf.getScale() : 1;
      activeCount = Math.min(MAX_PIECES, Math.round((isPerfect ? 64 : 44) * scale));
      for (let i = 0; i < activeCount; i++) {
        const p = pieces[i];
        p.x = w * (0.1 + Math.random() * 0.8);
        p.y = -15 - Math.random() * h * 0.45;
        p.vx = (Math.random() - 0.5) * 95;
        p.vy = 75 + Math.random() * 115;
        p.w = 6 + Math.random() * 5;
        p.h = 3.5 + Math.random() * 3.5;
        p.rot = Math.random() * Math.PI * 2;
        p.vr = (Math.random() - 0.5) * 8;
        p.star = isPerfect && i % 4 === 0;
        p.color = p.star ? '#FDE047' : COLORS[i % COLORS.length];
      }
      return { w: w, h: h };
    }

    function stop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      cCtx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    }

    function start(isPerfect, perf) {
      stop();
      const dims = resetPieces(isPerfect, perf);
      const reducedMotion = (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (reducedMotion) {
        // Render one tasteful static celebration burst without continuous motion
        cCtx.clearRect(0, 0, dims.w, dims.h);
        for (let i = 0; i < Math.min(22, activeCount); i++) {
          const p = pieces[i];
          const py = dims.h * (0.12 + ((i * 37) % 68) / 100);
          cCtx.save();
          cCtx.translate(p.x, py);
          cCtx.rotate(p.rot);
          cCtx.fillStyle = p.color;
          cCtx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
          cCtx.restore();
        }
        return;
      }
      lastTs = performance.now();

      function tick(now) {
        if (typeof document !== 'undefined' && document.hidden) {
          lastTs = now;
          rafId = requestAnimationFrame(tick);
          return;
        }
        const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        cCtx.clearRect(0, 0, dims.w, dims.h);

        for (let i = 0; i < activeCount; i++) {
          const p = pieces[i];
          p.x += p.vx * dt + Math.sin(now * 0.003 + i) * 18 * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          if (p.y > dims.h + 18) {
            p.y = -14;
            p.x = Math.random() * dims.w;
          }
          cCtx.save();
          cCtx.translate(p.x, p.y);
          cCtx.rotate(p.rot);
          cCtx.fillStyle = p.color;
          if (p.star) {
            cCtx.beginPath();
            for (let k = 0; k < 8; k++) {
              const rad = k % 2 === 0 ? 6.5 : 2.6;
              const a = (k * Math.PI) / 4;
              if (k === 0) cCtx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
              else cCtx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            cCtx.closePath();
            cCtx.fill();
          } else {
            cCtx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
          }
          cCtx.restore();
        }
        rafId = requestAnimationFrame(tick);
      }
      rafId = requestAnimationFrame(tick);
    }

    return { start: start, stop: stop };
  }

  const exported = {
    CHAPTER_THEMES: CHAPTER_THEMES,
    getThemeForZone: getThemeForZone,
    createPerfManager: createPerfManager,
    renderPremiumBubble: renderPremiumBubble,
    drawBubbleSkinOverlay: drawBubbleSkinOverlay,
    renderSkinPreviewCanvas: renderSkinPreviewCanvas,
    renderPremiumStone: renderPremiumStone,
    renderPremiumIce: renderPremiumIce,
    renderPremiumGem: renderPremiumGem,
    drawFireballOrb: drawFireballOrb,
    drawRainbowOrb: drawRainbowOrb,
    drawLightningOrb: drawLightningOrb,
    drawBombOrb: drawBombOrb,
    createJungleEnv: createJungleEnv,
    createFxEngine: createFxEngine,
    drawPipPortrait: drawPipPortrait,
    createConfettiRunner: createConfettiRunner,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.PrismGfx = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
