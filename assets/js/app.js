/* 果盘 · 交互脚本 */
(function () {
  "use strict";

  var root = document.documentElement.getAttribute("data-root") || "./";

  /* ---------- 主题 ---------- */
  var THEME_KEY = "mkb-theme";

  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    var btn = document.getElementById("themeBtn");
    if (btn) btn.textContent = t === "dark" ? "☀" : "☾";
  }

  var saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
  if (!saved) {
    saved = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  applyTheme(saved);

  var themeBtn = document.getElementById("themeBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  /* ---------- 移动端侧栏 ---------- */
  var sidebar = document.querySelector(".sidebar");
  var mask = document.querySelector(".sidebar-mask");
  var menuBtn = document.getElementById("menuBtn");

  function closeSidebar() {
    if (sidebar) sidebar.classList.remove("is-open");
    if (mask) mask.classList.remove("is-open");
  }

  if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", function () {
      sidebar.classList.toggle("is-open");
      if (mask) mask.classList.toggle("is-open");
    });
  }
  if (mask) mask.addEventListener("click", closeSidebar);
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeSidebar();
  });

  /* ---------- 代码块复制 ---------- */
  document.querySelectorAll(".prose pre").forEach(function (pre) {
    var btn = document.createElement("button");
    btn.className = "copy-btn";
    btn.type = "button";
    btn.textContent = "复制";
    btn.addEventListener("click", function () {
      var code = pre.querySelector("code");
      var text = code ? code.innerText : pre.innerText;
      var done = function () {
        btn.textContent = "已复制";
        setTimeout(function () { btn.textContent = "复制"; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          fallbackCopy(text); done();
        });
      } else {
        fallbackCopy(text); done();
      }
    });
    pre.appendChild(btn);
  });

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ---------- 站内搜索 ---------- */
  var overlay = document.getElementById("searchOverlay");
  var input = document.getElementById("searchInput");
  var resultsBox = document.getElementById("searchResults");
  var indexData = null;
  var loading = false;
  var activeIdx = -1;

  function openSearch() {
    if (!overlay) return;
    overlay.classList.add("is-open");
    setTimeout(function () { if (input) input.focus(); }, 30);
    loadIndex();
  }

  function closeSearch() {
    if (!overlay) return;
    overlay.classList.remove("is-open");
    if (input) input.value = "";
    if (resultsBox) resultsBox.innerHTML = '<div class="search-empty">输入关键词搜索全部文档，例如「启动盘」「Boot Camp」「Homebrew」</div>';
    activeIdx = -1;
  }

  function loadIndex() {
    if (indexData || loading) return;
    loading = true;
    fetch(root + "assets/search-index.json")
      .then(function (r) { return r.json(); })
      .then(function (data) { indexData = data; loading = false; if (input && input.value) render(input.value); })
      .catch(function () {
        loading = false;
        if (resultsBox) resultsBox.innerHTML = '<div class="search-empty">搜索索引加载失败（请通过网站地址访问，而非直接打开本地文件）</div>';
      });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function highlight(text, kw) {
    var safe = escapeHtml(text);
    if (!kw) return safe;
    var idx = safe.toLowerCase().indexOf(kw.toLowerCase());
    if (idx < 0) return safe;
    return safe.slice(0, idx) + "<mark>" + safe.slice(idx, idx + kw.length) + "</mark>" + safe.slice(idx + kw.length);
  }

  function render(kw) {
    if (!resultsBox) return;
    kw = (kw || "").trim();
    activeIdx = -1;
    if (!kw) {
      resultsBox.innerHTML = '<div class="search-empty">输入关键词搜索全部文档，例如「启动盘」「Boot Camp」「Homebrew」</div>';
      return;
    }
    if (!indexData) { resultsBox.innerHTML = '<div class="search-empty">正在加载索引…</div>'; return; }

    var low = kw.toLowerCase();
    var hits = [];
    indexData.forEach(function (item) {
      var title = (item.title || "").toLowerCase();
      var text = (item.text || "").toLowerCase();
      var tags = (item.keywords || "").toLowerCase();
      var score = -1;
      if (title.indexOf(low) >= 0) score = 0;
      else if (tags.indexOf(low) >= 0) score = 1;
      else if (text.indexOf(low) >= 0) score = 2;
      if (score >= 0) hits.push({ item: item, score: score, pos: text.indexOf(low) });
    });

    hits.sort(function (a, b) {
      if (a.score !== b.score) return a.score - b.score;
      return b.item.len - a.item.len;
    });

    if (!hits.length) {
      resultsBox.innerHTML = '<div class="search-empty">没有找到与「' + escapeHtml(kw) + '」相关的文档</div>';
      return;
    }

    resultsBox.innerHTML = hits.slice(0, 15).map(function (h, i) {
      var it = h.item;
      var snippet = it.text || "";
      if (h.pos > 40) snippet = "…" + snippet.slice(h.pos - 40);
      snippet = snippet.slice(0, 96);
      return '<a class="search-item" href="' + root + it.url + '" data-i="' + i + '">' +
        '<div class="search-item__title">' + highlight(it.title, kw) + "</div>" +
        '<div class="search-item__meta">' + escapeHtml(it.sectionTitle) + " · " + escapeHtml(snippet) + "</div>" +
        "</a>";
    }).join("");
  }

  var trigger = document.getElementById("searchTrigger");
  if (trigger) trigger.addEventListener("click", openSearch);
  if (input) input.addEventListener("input", function () { loadIndex(); render(input.value); });

  if (overlay) overlay.addEventListener("click", function (e) {
    if (e.target === overlay) closeSearch();
  });

  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
      return;
    }
    if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
      e.preventDefault();
      openSearch();
      return;
    }
    if (!overlay || !overlay.classList.contains("is-open")) return;

    var items = resultsBox ? resultsBox.querySelectorAll(".search-item") : [];
    if (!items.length) return;

    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx += e.key === "ArrowDown" ? 1 : -1;
      if (activeIdx < 0) activeIdx = items.length - 1;
      if (activeIdx >= items.length) activeIdx = 0;
      items.forEach(function (el, i) { el.classList.toggle("is-active", i === activeIdx); });
      items[activeIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && activeIdx >= 0) {
      e.preventDefault();
      items[activeIdx].click();
    }
  });

  /* ---------- 侧栏当前项滚动到可视区 ---------- */
  var active = document.querySelector(".nav-tree a.is-active");
  if (active && sidebar && window.innerWidth > 1024) {
    var top = active.offsetTop - sidebar.clientHeight / 2;
    if (top > 0) sidebar.scrollTop = top;
  }
})();
