
var TOUR_STEPS = [
  {
    target: ".hero__copy",
    title: "Welcome to POS Reports",
    text: "Here's a quick look around this page in a few stops. Use Next, or the arrow keys on a computer."
  },
  {
    target: ".viewtoggle",
    title: "Desktop or Phone view",
    text: "Pick how reports are laid out. Every report you open follows the view you choose here."
  },
  {
    target: ".nav",
    title: "Jump to a section",
    text: "These links take you straight to the Report Library, your filters, or the User Guide."
  },
  {
    target: "#chips",
    title: "Browse by category",
    text: "Show only the reports in one category, like Members or Item Pricing. A report can be in more than one."
  },
  {
    target: ".grid .card[data-index]:not(.is-disabled)",
    title: "Open a report",
    text: "Click a tile to open its report. On a computer, rest your mouse on a tile for a moment to see a live preview first."
  },
  {
    target: ".filters .recent:not(.saved)",
    title: "Recent filters",
    text: "Filters you apply in a report land here. Click one to reopen that report with the same filter."
  },
  {
    target: ".filters .recent.saved",
    title: "Saved filters",
    text: "Click the ☆ on a recent filter to keep it here. Saved filters stay until you remove them."
  },
  {
    target: ".cta__box",
    title: "Want more detail?",
    text: "The User Guide covers each feature step by step, including the filters and the Region Map. That's the tour!"
  }
];

var tour = {
  steps: [],
  i: 0,
  root: null,
  ring: null,
  card: null,
  side: "below",
  settled: false,
  settleTimer: null,
  frame: 0,
  opener: null,
  lastTouchPress: 0
};

var TOUR_GAP = 14;

function tourReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function tourVisible(el) {
  if (!el) return false;
  var r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

function buildTour() {
  var root = document.createElement("div");
  root.className = "tour";
  root.innerHTML =
    '<div class="tour__shield"></div>' +
    '<div class="tour__ring" aria-hidden="true"><span class="tour__beacon"></span></div>' +
    '<div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" tabindex="-1">' +
    '<div class="tour-card__head">' +
    '<div class="tour-card__heading"><span class="tour-card__step" id="tour-step"></span><h3 class="tour-card__title" id="tour-title"></h3></div>' +
    '<button type="button" class="tour-card__close" data-tour-act="close" aria-label="End tour" title="End tour">×</button>' +
    "</div>" +
    '<p class="tour-card__text" id="tour-text"></p>' +
    '<div class="tour-card__foot">' +
    '<span class="tour-card__dots" id="tour-dots" aria-hidden="true"></span>' +
    '<span class="tour-card__nav">' +
    '<button type="button" class="tour-card__btn" data-tour-act="back">Back</button>' +
    '<button type="button" class="tour-card__btn tour-card__btn--next" data-tour-act="next" id="tour-next">Next</button>' +
    "</span></div></div>";
  document.body.appendChild(root);
  tour.root = root;
  tour.ring = root.querySelector(".tour__ring");
  tour.card = root.querySelector(".tour-card");

  function act(name) {
    if (name === "close") endTour();
    else if (name === "back") showTourStep(tour.i - 1);
    else if (name === "next") {
      if (tour.i >= tour.steps.length - 1) endTour();
      else showTourStep(tour.i + 1);
    }
  }

  [].forEach.call(root.querySelectorAll("[data-tour-act]"), function (btn) {
    var name = btn.getAttribute("data-tour-act");
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (Date.now() - tour.lastTouchPress < 700) return;
      act(name);
    });
    var start = null;
    btn.addEventListener("touchstart", function (e) {
      var p = e.changedTouches[0];
      start = { x: p.clientX, y: p.clientY };
    }, { passive: true });
    btn.addEventListener("touchend", function (e) {
      var p = e.changedTouches[0];
      var s = start;
      start = null;
      if (!s || Math.abs(p.clientX - s.x) > 12 || Math.abs(p.clientY - s.y) > 12) return;
      tour.lastTouchPress = Date.now();
      if (e.cancelable) e.preventDefault();
      act(name);
    });
  });

  return root;
}

function startTour(opener) {
  tour.steps = TOUR_STEPS.map(function (s) {
    return { def: s, el: document.querySelector(s.target) };
  }).filter(function (s) {
    return tourVisible(s.el);
  });
  if (!tour.steps.length) return;
  if (!tour.root) buildTour();
  if (typeof hidePreview === "function") hidePreview();
  tour.opener = opener || null;
  tour.root.hidden = false;
  document.documentElement.classList.add("is-touring");
  window.dispatchEvent(new Event("scroll"));
  window.addEventListener("scroll", onTourMove, { passive: true });
  window.addEventListener("resize", onTourMove);
  document.addEventListener("keydown", onTourKey);
  showTourStep(0);
}

function endTour() {
  if (!tour.root || tour.root.hidden) return;
  tour.root.hidden = true;
  document.documentElement.classList.remove("is-touring");
  window.dispatchEvent(new Event("scroll"));
  window.removeEventListener("scroll", onTourMove);
  window.removeEventListener("resize", onTourMove);
  document.removeEventListener("keydown", onTourKey);
  clearTimeout(tour.settleTimer);
  cancelAnimationFrame(tour.frame);
  if (tour.opener && document.contains(tour.opener)) {
    try {
      tour.opener.focus({ preventScroll: true });
    } catch (e) {}
  }
}

