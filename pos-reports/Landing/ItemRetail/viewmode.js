(function () {
  var KEY = "posreports.viewMode";
  var SESSION_KEY = "posreports.viewMode.visit";
  var PHONE_MAX = 760;
  var root = document.documentElement;
  var script = document.currentScript;
  var isReport = !!(script && script.hasAttribute("data-report"));

  var mobile = (function () {
    try {
      var touch = (navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && matchMedia("(pointer: coarse)").matches);
      var s = window.screen || {};
      return !!touch && Math.min(s.width || 9999, s.height || 9999) < 768;
    } catch (e) {
      return false;
    }
  })();

  if (mobile && !isReport) {
    var fromApp = false;
    try {
      fromApp = !!document.referrer && new URL(document.referrer).origin === location.origin;
    } catch (e) {
    }
    if (!fromApp) {
      try {
        sessionStorage.removeItem(SESSION_KEY);
      } catch (e) {
      }
    }
  }

  function stored() {
    try {
      var v = mobile ? sessionStorage.getItem(SESSION_KEY) : localStorage.getItem(KEY);
      return v === "phone" || v === "desktop" ? v : null;
    } catch (e) {
      return null;
    }
  }

  function auto() {
    if (mobile) return "phone";
    var w = Math.min(window.innerWidth || 9999, (window.screen && window.screen.width) || 9999);
    return w < PHONE_MAX ? "phone" : "desktop";
  }

  var mode = stored() || auto();
  root.setAttribute("data-view", mode);

  function set(m) {
    if (m !== "phone" && m !== "desktop") return;
    mode = m;
    try {
      if (mobile) sessionStorage.setItem(SESSION_KEY, m);
      else localStorage.setItem(KEY, m);
    } catch (e) {
    }
    root.setAttribute("data-view", m);
    try {
      window.dispatchEvent(new CustomEvent("posviewchange", { detail: m }));
    } catch (e) {
    }
    window.dispatchEvent(new Event("resize"));
  }

  window.addEventListener("resize", function () {
    if (stored()) return;
    var m = auto();
    if (m !== mode) {
      mode = m;
      root.setAttribute("data-view", m);
    }
  });

  window.POSView = {
    get: function () {
      return mode;
    },
    set: set,
    isPhone: function () {
      return mode === "phone";
    }
  };

  var noBar = document.createElement("style");
  noBar.id = "posview-scrollbar";
  noBar.textContent = "html{scrollbar-width:none;-ms-overflow-style:none}html::-webkit-scrollbar{display:none;width:0;height:0}";
  document.head.appendChild(noBar);

  if (!isReport) return;


  var P = 'html[data-view="phone"]';
  var css = [
    P + "{--zoom:1!important;--design-width:0px!important;--gutter:12px}",
    P + " body{min-width:0;font-size:14px}",
    "@media (min-width:600px){" + P + "{background:#c9d3e3}" + P + " body{max-width:430px;margin:0 auto;box-shadow:0 0 0 1px #b7c3d6,0 24px 60px -20px rgba(11,31,63,.45)}}",
    P + " .topbar{flex-wrap:wrap;gap:6px 10px;padding:8px 12px}",
    P + " .brand__logo{height:32px}",
    P + " .home-btn{width:44px;height:44px;margin-right:2px}",
    P + " .home-btn svg{width:30px;height:30px}",
    P + " .topbar__actions{flex:1 1 100%;flex-wrap:wrap;justify-content:space-between}",
    P + " .as-of{font-size:12px;white-space:normal}",
    P + " .titlebar__inner{flex-direction:column;align-items:stretch;gap:10px;padding:16px 12px 18px}",
    P + " .titlebar__title{font-size:24px}",
    P + " .titlebar__desc{padding-left:12px;font-size:13.5px}",
    P + " .titlebar__actions{flex-direction:row;margin-left:0}",
    P + " .hdr-btn{flex:1;min-width:0;height:40px}",
    P + " .filterbar{position:static;flex-wrap:wrap;gap:10px;padding:10px 12px}",
    P + " .filterbar__filters{flex:1 1 100%;grid-template-columns:1fr 1fr;gap:8px}",
    P + " .filterbar:not(.is-open) .filterbar__filters," + P + " .filterbar:not(.is-open) .filterbar__end{display:none}",
    P + " .filterbar__end{flex:1 1 100%;flex-wrap:wrap}",
    P + " .dd__panel{width:min(320px,calc(100vw - 24px))}",
    P + " .filterbar__filters>.dd:nth-child(2n) .dd__panel{left:auto;right:0}",
    P + " .dd__button{min-height:40px}",
    ".pv-filters{display:none}",
    P + " .pv-filters{display:flex;align-items:center;gap:8px;width:100%;height:42px;padding:0 14px;border:1px solid #c9d3e3;border-radius:10px;background:#fff;color:#0b1f3f;font:700 14px/1 inherit;cursor:pointer}",
    P + " .pv-filters svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
    P + " .pv-filters__n{margin-left:auto;padding:2px 9px;border-radius:999px;background:#0b1f3f;color:#fff;font-size:12px}",
    P + " .pv-filters__n:empty{display:none}",
    P + " .pv-filters__chev{transition:transform .15s}",
    P + " .filterbar.is-open .pv-filters__chev{transform:rotate(180deg)}",
    P + " .content{padding:12px 12px 28px}",
    P + " .report-note{font-size:12.5px}",
    P + " .t-toolbar{flex-wrap:wrap;gap:8px 12px}",
    P + " .t-wrap{height:calc(100vh - 140px);-webkit-overflow-scrolling:touch}",
    P + " .rm-body{grid-template-columns:1fr!important}",
    P + " .rm-card__head{flex-direction:column;align-items:flex-start;gap:6px;padding:12px 14px}",
    P + " .rh-bar{padding:8px 10px}",
    P + " .rh-chips{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:2px}",
    P + " .rh-chip{flex:none}",
    P + " .rm-map{padding:6px 4px 2px}",
    P + " .rw-key__body{gap:10px 18px}",
    P + " .ri-dialog{width:calc(100vw - 24px)}",
    P + " .tr-stats{flex-direction:column;gap:10px}",
    P + " .tr-stats .tr-stat{flex:none;min-width:0;flex-direction:column;gap:10px}",
    P + " .tr-stats .tr-stat__facts{width:auto;flex-direction:row;flex-wrap:wrap;gap:8px 20px;padding:10px 0 0;border-left:0;border-top:1px solid var(--line)}",
    P + " .tr-stats .tr-spark{max-width:none}",
    P + " .tr-head{flex-direction:column;align-items:flex-start;gap:10px;padding:14px 16px}",
    P + " .tr-legend{flex-wrap:wrap;gap:6px 16px}",
    P + " .tr-plot{padding:8px 6px 0!important}",
    P + " .comp.view-toggle{width:100%}",
    P + " .st-kpis{grid-template-columns:1fr 1fr;gap:8px}",
    P + " .st-kpi{padding:10px 12px 10px 14px}",
    P + " .st-kpi__value,"+ P + " .st-kpi.is-lead .st-kpi__value{font-size:19px}",
    P + " .st-kpi.is-lead," + P + " .st-kpi:nth-child(2){grid-column:1/-1}",
    P + " .st-head{flex-direction:column;align-items:flex-start;gap:10px;padding:14px 16px}",
    P + " .st-legend{justify-content:flex-start;gap:6px 16px}",
    P + " .st-body{grid-template-columns:1fr;gap:12px;padding:12px}",
    P + " .st-metrics{order:-1;flex-direction:row;flex-wrap:wrap;gap:6px}",
    P + " .st-metrics__title{flex:1 1 100%}",
    P + " .st-metrics__group{display:none}",
    P + " .st-metric{width:auto;flex:1 1 auto;min-height:36px;text-align:center}",
    P + " .st-metrics__what{flex:1 1 100%}",
    P + " .st-insights{padding:14px}",
    P + " .st-insights__list{grid-template-columns:1fr}",
    P + " .st-tip{min-width:0;max-width:calc(100% - 8px)}"
  ].join("\n");

  function addStyles() {
    var style = document.createElement("style");
    style.id = "posview-styles";
    style.textContent = css;
    document.head.appendChild(style);
  }

  function addFiltersButton() {
    var bar = document.querySelector(".filterbar");
    if (!bar || bar.querySelector(".pv-filters")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pv-filters";
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4L3 5z"/></svg>Filters' +
      '<span class="pv-filters__n" title="Filters in use"></span>' +
      '<svg class="pv-filters__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    bar.insertBefore(btn, bar.firstChild);
    btn.addEventListener("click", function () {
      var open = !bar.classList.contains("is-open");
      bar.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
    var n = btn.querySelector(".pv-filters__n");
    function count() {
      var c = bar.querySelectorAll(".dd.is-active").length;
      var t = c ? String(c) : "";
      if (n.textContent !== t) n.textContent = t;
    }
    count();
    if (window.MutationObserver) new MutationObserver(count).observe(bar, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  }

  addStyles();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addFiltersButton);
  else addFiltersButton();
})();
