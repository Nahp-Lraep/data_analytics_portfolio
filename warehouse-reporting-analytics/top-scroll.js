(function () {
  'use strict';

  var SELECTOR = '.table-wrap, .chart-scroll';
  if (typeof ResizeObserver !== 'function' || typeof MutationObserver !== 'function') return;

  function isRowFlex(el) {
    var s = getComputedStyle(el);
    return /flex/.test(s.display) && !/column/.test(s.flexDirection);
  }

  function attach(el) {
    if (el.__topScroll || !el.parentNode) return;
    var anchor = isRowFlex(el.parentNode) ? el.parentNode : el;
    var bar = document.createElement('div');
    bar.className = 'top-scroll';
    bar.setAttribute('aria-hidden', 'true');
    bar.tabIndex = -1;
    bar.hidden = true;
    var inner = document.createElement('div');
    inner.className = 'top-scroll-inner';
    bar.appendChild(inner);
    anchor.parentNode.insertBefore(bar, anchor);
    el.classList.add('has-top-scroll');

    function update() {
      if (!el.isConnected) { cleanup(); return; }
      var visible = el.offsetWidth > 0;
      var overflow = el.scrollWidth - el.clientWidth > 1;
      bar.hidden = !(visible && overflow);
      if (bar.hidden) return;
      bar.style.width = el.clientWidth + 'px';
      bar.style.marginLeft = anchor === el ? '' : (el.getBoundingClientRect().left - anchor.getBoundingClientRect().left) + 'px';
      inner.style.width = el.scrollWidth + 'px';
      if (Math.abs(bar.scrollLeft - el.scrollLeft) >= 1) bar.scrollLeft = el.scrollLeft;
    }

    el.addEventListener('scroll', function () {
      if (Math.abs(bar.scrollLeft - el.scrollLeft) >= 1) bar.scrollLeft = el.scrollLeft;
    }, { passive: true });
    bar.addEventListener('scroll', function () {
      if (Math.abs(el.scrollLeft - bar.scrollLeft) >= 1) el.scrollLeft = bar.scrollLeft;
    }, { passive: true });

    var ro = new ResizeObserver(update);
    function observeChildren() {
      ro.observe(el);
      Array.prototype.forEach.call(el.children, function (c) { ro.observe(c); });
    }
    observeChildren();
    var mo = new MutationObserver(function () { observeChildren(); update(); });
    mo.observe(el, { childList: true });

    function cleanup() {
      ro.disconnect();
      mo.disconnect();
      if (bar.parentNode) bar.parentNode.removeChild(bar);
      el.__topScroll = null;
    }
    el.__topScroll = { update: update };
    update();
  }

  function scan(node) {
    if (node.nodeType !== 1) return;
    if (node.matches(SELECTOR)) attach(node);
    Array.prototype.forEach.call(node.querySelectorAll(SELECTOR), attach);
  }

  scan(document.body);
  new MutationObserver(function (records) {
    records.forEach(function (r) { Array.prototype.forEach.call(r.addedNodes, scan); });
  }).observe(document.body, { childList: true, subtree: true });
})();
