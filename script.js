(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const toTop = $("#toTop");
  const navToggle = $(".nav__toggle");
  const navMenu = $("#navMenu");
  const navLinks = $$(".nav__link");
  // Contact section is icons-only in this version.
  const typingTarget = $("#typingTarget");
  const hero = $("#home");
  const heroOverlay = $(".heroOverlay");
  const scrollHint = $("#scrollHint");
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  // Mobile nav
  const closeNav = () => {
    if (!navMenu || !navToggle) return;
    navMenu.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  };

  navToggle?.addEventListener("click", () => {
    const open = navMenu.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });

  navLinks.forEach((a) =>
    a.addEventListener("click", () => {
      closeNav();
    }),
  );

  document.addEventListener("click", (e) => {
    if (!navMenu || !navToggle) return;
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (navMenu.contains(target) || navToggle.contains(target)) return;
    closeNav();
  });

  // Back to top
  const onScroll = () => {
    const y = window.scrollY || document.documentElement.scrollTop;
    if (y > 700) toTop?.classList.add("is-visible");
    else toTop?.classList.remove("is-visible");
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  toTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Active section link (IntersectionObserver)
  const sectionIds = ["home", "about", "education", "experience", "projects", "testimonials", "skills", "contact"];
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);

  const linkById = new Map(navLinks.map((a) => [a.getAttribute("href")?.slice(1), a]));
  const setActive = (id) => {
    navLinks.forEach((a) => a.classList.remove("is-active"));
    const el = linkById.get(id);
    el?.classList.add("is-active");
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (b.intersectionRatio || 0) - (a.intersectionRatio || 0))[0];
        const id = visible?.target?.id;
        if (id) setActive(id);
      },
      {
        root: null,
        threshold: [0.18, 0.25, 0.35, 0.5, 0.65],
        rootMargin: "-20% 0px -65% 0px",
      },
    );
    sections.forEach((s) => io.observe(s));
  } else {
    // Fallback: set active based on scroll position
    window.addEventListener(
      "scroll",
      () => {
        const y = (window.scrollY || 0) + 120;
        let current = "home";
        for (const s of sections) {
          if (s.offsetTop <= y) current = s.id;
        }
        setActive(current);
      },
      { passive: true },
    );
  }

  // Smooth anchor scrolling with sticky header offset
  const smoothScrollToId = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const header = document.querySelector(".header");
    const headerH = header ? header.getBoundingClientRect().height : 0;
    const y = window.scrollY + el.getBoundingClientRect().top - headerH - 12;
    window.scrollTo({ top: Math.max(0, y), behavior: prefersReducedMotion ? "auto" : "smooth" });
  };

  $$("a[href^='#']").forEach((a) => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      if (!href || href === "#" || href === "#top") return;
      const id = href.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      history.pushState(null, "", href);
      smoothScrollToId(id);
    });
  });

  // Testimonials: build stars + animate on reveal
  const starSvg = () => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "star");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute(
      "d",
      "M12 17.3 6.8 20l1-5.9L3.5 9.9l6-.9L12 3.6l2.5 5.4 6 .9-4.3 4.2 1 5.9L12 17.3Z",
    );
    path.setAttribute("fill", "currentColor");
    svg.appendChild(path);
    return svg;
  };

  const buildStars = (card) => {
    const wrap = card.querySelector(".stars");
    if (!wrap || wrap.childElementCount) return;
    for (let i = 0; i < 5; i++) wrap.appendChild(starSvg());
  };

  const animateStars = (card) => {
    const rating = Math.max(0, Math.min(5, Number(card.getAttribute("data-rating") || "0")));
    const stars = Array.from(card.querySelectorAll(".star"));
    stars.forEach((s) => s.classList.remove("is-filled"));
    if (prefersReducedMotion) {
      stars.slice(0, rating).forEach((s) => s.classList.add("is-filled"));
      return;
    }
    stars.forEach((s, idx) => {
      if (idx >= rating) return;
      window.setTimeout(() => s.classList.add("is-filled"), 90 * idx);
    });
  };

  $$(".testimonial").forEach((card) => buildStars(card));

  // Scroll reveal (fade/slide/zoom + stagger)
  const revealEls = $$("[data-reveal]");
  revealEls.forEach((el) => {
    const delay = Number(el.getAttribute("data-delay") || "0");
    el.style.setProperty("--delay", `${Math.max(0, delay)}ms`);
  });

  if ("IntersectionObserver" in window) {
    const ro = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          if (entry.target instanceof HTMLElement && entry.target.classList.contains("testimonial")) {
            animateStars(entry.target);
          }
          ro.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -10% 0px" },
    );
    revealEls.forEach((el) => ro.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-revealed"));
  }

  // Typing effect (Home intro)
  const typeText = async (el, text, { speedMs = 18, startDelayMs = 200 } = {}) => {
    if (!el) return;
    el.textContent = "";
    if (prefersReducedMotion) {
      el.textContent = text;
      return;
    }
    await new Promise((r) => setTimeout(r, startDelayMs));
    for (let i = 0; i < text.length; i++) {
      el.textContent += text[i];
      const ch = text[i];
      const extra = ch === "." || ch === "," ? 90 : ch === " " ? 0 : 0;
      await new Promise((r) => setTimeout(r, speedMs + extra));
    }
  };

  const escapeHtml = (s) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

  const highlightKeywords = (el, keywords) => {
    if (!el) return;
    const raw = el.textContent || "";
    if (!raw) return;
    const escaped = escapeHtml(raw);
    const pattern = new RegExp(`\\b(${keywords.map((k) => k.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")).join("|")})\\b`, "gi");
    el.innerHTML = escaped.replace(pattern, (m) => `<span class="kw">${m}</span>`);
  };

  if (typingTarget) {
    const text = typingTarget.getAttribute("data-text") || typingTarget.textContent || "";
    typeText(typingTarget, text, { speedMs: 16, startDelayMs: 180 }).then(() => {
      highlightKeywords(typingTarget, ["Laravel", "API", "APIs"]);
    });
  }

  // Micro-parallax on Home
  if (hero && !prefersReducedMotion) {
    let raf = 0;
    const onMove = (e) => {
      const rect = hero.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const px = (x - 0.5) * 2;
      const py = (y - 0.5) * 2;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        hero.style.setProperty("--px", px.toFixed(3));
        hero.style.setProperty("--py", py.toFixed(3));
      });
    };
    hero.addEventListener("mousemove", onMove, { passive: true });
    hero.addEventListener("mouseleave", () => {
      hero.style.setProperty("--px", "0");
      hero.style.setProperty("--py", "0");
    });
  }

  // Scroll indicator → next section
  scrollHint?.addEventListener("click", () => {
    smoothScrollToId("about");
  });

  // Footer year
  const year = new Date().getFullYear();
  const copyrightLine = $("#copyrightLine");
  if (copyrightLine) copyrightLine.textContent = `© ${year} Ahmed Hamdy. All rights reserved.`;
})();

