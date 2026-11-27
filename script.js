/* ==========================================================================
   Portfolio — script.js
   1. 화면 전환 (해시 라우팅 · 스크롤 없음)
    1-1. 전환 연출 (나뭇잎 → 파동 → 떠오르기)
    1-2. 캔버스 물결 (rAF · devicePixelRatio 2 이하)
   2. 모바일 메뉴
   3. 헤더 그림자
   4. 프로젝트 필터
   5. 프로젝트 상세 모달
   6. Experience 탭
   7. 이메일 복사
   8. Footer 연도

   * 모든 기능은 대상 요소가 없으면 조용히 건너뜁니다.
   * prefers-reduced-motion 이면 나뭇잎·파동 없이 페이드만 사용합니다.
   ========================================================================== */

(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* 1. 화면 전환 ---------------------------------------------------------- */
  var screens = Array.prototype.slice.call(
    document.querySelectorAll(".screen")
  );
  var screenIds = screens.map(function (screen) {
    return screen.id;
  });
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll(".nav-link, .pebble")
  );

  var activeId = null;
  var pendingId = null;
  var queuedId = null;
  var locked = false;
  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function isReduced() {
    return motionQuery.matches;
  }

  // 해시가 없거나 없는 화면이면 home
  function idFromHash() {
    var id = (window.location.hash || "").replace(/^#/, "");
    return screenIds.indexOf(id) !== -1 ? id : "home";
  }

  function setCurrentLinks(id) {
    navLinks.forEach(function (link) {
      if (link.getAttribute("href") === "#" + id) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  // 새 화면 제목(섹션)으로 포커스 이동
  function focusScreen(id) {
    var target = document.getElementById(id);
    if (target) target.focus({ preventScroll: true });
  }

  // 애니메이션 없이 즉시 표시 (첫 진입 · 뒤로/앞으로 · 폴백)
  function showScreen(id, moveFocus) {
    var target = document.getElementById(id);
    if (!target || screenIds.indexOf(id) === -1) return;

    screens.forEach(function (screen) {
      screen.classList.remove("is-leaving", "is-entering");
      screen.classList.toggle("is-active", screen === target);
      screen.removeAttribute("aria-hidden");
      if ("inert" in screen) screen.inert = false;
    });

    var stage = document.querySelector(".screens");
    if (stage) stage.removeAttribute("aria-busy");

    target.scrollTop = 0;
    activeId = id;
    pendingId = null;
    queuedId = null;
    setCurrentLinks(id);

    if (moveFocus) focusScreen(id);
  }

  /* 1-1. 전환 연출: 나뭇잎 → 파동 → 떠오르기 ------------------------------ */

  // CSS 변수에서 시간(ms)을 읽어 JS와 CSS 타이밍을 맞춘다
  function readMs(name, fallback) {
    var value = window
      .getComputedStyle(document.documentElement)
      .getPropertyValue(name);
    var parsed = parseInt(value, 10);
    return isNaN(parsed) ? fallback : parsed;
  }

  // 카드들이 120ms 간격으로 떠오르도록 준비
  function prepareStagger(screen) {
    var items = screen.querySelectorAll(
      ".section-head, .card, .project-card, .contact-card, .timeline-item, .badge, .pebble, .filters, .tabs"
    );

    Array.prototype.slice.call(items, 0, 6).forEach(function (item, index) {
      item.classList.add("fx-item");
      item.style.setProperty("--fx-delay", index * 120 + "ms");
    });
  }

  function clearStagger(screen) {
    Array.prototype.slice
      .call(screen.querySelectorAll(".fx-item"))
      .forEach(function (item) {
        item.classList.remove("fx-item");
        item.style.removeProperty("--fx-delay");
      });
  }

  // 새 화면 뒤로 올라오는 기포 6~10개
  function spawnBubbles(screen) {
    var stale = screen.querySelector(".bubbles");
    if (stale && stale.parentNode) stale.parentNode.removeChild(stale);

    var layer = document.createElement("div");
    layer.className = "bubbles";
    layer.setAttribute("aria-hidden", "true");

    var count = 6 + Math.floor(Math.random() * 5);

    for (var i = 0; i < count; i += 1) {
      var bubble = document.createElement("span");
      var size = 6 + Math.random() * 10;

      bubble.className = "bubble";
      bubble.style.width = size + "px";
      bubble.style.height = size + "px";
      bubble.style.left = 8 + Math.random() * 84 + "%";
      bubble.style.animationDelay = Math.random() * 250 + "ms";
      layer.appendChild(bubble);
    }

    screen.insertBefore(layer, screen.firstChild);

    // 기포가 다 올라온 뒤에 정리
    window.setTimeout(function () {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, 1500);
  }

  // 현재 화면 → 다음 화면 (겹쳐 놓고 각각 사라지고 떠오르게)
  function swapScreens(id) {
    if (pendingId !== id) return; // 이미 처리됨
    pendingId = null;

    var from = document.getElementById(activeId);
    var to = document.getElementById(id);
    if (!to) {
      locked = false; // 대상이 없으면 잠금이 풀리지 않으므로 방어
      return;
    }

    prepareStagger(to);
    spawnBubbles(to);

    to.classList.add("is-active", "is-entering");
    to.removeAttribute("aria-hidden");
    if ("inert" in to) to.inert = false;

    if (from && from !== to) {
      // 사라지는 화면에 포커스가 남아 있으면 먼저 해제 (aria-hidden 충돌 방지)
      if (from.contains(document.activeElement)) document.activeElement.blur();

      from.classList.add("is-leaving");
      from.setAttribute("aria-hidden", "true");
      if ("inert" in from) from.inert = true;
    }

    var stage = document.querySelector(".screens");
    if (stage) stage.setAttribute("aria-busy", "true");

    window.setTimeout(function () {
      if (from && from !== to) {
        from.classList.remove("is-active", "is-leaving");
        from.removeAttribute("aria-hidden");
        if ("inert" in from) from.inert = false;
      }
      to.classList.remove("is-entering");
      clearStagger(to);
      to.scrollTop = 0;

      if (stage) stage.removeAttribute("aria-busy");

      activeId = id;
      setCurrentLinks(id);
      focusScreen(id);
      locked = false;

      // 전환 중 눌린 뒤로/앞으로가 있으면 이어서 반영
      if (queuedId && queuedId !== activeId) {
        var queued = queuedId;
        queuedId = null;
        showScreen(queued, true);
      }
    }, isReduced() ? 340 : readMs("--rise-ms", 2000) + 150);
  }

  function centerOf(element) {
    if (!element || !element.getBoundingClientRect) return null;
    var rect = element.getBoundingClientRect();
    if (!rect.width && !rect.height) return null;
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  function navigate(id, originEl, clickPoint) {
    if (screenIds.indexOf(id) === -1 || locked) return;

    if (id === activeId) {
      focusScreen(id);
      return;
    }

    // 클릭 좌표가 있으면 그 지점, 키보드(0,0)면 요소 중심
    var point = null;
    if (!isReduced()) {
      if (clickPoint && (clickPoint.x || clickPoint.y)) {
        point = { x: clickPoint.x, y: clickPoint.y };
      } else {
        point = centerOf(originEl);
      }
    }

    if (!point || !waterFx) {
      // 기준점이 없거나 연출을 쓸 수 없으면 페이드로 전환
      locked = true;
      pendingId = id;
      swapScreens(id);
      return;
    }

    locked = true;
    pendingId = id;

    var menuHeight = originEl ? originEl.getBoundingClientRect().height : 0;

    // 안전장치: 나뭇잎 최대 낙하 + 전환 지연 + 여유
    window.setTimeout(function () {
      if (pendingId === id) swapScreens(id);
    }, waterFx.maxLead + 700);

    waterFx.play(
      point,
      function () {
        swapScreens(id);
      },
      menuHeight
    );
  }

  // 뒤로/앞으로 · 주소 직접 접속 → 즉시 전환
  window.addEventListener("hashchange", function () {
    var id = idFromHash();
    if (id === activeId) return;

    if (locked) {
      // 전환 중이면 URL만 바뀌고 화면이 어긋나므로 끝난 뒤에 반영
      queuedId = id;
      return;
    }

    showScreen(id, true);
  });

  // 내부 해시 링크 = 화면 전환 (해시는 히스토리용으로 함께 갱신)
  document.addEventListener("click", function (event) {
    var link = event.target.closest('a[href^="#"]');
    if (!link) return;

    var id = link.getAttribute("href").slice(1);
    if (screenIds.indexOf(id) === -1) return; // #main(스킵 링크) 등

    event.preventDefault();
    if (locked) return;

    if (window.location.hash !== "#" + id) window.location.hash = id;
    navigate(id, link, { x: event.clientX, y: event.clientY });
  });

  // 첫 진입 (…/#projects 같은 직접 접속 포함)
  showScreen(idFromHash(), false);

  /* 1-2. 캔버스 물결 (devicePixelRatio 2 이하 · rAF) ---------------------- */
  var waterFx = (function () {
    var canvas = document.getElementById("fx-canvas");
    if (!canvas || !canvas.getContext) return null;

    var ctx = canvas.getContext("2d");
    if (!ctx) return null;

    var RIPPLE_MS = 2600; // 파동이 퍼지는 시간
    var GAP_MS = 320; // 동심원 사이 간격
    var SWAP_DELAY_MS = 350; // 착수 후 화면이 떠오르기까지
    var SINK_MS = 700; // 물에 스며드는 시간
    var LEAF_MIN_MS = 600;
    var LEAF_MAX_MS = 1000;
    var LEAF_FALL_PX = 260; // 나뭇잎이 시작하는 높이 차
    var leafLength = 36; // 눌린 메뉴 높이에 맞춰 play()에서 정해짐
    var LANDING_ANGLE = Math.PI / 4; // 착지 각도 45도
    var RING_SEGMENTS = 84; // 파동을 나누는 각도 수 (72~96)
    var WOBBLE_A = 0.1; // 일렁임 진폭 비율
    var WOBBLE_MAX_PX = 34; // 일렁임 최대 px
    var TOUCH_MS = 1000; // 착지 울렁임 지속
    var TOUCH_RINGS = 4; // 착지 지점 작은 고리 개수
    var TOUCH_GAP_MS = 110; // 고리 사이 간격

    // 기본 파동의 일렁임 성분 (3개 합성)
    var RIPPLE_SHAPE = {
      k: [2, 3, 5],
      w: [0.4, 0.35, 0.25],
      speed: [1.1, -0.8, 0.6],
      maxPx: WOBBLE_MAX_PX
    };

    // 착지 울렁임 고리의 성분
    var TOUCH_K = [3, 5, 8];
    var TOUCH_W = [0.5, 0.3, 0.2];

    var width = 0;
    var height = 0;
    var rafId = 0;
    var startedAt = 0;
    var swapFired = false;
    var running = false;
    var target = { x: 0, y: 0 };
    var leafStartY = 0;
    var leafMs = LEAF_MAX_MS;
    var onLand = null;
    var wobble = []; // 겹마다 다른 위상

    // 겹마다 모양이 달라지도록 play() 때마다 새로 뽑는다 (φ1, φ2, φ3)
    function randomizeWobble() {
      wobble = [];
      for (var w = 0; w < 3; w += 1) {
        wobble.push([
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2
        ]);
      }
    }

    randomizeWobble();

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function easeOutSine(p) {
      return Math.sin((p * Math.PI) / 2);
    }

    function clamp(value, min, max) {
      return Math.min(Math.max(value, min), max);
    }

    // 나뭇잎 한 장 (중심 기준 · 길이 leafLength)
    function paintLeaf(x, y, angle, flip, scale, alpha) {
      var half = leafLength / 2;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(flip * scale, scale);
      ctx.globalAlpha = alpha;

      var gradient = ctx.createLinearGradient(0, -half, 0, half);
      gradient.addColorStop(0, "#8fc79a");
      gradient.addColorStop(1, "#5fa37a");
      ctx.fillStyle = gradient;

      ctx.beginPath();
      ctx.moveTo(0, -half);
      ctx.bezierCurveTo(half * 0.75, -half * 0.4, half * 0.75, half * 0.4, 0, half);
      ctx.bezierCurveTo(-half * 0.75, half * 0.4, -half * 0.75, -half * 0.4, 0, -half);
      ctx.closePath();
      ctx.fill();

      // 잎맥
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -half * 0.72);
      ctx.lineTo(0, half * 0.72);
      ctx.stroke();

      ctx.restore();
    }

    // 클릭한 지점 바로 위에서 살랑거리며 내려오는 나뭇잎
    function drawLeaf(p) {
      var spanY = Math.max(target.y - leafStartY, 1);
      var drop = 0.6 * p + 0.4 * easeOutSine(p); // 등속 + 착수 직전 감속
      var swing = Math.sin(p * Math.PI * 2); // 두 번 흔들리고 0으로 돌아옴
      var sway = Math.max(28, leafLength * 0.9);

      var x = target.x + swing * sway * (1 - p); // 흔들림은 0으로 수렴
      var y = leafStartY + spanY * drop;
      var angle = LANDING_ANGLE + 0.6 * swing * (1 - p); // 닿을 때 정확히 45도
      var flip = 1 - 0.45 * Math.abs(swing) * (1 - p); // 닿을 때 1.0으로 펴짐

      paintLeaf(x, y, angle, flip, 1, 0.92);
    }

    // 착수 후 물에 스며들듯 사라지기 (작은 출렁임은 점점 잦아듦)
    function drawSinkingLeaf(p) {
      var bob = Math.sin(p * Math.PI * 3) * (1 - p);

      paintLeaf(
        target.x,
        target.y + 3 * bob,
        LANDING_ANGLE + 0.08 * bob,
        1,
        1 - 0.1 * p,
        0.9 * (1 - p)
      );
    }

    // 완전한 원이 아니라 천천히 꾸물거리는 닫힌 경로
    // shape = { k: [주파수...], w: [가중치...], speed: 숫자|배열, maxPx: 최대 변위 }
    function traceRing(cx, cy, baseRadius, amp, seconds, phase, shrink, shape) {
      var ks = shape.k;
      var weights = shape.w;
      var speeds = shape.speed;
      var maxPx = shape.maxPx;

      ctx.beginPath();

      for (var s = 0; s <= RING_SEGMENTS; s += 1) {
        var theta = (s / RING_SEGMENTS) * Math.PI * 2;
        var wave = 0;

        for (var n = 0; n < ks.length; n += 1) {
          var speed = typeof speeds === "number" ? speeds : speeds[n];
          wave +=
            weights[n] * Math.sin(ks[n] * theta + phase[n] + speed * seconds);
        }

        var offset = clamp(baseRadius * amp * wave, -maxPx, maxPx);
        var r = baseRadius + offset - shrink;

        var x = cx + Math.cos(theta) * r;
        var y = cy + Math.sin(theta) * r;

        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.closePath();
    }

    // 착지 순간의 물보라: 우묵한 물결 + 촘촘한 작은 고리
    function drawTouch(elapsed) {
      if (elapsed > TOUCH_MS) return;

      var p = Math.min(elapsed / TOUCH_MS, 1);
      var fade = Math.pow(1 - p, 1.3);

      // (a) 우묵하게 눌린 물결 (방사형 그라데이션 원)
      var radius = leafLength * 0.8 + leafLength * 2.0 * easeOutSine(p);
      var gradient = ctx.createRadialGradient(
        target.x,
        target.y,
        0,
        target.x,
        target.y,
        radius
      );
      gradient.addColorStop(
        0,
        "rgba(120, 170, 210, " + (0.22 * fade).toFixed(3) + ")"
      );
      gradient.addColorStop(
        0.6,
        "rgba(175, 220, 255, " + (0.12 * fade).toFixed(3) + ")"
      );
      gradient.addColorStop(1, "rgba(175, 220, 255, 0)");

      ctx.save();
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(target.x, target.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // (b) 촘촘한 작은 고리 4개
      var maxRing = clamp(leafLength * 2.6, 70, 170);

      for (var i = 0; i < TOUCH_RINGS; i += 1) {
        var local = elapsed - i * TOUCH_GAP_MS;
        if (local < 0) continue;

        var q = Math.min(local / (TOUCH_MS - i * TOUCH_GAP_MS), 1);
        var ringRadius = maxRing * easeOutSine(q);
        if (ringRadius < 1) continue;

        ctx.save();
        ctx.lineWidth = 3 - 2.2 * q; // 3 → 0.8
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.strokeStyle =
          "rgba(255, 255, 255, " +
          (0.6 * Math.pow(1 - q, 1.4)).toFixed(3) +
          ")";

        traceRing(
          target.x,
          target.y,
          ringRadius,
          0.12, // 착지 고리는 일렁임을 크게
          local / 1000,
          wobble[i % 3] || [0, 0, 0],
          0,
          {
            k: TOUCH_K,
            w: TOUCH_W,
            speed: 1.6,
            maxPx: Math.max(ringRadius * 0.15, 8)
          }
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    // 파동: 동심원 3겹이 바깥으로 갈수록 옅어지며 천천히 퍼진다
    function drawRipples(elapsed) {
      var maxRadius = Math.max(width, height) * 0.7;

      for (var i = 0; i < 3; i += 1) {
        var local = elapsed - i * GAP_MS;
        if (local < 0) continue;

        var p = Math.min(local / (RIPPLE_MS - i * GAP_MS), 1);
        var radius = maxRadius * easeOutSine(p);
        if (radius < 1) continue;

        var fadeIn = Math.min(p / 0.1, 1); // 처음 10%는 0에서 올라옴
        var falloff = Math.pow(1 - p, 1.6); // 바깥으로 갈수록 더 빨리 옅어짐
        var ringFade = 1 - i * 0.22; // 뒤에 생긴 겹일수록 더 연하게
        var alpha = fadeIn * falloff * ringFade;

        // 앞쪽 35%에서 일렁임이 충분히 커지도록
        var amp = WOBBLE_A * easeOutSine(Math.min(p / 0.35, 1));
        var seconds = local / 1000;
        var phase = wobble[i] || [0, 0, 0];

        ctx.save();
        ctx.lineWidth = 5 - 3.8 * p; // 5 → 1.2
        ctx.lineJoin = "round";
        ctx.lineCap = "round";

        ctx.strokeStyle =
          "rgba(255, 255, 255, " + (0.5 * alpha).toFixed(3) + ")";
        traceRing(target.x, target.y, radius, amp, seconds, phase, 0, RIPPLE_SHAPE);
        ctx.stroke();

        if (radius > 6) {
          ctx.strokeStyle =
            "rgba(175, 220, 255, " + (0.45 * alpha).toFixed(3) + ")";
          traceRing(target.x, target.y, radius, amp, seconds, phase, 4, RIPPLE_SHAPE);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    function frame(now) {
      if (!startedAt) startedAt = now;
      var elapsed = now - startedAt;

      ctx.clearRect(0, 0, width, height);

      if (elapsed < leafMs) {
        drawLeaf(elapsed / leafMs);
      } else {
        var after = elapsed - leafMs;
        if (after < SINK_MS) drawSinkingLeaf(after / SINK_MS);
        drawTouch(after);
        drawRipples(after);
      }

      // 파동이 먼저 퍼지고, 그 뒤에 화면이 떠오른다
      if (!swapFired && elapsed >= leafMs + SWAP_DELAY_MS) {
        swapFired = true;
        if (onLand) {
          var callback = onLand;
          onLand = null;
          callback();
        }
      }

      if (elapsed < leafMs + RIPPLE_MS) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        stop();
      }
    }

    function stop() {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
      running = false;
      startedAt = 0;
      swapFired = false;
      onLand = null;
      leafMs = LEAF_MAX_MS;
      ctx.clearRect(0, 0, width, height);
      canvas.classList.remove("is-running");
    }

    function play(point, callback, menuHeight) {
      // 파동이 끝나기 전에 다시 부르면 이전 연출은 끊고 새로 시작
      if (running) stop();

      randomizeWobble();
      resize();
      target.x = point.x;
      target.y = point.y;

      // 눌린 메뉴 높이의 80%를 나뭇잎 길이로 (0이면 36)
      leafLength = clamp((Number(menuHeight) || 0) * 0.8, 36, 140);

      // 클릭 지점 바로 위에서 시작 (화면 위로 벗어나도 됨)
      leafStartY = Math.max(target.y - LEAF_FALL_PX, -40);
      var distance = Math.max(target.y - leafStartY, 0);
      leafMs = clamp(500 + distance * 1.6, LEAF_MIN_MS, LEAF_MAX_MS);

      onLand = callback;
      startedAt = 0;
      swapFired = false;
      running = true;
      canvas.classList.add("is-running");
      rafId = window.requestAnimationFrame(frame);
    }

    // 탭이 숨겨지면 그리기를 멈추고 전환은 바로 마무리
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden || !running) return;
      var callback = onLand;
      stop();
      if (callback) callback();
    });

    window.addEventListener("resize", function () {
      if (running) resize();
    });

    return { play: play, stop: stop, maxLead: LEAF_MAX_MS + SWAP_DELAY_MS };
  })();

  /* 2. 모바일 메뉴 -------------------------------------------------------- */
  var navToggle = document.getElementById("nav-toggle");
  var primaryNav = document.getElementById("primary-nav");

  function setMenu(open) {
    if (!navToggle || !primaryNav) return;
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    primaryNav.classList.toggle("is-open", open);
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", function () {
      setMenu(navToggle.getAttribute("aria-expanded") !== "true");
    });

    primaryNav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
        setMenu(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (!primaryNav.classList.contains("is-open")) return;
      if (primaryNav.contains(event.target) || navToggle.contains(event.target)) {
        return;
      }
      setMenu(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 899) setMenu(false);
    });
  }

  /* 3. 헤더 그림자 (화면 안쪽 스크롤 감지) -------------------------------- */
  var header = document.getElementById("site-header");
  var shadowTick = false;

  function syncHeaderShadow() {
    var actives = document.querySelectorAll(".screen.is-active");
    var active = actives.length ? actives[actives.length - 1] : null;
    if (header) {
      header.classList.toggle("is-scrolled", Boolean(active && active.scrollTop > 4));
    }
    shadowTick = false;
  }

  if (header) {
    screens.forEach(function (screen) {
      screen.addEventListener(
        "scroll",
        function () {
          if (!shadowTick) {
            window.requestAnimationFrame(syncHeaderShadow);
            shadowTick = true;
          }
        },
        { passive: true }
      );
    });
    syncHeaderShadow();
  }

  /* 4. 프로젝트 필터 ------------------------------------------------------ */
  var filterButtons = Array.prototype.slice.call(
    document.querySelectorAll(".chip[data-filter]")
  );
  var projectCards = Array.prototype.slice.call(
    document.querySelectorAll(".project-card")
  );
  var filterStatus = document.getElementById("filter-status");

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var filter = button.getAttribute("data-filter");
      var visibleCount = 0;

      filterButtons.forEach(function (other) {
        var isActive = other === button;
        other.classList.toggle("is-active", isActive);
        other.setAttribute("aria-pressed", String(isActive));
      });

      projectCards.forEach(function (card) {
        var tags = (card.getAttribute("data-tags") || "").split(/\s+/);
        var shouldShow = filter === "all" || tags.indexOf(filter) !== -1;
        card.hidden = !shouldShow;
        if (shouldShow) visibleCount += 1;
      });

      if (filterStatus) {
        filterStatus.textContent =
          button.textContent.trim() + " " + visibleCount + "개 프로젝트";
      }
    });
  });

  /* 5. 프로젝트 상세 모달 ------------------------------------------------ */
  var modal = document.getElementById("project-modal");
  var modalTitle = document.getElementById("project-modal-title");
  var modalMeta = document.getElementById("project-modal-meta");
  var modalBody = document.getElementById("project-modal-body");
  var modalTrigger = null;

  var projectToggles = Array.prototype.slice.call(
    document.querySelectorAll(".project-toggle")
  );

  function openProject(button) {
    if (!modal || typeof modal.showModal !== "function") return;

    var card = button.closest(".project-card");
    var panelId =
      button.getAttribute("data-detail") || button.getAttribute("aria-controls");
    var panel = panelId ? document.getElementById(panelId) : null;
    if (!card || !panel) return;

    var title = card.querySelector(".project-title");
    var meta = card.querySelector(".project-meta");

    if (modalTitle) modalTitle.textContent = title ? title.textContent.trim() : "";
    if (modalMeta) modalMeta.textContent = meta ? meta.textContent.trim() : "";
    if (modalBody) modalBody.innerHTML = panel.innerHTML;

    // 이전에 열었던 스크롤 위치가 남지 않도록 초기화
    var modalInner = modal.querySelector(".modal-inner");
    if (modalInner) modalInner.scrollTop = 0;

    modalTrigger = button;
    modal.showModal();
  }

  projectToggles.forEach(function (button) {
    button.setAttribute("aria-haspopup", "dialog");
    button.removeAttribute("aria-expanded");

    button.addEventListener("click", function () {
      openProject(button);
    });
  });

  if (modal) {
    modal.addEventListener("click", function (event) {
      if (event.target === modal || event.target.closest("[data-modal-close]")) {
        modal.close();
      }
    });

    modal.addEventListener("close", function () {
      if (modalBody) modalBody.innerHTML = "";
      if (modalTrigger) modalTrigger.focus({ preventScroll: true });
      modalTrigger = null;
    });
  }

  /* 6. Experience 탭 ------------------------------------------------------ */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));

  function selectTab(tab, moveFocus) {
    tabs.forEach(function (item) {
      var selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.classList.toggle("is-active", selected);
      item.tabIndex = selected ? 0 : -1;

      var panel = document.getElementById(item.getAttribute("aria-controls"));
      if (panel) panel.hidden = !selected;
    });

    if (moveFocus) tab.focus();
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      selectTab(tab, false);
    });

    tab.addEventListener("keydown", function (event) {
      var next = null;

      if (event.key === "ArrowRight") {
        next = tabs[(index + 1) % tabs.length];
      } else if (event.key === "ArrowLeft") {
        next = tabs[(index - 1 + tabs.length) % tabs.length];
      } else if (event.key === "Home") {
        next = tabs[0];
      } else if (event.key === "End") {
        next = tabs[tabs.length - 1];
      }

      if (!next) return;
      event.preventDefault();
      selectTab(next, true);
    });
  });

  /* 7. 이메일 복사 -------------------------------------------------------- */
  var copyButton = document.getElementById("copy-email");
  var copyStatus = document.getElementById("copy-status");
  var copyTimer = null;

  function setCopyStatus(message) {
    if (copyStatus) copyStatus.textContent = message;
  }

  function fallbackCopy(text) {
    var field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-1000px";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();

    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    document.body.removeChild(field);
    return copied;
  }

  if (copyButton) {
    var copyLabel = copyButton.textContent.trim();

    copyButton.addEventListener("click", function () {
      var email = copyButton.getAttribute("data-copy") || "";

      function finish(success) {
        setCopyStatus(
          success
            ? "이메일이 복사되었습니다: " + email
            : "복사에 실패했습니다. 이메일을 직접 선택해 주세요: " + email
        );
        copyButton.textContent = success ? "복사됨 ✓" : "복사 실패";

        window.clearTimeout(copyTimer);
        copyTimer = window.setTimeout(function () {
          copyButton.textContent = copyLabel;
          setCopyStatus("");
        }, 2000);
      }

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(
          function () {
            finish(true);
          },
          function () {
            finish(fallbackCopy(email));
          }
        );
      } else {
        finish(fallbackCopy(email));
      }
    });
  }

  /* 8. Footer 연도 표기 --------------------------------------------------- */
  var yearLabel = document.getElementById("year");
  if (yearLabel) yearLabel.textContent = String(new Date().getFullYear());
})();
