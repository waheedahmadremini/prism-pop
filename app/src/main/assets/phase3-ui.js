/* ============================================================================
 * Prism Pop: Jungle Saga — Phase 3 Player Profile, Economy, Shop & Inventory UI
 * Powers:
 *  - Map Topbar Profile Chip & Clickable Coin Wallet
 *  - Player Profile & Statistics Modal (Editable Nickname, Player ID, 14 Avatars, Stats)
 *  - Professional Multi-Category Shop (Power-Ups, Bubble Skins, Cosmetics)
 *  - Coin Spending Confirmation Modal (prevents accidental spends & negative balance)
 *  - Functional Player Inventory (Boosters, Skins, Pop FX, Themes, Avatars)
 *  - Coin Wallet & Transaction History Modal + Coin Earning Toast
 *  - Live Cosmetic Theme Applier on #app-shell
 * ============================================================================ */
(function (root) {
  'use strict';

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTxTime(ts) {
    try {
      const d = new Date(ts);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const mo = d.getMonth() + 1;
      const dy = d.getDate();
      return mo + '/' + dy + ' ' + hh + ':' + mm;
    } catch (_) {
      return '';
    }
  }

  function createPhase3UI(deps) {
    const meta = deps.meta;
    const econ = root.PrismEconomy;
    const gfx = root.PrismGfx;
    const audio = deps.audio;
    const vibrate = deps.vibrate;
    const onInventoryChanged = deps.onInventoryChanged || function () {};
    const onCosmeticChanged = deps.onCosmeticChanged || function () {};
    const onModalStateChanged = deps.onModalStateChanged || function () {};
    const onBeforeOpenModal = deps.onBeforeOpenModal || function () {};

    const appShell = document.getElementById('app-shell');

    // Map Topbar & Hub triggers
    const btnMapProfile = document.getElementById('btn-map-profile');
    const mapProfileAvatar = document.getElementById('map-profile-avatar');
    const mapProfileName = document.getElementById('map-profile-name');
    const btnMapWallet = document.getElementById('btn-map-wallet');
    const btnHubShop = document.getElementById('btn-hub-shop');
    const btnHubBag = document.getElementById('btn-hub-bag');

    // Coin Earning Toast
    const coinToast = document.getElementById('coin-earn-toast');
    const coinToastVal = document.getElementById('coin-toast-val');
    const coinToastSrc = document.getElementById('coin-toast-src');
    let coinToastTimer = null;

    // Profile Modal
    const modalProfile = document.getElementById('modal-profile');
    const profileHeroAvatar = document.getElementById('profile-hero-avatar');
    const profileIdPill = document.getElementById('profile-id-pill');
    const profileNickInput = document.getElementById('profile-nick-input');
    const btnSaveNick = document.getElementById('btn-save-nick');
    const profileNickFeedback = document.getElementById('profile-nick-feedback');
    const profileTabBtns = Array.from(document.querySelectorAll('.profile-tab-btn'));
    const profileTabContent = document.getElementById('profile-tab-content');
    const btnCloseProfile = document.getElementById('btn-close-profile');

    // Shop Modal
    const modalShop = document.getElementById('modal-shop');
    const shopCoinsVal = document.getElementById('shop-coins-val');
    const shopFeedbackBar = document.getElementById('shop-feedback-bar');
    const shopTabBtns = Array.from(document.querySelectorAll('.shop-tab-btn'));
    const shopSubPillsWrap = document.getElementById('shop-sub-pills');
    const shopSubBtns = Array.from(document.querySelectorAll('.shop-sub-pill'));
    const shopGrid = document.getElementById('shop-grid');
    const btnCloseShop = document.getElementById('btn-close-shop');

    // Purchase Confirmation Modal
    const modalConfirmBuy = document.getElementById('modal-confirm-buy');
    const confirmPreviewBox = document.getElementById('confirm-preview-box');
    const confirmBalNow = document.getElementById('confirm-bal-now');
    const confirmBalPrice = document.getElementById('confirm-bal-price');
    const confirmBalAfter = document.getElementById('confirm-bal-after');
    const confirmErrorMsg = document.getElementById('confirm-error-msg');
    const btnConfirmBuyOk = document.getElementById('btn-confirm-buy-ok');
    const btnConfirmBuyCancel = document.getElementById('btn-confirm-buy-cancel');

    // Inventory Modal
    const modalInventory = document.getElementById('modal-inventory');
    const invTabBtns = Array.from(document.querySelectorAll('.inv-tab-btn'));
    const invContent = document.getElementById('inv-content');
    const btnInvOpenShop = document.getElementById('btn-inv-open-shop');
    const btnCloseInv = document.getElementById('btn-close-inventory');

    // Wallet & Transaction History Modal
    const modalWallet = document.getElementById('modal-wallet');
    const walletBalVal = document.getElementById('wallet-bal-val');
    const walletEarnedVal = document.getElementById('wallet-earned-val');
    const walletSpentVal = document.getElementById('wallet-spent-val');
    const walletTxList = document.getElementById('wallet-tx-list');
    const btnWalletOpenShop = document.getElementById('btn-wallet-open-shop');
    const btnCloseWallet = document.getElementById('btn-close-wallet');

    let activeProfileTab = 'overview';   // 'overview' | 'stats' | 'avatars'
    let activeShopTab = 'powerups';      // 'powerups' | 'skins' | 'cosmetics'
    let activeCosmeticSub = 'avatars';   // 'avatars' | 'fx' | 'themes'
    let activeInvTab = 'boosters';       // 'boosters' | 'skins' | 'cosmetics' | 'avatars'
    let pendingConfirmItemId = null;
    let isPurchasing = false;
    let purchaseLockTimer = null;
    let shopFeedbackTimer = null;
    let lastTapTs = 0;
    let lastAppliedTheme = '';
    const lastHeaderSig = { avatarId: '', nickname: '', coins: '' };

    function guardTap() {
      const now = performance.now();
      if (now - lastTapTs < 180) return false;
      lastTapTs = now;
      return true;
    }

    function showShopFeedback(msg, isError) {
      if (!shopFeedbackBar) return;
      shopFeedbackBar.textContent = msg || '';
      shopFeedbackBar.classList.toggle('is-error', Boolean(isError));
      shopFeedbackBar.classList.toggle('is-success', !isError && Boolean(msg));
      shopFeedbackBar.classList.toggle('visible', Boolean(msg));
      if (shopFeedbackTimer) clearTimeout(shopFeedbackTimer);
      if (msg) {
        shopFeedbackTimer = setTimeout(function () {
          shopFeedbackBar.classList.remove('visible');
        }, 2600);
      }
    }

    // ---- COSMETIC THEME APPLIER ----
    function applyEquippedCosmetics() {
      const st = meta.getState();
      const cos = st.cosmetics || {};
      const themeId = cos.equippedTheme || 'theme_classic';
      if (appShell && lastAppliedTheme !== themeId) {
        lastAppliedTheme = themeId;
        appShell.classList.remove(
          'cosmetic-theme-classic',
          'cosmetic-theme-sunset',
          'cosmetic-theme-emerald',
          'cosmetic-theme-twilight'
        );
        const clsSuffix = themeId.replace('theme_', '');
        appShell.classList.add('cosmetic-theme-' + clsSuffix);
      }
      onCosmeticChanged({
        skinId: cos.equippedSkin || 'skin_classic',
        fxId: cos.equippedFx || 'fx_classic',
        themeId: themeId,
      });
    }

    // ---- MAP TOPBAR PROFILE CHIP REFRESH (Dirty-checked to prevent DOM churn) ----
    function refreshProfileHeader() {
      const summary = meta.getProfileSummary();
      const coinsStr = summary.coins.toLocaleString();
      if (lastHeaderSig.avatarId !== summary.avatarId) {
        lastHeaderSig.avatarId = summary.avatarId;
        const av = econ ? econ.getAvatarById(summary.avatarId) : { icon: '🦊', bg: '#EA580C', border: '#FEF08A' };
        if (mapProfileAvatar) {
          mapProfileAvatar.textContent = av.icon;
          mapProfileAvatar.style.background = av.bg;
          mapProfileAvatar.style.borderColor = av.border || '#FEF08A';
        }
      }
      if (lastHeaderSig.nickname !== summary.nickname) {
        lastHeaderSig.nickname = summary.nickname;
        if (mapProfileName) mapProfileName.textContent = summary.nickname;
      }
      if (lastHeaderSig.coins !== coinsStr) {
        lastHeaderSig.coins = coinsStr;
        if (shopCoinsVal) shopCoinsVal.textContent = coinsStr;
      }
    }

    // ---- COIN EARNING TOAST ----
    function showCoinToast(amount, source) {
      if (!coinToast || !amount || amount <= 0) return;
      if (coinToastVal) coinToastVal.textContent = '+' + amount.toLocaleString();
      if (coinToastSrc) coinToastSrc.textContent = source || 'Reward';
      coinToast.classList.add('visible');
      if (coinToastTimer) clearTimeout(coinToastTimer);
      coinToastTimer = setTimeout(function () {
        coinToast.classList.remove('visible');
      }, 2200);
    }

    // ---- MODAL LIFECYCLE HELPERS ----
    function getOpenPhase3Modal() {
      if (modalConfirmBuy && modalConfirmBuy.classList.contains('visible')) return 'confirm-buy';
      if (modalProfile && modalProfile.classList.contains('visible')) return 'profile';
      if (modalShop && modalShop.classList.contains('visible')) return 'shop';
      if (modalInventory && modalInventory.classList.contains('visible')) return 'inventory';
      if (modalWallet && modalWallet.classList.contains('visible')) return 'wallet';
      return null;
    }

    function setConfirmError(msg) {
      if (!confirmErrorMsg) return;
      confirmErrorMsg.textContent = msg || '';
      confirmErrorMsg.classList.toggle('hidden', !msg);
    }

    function resetConfirmButtonState() {
      isPurchasing = false;
      if (purchaseLockTimer) {
        clearTimeout(purchaseLockTimer);
        purchaseLockTimer = null;
      }
      if (btnConfirmBuyOk) {
        btnConfirmBuyOk.disabled = false;
        btnConfirmBuyOk.textContent = 'Confirm Purchase';
      }
      if (btnConfirmBuyCancel) {
        btnConfirmBuyCancel.disabled = false;
      }
    }

    function closeConfirmModal() {
      if (isPurchasing) return;
      pendingConfirmItemId = null;
      setConfirmError('');
      resetConfirmButtonState();
      if (modalConfirmBuy) modalConfirmBuy.classList.remove('visible');
      onModalStateChanged(Boolean(getOpenPhase3Modal()));
    }

    function closeAllPhase3Modals(silent) {
      if (isPurchasing) return false;
      if (profileNickInput && document.activeElement === profileNickInput) {
        try { profileNickInput.blur(); } catch (_) {}
      }
      let closed = false;
      [modalConfirmBuy, modalProfile, modalShop, modalInventory, modalWallet].forEach(function (el) {
        if (el && el.classList.contains('visible')) {
          el.classList.remove('visible');
          closed = true;
        }
      });
      pendingConfirmItemId = null;
      setConfirmError('');
      showShopFeedback('', false);
      if (closed && !silent) onModalStateChanged(false);
      return closed;
    }

    // ---- PURCHASE CONFIRMATION DIALOG ----
    function openBuyConfirm(itemId) {
      if (isPurchasing || !econ || !modalConfirmBuy) return;
      const item = econ.getItemById(itemId);
      if (!item) {
        showShopFeedback('Item unavailable.', true);
        return;
      }
      const st = meta.getState();
      if (item.unique && meta.ownsItem(item.id)) {
        showShopFeedback('You already own ' + item.name + '!', false);
        return;
      }
      // Check booster max stack before opening confirm
      if (item.kind === 'powerup' && item.boosters) {
        const cap = (econ.ECONOMY_CONFIG && econ.ECONOMY_CONFIG.maxBoosterStack) || 99;
        const canReceiveAny = Object.keys(item.boosters).some(function (k) {
          return (item.boosters[k] || 0) > 0 && ((st.inventory && st.inventory[k]) || 0) < cap;
        });
        if (!canReceiveAny) {
          audio.playStoneThud();
          vibrate(18);
          showShopFeedback('Booster bag is already full (' + cap + ' max)!', true);
          return;
        }
      }
      if (st.coins < item.price) {
        const deficit = item.price - st.coins;
        audio.playStoneThud();
        vibrate(18);
        showShopFeedback('Need ' + deficit.toLocaleString() + ' more coins for ' + item.name + '.', true);
        return;
      }

      pendingConfirmItemId = item.id;
      setConfirmError('');
      resetConfirmButtonState();

      if (confirmPreviewBox) {
        let previewHtml = '';
        if (item.kind === 'skin') {
          previewHtml = '<canvas id="confirm-skin-preview" class="p3-skin-canvas" width="96" height="42"></canvas>';
        } else if (item.kind === 'avatar') {
          previewHtml = '<div class="avatar-orb" style="background:' + item.bg + ';border-color:' + (item.border || '#FEF08A') + ';">' + item.icon + '</div>';
        } else if (item.kind === 'fx' || item.kind === 'theme') {
          previewHtml = '<div class="p3-swatch-orb" style="background:' + item.swatch + ';">' + item.icon + '</div>';
        } else {
          previewHtml = '<div style="font-size:36px;">' + item.icon + '</div>';
        }
        confirmPreviewBox.innerHTML =
          previewHtml +
          '<div class="p3-item-title" style="font-size:15px;">' + escHtml(item.name) + '</div>' +
          '<div class="p3-item-desc">' + escHtml(item.desc) + '</div>';

        if (item.kind === 'skin' && gfx && typeof gfx.renderSkinPreviewCanvas === 'function') {
          const cv = document.getElementById('confirm-skin-preview');
          if (cv) gfx.renderSkinPreviewCanvas(cv, item.id);
        }
      }

      if (confirmBalNow) confirmBalNow.textContent = '🪙 ' + st.coins.toLocaleString();
      if (confirmBalPrice) confirmBalPrice.textContent = '-🪙 ' + item.price.toLocaleString();
      if (confirmBalAfter) confirmBalAfter.textContent = '🪙 ' + Math.max(0, st.coins - item.price).toLocaleString();

      modalConfirmBuy.classList.add('visible');
      onModalStateChanged(true);
      audio.playClick();
    }

    function refreshOpenModals() {
      refreshProfileHeader();
      if (modalShop && modalShop.classList.contains('visible')) renderShopModal();
      if (modalProfile && modalProfile.classList.contains('visible')) renderProfileModal();
      if (modalInventory && modalInventory.classList.contains('visible')) renderInventoryModal();
      if (modalWallet && modalWallet.classList.contains('visible')) renderWalletModal();
    }

    function executeConfirmedPurchase() {
      if (isPurchasing || !pendingConfirmItemId) return;
      const itemId = pendingConfirmItemId;
      isPurchasing = true;
      setConfirmError('');
      if (btnConfirmBuyOk) {
        btnConfirmBuyOk.disabled = true;
        btnConfirmBuyOk.textContent = 'Processing...';
      }
      if (btnConfirmBuyCancel) {
        btnConfirmBuyCancel.disabled = true;
      }

      const res = meta.purchaseItem(itemId);

      if (!res.ok) {
        audio.playStoneThud();
        vibrate(20);
        resetConfirmButtonState();
        const errMsg = res.message || (
          res.reason === 'insufficient_coins'
            ? 'Not enough Jungle Coins!'
            : res.reason === 'already_owned'
              ? 'You already own this item.'
              : 'Purchase could not be completed.'
        );
        setConfirmError(errMsg);
        refreshOpenModals();
        return;
      }

      // Brief, clean completion unlock so accidental double-taps cannot re-trigger
      pendingConfirmItemId = null;
      audio.playVictory();
      vibrate(35);
      onInventoryChanged();
      refreshOpenModals();
      showShopFeedback('Purchased ' + res.item.name + '! ✓', false);

      purchaseLockTimer = setTimeout(function () {
        resetConfirmButtonState();
        if (modalConfirmBuy) modalConfirmBuy.classList.remove('visible');
        onModalStateChanged(Boolean(getOpenPhase3Modal()));
      }, 140);
    }

    // ---- EQUIP HELPER ----
    function handleEquip(kind, itemId) {
      const res = meta.equipItem(kind, itemId);
      if (!res.ok) {
        audio.playStoneThud();
        vibrate(18);
        return;
      }
      audio.playGemRescue();
      vibrate(24);
      refreshProfileHeader();
      applyEquippedCosmetics();
      if (modalShop && modalShop.classList.contains('visible')) renderShopModal();
      if (modalProfile && modalProfile.classList.contains('visible')) renderProfileModal();
      if (modalInventory && modalInventory.classList.contains('visible')) renderInventoryModal();
    }

    // ---- 1. PLAYER PROFILE, STATS & 14-AVATAR PICKER ----
    function renderAvatarGrid(container) {
      if (!econ) return;
      const st = meta.getState();
      const equippedAv = st.profile.avatarId;
      const gridEl = document.createElement('div');
      gridEl.className = 'avatar-grid';

      econ.AVATARS.forEach(function (av) {
        const owned = meta.ownsItem(av.id);
        const equipped = equippedAv === av.id;
        const canAfford = st.coins >= av.price;

        const card = document.createElement('div');
        card.className = 'avatar-card' + (equipped ? ' equipped' : (!owned ? ' locked' : ''));
        card.innerHTML =
          '<div class="avatar-orb" style="background:' + av.bg + ';border-color:' + (av.border || '#FEF08A') + ';">' +
            av.icon +
            (!owned ? '<span class="avatar-lock-tag">🔒</span>' : '') +
          '</div>' +
          '<div class="avatar-name">' + escHtml(av.name) + '</div>' +
          '<div class="avatar-desc">' + escHtml(av.unlockRule && !owned ? (av.unlockRule.label + ' or Buy') : av.desc) + '</div>';

        const btn = document.createElement('button');
        btn.type = 'button';
        if (equipped) {
          btn.className = 'p3-action-btn equipped-btn';
          btn.textContent = 'Equipped ✓';
          btn.disabled = true;
        } else if (owned) {
          btn.className = 'p3-action-btn equip-btn';
          btn.textContent = 'Equip';
          btn.addEventListener('click', function () {
            if (guardTap()) handleEquip('avatar', av.id);
          });
        } else {
          btn.className = 'p3-action-btn' + (canAfford ? '' : ' cant-afford');
          btn.textContent = '🪙 ' + av.price;
          btn.addEventListener('click', function () {
            if (guardTap()) openBuyConfirm(av.id);
          });
        }
        card.appendChild(btn);
        gridEl.appendChild(card);
      });
      container.appendChild(gridEl);
    }

    function renderProfileModal() {
      if (!profileTabContent) return;
      meta.evaluateAvatarUnlocks();
      const s = meta.getProfileSummary();
      const av = econ ? econ.getAvatarById(s.avatarId) : { icon: '🦊', bg: '#EA580C', border: '#FEF08A' };
      const playStr = s.playTimeFormatted || (econ ? econ.formatPlayTime(s.playTimeSeconds) : '0s');

      if (profileHeroAvatar) {
        profileHeroAvatar.textContent = av.icon;
        profileHeroAvatar.style.background = av.bg;
        profileHeroAvatar.style.borderColor = av.border || '#FEF08A';
      }
      if (profileIdPill) profileIdPill.textContent = 'ID: ' + s.playerId;
      if (profileNickInput && document.activeElement !== profileNickInput) {
        profileNickInput.value = s.nickname;
      }

      profileTabContent.innerHTML = '';

      if (activeProfileTab === 'overview') {
        const tiles = [
          { icon: '🪙', val: s.coins.toLocaleString(), lbl: 'Total Coins' },
          { icon: '⭐', val: s.totalStars.toLocaleString(), lbl: 'Total Stars' },
          { icon: '🗺️', val: s.completedStages.toLocaleString(), lbl: 'Stages Cleared' },
          { icon: '🏆', val: s.highestScore.toLocaleString(), lbl: 'Highest Score' },
          { icon: '🫧', val: s.bubblesDestroyed.toLocaleString(), lbl: 'Bubbles Popped' },
          { icon: '👑', val: s.totalVictories.toLocaleString(), lbl: 'Total Victories' },
          { icon: '⏱️', val: playStr, lbl: 'Playing Time' },
          { icon: '🔥', val: s.highestCombo + 'x', lbl: 'Best Combo' },
        ];
        const grid = document.createElement('div');
        grid.className = 'stats-grid';
        tiles.forEach(function (t) {
          const el = document.createElement('div');
          el.className = 'stat-tile';
          el.innerHTML =
            '<div class="stat-tile-icon">' + t.icon + '</div>' +
            '<div><div class="stat-tile-val">' + escHtml(t.val) + '</div><div class="stat-tile-lbl">' + escHtml(t.lbl) + '</div></div>';
          grid.appendChild(el);
        });
        profileTabContent.appendChild(grid);
      } else if (activeProfileTab === 'stats') {
        const winRate = s.winRate + '%';
        const tiles = [
          { icon: '🎮', val: s.gamesPlayed.toLocaleString(), lbl: 'Games Played' },
          { icon: '🏅', val: s.totalVictories.toLocaleString() + ' (' + winRate + ')', lbl: 'Total Wins' },
          { icon: '💔', val: s.totalLosses.toLocaleString(), lbl: 'Total Losses' },
          { icon: '🏆', val: s.highestScore.toLocaleString(), lbl: 'Highest Score' },
          { icon: '⚡', val: s.highestCombo + 'x', lbl: 'Highest Combo' },
          { icon: '🫧', val: s.bubblesDestroyed.toLocaleString(), lbl: 'Bubbles Destroyed' },
          { icon: '⭐', val: s.totalStars.toLocaleString(), lbl: 'Stars Collected' },
          { icon: '🚩', val: 'Stage ' + s.highestStage, lbl: 'Highest Stage' },
          { icon: '📈', val: s.totalCoinsEarned.toLocaleString(), lbl: 'Coins Earned' },
          { icon: '🛍️', val: s.totalCoinsSpent.toLocaleString(), lbl: 'Coins Spent' },
          { icon: '🦍', val: (s.bossesDefeated || 0).toLocaleString(), lbl: 'Bosses Defeated' },
          { icon: '⏱️', val: playStr, lbl: 'Total Play Time' },
        ];
        const grid = document.createElement('div');
        grid.className = 'stats-grid';
        tiles.forEach(function (t) {
          const el = document.createElement('div');
          el.className = 'stat-tile';
          el.innerHTML =
            '<div class="stat-tile-icon">' + t.icon + '</div>' +
            '<div><div class="stat-tile-val">' + escHtml(t.val) + '</div><div class="stat-tile-lbl">' + escHtml(t.lbl) + '</div></div>';
          grid.appendChild(el);
        });
        profileTabContent.appendChild(grid);
      } else {
        renderAvatarGrid(profileTabContent);
      }
    }

    function openProfile(initialTab) {
      if (!modalProfile || isPurchasing) return;
      onBeforeOpenModal('phase3');
      closeAllPhase3Modals(true);
      audio.unlock();
      if (initialTab) activeProfileTab = initialTab;
      profileTabBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-ptab') === activeProfileTab);
      });
      if (profileNickFeedback) {
        profileNickFeedback.textContent = '';
        profileNickFeedback.classList.remove('err');
      }
      renderProfileModal();
      modalProfile.classList.add('visible');
      onModalStateChanged(true);
    }

    // ---- 2. PROFESSIONAL MULTI-CATEGORY SHOP ----
    function createShopCard(item, st) {
      const card = document.createElement('div');
      const owned = item.unique ? meta.ownsItem(item.id) : false;
      const inv = st.inventory || {};
      const cos = st.cosmetics || {};
      const equipped =
        (item.kind === 'skin' && cos.equippedSkin === item.id) ||
        (item.kind === 'fx' && cos.equippedFx === item.id) ||
        (item.kind === 'theme' && cos.equippedTheme === item.id) ||
        (item.kind === 'avatar' && st.profile.avatarId === item.id);
      const canAfford = st.coins >= item.price;

      card.className = 'p3-item-card' + (item.isBundle ? ' wide-span' : '') + (equipped ? ' equipped' : '');

      // Top corner badge
      if (equipped) {
        card.innerHTML += '<span class="p3-item-badge owned">Equipped</span>';
      } else if (owned) {
        card.innerHTML += '<span class="p3-item-badge owned">Owned</span>';
      } else if (item.badge) {
        card.innerHTML += '<span class="p3-item-badge">' + escHtml(item.badge) + '</span>';
      }

      // Visual Preview
      const previewWrap = document.createElement('div');
      previewWrap.className = 'p3-item-preview';
      if (item.kind === 'skin') {
        const cv = document.createElement('canvas');
        cv.className = 'p3-skin-canvas';
        cv.width = 96;
        cv.height = 42;
        previewWrap.appendChild(cv);
        if (gfx && typeof gfx.renderSkinPreviewCanvas === 'function') {
          gfx.renderSkinPreviewCanvas(cv, item.id);
        }
      } else if (item.kind === 'avatar') {
        previewWrap.innerHTML =
          '<div class="avatar-orb" style="background:' + item.bg + ';border-color:' + (item.border || '#FEF08A') + ';">' +
            item.icon +
          '</div>';
      } else if (item.kind === 'fx' || item.kind === 'theme') {
        previewWrap.innerHTML =
          '<div class="p3-swatch-orb" style="background:' + item.swatch + ';">' + item.icon + '</div>';
      } else {
        previewWrap.innerHTML = '<div style="font-size:32px;line-height:1;">' + item.icon + '</div>';
      }

      const copyWrap = document.createElement('div');
      copyWrap.style.flex = '1';
      copyWrap.innerHTML =
        '<div class="p3-item-title">' + escHtml(item.name) + '</div>' +
        '<div class="p3-item-desc">' + escHtml(item.desc) + '</div>';

      if (item.kind === 'powerup' && item.boosterKey) {
        const qty = inv[item.boosterKey] || 0;
        copyWrap.innerHTML += '<div class="p3-item-qty" style="margin-top:4px;display:inline-block;">Owned: ' + qty + '</div>';
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      if (item.isBundle) btn.style.width = 'auto';

      if (equipped) {
        btn.className = 'p3-action-btn equipped-btn';
        btn.textContent = 'Equipped ✓';
        btn.disabled = true;
      } else if (owned) {
        btn.className = 'p3-action-btn equip-btn';
        btn.textContent = 'Equip';
        btn.addEventListener('click', function () {
          if (guardTap()) handleEquip(item.kind, item.id);
        });
      } else {
        btn.className = 'p3-action-btn' + (canAfford ? '' : ' cant-afford');
        btn.textContent = '🪙 ' + item.price.toLocaleString();
        btn.setAttribute('aria-label', 'Buy ' + item.name + ' for ' + item.price + ' coins');
        btn.addEventListener('click', function () {
          if (guardTap()) openBuyConfirm(item.id);
        });
      }

      card.appendChild(previewWrap);
      card.appendChild(copyWrap);
      card.appendChild(btn);
      return card;
    }

    function renderShopModal() {
      if (!shopGrid || !econ) return;
      const st = meta.getState();
      if (shopCoinsVal) shopCoinsVal.textContent = st.coins.toLocaleString();
      if (shopSubPillsWrap) {
        shopSubPillsWrap.classList.toggle('hidden', activeShopTab !== 'cosmetics');
      }

      shopGrid.innerHTML = '';
      shopGrid.className = 'p3-item-grid';

      let list = [];
      if (activeShopTab === 'powerups') {
        list = econ.POWERUP_SKUS.map(function (it) { return econ.getItemById(it.id); });
      } else if (activeShopTab === 'skins') {
        list = econ.BUBBLE_SKINS.map(function (it) { return econ.getItemById(it.id); });
      } else {
        if (activeCosmeticSub === 'avatars') {
          list = econ.AVATARS.map(function (it) { return econ.getItemById(it.id); });
        } else if (activeCosmeticSub === 'fx') {
          list = econ.POP_EFFECTS.map(function (it) { return econ.getItemById(it.id); });
        } else {
          list = econ.COSMETIC_THEMES.map(function (it) { return econ.getItemById(it.id); });
        }
      }

      list.forEach(function (item) {
        if (item) shopGrid.appendChild(createShopCard(item, st));
      });
    }

    function openShop(initialCategory) {
      if (!modalShop || isPurchasing) return;
      onBeforeOpenModal('phase3');
      closeAllPhase3Modals(true);
      audio.unlock();
      showShopFeedback('', false);
      if (initialCategory) activeShopTab = initialCategory;
      shopTabBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-stab') === activeShopTab);
      });
      renderShopModal();
      modalShop.classList.add('visible');
      onModalStateChanged(true);
    }

    // ---- 3. PLAYER INVENTORY MODAL ----
    function renderInventoryModal() {
      if (!invContent || !econ) return;
      const st = meta.getState();
      const inv = st.inventory;
      invContent.innerHTML = '';
      const grid = document.createElement('div');
      grid.className = 'p3-item-grid';

      if (activeInvTab === 'boosters') {
        const boosters = [
          { key: 'fireball', icon: '🔥', name: 'Fireball Orb', desc: 'Clears bubbles & stone along its path.' },
          { key: 'rainbow', icon: '🌈', name: 'Rainbow Prism', desc: 'Matches any neighboring color cluster.' },
          { key: 'lightning', icon: '⚡', name: 'Lightning Bolt', desc: 'Zaps a full vertical bubble column.' },
          { key: 'bomb', icon: '💣', name: 'Jungle Bomb', desc: 'Explodes all bubbles in blast radius.' },
        ];
        boosters.forEach(function (b) {
          const qty = inv[b.key] || 0;
          const card = document.createElement('div');
          card.className = 'p3-item-card';
          card.innerHTML =
            '<div class="p3-item-preview"><div style="font-size:32px;">' + b.icon + '</div></div>' +
            '<div class="p3-item-title">' + b.name + '</div>' +
            '<div class="p3-item-desc">' + b.desc + '</div>' +
            '<div class="p3-item-qty">In Bag: x' + qty + '</div>';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'p3-action-btn';
          btn.textContent = 'Get More';
          btn.addEventListener('click', function () {
            if (!guardTap()) return;
            closeAllPhase3Modals();
            openShop('powerups');
          });
          card.appendChild(btn);
          grid.appendChild(card);
        });
      } else if (activeInvTab === 'skins') {
        const ownedSkins = econ.BUBBLE_SKINS.filter(function (sk) { return meta.ownsItem(sk.id); });
        ownedSkins.forEach(function (sk) {
          grid.appendChild(createShopCard(econ.getItemById(sk.id), st));
        });
      } else if (activeInvTab === 'cosmetics') {
        const ownedFx = econ.POP_EFFECTS.filter(function (fx) { return meta.ownsItem(fx.id); });
        const ownedThemes = econ.COSMETIC_THEMES.filter(function (th) { return meta.ownsItem(th.id); });
        ownedFx.concat(ownedThemes).forEach(function (it) {
          grid.appendChild(createShopCard(econ.getItemById(it.id), st));
        });
      } else {
        const ownedAvatars = econ.AVATARS.filter(function (av) { return meta.ownsItem(av.id); });
        ownedAvatars.forEach(function (av) {
          grid.appendChild(createShopCard(econ.getItemById(av.id), st));
        });
      }

      invContent.appendChild(grid);
    }

    function openInventory(initialTab) {
      if (!modalInventory || isPurchasing) return;
      onBeforeOpenModal('phase3');
      closeAllPhase3Modals(true);
      audio.unlock();
      if (initialTab) activeInvTab = initialTab;
      invTabBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-itab') === activeInvTab);
      });
      renderInventoryModal();
      modalInventory.classList.add('visible');
      onModalStateChanged(true);
    }

    // ---- 4. COIN WALLET & TRANSACTION HISTORY ----
    function renderWalletModal() {
      const s = meta.getProfileSummary();
      const txs = meta.getTransactions(40);
      if (walletBalVal) walletBalVal.textContent = '🪙 ' + s.coins.toLocaleString();
      if (walletEarnedVal) walletEarnedVal.textContent = '+' + s.totalCoinsEarned.toLocaleString();
      if (walletSpentVal) walletSpentVal.textContent = '-' + s.totalCoinsSpent.toLocaleString();

      if (!walletTxList) return;
      walletTxList.innerHTML = '';
      if (txs.length === 0) {
        walletTxList.innerHTML =
          '<div style="padding:18px;text-align:center;font-size:12.5px;font-weight:800;color:#78350F;">Complete stages, claim Daily Rewards, or shop items to see your Jungle Coin history here!</div>';
        return;
      }

      txs.forEach(function (tx) {
        const isEarn = tx.type === 'earn';
        const row = document.createElement('div');
        row.className = 'tx-row';
        row.innerHTML =
          '<div class="tx-left">' +
            '<div class="tx-cat">' + escHtml(tx.source || tx.category || 'Jungle') + '</div>' +
            '<div class="tx-note">' + escHtml(tx.note || '') + '</div>' +
            '<div class="tx-time">' + escHtml(formatTxTime(tx.ts)) + ' • Bal: ' + Number(tx.balanceAfter || 0).toLocaleString() + '</div>' +
          '</div>' +
          '<div class="tx-amount ' + (isEarn ? 'earn' : 'spend') + '">' +
            (isEarn ? '+' : '-') + Number(tx.amount || 0).toLocaleString() + ' 🪙' +
          '</div>';
        walletTxList.appendChild(row);
      });
    }

    function openWallet() {
      if (!modalWallet || isPurchasing) return;
      onBeforeOpenModal('phase3');
      closeAllPhase3Modals(true);
      audio.unlock();
      renderWalletModal();
      modalWallet.classList.add('visible');
      onModalStateChanged(true);
    }

    // ---- EVENT WIRING ----
    if (btnMapProfile) btnMapProfile.addEventListener('click', function () { if (guardTap()) { audio.playClick(); openProfile('overview'); } });
    if (btnMapWallet) btnMapWallet.addEventListener('click', function () { if (guardTap()) { audio.playClick(); openWallet(); } });
    if (btnHubShop) btnHubShop.addEventListener('click', function () { if (guardTap()) { audio.playClick(); openShop(); } });
    if (btnHubBag) btnHubBag.addEventListener('click', function () { if (guardTap()) { audio.playClick(); openInventory('boosters'); } });

    if (profileHeroAvatar) {
      profileHeroAvatar.addEventListener('click', function () {
        if (!guardTap()) return;
        audio.playClick();
        activeProfileTab = 'avatars';
        profileTabBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-ptab') === 'avatars'); });
        renderProfileModal();
      });
    }

    function saveNicknameFromInput() {
      if (!profileNickInput) return;
      const res = meta.setNickname(profileNickInput.value);
      if (res.ok) {
        audio.playGemRescue();
        vibrate(22);
        profileNickInput.value = res.nickname;
        try { profileNickInput.blur(); } catch (_) {}
        if (profileNickFeedback) {
          profileNickFeedback.textContent = 'Nickname saved ✓';
          profileNickFeedback.classList.remove('err');
        }
        refreshProfileHeader();
      } else {
        audio.playStoneThud();
        vibrate(18);
        if (profileNickFeedback) {
          profileNickFeedback.textContent = 'Enter 2–18 valid characters.';
          profileNickFeedback.classList.add('err');
        }
      }
    }

    if (btnSaveNick && profileNickInput) {
      btnSaveNick.addEventListener('click', function () {
        if (!guardTap()) return;
        saveNicknameFromInput();
      });
      profileNickInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveNicknameFromInput();
        }
      });
    }

    profileTabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!guardTap()) return;
        audio.playClick();
        activeProfileTab = btn.getAttribute('data-ptab') || 'overview';
        profileTabBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderProfileModal();
      });
    });

    shopTabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!guardTap()) return;
        audio.playClick();
        activeShopTab = btn.getAttribute('data-stab') || 'powerups';
        shopTabBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderShopModal();
      });
    });

    shopSubBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!guardTap()) return;
        audio.playClick();
        activeCosmeticSub = btn.getAttribute('data-csub') || 'avatars';
        shopSubBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderShopModal();
      });
    });

    invTabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!guardTap()) return;
        audio.playClick();
        activeInvTab = btn.getAttribute('data-itab') || 'boosters';
        invTabBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderInventoryModal();
      });
    });

    if (btnConfirmBuyOk) btnConfirmBuyOk.addEventListener('click', function () { if (guardTap()) executeConfirmedPurchase(); });
    if (btnConfirmBuyCancel) btnConfirmBuyCancel.addEventListener('click', function () { audio.playClick(); closeConfirmModal(); });

    if (btnCloseProfile) btnCloseProfile.addEventListener('click', function () { audio.playClick(); closeAllPhase3Modals(); });
    if (btnCloseShop) btnCloseShop.addEventListener('click', function () { audio.playClick(); closeAllPhase3Modals(); });
    if (btnCloseInv) btnCloseInv.addEventListener('click', function () { audio.playClick(); closeAllPhase3Modals(); });
    if (btnCloseWallet) btnCloseWallet.addEventListener('click', function () { audio.playClick(); closeAllPhase3Modals(); });

    if (btnInvOpenShop) {
      btnInvOpenShop.addEventListener('click', function () {
        if (!guardTap()) return;
        audio.playClick();
        closeAllPhase3Modals();
        openShop('skins');
      });
    }
    if (btnWalletOpenShop) {
      btnWalletOpenShop.addEventListener('click', function () {
        if (!guardTap()) return;
        audio.playClick();
        closeAllPhase3Modals();
        openShop('powerups');
      });
    }

    [modalProfile, modalShop, modalInventory, modalWallet].forEach(function (ov) {
      if (!ov) return;
      ov.addEventListener('click', function (e) {
        if (e.target === ov) {
          audio.playClick();
          closeAllPhase3Modals();
        }
      });
    });
    if (modalConfirmBuy) {
      modalConfirmBuy.addEventListener('click', function (e) {
        if (e.target === modalConfirmBuy) {
          audio.playClick();
          closeConfirmModal();
        }
      });
    }

    refreshProfileHeader();
    applyEquippedCosmetics();

    return {
      refreshProfileHeader: refreshProfileHeader,
      refreshOpenModals: refreshOpenModals,
      applyEquippedCosmetics: applyEquippedCosmetics,
      showCoinToast: showCoinToast,
      openProfile: openProfile,
      openShop: openShop,
      openInventory: openInventory,
      openWallet: openWallet,
      getOpenPhase3Modal: getOpenPhase3Modal,
      closeConfirmModal: closeConfirmModal,
      closeAllPhase3Modals: closeAllPhase3Modals,
      isPurchasing: function () { return isPurchasing; },
    };
  }

  root.PrismPhase3UI = {
    createPhase3UI: createPhase3UI,
  };
})(typeof window !== 'undefined' ? window : globalThis);
