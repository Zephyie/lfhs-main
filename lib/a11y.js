/* LFHS Academic Hub — Unified Focus Trap & Escape Stack Helpers */
(function (global) {
  'use strict';

  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function trapKeydown(container, e) {
    if (!container || e.key !== 'Tab') return;
    var nodes = Array.prototype.slice.call(container.querySelectorAll(FOCUSABLE)).filter(function (el) {
      return el.offsetParent !== null || el.getClientRects().length > 0;
    });
    if (!nodes.length) return;
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function bindDialogTrap(container) {
    if (!container || container.dataset.trapBound) return;
    container.dataset.trapBound = '1';
    container.addEventListener('keydown', function (e) {
      trapKeydown(container, e);
    });
  }

  global.LFHSA11y = {
    trapKeydown: trapKeydown,
    bindDialogTrap: bindDialogTrap
  };
})(window);
