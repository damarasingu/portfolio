(function () {
  const yearEl = document.getElementById("y");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const JOURNEY_ORDER = ["start", "intro", "journey", "projects", "skills"];
  const SECTION_LABELS = {
    start: "Opening",
    intro: "Introduction",
    journey: "Path & work",
    projects: "Projects",
    skills: "Skills & tools",
  };

  const prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReduced) document.body.classList.add("reduce-motion");
  if ("ontouchstart" in window) document.body.classList.add("touch-device");

  /* —— Audio (short UI feedback; respect mute + reduced motion) —— */
  let audioCtx = null;
  let soundEnabled = true;

  function ensureAudio() {
    if (prefersReduced || !soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(freq, dur, vol) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.value = vol ?? 0.055;
    o.connect(g);
    g.connect(ctx.destination);
    const t = ctx.currentTime;
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function playTap() {
    playTone(535, 0.07, 0.052);
  }
  function playOpen() {
    playTone(392, 0.1, 0.062);
    setTimeout(() => playTone(659, 0.09, 0.055), 55);
  }
  function playNav() {
    playTone(440, 0.06, 0.045);
  }

  const btnSound = document.getElementById("btn-sound");
  if (btnSound) {
    btnSound.addEventListener("click", () => {
      soundEnabled = btnSound.getAttribute("aria-pressed") !== "true";
      btnSound.setAttribute("aria-pressed", soundEnabled ? "true" : "false");
      btnSound.setAttribute("aria-label", soundEnabled ? "Sound on" : "Sound muted");
      ensureAudio();
      if (soundEnabled) playTap();
    });
  }

  function maybeSound(fn) {
    if (soundEnabled && !prefersReduced) fn();
  }

  function scrollToJourney(key) {
    const el = document.getElementById(key === "start" ? "start" : key);
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
  }

  function setActiveJourney(key) {
    if (!JOURNEY_ORDER.includes(key)) return;

    document.querySelectorAll("[data-journey]").forEach((node) => {
      const isMatch = node.getAttribute("data-journey") === key;
      node.classList.toggle("is-active", isMatch);
      if (node.tagName === "BUTTON") node.setAttribute("aria-current", isMatch ? "true" : "false");
    });

    document.querySelectorAll("[data-nav]").forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("data-nav") === key);
    });
  }

  function getActiveJourneyKey() {
    const trigger = window.innerHeight * 0.32;
    let current = JOURNEY_ORDER[0];
    for (const id of JOURNEY_ORDER) {
      const el = document.getElementById(id);
      if (!el) continue;
      const top = el.getBoundingClientRect().top;
      if (top <= trigger) current = id;
    }
    return current;
  }

  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      setActiveJourney(getActiveJourneyKey());
    });
  }

  document.querySelectorAll("[data-journey]").forEach((btn) => {
    btn.addEventListener("click", () => {
      maybeSound(playNav);
      const key = btn.getAttribute("data-journey");
      if (key) scrollToJourney(key);
    });
  });

  document.querySelectorAll("[data-journey-scroll]").forEach((btn) => {
    btn.addEventListener("click", () => {
      maybeSound(playNav);
      const key = btn.getAttribute("data-journey-scroll");
      if (key) scrollToJourney(key);
    });
  });

  /* —— Ripple —— */
  function addRipple(host, e) {
    if (prefersReduced) return;
    const r = document.createElement("span");
    r.className = "ripple";
    const rect = host.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    r.style.width = r.style.height = `${size}px`;
    r.style.left = `${e.clientX - rect.left - size / 2}px`;
    r.style.top = `${e.clientY - rect.top - size / 2}px`;
    host.appendChild(r);
    setTimeout(() => r.remove(), 600);
  }

  document.addEventListener(
    "click",
    (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const host = t.closest(".btn, .tool-btn, .pd-tab");
      if (host) addRipple(host, e);
    },
    true
  );

  /* —— Reveal —— */
  const revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length && !prefersReduced && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-inview");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-inview"));
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  setActiveJourney(getActiveJourneyKey());

  /* —— Project data —— */
  const PROJECTS = {
    graph: {
      title: "Graph Partition Algorithms",
      kicker: "Design credit: when O(n²) stares back",
      demoHtml: `<div class="project-preview-inner demo-graph" style="position:absolute;inset:0;align-items:center;justify-content:center;gap:2rem">
        <div class="demo-node"></div><div class="demo-node"></div><div class="demo-node"></div></div>`,
      problem:
        "Graph cuts sound elegant until you’re waiting on a slow partition step. The interesting bit was keeping correctness while not paying a brute-force tax every time.",
      thinking:
        "Dynamic programming where the recursion actually lined up, plus Bayesian / Markov framing to see which edges were driving the cost: less hand-wavy, more “this dependency lets me skip that branch.”",
      result:
        "Roughly 60% faster on the workloads we profiled, and the behavior matched intuition on structured graphs instead of falling apart at scale.",
      improve:
        "Plot explainable cuts on real topologies; prove tighter worst-case bounds for the families we care about; stress-test on traces that aren’t toy random graphs.",
    },
    tree: {
      title: "Interactive Tree Visualizer",
      kicker: "DSA: if it rotates, show it",
      demoHtml: `<div class="project-preview-inner demo-tree" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">
        <svg viewBox="0 0 100 80" style="width:100%;height:100%;color:var(--lime)"><circle class="t-n" cx="50" cy="12" r="8" fill="currentColor"/>
        <circle class="t-n" cx="28" cy="40" r="7" fill="currentColor"/><circle class="t-n" cx="72" cy="40" r="7" fill="currentColor"/>
        <line x1="50" y1="20" x2="28" y2="33" stroke="currentColor" stroke-width="2"/><line x1="50" y1="20" x2="72" y2="33" stroke="currentColor" stroke-width="2"/></svg></div>`,
      problem:
        "Textbook diagrams freeze the tree in the *after* state. Rotations and double-red fixes need motion, or people memorize shapes without understanding the invariant.",
      thinking:
        "D3 for the drawing layer, but the real work was batching updates and not fighting the DOM on every tick, like a tiny game loop with a latency budget.",
      result:
        "BST / AVL / Red-Black with smooth updates; we pushed hundreds of nodes and kept interaction latency in the ballpark of ~300 ms in testing.",
      improve:
        "Lecture mode with undo + step labels; side-by-side algorithm compare; export short clips; keyboard-only and reduced-motion paths.",
    },
    product: {
      title: "Product Club Website",
      kicker: "Campus club: ops in one place",
      demoHtml: `<div class="project-preview-inner demo-dash" style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;align-content:end;padding:0.75rem 1rem">
        <span class="dash-bar"></span><span class="dash-bar"></span><span class="dash-bar"></span><span class="dash-bar"></span></div>`,
      problem:
        "Clubs run on spreadsheets until someone breaks a shared file. We needed auth, roles, and a single place for events and product tracks.",
      thinking:
        "MERN with a boring domain model on purpose: users, events, products, activity. Auth before dashboards; time-series-ish views so leads see momentum instead of a static snapshot.",
      result:
        "Shipped flows for events and products with sign-in and dashboards that reflected what was happening week to week.",
      improve:
        "Audit logs, rate limits, and email nudges; mobile layout pass; a tiny design kit so the next contributor doesn’t invent a fifth button style.",
    },
  };

  /* —— Project dialog —— */
  const dialog = document.getElementById("project-dialog");
  const dialogTitle = document.getElementById("dialog-title");
  const dialogKicker = document.getElementById("dialog-kicker");
  const dialogDemo = document.getElementById("dialog-demo");
  const panels = {
    problem: document.getElementById("panel-problem"),
    thinking: document.getElementById("panel-thinking"),
    result: document.getElementById("panel-result"),
    improve: document.getElementById("panel-improve"),
  };

  function openProjectDialog(key) {
    const p = PROJECTS[key];
    if (!p || !dialog) return;
    dialogTitle.textContent = p.title;
    dialogKicker.textContent = p.kicker;
    if (dialogDemo) dialogDemo.innerHTML = p.demoHtml;
    panels.problem.textContent = p.problem;
    panels.thinking.textContent = p.thinking;
    panels.result.textContent = p.result;
    panels.improve.textContent = p.improve;

    dialog.querySelectorAll(".pd-tab").forEach((tab, i) => {
      const active = i === 0;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    Object.entries(panels).forEach(([k, el], i) => {
      if (!el) return;
      const show = k === "problem";
      el.hidden = !show;
      el.classList.toggle("is-active", show);
    });

    maybeSound(playOpen);
    dialog.showModal();
    document.getElementById("dialog-close")?.focus();
  }

  function setDialogTab(name) {
    const tabs = dialog?.querySelectorAll(".pd-tab");
    if (!tabs) return;
    tabs.forEach((tab) => {
      const on = tab.getAttribute("data-tab") === name;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
    Object.keys(panels).forEach((k) => {
      const el = panels[k];
      if (!el) return;
      const show = k === name;
      el.hidden = !show;
    });
    maybeSound(playTap);
  }

  dialog?.querySelectorAll(".pd-tab").forEach((tab) => {
    tab.addEventListener("click", () => setDialogTab(tab.getAttribute("data-tab")));
  });

  document.getElementById("dialog-close")?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dialog?.close();
  });

  dialog?.addEventListener("cancel", () => {
    maybeSound(playTap);
  });

  dialog?.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  /* —— Project cards: open + drag —— */
  let dragSuppressClick = false;

  document.querySelectorAll(".project-card--interactive").forEach((card) => {
    const key = card.getAttribute("data-project");
    if (!key) return;

    card.addEventListener("click", (e) => {
      if (e.target.closest(".project-drag-handle")) return;
      if (dragSuppressClick) return;
      openProjectDialog(key);
    });

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openProjectDialog(key);
      }
    });

    const handle = card.querySelector(".project-drag-handle");
    if (!handle || document.body.classList.contains("touch-device")) return;

    let drag = null;

    handle.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      e.preventDefault();
      card.setPointerCapture(e.pointerId);
      const tx = parseFloat(card.dataset.tx || "0");
      const ty = parseFloat(card.dataset.ty || "0");
      drag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        baseX: tx,
        baseY: ty,
        moved: 0,
      };
      card.classList.add("is-dragging");
    });

    card.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      drag.moved = Math.hypot(dx, dy);
      const nx = drag.baseX + dx;
      const ny = drag.baseY + dy;
      card.style.transform = `translate(${nx}px, ${ny}px)`;
    });

    function endDrag(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      if (drag.moved > 6) dragSuppressClick = true;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const nx = drag.baseX + dx;
      const ny = drag.baseY + dy;
      card.dataset.tx = String(nx);
      card.dataset.ty = String(ny);
      card.classList.remove("is-dragging");
      drag = null;
      setTimeout(() => {
        dragSuppressClick = false;
      }, 50);
    }

    card.addEventListener("pointerup", endDrag);
    card.addEventListener("pointercancel", endDrag);
  });

  /* —— CLI —— */
  const cliPanel = document.getElementById("cli-panel");
  const cliOutput = document.getElementById("cli-output");
  const cliForm = document.getElementById("cli-form");
  const cliInput = document.getElementById("cli-input");
  const btnCli = document.getElementById("btn-cli-toggle");
  const btnCliClose = document.getElementById("cli-close");

  function cliPrint(line) {
    if (!cliOutput) return;
    cliOutput.textContent += (cliOutput.textContent ? "\n" : "") + line;
    cliOutput.scrollTop = cliOutput.scrollHeight;
  }

  function cliHelp() {
    return [
      "Commands:",
      "  help          : this list",
      "  chapters      : section titles",
      "  go <section>  : start | intro | journey | projects | skills",
      "  open <id>     : graph | tree | product",
      "  contact       : show email & phone",
      "  sound on|off  : UI blips",
      "  whoami        : short bio",
      "  clear         : clear terminal",
    ].join("\n");
  }

  function runCli(cmdRaw) {
    const cmd = cmdRaw.trim().toLowerCase();
    const parts = cmd.split(/\s+/);
    const head = parts[0];

    if (!head) return;
    cliPrint("$ " + cmdRaw);

    if (head === "clear") {
      if (cliOutput) cliOutput.textContent = "";
      return;
    }
    if (head === "help" || head === "?") {
      cliPrint(cliHelp());
      return;
    }
    if (head === "chapters" || head === "story") {
      cliPrint(Object.entries(SECTION_LABELS).map(([k, v]) => `${k}: ${v}`).join("\n"));
      return;
    }
    if (head === "go" && parts[1]) {
      const dest = parts[1];
      if (JOURNEY_ORDER.includes(dest)) {
        scrollToJourney(dest);
        cliPrint(`→ scrolling to #${dest}`);
        maybeSound(playNav);
      } else cliPrint("Unknown section. Try: start, intro, journey, projects, skills");
      return;
    }
    if (head === "open" && parts[1]) {
      const id = parts[1];
      if (PROJECTS[id]) {
        openProjectDialog(id);
        cliPrint(`→ opened experience: ${id}`);
      } else cliPrint("Unknown project. Try: graph, tree, product");
      return;
    }
    if (head === "contact") {
      cliPrint("damarasingusree@gmail.com\n+91 89770 04043\ngithub.com/damarasingu");
      return;
    }
    if (head === "whoami") {
      cliPrint("akshaya, EE @ IIT Jodhpur, builds backends & ML-ish things, likes when metrics match reality.");
      return;
    }
    if (head === "sound") {
      const sub = parts[1];
      if (sub === "off") {
        soundEnabled = false;
        btnSound?.setAttribute("aria-pressed", "false");
        cliPrint("Sound muted.");
      } else if (sub === "on") {
        soundEnabled = true;
        btnSound?.setAttribute("aria-pressed", "true");
        ensureAudio();
        cliPrint("Sound on.");
        maybeSound(playTap);
      } else cliPrint("Usage: sound on | sound off");
      return;
    }
    if (head === "ls") {
      cliPrint("graph  tree  product  (use: open <id>)");
      return;
    }

    cliPrint(`Command not found: ${head}. Type help.`);
  }

  btnCli?.addEventListener("click", () => {
    const open = cliPanel?.hasAttribute("hidden");
    if (open) {
      cliPanel.removeAttribute("hidden");
      btnCli.setAttribute("aria-expanded", "true");
      ensureAudio();
      if (cliOutput && !cliOutput.textContent) {
        cliPrint("Portfolio CLI. Type help.");
      }
      cliInput?.focus();
    } else {
      cliPanel?.setAttribute("hidden", "");
      btnCli.setAttribute("aria-expanded", "false");
    }
    maybeSound(playTap);
  });

  btnCliClose?.addEventListener("click", () => {
    cliPanel?.setAttribute("hidden", "");
    btnCli?.setAttribute("aria-expanded", "false");
  });

  cliForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = cliInput?.value || "";
    runCli(v);
    if (cliInput) cliInput.value = "";
  });

  /* —— First interaction unlocks audio —— */
  document.body.addEventListener(
    "click",
    () => {
      ensureAudio();
    },
    { once: true }
  );
})();
