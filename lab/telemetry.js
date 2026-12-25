(function () {
  const ENDPOINT = "https://app-factory-v3-edge.app-factory-v3-edge.workers.dev/v1/ping";

  function isAutomatedOrLocal() {
    if (typeof window === "undefined") return true;
    const h = window.location.hostname || "";
    if (h === "localhost" || h === "127.0.0.1" || window.location.protocol === "file:") return true;
    if (navigator.webdriver) return true;
    return false;
  }

  function getSourceTag() {
    try {
      const p = new URLSearchParams(window.location.search);
      const raw = (p.get("src") || p.get("utm_source") || "organic").toLowerCase().replace(/[^a-z0-9_-]/g, "");
      return (raw || "organic").slice(0, 16);
    } catch {
      return "organic";
    }
  }

  function detectMarket() {
    const lang = (navigator.language || "en-US").toUpperCase();
    if (lang.includes("JP") || lang.startsWith("JA")) return "JP";
    if (lang.includes("GB")) return "GB";
    if (lang.includes("CA")) return "CA";
    if (lang.includes("AU")) return "AU";
    return "US";
  }

  const firedOnce = new Set();

  function ping(labSlug, eventName, dedupeKey) {
    if (dedupeKey && firedOnce.has(dedupeKey)) return;
    if (dedupeKey) firedOnce.add(dedupeKey);
    if (isAutomatedOrLocal()) return;

    const src = getSourceTag();
    const variant = ("lab_" + labSlug + "_" + src).slice(0, 64);
    const payload = JSON.stringify({
      app_slug: "smoke-lab",
      event: eventName,
      market: detectMarket(),
      variant: variant,
    });

    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon(ENDPOINT, blob);
      } else {
        fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(function () {});
      }
    } catch {
      // ignore network failure
    }
  }

  function showToast(msg) {
    let el = document.getElementById("lab-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "lab-toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(function () {
      el.classList.remove("show");
    }, 2600);
  }

  window.SmokeLab = {
    init: function (labSlug) {
      ping(labSlug, "microsite_view", "view:" + labSlug);
    },
    trackUse: function (labSlug) {
      ping(labSlug, "core_action", "use:" + labSlug);
    },
    trackPaywall: function (labSlug) {
      ping(labSlug, "paywall_show", null);
    },
    trackIntent: function (labSlug) {
      ping(labSlug, "checkout_click", "intent:" + labSlug);
    },
    toast: showToast,
  };
})();
