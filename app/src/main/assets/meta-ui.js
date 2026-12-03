/* ============================================================================
 * Prism Pop: Jungle Saga — Phase 1 Meta UI Controller
 * Renders & manages Daily Login Calendar, Daily Missions, 22 Achievements,
 * Daily Spin Wheel (Canvas), Treasure Chest Opening, Toast Queue & Badges.
 * ============================================================================ */
(function (root) {
  'use strict';

  const BOOSTER_LABELS = {
    fireball: { icon: '🔥', name: 'Fireball' },
    rainbow:  { icon: '🌈', name: 'Rainbow' },
    lightning:{ icon: '⚡', name: 'Lightning' },
    bomb:     { icon: '💣', name: 'Bomb' },
  };

  const SHOP_CATALOG = [
    { id: 'fireball',  icon: '🔥', name: 'Fireball Orb',    desc: 'Burns straight through any path!', cost: 120, boosters: { fireball: 1 },  ownedKey: 'fireball' },
    { id: 'rainbow',   icon: '🌈', name: 'Rainbow Prism',   desc: 'Matches any bubble color!',        cost: 110, boosters: { rainbow: 1 },   ownedKey: 'rainbow' },
    { id: 'lightning', icon: '⚡', name: 'Lightning Bolt',  desc: 'Zaps an entire vertical column!',  cost: 130, boosters: { lightning: 1 }, ownedKey: 'lightning' },
    { id: 'bomb',      icon: '💣', name: 'Jungle Bomb',     desc: 'Blasts a wide bubble cluster!',    cost: 140, boosters: { bomb: 1 },      ownedKey: 'bomb' },
    { id: 'bundle',    icon: '🎒', name: 'Jungle Mega Pack',desc: '+1 of ALL 4 Power-Ups • Save 110!',cost: 390, boosters: { fireball: 1, rainbow: 1, lightning: 1, bomb: 1 }, isBundle: true },
  ];

  function formatBoosterChips(coins, boosters) {
    const parts = [];
    if (coins > 0) {
      parts.push('<span class="reward-chip">🪙 +' + coins.toLocaleString() + ' Coins</span>');
    }
    if (boosters) {
      Object.keys(boosters).forEach(function (k) {
        const qty = boosters[k] || 0;
        if (qty > 0 && BOOSTER_LABELS[k]) {
          parts.push('<span class="reward-chip">' + BOOSTER_LABELS[k].icon + ' +' + qty + ' ' + BOOSTER_LABELS[k].name + '</span>');
        }
      });
    }
    return parts.join('');
  }

  function createMetaUI(deps) {
    const meta = deps.meta;
    const audio = deps.audio;
    const vibrate = deps.vibrate;
    const onInventoryChanged = deps.onInventoryChanged || function () {};
    const onModalStateChanged = deps.onModalStateChanged || function () {};
    const onBeforeOpenModal = deps.onBeforeOpenModal || function () {};

    // DOM Elements
    const mapCoinsEl = document.getElementById('map-total-coins');
    const dotLogin = document.getElementById('dot-login');
    const dotMissions = document.getElementById('dot-missions');
    const dotWheel = document.getElementById('dot-wheel');
    const dotAchievements = document.getElementById('dot-achievements');

    const btnHubLogin = document.getElementById('btn-hub-login');
    const btnHubMissions = document.getElementById('btn-hub-missions');
    const btnHubWheel = document.getElementById('btn-hub-wheel');
    const btnHubAchievements = document.getElementById('btn-hub-achievements');

    // Daily Login Modal
    const modalLogin = document.getElementById('modal-daily-login');
    const loginGrid = document.getElementById('daily-login-grid');
    const loginSub = document.getElementById('daily-login-sub');
    const btnClaimLogin = document.getElementById('btn-claim-login');
    const btnCloseLogin = document.getElementById('btn-close-login');

    // Daily Missions Modal
    const modalMissions = document.getElementById('modal-missions');
    const missionsList = document.getElementById('missions-list');
    const missionsResetEl = document.getElementById('missions-reset-timer');
    const btnCloseMissions = document.getElementById('btn-close-missions');

    // Achievements Modal
    const modalAch = document.getElementById('modal-achievements');
    const achList = document.getElementById('achievements-list');
    const achSummary = document.getElementById('achievements-summary');
    const achTabBtns = Array.from(document.querySelectorAll('.ach-tab-btn'));
    const btnCloseAch = document.getElementById('btn-close-achievements');

    // Daily Spin Wheel Modal
    const modalWheel = document.getElementById('modal-wheel');
    const wheelCanvas = document.getElementById('wheel-canvas');
    const wheelCtx = wheelCanvas ? wheelCanvas.getContext('2d') : null;
    const wheelResult = document.getElementById('wheel-result');
    const btnSpinWheel = document.getElementById('btn-spin-wheel');
    const btnCloseWheel = document.getElementById('btn-close-wheel');

    // Treasure Chest Modal
    const modalChest = document.getElementById('modal-chest');
    const chestRibbon = document.getElementById('chest-ribbon');
    const chestTitle = document.getElementById('chest-title');
    const chestSub = document.getElementById('chest-sub');
    const chestStageEl = document.getElementById('chest-stage');
    const chestEmoji = document.getElementById('chest-emoji');
    const chestRewardsRow = document.getElementById('chest-rewards-row');
    const btnChestAction = document.getElementById('btn-chest-action');

    // Toast
    const achToast = document.getElementById('ach-toast');
    const achToastIcon = document.getElementById('ach-toast-icon');
    const achToastTitle = document.getElementById('ach-toast-title');
    const achToastSub = document.getElementById('ach-toast-sub');

    let achFilter = 'all';
    let isSpinning = false;
    let wheelAngle = 0;
    let wheelRafId = null;
    let pendingChestStageId = null;
    let chestOpened = false;
    let chestTimer = null;
    let lastTapTs = 0;
    let lastCoinsText = '';
    const lastDotState = {};

    const toastQueue = [];
    let toastActive = false;
    let toastHideTimer = null;
    let toastNextTimer = null;

    function guardTap() {
      const now = performance.now();
      if (now - lastTapTs < 180) return false;
      lastTapTs = now;
      return true;
    }

    function setDot(el, key, count) {
      if (!el) return;
      const nextText = count > 0 ? (count > 9 ? '9+' : String(count)) : '';
      const nextHidden = count <= 0;
      const prev = lastDotState[key];
      if (prev && prev.text === nextText && prev.hidden === nextHidden) return;
      lastDotState[key] = { text: nextText, hidden: nextHidden };
      if (!nextHidden) {
        el.textContent = nextText;
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    }

    function refreshBadgesAndCoins() {
      const st = meta.getState();
      const formattedCoins = st.coins.toLocaleString();
      if (mapCoinsEl && lastCoinsText !== formattedCoins) {
        lastCoinsText = formattedCoins;
        mapCoinsEl.textContent = formattedCoins;
      }
      const counts = meta.getNotificationCounts();
      setDot(dotLogin, 'login', counts.login);
      setDot(dotMissions, 'missions', counts.missions);
      setDot(dotWheel, 'wheel', counts.spin);
      setDot(dotAchievements, 'achievements', counts.achievements);
    }

    function getOpenMetaModal() {
      if (modalChest && modalChest.classList.contains('visible')) return 'chest';
      if (modalWheel && modalWheel.classList.contains('visible')) return 'wheel';
      if (modalAch && modalAch.classList.contains('visible')) return 'achievements';
      if (modalMissions && modalMissions.classList.contains('visible')) return 'missions';
      if (modalLogin && modalLogin.classList.contains('visible')) return 'login';
      return null;
    }

    function closeAllMetaModals(silent) {
      if (isSpinning) return false;
      if (wheelRafId !== null) {
        cancelAnimationFrame(wheelRafId);
        wheelRafId = null;
      }
      if (chestTimer !== null) {
        clearTimeout(chestTimer);
        chestTimer = null;
      }
      let closed = false;
      [modalLogin, modalMissions, modalAch, modalWheel, modalChest].forEach(function (el) {
        if (el && el.classList.contains('visible')) {
          el.classList.remove('visible');
          closed = true;
        }
      });
      if (closed && !silent) onModalStateChanged(false);
      return closed;
    }

    // ---- ACHIEVEMENT TOAST QUEUE ----
    function queueAchievementToast(ach) {
      toastQueue.push(ach);
      if (!toastActive) processNextToast();
    }

    function processNextToast() {
      if (toastQueue.length === 0) {
        toastActive = false;
        return;
      }
      toastActive = true;
      const ach = toastQueue.shift();
      if (achToastIcon) achToastIcon.textContent = ach.icon;
      if (achToastTitle) achToastTitle.textContent = ach.title;
      if (achToastSub) achToastSub.textContent = ach.desc + ' (+' + ach.coins + ' 🪙)';
      if (achToast) achToast.classList.add('visible');
      audio.playPowerupReady();
      vibrate(25);
      refreshBadgesAndCoins();

      if (toastHideTimer) clearTimeout(toastHideTimer);
      if (toastNextTimer) clearTimeout(toastNextTimer);
      toastHideTimer = setTimeout(function () {
        if (achToast) achToast.classList.remove('visible');
        toastNextTimer = setTimeout(processNextToast, 340);
      }, 2600);
    }

    // ---- 7-DAY DAILY LOGIN MODAL ----
    function renderDailyLoginModal() {
      const status = meta.getDailyLoginStatus();
      const rewards = root.PrismMeta.DAILY_LOGIN_REWARDS;
      loginGrid.innerHTML = '';

      if (status.claimedToday) {
        loginSub.textContent = 'Day ' + status.streakDay + ' claimed! Come back tomorrow to continue your streak.';
        btnClaimLogin.textContent = 'Claimed Today ✓';
        btnClaimLogin.disabled = true;
        btnClaimLogin.style.opacity = '0.62';
      } else {
        loginSub.textContent = status.missedReset
          ? 'Welcome back! Your streak restarted at Day 1 — claim your reward!'
          : 'Claim Day ' + status.nextDay + ' of your 7-day Jungle Calendar!';
        btnClaimLogin.textContent = 'Claim Day ' + status.nextDay + ' Reward';
        btnClaimLogin.disabled = false;
        btnClaimLogin.style.opacity = '1';
      }

      for (let i = 0; i < rewards.length; i++) {
        const r = rewards[i];
        const card = document.createElement('div');
        let cls = 'cal-day-card' + (r.day === 7 ? ' day-7' : '');
        const isClaimed = status.claimedToday ? (r.day <= status.streakDay) : (r.day <= status.streakDay);
        const isToday = !status.claimedToday && r.day === status.nextDay;
        if (isClaimed) cls += ' claimed';
        else if (isToday) cls += ' today';
        card.className = cls;

        if (r.day === 7) {
          card.innerHTML =
            '<div style="text-align:left;"><div class="cal-day-num">Day 7 • Premium</div><div class="cal-day-reward">' + r.label + ' (600 🪙 + All 4 Boosters)</div></div>' +
            '<div class="cal-day-icon">' + r.icon + '</div>' +
            (isClaimed ? '<span class="cal-day-check">✓</span>' : '');
        } else {
          card.innerHTML =
            (isClaimed ? '<span class="cal-day-check">✓</span>' : '') +
            '<div class="cal-day-num">' + r.title + '</div>' +
            '<div class="cal-day-icon">' + r.icon + '</div>' +
            '<div class="cal-day-reward">' + r.label + '</div>';
        }
        loginGrid.appendChild(card);
      }
    }

    function openDailyLogin() {
      if (isSpinning) return;
      onBeforeOpenModal('meta');
      closeAllMetaModals(true);
      audio.unlock();
      renderDailyLoginModal();
      modalLogin.classList.add('visible');
      onModalStateChanged(true);
    }

    // ---- DAILY MISSIONS MODAL ----
    function formatTimeUntilMidnight() {
      const now = new Date();
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
      const diffSec = Math.max(0, Math.floor((tomorrow.getTime() - now.getTime()) / 1000));
      const h = Math.floor(diffSec / 3600);
      const m = Math.floor((diffSec % 3600) / 60);
      return 'Resets in ' + h + 'h ' + m + 'm';
    }

    function renderMissionsModal() {
      const list = meta.getDailyMissions();
      if (missionsResetEl) missionsResetEl.textContent = formatTimeUntilMidnight();
      missionsList.innerHTML = '';

      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        const done = m.progress >= m.target;
        const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
        const boosterTxt = m.booster && BOOSTER_LABELS[m.booster]
          ? ' + ' + BOOSTER_LABELS[m.booster].icon
          : '';

        const row = document.createElement('div');
        row.className = 'meta-item-card' + (m.claimed ? ' claimed' : (done ? ' ready' : ''));
        row.innerHTML =
          '<div class="meta-item-icon">' + m.icon + '</div>' +
          '<div class="meta-item-body">' +
            '<div class="meta-item-title">' + m.title + '</div>' +
            '<div class="meta-item-desc">Reward: 🪙 ' + m.coins + boosterTxt + '</div>' +
            '<div class="meta-progress-row">' +
              '<div class="meta-progress-bar"><div class="meta-progress-fill" style="width:' + pct + '%"></div></div>' +
              '<span class="meta-progress-txt">' + m.progress + '/' + m.target + '</span>' +
            '</div>' +
          '</div>';

        const btn = document.createElement('button');
        btn.type = 'button';
        if (m.claimed) {
          btn.className = 'meta-claim-btn done';
          btn.textContent = 'Done ✓';
          btn.disabled = true;
        } else if (done) {
          btn.className = 'meta-claim-btn';
          btn.textContent = 'Claim';
          btn.addEventListener('click', function () {
            if (!guardTap()) return;
            const res = meta.claimDailyMission(m.id);
            if (res.ok) {
              audio.playGemRescue();
              vibrate(30);
              onInventoryChanged();
              refreshBadgesAndCoins();
              renderMissionsModal();
            }
          });
        } else {
          btn.className = 'meta-claim-btn locked';
          btn.textContent = pct + '%';
          btn.disabled = true;
        }
        row.appendChild(btn);
        missionsList.appendChild(row);
      }
    }

    function openMissions() {
      if (isSpinning) return;
      onBeforeOpenModal('meta');
      closeAllMetaModals(true);
      audio.unlock();
      renderMissionsModal();
      modalMissions.classList.add('visible');
      onModalStateChanged(true);
    }

    // ---- 22 ACHIEVEMENTS MODAL ----
    function renderAchievementsModal() {
      const items = meta.getAchievementListWithStatus();
      const unlockedCount = items.filter(function (a) { return a.unlocked; }).length;
      if (achSummary) achSummary.textContent = unlockedCount + ' / ' + items.length + ' Unlocked';

      let filtered = items;
      if (achFilter === 'ready') {
        filtered = items.filter(function (a) { return a.unlocked && !a.claimed; });
      } else if (achFilter === 'unlocked') {
        filtered = items.filter(function (a) { return a.unlocked; });
      }

      // Sort: claimable first, then unlocked, then in-progress
      filtered.sort(function (a, b) {
        const scoreA = (a.unlocked && !a.claimed) ? 3 : (a.unlocked ? 1 : 2);
        const scoreB = (b.unlocked && !b.claimed) ? 3 : (b.unlocked ? 1 : 2);
        return scoreB - scoreA;
      });

      achList.innerHTML = '';
      if (filtered.length === 0) {
        achList.innerHTML = '<div style="padding:18px;text-align:center;font-size:13px;font-weight:800;color:#78350F;">Keep playing stages to unlock more Jungle Trophies!</div>';
        return;
      }

      for (let i = 0; i < filtered.length; i++) {
        const a = filtered[i];
        const pct = Math.min(100, Math.round((a.progress / a.target) * 100));
        const extraBoosters = Object.keys(a.boosters || {}).map(function (k) {
          return BOOSTER_LABELS[k] ? ' +' + a.boosters[k] + BOOSTER_LABELS[k].icon : '';
        }).join('');

        const row = document.createElement('div');
        row.className = 'meta-item-card' + (a.claimed ? ' claimed' : (a.unlocked ? ' ready' : ''));
        row.innerHTML =
          '<div class="meta-item-icon">' + a.icon + '</div>' +
          '<div class="meta-item-body">' +
            '<div class="meta-item-title">' + a.title + '</div>' +
            '<div class="meta-item-desc">' + a.desc + ' • 🪙 ' + a.coins + extraBoosters + '</div>' +
            '<div class="meta-progress-row">' +
              '<div class="meta-progress-bar"><div class="meta-progress-fill" style="width:' + pct + '%"></div></div>' +
              '<span class="meta-progress-txt">' + a.progress + '/' + a.target + '</span>' +
            '</div>' +
          '</div>';

        const btn = document.createElement('button');
        btn.type = 'button';
        if (a.claimed) {
          btn.className = 'meta-claim-btn done';
          btn.textContent = '✓';
          btn.disabled = true;
        } else if (a.unlocked) {
          btn.className = 'meta-claim-btn';
          btn.textContent = 'Claim';
          btn.addEventListener('click', function () {
            if (!guardTap()) return;
            const res = meta.claimAchievement(a.id);
            if (res.ok) {
              audio.playGemRescue();
              vibrate(30);
              onInventoryChanged();
              refreshBadgesAndCoins();
              renderAchievementsModal();
            }
          });
        } else {
          btn.className = 'meta-claim-btn locked';
          btn.textContent = pct + '%';
          btn.disabled = true;
        }
        row.appendChild(btn);
        achList.appendChild(row);
      }
    }

    function openAchievements() {
      if (isSpinning) return;
      onBeforeOpenModal('meta');
      closeAllMetaModals(true);
      audio.unlock();
      meta.evaluateAchievements();
      renderAchievementsModal();
      modalAch.classList.add('visible');
      onModalStateChanged(true);
    }

    // ---- DAILY SPIN WHEEL (Canvas) ----
    function drawWheelCanvas(angleRad) {
      if (!wheelCanvas || !wheelCtx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = 244;
      if (wheelCanvas.width !== Math.round(size * dpr)) {
        wheelCanvas.width = Math.round(size * dpr);
        wheelCanvas.height = Math.round(size * dpr);
      }
      wheelCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wheelCtx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const radius = size / 2 - 10;
      const segs = root.PrismMeta.SPIN_WHEEL_SEGMENTS;
      const step = (Math.PI * 2) / segs.length;

      // Outer wooden jungle rim
      wheelCtx.beginPath();
      wheelCtx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
      wheelCtx.fillStyle = '#78350F';
      wheelCtx.fill();
      wheelCtx.lineWidth = 3;
      wheelCtx.strokeStyle = '#FDE047';
      wheelCtx.stroke();

      wheelCtx.save();
      wheelCtx.translate(cx, cy);
      wheelCtx.rotate(angleRad);

      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        const a0 = i * step - Math.PI / 2 - step / 2;
        const a1 = a0 + step;

        wheelCtx.beginPath();
        wheelCtx.moveTo(0, 0);
        wheelCtx.arc(0, 0, radius, a0, a1);
        wheelCtx.closePath();
        wheelCtx.fillStyle = seg.color;
        wheelCtx.fill();
        wheelCtx.lineWidth = 2;
        wheelCtx.strokeStyle = '#FFFBEB';
        wheelCtx.stroke();

        // Label inside wedge
        wheelCtx.save();
        wheelCtx.rotate(i * step - Math.PI / 2);
        wheelCtx.textAlign = 'center';
        wheelCtx.textBaseline = 'middle';
        wheelCtx.font = '18px sans-serif';
        wheelCtx.fillText(seg.icon, radius * 0.72, 0);
        wheelCtx.font = '900 12px Roboto, sans-serif';
        wheelCtx.fillStyle = seg.textColor;
        wheelCtx.fillText(seg.label, radius * 0.45, 0);
        wheelCtx.restore();
      }

      // Golden rim pegs
      for (let i = 0; i < segs.length; i++) {
        const pegAng = i * step - Math.PI / 2 - step / 2;
        wheelCtx.beginPath();
        wheelCtx.arc(Math.cos(pegAng) * (radius + 2), Math.sin(pegAng) * (radius + 2), 3.2, 0, Math.PI * 2);
        wheelCtx.fillStyle = '#FEF08A';
        wheelCtx.fill();
      }
      wheelCtx.restore();

      // Center cap
      wheelCtx.beginPath();
      wheelCtx.arc(cx, cy, 20, 0, Math.PI * 2);
      wheelCtx.fillStyle = '#F59E0B';
      wheelCtx.fill();
      wheelCtx.lineWidth = 3;
      wheelCtx.strokeStyle = '#FFFBEB';
      wheelCtx.stroke();
      wheelCtx.font = '900 11px Roboto, sans-serif';
      wheelCtx.textAlign = 'center';
      wheelCtx.textBaseline = 'middle';
      wheelCtx.fillStyle = '#451A03';
      wheelCtx.fillText('SPIN', cx, cy + 0.5);
    }

    function updateWheelModalUI() {
      const ready = meta.canSpinToday();
      drawWheelCanvas(wheelAngle);
      if (!isSpinning) {
        if (ready) {
          btnSpinWheel.disabled = false;
          btnSpinWheel.style.opacity = '1';
          btnSpinWheel.textContent = 'Spin Free Daily Wheel!';
          wheelResult.textContent = '1 Free Jungle Spin Ready Today!';
        } else {
          btnSpinWheel.disabled = true;
          btnSpinWheel.style.opacity = '0.6';
          btnSpinWheel.textContent = 'Come Back Tomorrow ✓';
          if (!wheelResult.textContent || wheelResult.textContent.indexOf('Ready') >= 0) {
            wheelResult.textContent = 'Today\'s free spin has been claimed!';
          }
        }
      }
    }

    function openWheel() {
      if (isSpinning) return;
      onBeforeOpenModal('meta');
      closeAllMetaModals(true);
      audio.unlock();
      updateWheelModalUI();
      modalWheel.classList.add('visible');
      onModalStateChanged(true);
    }

    function startWheelSpin() {
      if (isSpinning || !meta.canSpinToday()) return;
      const res = meta.spinDailyWheel();
      if (!res.ok) {
        updateWheelModalUI();
        return;
      }
      isSpinning = true;
      btnSpinWheel.disabled = true;
      btnSpinWheel.style.opacity = '0.7';
      btnSpinWheel.textContent = 'Spinning...';
      wheelResult.textContent = 'Good luck!';

      const segs = root.PrismMeta.SPIN_WHEEL_SEGMENTS;
      const step = (Math.PI * 2) / segs.length;
      const targetMod = (-res.segmentIndex * step) % (Math.PI * 2);
      const startAngle = wheelAngle;
      const normalizedStart = ((startAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const normalizedTarget = ((targetMod % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let delta = normalizedTarget - normalizedStart;
      if (delta <= 0) delta += Math.PI * 2;
      const totalDelta = Math.PI * 2 * 5 + delta;

      const reducedMotion = (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const duration = reducedMotion ? 400 : 3200;
      const startTime = performance.now();
      let lastTickIdx = -1;

      if (wheelRafId !== null) {
        cancelAnimationFrame(wheelRafId);
        wheelRafId = null;
      }

      function animateWheel(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        wheelAngle = startAngle + totalDelta * ease;
        drawWheelCanvas(wheelAngle);

        const currentWedge = Math.floor(((((-wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) + step / 2) / step) % segs.length;
        if (currentWedge !== lastTickIdx) {
          lastTickIdx = currentWedge;
          audio.playClick();
          vibrate(10);
        }

        if (t < 1) {
          wheelRafId = requestAnimationFrame(animateWheel);
        } else {
          wheelRafId = null;
          isSpinning = false;
          const seg = res.segment;
          const prizeParts = [];
          if (seg.coins > 0) prizeParts.push(seg.coins + ' Coins');
          Object.keys(seg.boosters || {}).forEach(function (k) {
            if (seg.boosters[k] > 0 && BOOSTER_LABELS[k]) {
              prizeParts.push('+' + seg.boosters[k] + ' ' + BOOSTER_LABELS[k].name);
            }
          });
          wheelResult.textContent = '🎉 Won: ' + prizeParts.join(' & ') + '!';
          audio.playVictory();
          vibrate(45);
          onInventoryChanged();
          refreshBadgesAndCoins();
          updateWheelModalUI();
        }
      }
      wheelRafId = requestAnimationFrame(animateWheel);
    }

    // ---- TREASURE CHEST MODAL ----
    function openTreasureChestModal(stageId) {
      const tier = meta.getChestTierForStage(stageId);
      if (!tier || !meta.canOpenStageChest(stageId)) return false;
      pendingChestStageId = stageId;
      chestOpened = false;

      chestStageEl.classList.remove('shaking', 'opened');
      chestRewardsRow.innerHTML = '';

      if (tier === 'golden') {
        chestRibbon.textContent = 'Golden Boss Treasure!';
        chestTitle.textContent = 'Golden Jungle Chest';
        chestEmoji.textContent = '👑';
      } else if (tier === 'emerald') {
        chestRibbon.textContent = 'Stage ' + stageId + ' Milestone!';
        chestTitle.textContent = 'Emerald Canopy Chest';
        chestEmoji.textContent = '🧰';
      } else {
        chestRibbon.textContent = 'Stage ' + stageId + ' Reward!';
        chestTitle.textContent = 'Wooden Jungle Chest';
        chestEmoji.textContent = '🎁';
      }
      chestSub.textContent = 'Tap to crack open your Jungle Treasure Chest!';
      btnChestAction.textContent = 'Open Treasure Chest!';
      modalChest.classList.add('visible');
      onModalStateChanged(true);
      return true;
    }

    function handleChestAction() {
      if (!guardTap()) return;
      if (!chestOpened) {
        const res = meta.openStageChest(pendingChestStageId);
        if (!res.ok) {
          modalChest.classList.remove('visible');
          onModalStateChanged(false);
          return;
        }
        chestOpened = true;
        chestStageEl.classList.add('shaking');
        audio.playPowerupReady();
        vibrate(30);
        btnChestAction.disabled = true;
        if (chestTimer !== null) clearTimeout(chestTimer);
        chestTimer = setTimeout(function () {
          chestTimer = null;
          chestStageEl.classList.remove('shaking');
          chestStageEl.classList.add('opened');
          chestEmoji.textContent = '✨';
          chestSub.textContent = 'Awesome! Rewards added to your Jungle Bank!';
          chestRewardsRow.innerHTML = formatBoosterChips(res.coins, res.boosters);
          btnChestAction.textContent = 'Awesome!';
          btnChestAction.disabled = false;
          audio.playVictory();
          vibrate(50);
          onInventoryChanged();
          refreshBadgesAndCoins();
        }, 480);
      } else {
        audio.playClick();
        modalChest.classList.remove('visible');
        onModalStateChanged(false);
      }
    }

    // ---- EVENT WIRING ----
    if (btnHubLogin) btnHubLogin.addEventListener('click', function () { if (guardTap()) { audio.playClick(); openDailyLogin(); } });
    if (btnHubMissions) btnHubMissions.addEventListener('click', function () { if (guardTap()) { audio.playClick(); openMissions(); } });
    if (btnHubWheel) btnHubWheel.addEventListener('click', function () { if (guardTap()) { audio.playClick(); openWheel(); } });
    if (btnHubAchievements) btnHubAchievements.addEventListener('click', function () { if (guardTap()) { audio.playClick(); openAchievements(); } });

    if (btnClaimLogin) {
      btnClaimLogin.addEventListener('click', function () {
        if (!guardTap()) return;
        const res = meta.claimDailyLogin();
        if (res.ok) {
          audio.playVictory();
          vibrate(40);
          onInventoryChanged();
          refreshBadgesAndCoins();
          renderDailyLoginModal();
        }
      });
    }
    if (btnCloseLogin) btnCloseLogin.addEventListener('click', function () { audio.playClick(); closeAllMetaModals(); });
    if (btnCloseMissions) btnCloseMissions.addEventListener('click', function () { audio.playClick(); closeAllMetaModals(); });
    if (btnCloseAch) btnCloseAch.addEventListener('click', function () { audio.playClick(); closeAllMetaModals(); });
    if (btnCloseWheel) btnCloseWheel.addEventListener('click', function () { if (!isSpinning) { audio.playClick(); closeAllMetaModals(); } });
    if (btnSpinWheel) btnSpinWheel.addEventListener('click', function () { if (guardTap()) startWheelSpin(); });
    if (btnChestAction) btnChestAction.addEventListener('click', handleChestAction);

    achTabBtns.forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        if (!guardTap()) return;
        audio.playClick();
        achFilter = tabBtn.getAttribute('data-filter') || 'all';
        achTabBtns.forEach(function (b) { b.classList.toggle('active', b === tabBtn); });
        renderAchievementsModal();
      });
    });

    [modalLogin, modalMissions, modalAch, modalWheel].forEach(function (ov) {
      if (!ov) return;
      ov.addEventListener('click', function (e) {
        if (e.target === ov && !isSpinning) {
          audio.playClick();
          closeAllMetaModals();
        }
      });
    });

    refreshBadgesAndCoins();

    return {
      refreshBadgesAndCoins: refreshBadgesAndCoins,
      openDailyLogin: openDailyLogin,
      openMissions: openMissions,
      openAchievements: openAchievements,
      openWheel: openWheel,
      openTreasureChestModal: openTreasureChestModal,
      queueAchievementToast: queueAchievementToast,
      getOpenMetaModal: getOpenMetaModal,
      closeAllMetaModals: closeAllMetaModals,
      isSpinning: function () { return isSpinning; },
    };
  }

  root.PrismMetaUI = {
    createMetaUI: createMetaUI,
    formatBoosterChips: formatBoosterChips,
    SHOP_CATALOG: SHOP_CATALOG,
  };
})(typeof window !== 'undefined' ? window : globalThis);
