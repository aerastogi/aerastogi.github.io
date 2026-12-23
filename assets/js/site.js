/* Learning Workspace — interactions. No dependencies. */
(function () {
  "use strict";

  /* ---------- theme ---------- */
  var root = document.documentElement;
  var KEY = "lw-theme";
  function setTheme(t) {
    root.setAttribute("data-theme", t);
    try { localStorage.setItem(KEY, t); } catch (e) {}
    var b = document.querySelector(".theme-btn");
    if (b) { b.textContent = t === "dark" ? "☾" : "☀"; b.setAttribute("aria-label", "Switch to " + (t === "dark" ? "light" : "dark") + " theme"); }
  }
  var saved;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  setTheme(saved || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

  document.addEventListener("click", function (e) {
    var t = e.target.closest(".theme-btn");
    if (t) setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  /* ---------- copy code ---------- */
  document.querySelectorAll(".codeblock").forEach(function (cb) {
    var btn = document.createElement("button");
    btn.className = "copy-btn";
    btn.type = "button";
    btn.textContent = "Copy";
    btn.addEventListener("click", function () {
      var code = cb.querySelector("code");
      if (!code) return;
      var done = function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy"; }, 1500); };
      if (navigator.clipboard) { navigator.clipboard.writeText(code.innerText).then(done, done); }
      else {
        var ta = document.createElement("textarea");
        ta.value = code.innerText; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (err) {}
        document.body.removeChild(ta); done();
      }
    });
    cb.appendChild(btn);
  });

  /* ---------- audience lens tabs ---------- */
  document.querySelectorAll(".lens").forEach(function (lens) {
    var tabs = lens.querySelectorAll(".lens-tabs button");
    var panels = lens.querySelectorAll(".lens-panel");
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t, j) { t.setAttribute("aria-selected", String(i === j)); });
        panels.forEach(function (p, j) { p.hidden = i !== j; });
      });
      tab.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = tabs[(i + d + tabs.length) % tabs.length];
        n.focus(); n.click();
      });
    });
  });

  /* ---------- reading progress ---------- */
  var bar = document.querySelector(".progress");
  if (bar) {
    var tick = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + "%";
    };
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick); tick();
  }

  /* ---------- rail: build from h2 + scroll spy ---------- */
  var rail = document.querySelector(".doc-rail ol.toc");
  var body = document.querySelector(".doc-body");
  if (rail && body) {
    var heads = Array.prototype.slice.call(body.querySelectorAll("h2[id]"));
    heads.forEach(function (h) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = "#" + h.id;
      a.textContent = h.textContent.replace(/\s*¶\s*$/, "");
      li.appendChild(a); rail.appendChild(li);
    });
    var links = Array.prototype.slice.call(rail.querySelectorAll("a"));
    if ("IntersectionObserver" in window && heads.length) {
      var seen = {};
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { seen[en.target.id] = en.isIntersecting; });
        var active = null;
        for (var i = 0; i < heads.length; i++) {
          if (heads[i].getBoundingClientRect().top <= 140) active = heads[i].id;
        }
        if (!active) { for (var k in seen) { if (seen[k]) { active = k; break; } } }
        links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + active); });
      }, { rootMargin: "-120px 0px -65% 0px", threshold: [0, 1] });
      heads.forEach(function (h) { io.observe(h); });
    }
  }

  /* ---------- animated bars when scrolled into view ---------- */
  var fills = document.querySelectorAll(".bar-fill[data-pct]");
  if (fills.length) {
    var run = function (el) { el.style.width = el.getAttribute("data-pct") + "%"; };
    if ("IntersectionObserver" in window) {
      var bo = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { run(e.target); bo.unobserve(e.target); } });
      }, { threshold: .2 });
      fills.forEach(function (f) { bo.observe(f); });
    } else { fills.forEach(run); }
  }

  /* ---------- deep-link into a closed <details> ---------- */
  function openHash() {
    if (!location.hash) return;
    var el = document.querySelector(location.hash);
    if (!el) return;
    var d = el.closest("details");
    while (d) { d.open = true; d = d.parentElement && d.parentElement.closest("details"); }
  }
  window.addEventListener("hashchange", openHash); openHash();
})();

/* ---------- story: "what would you do?" ---------- */
(function () {
  document.querySelectorAll(".choose").forEach(function (box) {
    var verdict = box.querySelector(".verdict");
    box.querySelectorAll(".opt").forEach(function (opt) {
      opt.addEventListener("click", function () {
        box.querySelectorAll(".opt").forEach(function (o) {
          var right = o.getAttribute("data-right") === "1";
          o.setAttribute("data-state", right ? "right" : "wrong");
          o.querySelector(".mk").textContent = right ? "✓" : "✕";
        });
        if (verdict) verdict.hidden = false;
        box.querySelectorAll(".opt").forEach(function (o) { o.disabled = true; });
      });
    });
  });
})();

