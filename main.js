/* Lynn · Portfolio 交互脚本
   双语切换 / 滚动渐入 / 导航状态 / 滚动进度 / 视差
   Hero 遮罩入场 / 3D 倾斜 / 聚光卡片 / 磁吸按钮 */

(function () {
  "use strict";

  var docEl = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- 工具 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  /* ---------- Hero 标题逐行拆分（遮罩入场） ---------- */
  var heroTitle = $(".hero-title");

  function splitTitle() {
    if (!heroTitle || reduceMotion) return;
    var parts = heroTitle.innerHTML.split(/<br\s*\/?>/i);
    heroTitle.classList.remove("split-in");
    heroTitle.innerHTML = parts.map(function (line, i) {
      return '<span class="line"><span class="line-inner" style="transition-delay:' +
        (140 + i * 110) + 'ms">' + line + "</span></span>";
    }).join("");
  }

  function showTitle() {
    if (!heroTitle || reduceMotion) return;
    /* 双 rAF 确保浏览器先渲染隐藏态，再触发过渡 */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { heroTitle.classList.add("split-in"); });
    });
  }

  /* ---------- 中英双语切换 ---------- */
  var langToggle = $("#lang-toggle");
  var metaDesc = $('meta[name="description"]');
  var META = {
    zh: "Lynn，全栈开发者，专注 AI Agent 方向。用 Vue、Python 和 Node.js 把大模型能力落进真实业务流程。",
    en: "Lynn, a full-stack developer focused on AI agents. Vue, Python and Node.js — putting LLMs to work in real business flows."
  };
  var TITLE = { zh: "Lynn | 全栈开发者", en: "Lynn | Full-stack Developer" };

  function swapAria(el, lang) {
    var v = lang === "zh" ? el.getAttribute("data-aria-zh") : el.getAttribute("data-aria-en");
    if (v) el.setAttribute("aria-label", v);
  }

  function applyLang(lang, animate) {
    docEl.lang = lang === "zh" ? "zh-CN" : "en";

    $all("[data-zh]").forEach(function (el) {
      var text = lang === "zh" ? el.getAttribute("data-zh") : el.getAttribute("data-en");
      if (!text) return;
      el.innerHTML = text;
      if (el.hasAttribute("data-aria-en")) swapAria(el, lang);
      if (animate && !reduceMotion && el.animate && !el.closest(".hero-title")) {
        el.animate(
          [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
          { duration: 300, easing: "cubic-bezier(.16,1,.3,1)" }
        );
      }
    });
    $all("[data-aria-en]").forEach(function (el) { swapAria(el, lang); });

    if (langToggle) langToggle.textContent = lang === "zh" ? "EN" : "中";
    document.title = TITLE[lang];
    if (metaDesc) metaDesc.setAttribute("content", META[lang]);
    try { localStorage.setItem("lang", lang); } catch (e) { /* 隐私模式下忽略 */ }

    splitTitle();
    if (animate) showTitle();
  }

  /* 默认英文；仅当用户此前明确选过中文时才显示中文 */
  var saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) { /* ignore */ }
  applyLang(saved === "zh" || docEl.getAttribute("data-early-lang") === "zh" ? "zh" : "en", false);

  if (langToggle) {
    langToggle.addEventListener("click", function () {
      applyLang(docEl.lang === "zh-CN" ? "en" : "zh", true);
    });
  }

  /* ---------- 首屏入场 ---------- */
  function enter() {
    docEl.classList.add("loaded");
    showTitle();
  }
  if (reduceMotion) {
    enter();
  } else {
    requestAnimationFrame(function () { requestAnimationFrame(enter); });
  }

  /* ---------- 滚动渐入（IntersectionObserver）+ 组内级联 ---------- */
  $all("[data-stagger]").forEach(function (group) {
    $all(".reveal", group).forEach(function (el, i) {
      el.style.setProperty("--i", i);
    });
  });

  var revealEls = $all(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- 导航：滚动后加背景，当前区块高亮 ---------- */
  var nav = $("#nav");
  var hero = $(".hero");

  if ("IntersectionObserver" in window && hero) {
    new IntersectionObserver(function (entries) {
      nav.classList.toggle("scrolled", !entries[0].isIntersecting);
    }, { rootMargin: "-64px 0px 0px 0px" }).observe(hero);
  }

  var navAnchors = $all(".nav-links a");
  var sections = $all("section[id]");
  if ("IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navAnchors.forEach(function (a) {
          a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(function (s) { sectionObserver.observe(s); });
  }

  /* ---------- 视差引擎：进度条 / 导航隐匿 / Hero 视差 / 幽灵大字 ---------- */
  var progressBar = $("#progress-bar");
  var heroCopy = $(".hero-copy");
  var heroMark = $(".hero-mark");
  var markFrame = $(".mark-frame");
  var lastY = 0, curY = -1, vh = window.innerHeight;

  var parallaxItems = $all("[data-parallax]").map(function (el) {
    return {
      el: el,
      speed: parseFloat(el.getAttribute("data-parallax")) || 0.12,
      top: 0, height: 0, cur: 0
    };
  });

  function measureParallax() {
    var y = window.scrollY || window.pageYOffset;
    parallaxItems.forEach(function (it) {
      var r = it.el.getBoundingClientRect();
      it.top = r.top + y;
      it.height = r.height;
      it.cur = (y + vh / 2 - (it.top + it.height / 2)) * it.speed;
    });
  }
  measureParallax();

  /* 3D 倾斜状态 */
  var tilt = { rx: 0, ry: 0, tx: 0, ty: 0 };

  function loop() {
    var y = window.scrollY || window.pageYOffset;

    if (y !== curY) {
      curY = y;

      if (progressBar) {
        var max = docEl.scrollHeight - window.innerHeight;
        progressBar.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";
      }

      /* 下滑隐藏、上滑出现 */
      if (nav) {
        if (y > lastY + 4 && y > 260) nav.classList.add("hidden");
        else if (y < lastY - 4 || y <= 260) nav.classList.remove("hidden");
      }
      lastY = y;

      if (!reduceMotion) {
        /* Hero 内容慢速上移并渐隐，徽标层速度不同形成视差 */
        if (heroCopy && y <= vh) {
          heroCopy.style.transform = "translate3d(0," + (y * 0.16).toFixed(1) + "px,0)";
          heroCopy.style.opacity = Math.max(0, 1 - y / (vh * 0.85)).toFixed(3);
        }
        if (heroMark && y <= vh) {
          heroMark.style.transform = "translate3d(0," + (y * 0.3).toFixed(1) + "px,0)";
        }
      }
    }

    if (!reduceMotion) {
      /* 幽灵大字：以元素中心相对视口中心的偏移计算目标值，lerp 平滑 */
      for (var i = 0; i < parallaxItems.length; i++) {
        var it = parallaxItems[i];
        var target = (y + vh / 2 - (it.top + it.height / 2)) * it.speed;
        it.cur += (target - it.cur) * 0.12;
        if (Math.abs(target - it.cur) < 0.05) it.cur = target;
        if (y + vh > it.top - 240 && y < it.top + it.height + 240) {
          it.el.style.transform = "translate3d(0," + it.cur.toFixed(2) + "px,0)";
        }
      }

      /* 徽标倾斜回弹 */
      if (tilt.tx !== tilt.rx || tilt.ty !== tilt.ry) {
        tilt.rx += (tilt.tx - tilt.rx) * 0.1;
        tilt.ry += (tilt.ty - tilt.ry) * 0.1;
        if (markFrame) {
          markFrame.style.setProperty("--rx", tilt.rx.toFixed(2) + "deg");
          markFrame.style.setProperty("--ry", tilt.ry.toFixed(2) + "deg");
        }
      }
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- 徽标 3D 倾斜（仅精确指针） ---------- */
  if (heroMark && finePointer && !reduceMotion) {
    heroMark.addEventListener("mousemove", function (e) {
      var r = heroMark.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      tilt.tx = py * -7;
      tilt.ty = px * 9;
    });
    heroMark.addEventListener("mouseleave", function () {
      tilt.tx = 0;
      tilt.ty = 0;
    });
  }

  /* ---------- 聚光卡片：写入光斑坐标 ---------- */
  if (finePointer) {
    $all(".spotlight").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px");
        el.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");
      });
    });
  }

  /* ---------- 磁吸按钮 ---------- */
  if (finePointer && !reduceMotion) {
    $all(".btn").forEach(function (btn) {
      btn.addEventListener("mousemove", function (e) {
        var r = btn.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) * 0.16;
        var dy = (e.clientY - r.top - r.height / 2) * 0.3;
        btn.style.setProperty("--mag-x", Math.max(-7, Math.min(7, dx)).toFixed(1) + "px");
        btn.style.setProperty("--mag-y", Math.max(-5, Math.min(5, dy)).toFixed(1) + "px");
      });
      btn.addEventListener("mouseleave", function () {
        btn.style.setProperty("--mag-x", "0px");
        btn.style.setProperty("--mag-y", "0px");
      });
    });
  }

  /* ---------- 数字滚动（Stats 区块） ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count-to")) || 0;
    var prefix = el.getAttribute("data-prefix") || "";
    var suffix = el.getAttribute("data-suffix") || "";
    var start = null, dur = 1300;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var statEls = $all("[data-count-to]");
  if ("IntersectionObserver" in window && !reduceMotion && statEls.length) {
    var statObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        statObserver.unobserve(entry.target);
      });
    }, { threshold: 0.5 });
    statEls.forEach(function (el) { statObserver.observe(el); });
  }

  /* ---------- 尺寸变化后重新测量视差锚点 ---------- */
  var resizeTimer;
  window.addEventListener("resize", function () {
    vh = window.innerHeight;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measureParallax, 180);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureParallax);
  }

  /* ---------- 页脚年份 ---------- */
  var yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