function onTourKey(e) {
  if (e.key === "Escape") endTour();
  else if (e.key === "ArrowRight") {
    e.preventDefault();
    if (tour.i < tour.steps.length - 1) showTourStep(tour.i + 1);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    if (tour.i > 0) showTourStep(tour.i - 1);
  }
}

function showTourStep(i) {
  if (i < 0 || i >= tour.steps.length) return;
  tour.i = i;
  var step = tour.steps[i];
  var last = i === tour.steps.length - 1;

  tour.card.querySelector("#tour-step").textContent = "Step " + (i + 1) + " of " + tour.steps.length;
  tour.card.querySelector("#tour-title").textContent = step.def.title;
  tour.card.querySelector("#tour-text").textContent = step.def.text;
  tour.card.querySelector('[data-tour-act="back"]').disabled = i === 0;
  tour.card.querySelector("#tour-next").textContent = last ? "Finish" : "Next";
  tour.card.querySelector("#tour-dots").innerHTML = tour.steps
    .map(function (s, k) {
      return '<i class="' + (k === i ? "is-on" : k < i ? "is-done" : "") + '"></i>';
    })
    .join("");

  tour.settled = false;
  tour.card.classList.remove("is-shown");
  scrollToTarget(step.el);
  placeTour();
  waitForSettle();
}

function scrollToTarget(el) {
  if (el.closest(".topbar")) return;
  var r = el.getBoundingClientRect();
  var vh = document.documentElement.clientHeight;
  var bar = document.querySelector(".topbar");
  var barH = bar ? bar.getBoundingClientRect().height : 0;
  var offset = tourDocked()
    ? barH + 24
    : Math.max(barH + 24, (vh - r.height) / 2 - (r.height < vh / 3 ? 90 : 0));
  var top = Math.max(0, r.top + window.pageYOffset - offset);
  if (Math.abs(top - window.pageYOffset) < 4) return;
  window.scrollTo({ top: top, behavior: tourReducedMotion() ? "auto" : "smooth" });
}

function waitForSettle() {
  clearTimeout(tour.settleTimer);
  tour.settleTimer = setTimeout(function () {
    tour.settled = true;
    chooseSide();
    placeTour();
    tour.card.classList.add("is-shown");
    try {
      tour.card.focus({ preventScroll: true });
    } catch (e) {}
  }, 260);
}

function onTourMove() {
  if (!tour.settled) waitForSettle();
  cancelAnimationFrame(tour.frame);
  tour.frame = requestAnimationFrame(placeTour);
}

function tourDocked() {
  return document.documentElement.clientWidth < 600;
}

function chooseSide() {
  var el = tour.steps[tour.i].el;
  var r = el.getBoundingClientRect();
  var vw = document.documentElement.clientWidth;
  var vh = document.documentElement.clientHeight;
  var cw = tour.card.offsetWidth;
  var ch = tour.card.offsetHeight;
  if (tourDocked()) tour.side = "dock";
  else if (vh - r.bottom >= ch + TOUR_GAP + 12) tour.side = "below";
  else if (r.top >= ch + TOUR_GAP + 80) tour.side = "above";
  else if (vw - r.right >= cw + TOUR_GAP + 12) tour.side = "right";
  else if (r.left >= cw + TOUR_GAP + 12) tour.side = "left";
  else tour.side = "inside";
}

function placeTour() {
  if (!tour.root || tour.root.hidden) return;
  var el = tour.steps[tour.i].el;
  var r = el.getBoundingClientRect();
  var pad = 8;

  var ring = tour.ring.style;
  ring.left = r.left - pad + "px";
  ring.top = r.top - pad + "px";
  ring.width = r.width + pad * 2 + "px";
  ring.height = r.height + pad * 2 + "px";

  if (!tour.settled) return;
  var vw = document.documentElement.clientWidth;
  var vh = document.documentElement.clientHeight;
  var card = tour.card;
  card.classList.toggle("is-docked", tour.side === "dock");
  if (tour.side === "dock") {
    card.style.left = card.style.top = "";
    return;
  }
  var cw = card.offsetWidth;
  var ch = card.offsetHeight;
  var left, top;
  if (tour.side === "below" || tour.side === "above") {
    left = r.left + r.width / 2 - cw / 2;
    top = tour.side === "below" ? r.bottom + pad + TOUR_GAP : r.top - pad - TOUR_GAP - ch;
  } else if (tour.side === "right" || tour.side === "left") {
    left = tour.side === "right" ? r.right + pad + TOUR_GAP : r.left - pad - TOUR_GAP - cw;
    top = r.top + r.height / 2 - ch / 2;
  } else {
    left = r.right - cw - 16;
    top = Math.min(r.bottom, vh) - ch - 16;
  }
  card.style.left = Math.max(12, Math.min(left, vw - cw - 12)) + "px";
  card.style.top = Math.max(12, Math.min(top, vh - ch - 12)) + "px";
}

document.addEventListener("click", function (e) {
  var t = e.target.closest && e.target.closest("[data-tour]");
  if (t) startTour(t);
});
