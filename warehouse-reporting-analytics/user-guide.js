(function () {
  'use strict';

  var ROUTE = '#user-guide';
  var page = document.getElementById('user-guide');
  if (!page || !window.WR) return;

  var sections = Array.prototype.slice.call(page.querySelectorAll('.ug-reveal'));
  var observer = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) e.target.classList.add('is-in');
      e.target.classList.toggle('is-playing', e.isIntersecting);
    });
  }, { threshold: 0.2 }) : null;

  function start() {
    sections.forEach(function (s) {
      s.classList.remove('is-in', 'is-playing');
      if (observer) observer.observe(s);
      else s.classList.add('is-in', 'is-playing');
    });
  }
  function stop() {
    if (observer) sections.forEach(function (s) { observer.unobserve(s); });
  }

  page.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ug-jump]');
    if (!a) return;
    e.preventDefault();
    var target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var title = target.querySelector('h2');
    if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
  });

  WR.registerReport(ROUTE, {
    main: page,
    title: 'User Guide',
    nav: ROUTE,
    onOpen: start,
    onClose: stop
  });
})();
