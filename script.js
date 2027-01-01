/* ==========================================================================
   LuauNotes — script.js
   Minimal progressive enhancement: mobile navigation, code copy buttons,
   and the category filter on the home page. The site works without JS.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Mobile navigation
     ------------------------------------------------------------------------ */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var nav = document.getElementById('site-nav');

  if (navToggle && nav) {
    var setNavOpen = function (open) {
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('is-open', open);
    };

    navToggle.addEventListener('click', function () {
      setNavOpen(navToggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a') : null;
      if (link) {
        setNavOpen(false);
      }
    });

    document.addEventListener('click', function (event) {
      if (
        nav.classList.contains('is-open') &&
        !nav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        setNavOpen(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setNavOpen(false);
        navToggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Copy buttons on code blocks
     ------------------------------------------------------------------------ */
  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();

    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (error) {
      ok = false;
    }

    document.body.removeChild(area);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return legacyCopy(text);
        }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function flashLabel(button, label, className) {
    if (!button.getAttribute('data-label')) {
      button.setAttribute('data-label', button.textContent);
    }
    if (button._resetTimer) {
      window.clearTimeout(button._resetTimer);
    }
    button.textContent = label;
    button.classList.remove('is-copied', 'is-failed');
    button.classList.add(className);

    button._resetTimer = window.setTimeout(function () {
      button.textContent = button.getAttribute('data-label');
      button.classList.remove('is-copied', 'is-failed');
    }, 1600);
  }

  var copyButtons = document.querySelectorAll('[data-copy]');
  Array.prototype.forEach.call(copyButtons, function (button) {
    button.addEventListener('click', function () {
      var block = button.closest ? button.closest('.code-block') : null;
      var code = block ? block.querySelector('pre code') : null;
      if (!code) {
        return;
      }
      copyText(code.textContent).then(function (ok) {
        if (ok) {
          flashLabel(button, 'Copied!', 'is-copied');
        } else {
          flashLabel(button, 'Press Ctrl+C', 'is-failed');
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     Category filter (home page)
     ------------------------------------------------------------------------ */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('.post-card[data-category]'));
  var filterStatus = document.getElementById('filter-status');

  if (filterButtons.length && cards.length) {
    var findButton = function (filter) {
      for (var i = 0; i < filterButtons.length; i += 1) {
        if (filterButtons[i].getAttribute('data-filter') === filter) {
          return filterButtons[i];
        }
      }
      return null;
    };

    var applyFilter = function (filter) {
      var shown = 0;
      cards.forEach(function (card) {
        var match = filter === 'all' || card.getAttribute('data-category') === filter;
        card.hidden = !match;
        if (match) {
          shown += 1;
        }
      });

      filterButtons.forEach(function (button) {
        var active = button.getAttribute('data-filter') === filter;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (filterStatus) {
        var activeButton = findButton(filter);
        var label = activeButton ? activeButton.textContent.trim() : filter;
        filterStatus.textContent =
          filter === 'all'
            ? 'Showing all ' + shown + ' guides'
            : 'Showing ' + shown + ' guide' + (shown === 1 ? '' : 's') + ' in ' + label;
      }
    };

    filterButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        applyFilter(button.getAttribute('data-filter'));
      });
    });

    // Deep link support: index.html#category=data
    var hash = window.location.hash;
    if (hash && hash.indexOf('category=') === 0) {
      var wanted = hash.replace('category=', '');
      if (findButton(wanted)) {
        applyFilter(wanted);
      }
    }
  }
})();
