// Tiny self-contained transport: elements carry `data-action="METHOD /url"`;
// on their trigger event we POST (optionally with a value), then swap every
// returned top-level element into the DOM element sharing its id. No build
// step, no third-party runtime — the server renders all HTML.
(function () {
  "use strict";

  function valueOf(el) {
    if (el.type === "checkbox") return el.checked ? "true" : "false";
    if ("value" in el) return el.value;
    return "";
  }

  function applySwaps(html) {
    if (!html || !html.trim()) return;
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.body.querySelectorAll(":scope > [id]").forEach((node) => {
      const target = document.getElementById(node.id);
      if (target) target.replaceWith(node);
    });
    const ta = document.getElementById("answer-draft");
    if (ta) {
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    }
  }

  async function send(el) {
    const [method, rawUrl] = (el.dataset.action || "").split(/\s+/);
    if (!method || !rawUrl) return;

    if (el.dataset.confirm && !window.confirm(el.dataset.confirm)) return;

    // Row selection: give instant highlight feedback before the round-trip.
    if (el.classList.contains("qa-row")) {
      document.querySelectorAll(".qa-row.is-selected").forEach((r) => r.classList.remove("is-selected"));
      el.classList.add("is-selected");
    }
    // Segmented tabs own their active state client-side.
    if (el.classList.contains("tab")) {
      el.parentElement.querySelectorAll(".tab").forEach((t) => t.classList.remove("is-on"));
      el.classList.add("is-on");
    }

    const opts = { method: method.toUpperCase() };
    let url = rawUrl;

    if (url.includes("$value")) {
      url = url.replace("$value", encodeURIComponent(valueOf(el)));
    } else if (el.dataset.valueFrom || "value" in el || el.type === "checkbox") {
      const source = el.dataset.valueFrom ? document.querySelector(el.dataset.valueFrom) : el;
      const carriesValue = el.dataset.valueFrom || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
      if (carriesValue && source) {
        opts.headers = { "Content-Type": "application/x-www-form-urlencoded" };
        opts.body = "value=" + encodeURIComponent(valueOf(source));
      }
    }

    const res = await fetch(url, opts);
    if (res.status === 204) return;
    applySwaps(await res.text());
  }

  // Debounced dispatch for typing.
  const timers = new WeakMap();
  function dispatch(el) {
    const delay = parseInt(el.dataset.debounce || "0", 10);
    if (!delay) return void send(el);
    clearTimeout(timers.get(el));
    timers.set(el, setTimeout(() => send(el), delay));
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el || (el.dataset.trigger && el.dataset.trigger !== "click")) return;
    e.preventDefault();
    send(el);
  });

  document.addEventListener("input", (e) => {
    const el = e.target.closest("[data-action]");
    if (el && el.dataset.trigger === "input") dispatch(el);
  });

  document.addEventListener("change", (e) => {
    const el = e.target.closest("[data-action]");
    if (el && el.dataset.trigger === "change") send(el);
  });

  // ---------- keyboard shortcuts ----------
  const help = () => document.getElementById("help");
  const clickIf = (sel) => {
    const el = document.querySelector(sel);
    if (el) el.click();
  };

  function moveSelection(delta) {
    const rows = [...document.querySelectorAll("#list .qa-row")];
    if (!rows.length) return;
    let idx = rows.findIndex((r) => r.classList.contains("is-selected"));
    const next = idx < 0 ? 0 : Math.min(rows.length - 1, Math.max(0, idx + delta));
    rows[next].click();
    rows[next].scrollIntoView({ block: "nearest" });
  }

  document.addEventListener("keydown", (e) => {
    const dlg = help();
    const inField = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ""));

    if (e.key === "Escape") {
      if (dlg && dlg.open) return; // native close handles it
      clickIf('[data-action="post /cancel-edit"]');
      return;
    }
    if (e.key === "?") { e.preventDefault(); dlg.open ? dlg.close() : dlg.showModal(); return; }
    if (dlg && dlg.open) return;
    if (e.key === "/") { e.preventDefault(); const s = document.querySelector(".search-input"); if (s) s.focus(); return; }
    if (inField || e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "j" || e.key === "ArrowDown") { e.preventDefault(); moveSelection(1); }
    else if (e.key === "k" || e.key === "ArrowUp") { e.preventDefault(); moveSelection(-1); }
    else if (e.key >= "1" && e.key <= "5") {
      const opts = document.querySelectorAll("[data-verdict]");
      const btn = opts[parseInt(e.key, 10) - 1];
      if (btn) btn.click();
    }
    else if (e.key === "f") clickIf('[data-act="flag"]');
    else if (e.key === "d") clickIf('[data-act="done"]');
    else if (e.key === "e") clickIf('[data-act="edit"]');
  });
})();
