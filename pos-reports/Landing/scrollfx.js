
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window) || !window.requestAnimationFrame) return;
  root.classList.add("fx");

  function $(sel) {
    return document.querySelector(sel);
  }

  function all(sel) {
    return [].slice.call(document.querySelectorAll(sel));
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }


  var revealIO = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        revealIO.unobserve(en.target);
      });
    },
    { rootMargin: "0px 0px -12% 0px" }
  );

  function reveal(sel, from, delay, step) {
    all(sel).forEach(function (el, i) {
      el.classList.add("fx-reveal");
      el.setAttribute("data-fx-from", from);
      el.style.setProperty("--fx-delay", (delay || 0) + i * (step || 0) + "ms");
      revealIO.observe(el);
    });
  }

  all(".section__title, .cta__title").forEach(function (h) {
    var text = h.textContent.trim();
    h.setAttribute("aria-label", text);
    h.innerHTML = text
      .split(/\s+/)
      .map(function (w, i) {
        var safe = w.replace(/[&<>"]/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
        return '<span class="fx-word" aria-hidden="true"><span style="--i:' + i + '">' + safe + "</span></span>";
      })
      .join(" ");
  });

  reveal(".section__head", "up");
  reveal(".chips", "up", 140);
  reveal(".filters .recent:not(.saved)", "left", 80);
  reveal(".filters .recent.saved", "right", 200);
  reveal(".cta__box", "zoom");


  var grid = $("#grid");
  var tileIO = new IntersectionObserver(
    function (entries) {
      var k = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.style.animationDelay = k++ * 70 + "ms";
        en.target.classList.add("is-in");
        tileIO.unobserve(en.target);
      });
    },
    { rootMargin: "0px 0px -6% 0px" }
  );

  function watchTiles() {
    tileIO.disconnect();
    [].forEach.call(grid.querySelectorAll(".card:not(.is-in)"), function (c) {
      tileIO.observe(c);
    });
  }

  if (grid) {
    watchTiles();
    new MutationObserver(watchTiles).observe(grid, { childList: true });
  }


  all(".hero__stats dd").forEach(function (dd, i) {
    var end = parseInt(dd.textContent, 10);
    if (!(end > 0)) return;
    var start = performance.now() + 600 + i * 160;
    var dur = 1200;
    dd.textContent = "0";
    function tick(now) {
      var t = clamp01((now - start) / dur);
      dd.textContent = String(Math.round(end * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });


  var topbar = $(".topbar");
  var bar = document.createElement("div");
  bar.className = "fx-progress";
  bar.setAttribute("aria-hidden", "true");
  if (topbar) topbar.appendChild(bar);

  var hero = $(".hero");
  var heroGrid = $(".hero__grid");
  var heroGlow = $(".hero__glow");
  var heroCopy = $(".hero__copy");
  var cta = $(".cta__box");
  var parallaxOn = false;
  var touring = function () {
    return root.classList.contains("is-touring");
  };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }


  var RING = 2 * Math.PI * 27;
  var topBtn = document.createElement("button");
  topBtn.type = "button";
  topBtn.className = "fx-top";
  topBtn.setAttribute("aria-label", "Back to top");
  topBtn.title = "Back to top";
  topBtn.innerHTML =
    '<svg class="fx-top__ring" viewBox="0 0 60 60" aria-hidden="true"><circle class="fx-top__track" cx="30" cy="30" r="27"/>' +
    '<circle class="fx-top__bar" cx="30" cy="30" r="27" stroke-dasharray="' + RING.toFixed(1) + '" stroke-dashoffset="' + RING.toFixed(1) + '"/></svg>' +
    '<span class="fx-top__arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg></span>';
  document.body.appendChild(topBtn);
  var topBar = topBtn.querySelector(".fx-top__bar");
  topBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });


  var railItems = [
    { el: hero, label: "Top" },
    { el: $("#reports"), label: "Reports" },
    { el: $("#filters"), label: "My filters" },
    { el: $(".cta"), label: "User Guide" }
  ].filter(function (s) {
    return s.el;
  });
  var rail = document.createElement("nav");
  rail.className = "fx-rail";
  rail.setAttribute("aria-label", "Page sections");
  rail.innerHTML = railItems.map(function (s, i) {
    return '<button type="button" class="fx-rail__dot" data-rail="' + i + '" aria-label="' + esc(s.label) + '"><span>' + esc(s.label) + "</span></button>";
  }).join("");
  document.body.appendChild(rail);
  rail.addEventListener("click", function (e) {
    var b = e.target.closest("[data-rail]");
    if (!b) return;
    var s = railItems[+b.getAttribute("data-rail")];
    if (s.el === hero) window.scrollTo({ top: 0, behavior: "smooth" });
    else s.el.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  var railIO = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var i = railItems.map(function (s) {
          return s.el;
        }).indexOf(en.target);
        [].forEach.call(rail.children, function (b, k) {
          b.classList.toggle("is-on", k === i);
          if (k === i) b.setAttribute("aria-current", "true");
          else b.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  railItems.forEach(function (s) {
    railIO.observe(s.el);
  });


  function clearParallax() {
    [heroGrid, heroGlow, heroCopy].forEach(function (el) {
      if (el) {
        el.style.transform = "";
        el.style.opacity = "";
      }
    });
    if (hero) hero.style.removeProperty("--fx-gy");
    parallaxOn = false;
  }

  function update() {
    var y = window.pageYOffset;
    var vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;
    var progress = max > 0 ? clamp01(y / max) : 0;
    bar.style.transform = "scaleX(" + progress + ")";
    if (topbar) topbar.classList.toggle("is-scrolled", y > 8);

    topBtn.classList.toggle("is-on", hero ? y > hero.offsetHeight * 0.8 : y > 400);
    topBar.setAttribute("stroke-dashoffset", (RING * (1 - progress)).toFixed(1));


    if (root.classList.contains("is-touring")) {
      if (parallaxOn) clearParallax();
      return;
    }

    if (hero) {
      var h = hero.offsetHeight;
      if (y <= h) {
        var p = clamp01(y / h);
        parallaxOn = true;
        if (heroGrid) heroGrid.style.transform = "translate3d(0," + (y * 0.4).toFixed(1) + "px,0)";
        hero.style.setProperty("--fx-gy", (y * 0.4).toFixed(1) + "px");
        if (heroGlow) heroGlow.style.transform = "translate3d(0," + (y * -0.25).toFixed(1) + "px,0) scale(" + (1 + p * 0.5).toFixed(3) + ")";
        if (heroCopy) {
          heroCopy.style.transform = "translate3d(0," + (y * 0.22).toFixed(1) + "px,0)";
          heroCopy.style.opacity = String((1 - p * 0.9).toFixed(3));
        }
      }
    }

    if (cta) {
      var r = cta.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        var s = clamp01((vh - r.top) / (vh + r.height));
        cta.style.setProperty("--fx-sweep", (110 - s * 120).toFixed(1) + "%");
      }
    }
  }

  var queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      update();
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();


  if (grid && window.matchMedia("(hover: hover)").matches) {
    grid.addEventListener("pointermove", function (e) {
      var c = e.target.closest(".card");
      if (!c || c.classList.contains("is-disabled") || touring()) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty("--gx", (clamp01((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
      c.style.setProperty("--gy", (clamp01((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
    });
  }


  if (hero && window.matchMedia("(hover: hover)").matches) {
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px");
      hero.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");
      hero.classList.add("is-lit");
    });
    hero.addEventListener("pointerleave", function () {
      hero.classList.remove("is-lit");
    });
  }


  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href").slice(1);
    var target = id && id !== "top" ? document.getElementById(id) : null;
    if (id && id !== "top" && !target) return;
    e.preventDefault();
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();
