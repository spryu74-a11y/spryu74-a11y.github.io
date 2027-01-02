/* ==========================================================================
   LuauNotes — robux-calculator.js
   Pure math for the Roblox Fee & DevEx Calculator, plus the small amount of
   UI wiring the page needs. No dependencies and no network calls.

   Rates checked against Roblox documentation (January 2, 2027):
   - Marketplace fee: 30% on Game Passes and Developer Products (creator 70%)
   - UGC avatar items on the Marketplace: 30% creator commission (base rate)
   - UGC avatar items sold inside a game you own: 70% (30% creator + 40% seller)
   - DevEx: $0.0038 standard (Sep 5, 2025+), $0.0054 US 18+ eligible
     (Jun 8, 2026+), $0.0035 legacy (pre-Sep 5, 2025); 30,000 R$ minimum.
   ========================================================================== */

(function (global, factory) {
  'use strict';

  var api = factory();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global && global.document) {
    api.init(global.document);
  }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var MIN_DEVEX_ROBUX = 30000;

  var DEVEX_RATES = {
    standard: { id: 'standard', perRobux: 0.0038, label: 'Standard', perRobuxText: '$0.0038' },
    us18: { id: 'us18', perRobux: 0.0054, label: 'US 18+ eligible', perRobuxText: '$0.0054' },
    legacy: { id: 'legacy', perRobux: 0.0035, label: 'Legacy', perRobuxText: '$0.0035' }
  };

  var SHARE_OPTIONS = {
    experience: { id: 'experience', creatorShare: 0.70, label: 'in-experience 70% share' },
    ugcMarketplace: { id: 'ugcMarketplace', creatorShare: 0.30, label: 'UGC Marketplace 30% share' }
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */

  function clampRobux(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) {
      return 0;
    }
    return n;
  }

  function clampShare(share) {
    var n = Number(share);
    if (!isFinite(n) || n <= 0 || n > 1) {
      return 0.70;
    }
    return n;
  }

  function clampRate(rate) {
    var n = Number(rate);
    if (!isFinite(n) || n < 0) {
      return 0.0038;
    }
    return n;
  }

  function roundTo(value, places) {
    var factor = Math.pow(10, places);
    return Math.round((value + 1e-9) * factor) / factor;
  }

  function addCommas(str) {
    var parts = String(str).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  function formatNumber(value) {
    var n = Number(value);
    if (!isFinite(n)) {
      n = 0;
    }
    var sign = n < 0 ? '-' : '';
    var rounded = roundTo(Math.abs(n), 2);
    var str = rounded.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
    return sign + addCommas(str);
  }

  function formatUsd(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) {
      n = 0;
    }
    if (n > 0 && n < 0.005) {
      return '$' + n.toFixed(4);
    }
    return '$' + addCommas(n.toFixed(2));
  }

  /* ------------------------------------------------------------------------
     Core math
     ------------------------------------------------------------------------ */

  // Forward: a player spends salePriceRobux. The creator keeps creatorShare
  // of it (0.70 or 0.30); Roblox keeps the rest. We also convert the creator's
  // Earned Robux to USD at perRobuxUsd.
  function calculateForward(salePriceRobux, creatorShare, perRobuxUsd) {
    var sale = clampRobux(salePriceRobux);
    var share = clampShare(creatorShare);
    var rate = clampRate(perRobuxUsd);

    var creatorRaw = sale * share;
    var feeRaw = sale - creatorRaw;

    return {
      mode: 'forward',
      salePrice: sale,
      creatorShare: share,
      feeShare: 1 - share,
      creatorRobux: roundTo(creatorRaw, 2),
      feeRobux: roundTo(feeRaw, 2),
      payoutUsd: roundTo(creatorRaw * rate, 2),
      eligible: creatorRaw >= MIN_DEVEX_ROBUX,
      remainingToMinimum: roundTo(Math.max(0, MIN_DEVEX_ROBUX - creatorRaw), 2),
      progressPct: Math.min(100, (creatorRaw / MIN_DEVEX_ROBUX) * 100)
    };
  }

  // Reverse: what whole-Robux price should you charge so that, after the fee,
  // you receive at least targetRobux? price = ceil(target / creatorShare).
  function calculateReverse(targetRobux, creatorShare, perRobuxUsd) {
    var target = clampRobux(targetRobux);
    var share = clampShare(creatorShare);
    var rate = clampRate(perRobuxUsd);

    var price = target === 0 ? 0 : Math.ceil(target / share - 1e-9);
    var creatorRaw = price * share;
    var feeRaw = price - creatorRaw;

    return {
      mode: 'reverse',
      target: target,
      price: price,
      salePrice: price,
      creatorShare: share,
      feeShare: 1 - share,
      creatorRobux: roundTo(creatorRaw, 2),
      feeRobux: roundTo(feeRaw, 2),
      overshoot: roundTo(Math.max(0, creatorRaw - target), 2),
      payoutUsd: roundTo(creatorRaw * rate, 2),
      targetUsd: roundTo(target * rate, 2),
      eligible: creatorRaw >= MIN_DEVEX_ROBUX,
      remainingToMinimum: roundTo(Math.max(0, MIN_DEVEX_ROBUX - creatorRaw), 2),
      progressPct: Math.min(100, (creatorRaw / MIN_DEVEX_ROBUX) * 100)
    };
  }

  /* ------------------------------------------------------------------------
     UI wiring
     ------------------------------------------------------------------------ */

  function init(doc) {
    var root = doc.getElementById('calculator');
    if (!root) {
      return;
    }

    var amountInput = doc.getElementById('calc-amount');
    var shareSelect = doc.getElementById('calc-share');
    var rateSelect = doc.getElementById('calc-rate');
    var modeButtons = root.querySelectorAll('[data-mode]');
    var presetButtons = root.querySelectorAll('[data-preset]');

    if (!amountInput || !shareSelect || !rateSelect) {
      return;
    }

    var amountLabel = doc.getElementById('calc-amount-label');
    var amountHint = doc.getElementById('calc-amount-hint');
    var resultLabel = doc.getElementById('calc-result-label');
    var resultNumber = doc.getElementById('calc-result-number');
    var resultSub = doc.getElementById('calc-result-sub');
    var rowPriceLabel = doc.getElementById('row-price-label');
    var rowPrice = doc.getElementById('row-price');
    var rowFeeLabel = doc.getElementById('row-fee-label');
    var rowFee = doc.getElementById('row-fee');
    var rowNetLabel = doc.getElementById('row-net-label');
    var rowNet = doc.getElementById('row-net');
    var rowUsdLabel = doc.getElementById('row-usd-label');
    var rowUsd = doc.getElementById('row-usd');
    var devexBox = doc.getElementById('calc-devex');
    var devexStatus = doc.getElementById('calc-devex-status');
    var progressBar = doc.getElementById('calc-progress');
    var progressFill = doc.getElementById('calc-progress-fill');
    var progressPct = doc.getElementById('calc-progress-pct');
    var progressAmount = doc.getElementById('calc-progress-amount');

    var mode = 'forward';

    function setText(el, text) {
      if (el) {
        el.textContent = text;
      }
    }

    function currentShare() {
      return SHARE_OPTIONS[shareSelect.value] || SHARE_OPTIONS.experience;
    }

    function currentRate() {
      return DEVEX_RATES[rateSelect.value] || DEVEX_RATES.standard;
    }

    function updatePresetState(amount) {
      Array.prototype.forEach.call(presetButtons, function (button) {
        var preset = Number(button.getAttribute('data-preset'));
        button.classList.toggle('is-active', amount > 0 && preset === amount);
      });
    }

    function render() {
      var amount = clampRobux(amountInput.value);
      var share = currentShare();
      var rate = currentRate();
      var feePct = Math.round((1 - share.creatorShare) * 100);
      var sharePct = Math.round(share.creatorShare * 100);

      var result = mode === 'forward'
        ? calculateForward(amount, share.creatorShare, rate.perRobux)
        : calculateReverse(amount, share.creatorShare, rate.perRobux);

      if (mode === 'forward') {
        setText(resultLabel, 'You receive');
        setText(resultNumber, formatNumber(result.creatorRobux));
        setText(resultSub, 'after Roblox’s ' + feePct + '% marketplace fee on ' + formatNumber(result.salePrice) + ' R$');

        setText(rowPriceLabel, 'Player pays (sale price)');
        setText(rowPrice, formatNumber(result.salePrice) + ' R$');
        setText(rowFeeLabel, 'Roblox marketplace fee (' + feePct + '%)');
        setText(rowFee, '−' + formatNumber(result.feeRobux) + ' R$');
        setText(rowNetLabel, 'You receive (' + sharePct + '%)');
        setText(rowNet, formatNumber(result.creatorRobux) + ' R$');
      } else {
        var roundNote = result.overshoot > 0 ? ' (rounded up to a whole Robux)' : '';
        setText(resultLabel, 'Price to charge');
        setText(resultNumber, formatNumber(result.price));
        setText(resultSub, 'to receive ' + formatNumber(result.target) + ' R$ after the ' + feePct + '% fee' + roundNote);

        setText(rowPriceLabel, 'Price to charge (player pays)');
        setText(rowPrice, formatNumber(result.price) + ' R$');
        setText(rowFeeLabel, 'Roblox marketplace fee (' + feePct + '%)');
        setText(rowFee, '−' + formatNumber(result.feeRobux) + ' R$');
        setText(rowNetLabel, 'You receive (' + sharePct + '%)');
        setText(rowNet, formatNumber(result.creatorRobux) + ' R$');
      }

      setText(rowUsdLabel, 'DevEx value at ' + rate.label + ' (' + rate.perRobuxText + '/R$)');
      setText(rowUsd, formatUsd(result.payoutUsd));

      var pct = result.progressPct;
      if (devexBox) {
        devexBox.classList.toggle('is-eligible', result.eligible);
      }
      if (result.eligible) {
        setText(devexStatus, 'You have reached the 30,000 R$ DevEx minimum. At the ' + rate.label + ' rate (' + rate.perRobuxText + ' per R$), these ' + formatNumber(result.creatorRobux) + ' R$ are worth ' + formatUsd(result.payoutUsd) + '.');
      } else {
        setText(devexStatus, 'You need ' + formatNumber(result.remainingToMinimum) + ' more Earned Robux to reach the 30,000 R$ DevEx minimum.');
      }
      if (progressFill) {
        progressFill.style.width = (result.eligible ? 100 : Math.max(0, Math.min(100, pct))).toFixed(2) + '%';
      }
      if (progressBar) {
        progressBar.setAttribute('aria-valuenow', String(Math.min(MIN_DEVEX_ROBUX, Math.round(result.creatorRobux))));
      }
      setText(progressPct, (result.eligible ? '100' : pct.toFixed(pct > 0 && pct < 10 ? 1 : 0)) + '% of 30,000 R$');
      setText(progressAmount, formatNumber(result.creatorRobux) + ' / 30,000 R$');

      updatePresetState(amount);
    }

    function setMode(next) {
      mode = next === 'reverse' ? 'reverse' : 'forward';
      Array.prototype.forEach.call(modeButtons, function (button) {
        var active = button.getAttribute('data-mode') === mode;
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
        button.classList.toggle('is-active', active);
      });
      if (amountLabel) {
        amountLabel.textContent = mode === 'forward' ? 'Sale price (Robux)' : 'Target payout (Robux)';
      }
      if (amountHint) {
        amountHint.textContent = mode === 'forward'
          ? 'The Robux a player spends on your Game Pass, Developer Product or item.'
          : 'The Earned Robux you want to receive after Roblox takes its fee.';
      }
      render();
    }

    amountInput.addEventListener('input', render);
    amountInput.addEventListener('change', function () {
      if (amountInput.value !== '' && (!isFinite(Number(amountInput.value)) || Number(amountInput.value) < 0)) {
        amountInput.value = '0';
      }
      render();
    });
    shareSelect.addEventListener('change', render);
    rateSelect.addEventListener('change', render);

    Array.prototype.forEach.call(modeButtons, function (button) {
      button.addEventListener('click', function () {
        setMode(button.getAttribute('data-mode'));
      });
    });

    Array.prototype.forEach.call(presetButtons, function (button) {
      button.addEventListener('click', function () {
        amountInput.value = button.getAttribute('data-preset');
        render();
      });
    });

    setMode('forward');
  }

  return {
    MIN_DEVEX_ROBUX: MIN_DEVEX_ROBUX,
    DEVEX_RATES: DEVEX_RATES,
    SHARE_OPTIONS: SHARE_OPTIONS,
    clampRobux: clampRobux,
    formatNumber: formatNumber,
    formatUsd: formatUsd,
    calculateForward: calculateForward,
    calculateReverse: calculateReverse,
    init: init
  };
});