/* ------------------------------------------------------------------
   Cross-page navigation, injected at runtime from assets/js/manifest.js.

   Story pages contain NOTHING about any other story, so publishing a new
   one never invalidates an already-published page. The manifest is the
   only shared file that changes.
   ------------------------------------------------------------------ */
(function () {
  "use strict";
  var doc = document.querySelector(".doc[data-slug]");
  var man = window.LW_MANIFEST;
  if (!doc || !man || !man.stories) return;

  var slug = doc.getAttribute("data-slug");
  var all = man.stories;
  var me = null, i;
  for (i = 0; i < all.length; i++) { if (all[i].slug === slug) { me = all[i]; break; } }
  if (!me) return;

  var live = all.filter(function (s) { return s.pub; });
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  /* --- breadcrumb id + the "Track N · story M" marker --- */
  var idEl = doc.querySelector('[data-lw="id"]');
  if (idEl) idEl.textContent = me.id;
  var mk = doc.querySelector('[data-lw="marker"]');
  if (mk) mk.textContent = "\uD83E\uDDED Track " + me.trackN + " \u00b7 story " + me.id.split(".")[1];

  /* --- the track rail --- */
  var rail = doc.querySelector('[data-lw="rail"]');
  if (rail) {
    rail.innerHTML = all.filter(function (s) { return s.trackN === me.trackN; })
      .map(function (s) {
        if (!s.pub && s.slug !== slug) {
          return '<li><span class="soon">' + s.id + " &nbsp;" + esc(s.title) +
                 "<em>soon</em></span></li>";
        }
        return '<li><a href="' + s.file + '"' + (s.slug === slug ? ' class="on"' : "") +
               ">" + s.id + " &nbsp;" + esc(s.title) + "</a></li>";
      }).join("");
  }

  /* --- prev / next, chained through published stories only --- */
  var pager = doc.querySelector('[data-lw="pager"]');
  if (pager) {
    var at = -1;
    for (i = 0; i < live.length; i++) { if (live[i].slug === slug) { at = i; break; } }
    var prev = at > 0 ? live[at - 1] : null;
    var nxt = at >= 0 && at + 1 < live.length ? live[at + 1] : null;
    var h = "";
    h += prev
      ? '<a class="pv" href="' + prev.file + '"><span class="dir">\u2190 Previous</span>' +
        '<span class="ttl">' + esc(prev.title) + "</span></a>"
      : '<span class="sp"></span>';
    h += nxt
      ? '<a class="nx" href="' + nxt.file + '"><span class="dir">Next \u2192</span>' +
        '<span class="ttl">' + esc(nxt.title) + "</span></a>"
      : '<a class="nx" href="index.html"><span class="dir">Finish \u2192</span>' +
        '<span class="ttl">Back to the learning journey</span></a>';
    pager.innerHTML = h;
  }

  /* --- related stories, filtered to what is published --- */
  var relBox = doc.querySelector('[data-lw="related"]');
  var rels = (man.relations || {})[slug] || [];
  if (relBox && rels.length) {
    var by = {};
    all.forEach(function (s) { by[s.slug] = s; });
    var cards = rels.map(function (r) {
      var o = by[r[0]];
      if (!o || !o.pub) return "";
      return '<a class="rel-card" href="' + o.file + '">' +
             '<span class="rid">' + o.id + "</span>" +
             '<span class="rtt">' + esc(o.title) + "</span>" +
             '<span class="rwhy">' + esc(r[1]) + "</span></a>";
    }).join("");
    if (cards) {
      relBox.querySelector(".rel-grid").innerHTML = cards;
      relBox.hidden = false;
    }
  }

  /* --- an in-body link to a story that is not published yet --- */
  var liveFiles = {};
  live.forEach(function (s) { liveFiles[s.file] = 1; });
  doc.querySelectorAll('.doc-body a[href$=".html"]').forEach(function (a) {
    var href = a.getAttribute("href") || "";
    if (href.indexOf("/") >= 0 || href.indexOf("#") === 0) return;
    var f = href.replace(/#.*$/, "");
    if (f === "index.html" || liveFiles[f]) return;
    var span = document.createElement("span");
    span.className = "xref-soon";
    span.innerHTML = a.innerHTML;
    span.title = "Not published yet";
    a.parentNode.replaceChild(span, a);
  });
})();
