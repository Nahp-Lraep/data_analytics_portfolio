(function () {
  var OFF_KEY = "posreports.fullscreenOff";
  var HOME_SELECTOR = "#home-btn, #homeBtn";

  var root = document.documentElement;
  var request = root.requestFullscreen || root.webkitRequestFullscreen;
  var enabled = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  var printTab = /op-print=/.test(location.hash);
  var asked = false;
  var leaving = false;

  function fsElement(doc) {
    return doc.fullscreenElement || doc.webkitFullscreenElement || null;
  }

  function turnedOff() {
    try { return sessionStorage.getItem(OFF_KEY) === "1"; } catch (e) { return false; }
  }

  var shell = (function () {
    try {
      if (window.parent === window) return null;
      var p = window.parent.POSFullscreen;
      return p && p.isShell && p.hasFrame(window) ? p : null;
    } catch (e) { return null; }
  })();

  function active() {
    return asked || !!fsElement(document) || !!(shell && shell.active());
  }

  if (shell) {
    window.POSFullscreen = { active: active, wasAuto: active, isShell: false };

    document.addEventListener("click", function (e) {
      var home = e.target.closest && e.target.closest(HOME_SELECTOR);
      if (home) {
        e.preventDefault();
        e.stopImmediatePropagation();
        shell.closeFrame();
        return;
      }
      if (!printTab) shell.requestFromFrame();
    }, true);

    shell.onLeave(function () {
      try { document.dispatchEvent(new Event("fullscreenchange")); } catch (e) {  }
    });

    document.addEventListener("DOMContentLoaded", function () {
      try {
        var parentDomo = window.parent.domo;
        if (window.domo && parentDomo && typeof parentDomo.navigate === "function") {
          window.domo.navigate = function (url, newWindow) {
            parentDomo.navigate(new URL(url, location.href).href, newWindow);
          };
        }
      } catch (e) {  }
    });
    return;
  }

  var frame = null, frameOnClose = null, leaveListeners = [];
  var isHome = !!(document.currentScript && document.currentScript.hasAttribute("data-home"));

  function ask() {
    if (!request || !enabled || printTab || fsElement(document) || turnedOff()) return;
    try {
      var r = request.call(root);
      asked = true;
      if (r && r.catch) r.catch(function () { asked = false; });
    } catch (e) { asked = false; }
  }

  function openInFrame(href, onClose) {
    if (!isHome || !active()) return false;
    closeFrame(true);
    frame = document.createElement("iframe");
    frame.className = "pos-report-frame";
    frame.title = "Report";
    frame.setAttribute("allow", "fullscreen");
    frame.setAttribute("allowfullscreen", "");
    frame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;margin:0;padding:0;" +
      "background:#fff;z-index:2147483000;display:block;";
    frameOnClose = onClose || null;
    root.style.overflow = "hidden";
    frame.addEventListener("load", function () { try { frame.contentWindow.focus(); } catch (e) {} });
    frame.src = href;
    document.body.appendChild(frame);
    return true;
  }

  function closeFrame(quiet) {
    if (!frame) return;
    var done = frameOnClose;
    frame.parentNode.removeChild(frame);
    frame = null;
    frameOnClose = null;
    leaveListeners = [];
    root.style.overflow = "";
    try { window.focus(); } catch (e) {}
    if (!quiet && done) { try { done(); } catch (e) { console.error(e); } }
  }

  window.POSFullscreen = {
    active: active,
    wasAuto: active,
    isShell: isHome,
    openInFrame: openInFrame,
    closeFrame: function () { closeFrame(false); },
    hasFrame: function (win) { return !!frame && frame.contentWindow === win; },
    requestFromFrame: ask,
    onLeave: function (fn) { leaveListeners.push(fn); }
  };

  if (!request || !enabled || printTab) return;

  document.addEventListener("click", ask, true);

  function markLeaving() { leaving = true; }
  window.addEventListener("beforeunload", markLeaving);
  window.addEventListener("pagehide", markLeaving);

  function onChange() {
    if (fsElement(document)) return;
    if (asked && !leaving) {
      try { sessionStorage.setItem(OFF_KEY, "1"); } catch (e) {  }
    }
    asked = false;
    var fns = leaveListeners;
    leaveListeners = [];
    fns.forEach(function (fn) { try { fn(); } catch (e) {  } });
  }
  document.addEventListener("fullscreenchange", onChange);
  document.addEventListener("webkitfullscreenchange", onChange);
})();
