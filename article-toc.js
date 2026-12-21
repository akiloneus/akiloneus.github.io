(() => {
  const toggle = document.querySelector(".article-toc-toggle");
  const toc = document.querySelector(".article-toc");

  if (!toggle || !toc) return;

  const panel = toc.querySelector(".article-toc__panel");
  const links = Array.from(toc.querySelectorAll('#TableOfContents a[href^="#"]'));
  const headings = links
    .map((link) => document.getElementById(decodeURIComponent(link.getAttribute("href").slice(1))))
    .filter(Boolean);
  const mobileQuery = window.matchMedia("(max-width: 1119px)");
  const openLabel = toggle.dataset.openLabel;
  const closeLabel = toggle.dataset.closeLabel;

  function setOpen(open, returnFocus = false) {
    toc.classList.toggle("is-open", open);
    document.body.classList.toggle("article-toc-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? closeLabel : openLabel);
    toggle.setAttribute("title", open ? closeLabel : openLabel);

    if (open) {
      window.setTimeout(() => links[0]?.focus(), 170);
    } else if (returnFocus) {
      toggle.focus();
    }
  }

  toggle.addEventListener("click", () => setOpen(!toc.classList.contains("is-open")));

  toc.addEventListener("click", (event) => {
    if (mobileQuery.matches && !panel.contains(event.target)) setOpen(false, true);
  });

  let pinnedId = null;
  let pinnedScrollY = null;
  let ignoreScrollUntil = 0;

  function headingById(id) {
    return headings.find((heading) => heading.id === id) || null;
  }

  function pinHeading(id) {
    if (!headingById(id)) return;
    pinnedId = id;
    pinnedScrollY = null;
    ignoreScrollUntil = performance.now() + 250;
    setActive(id);
  }

  links.forEach((link) => {
    link.addEventListener("click", () => {
      const targetId = decodeURIComponent(link.getAttribute("href").slice(1));
      pinHeading(targetId);
      if (mobileQuery.matches) setOpen(false);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toc.classList.contains("is-open")) {
      event.preventDefault();
      setOpen(false, true);
    }
  });

  const closeForDesktop = () => {
    if (!mobileQuery.matches) setOpen(false);
  };

  if (mobileQuery.addEventListener) {
    mobileQuery.addEventListener("change", closeForDesktop);
  } else {
    mobileQuery.addListener(closeForDesktop);
  }

  function setActive(id) {
    links.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  function updateActive(fromScroll = false) {
    if (!headings.length) return;

    if (pinnedId) {
      if (fromScroll) {
        if (performance.now() < ignoreScrollUntil || pinnedScrollY === null) {
          pinnedScrollY = window.scrollY;
          setActive(pinnedId);
          return;
        }
        if (Math.abs(window.scrollY - pinnedScrollY) <= 6) {
          setActive(pinnedId);
          return;
        }
        pinnedId = null;
        pinnedScrollY = null;
      } else {
        setActive(pinnedId);
        return;
      }
    }

    const baseMarker = Math.min(window.innerHeight * 0.3, 260);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    let marker = baseMarker;

    if (maxScroll > 0 && window.scrollY > 0) {
      const remaining = Math.max(0, maxScroll - window.scrollY);
      const ramp = Math.min(maxScroll, Math.max(1, window.innerHeight - baseMarker));
      if (remaining <= 2) {
        marker = window.innerHeight;
      } else if (remaining < ramp) {
        const progress = 1 - remaining / ramp;
        marker = baseMarker + progress * (window.innerHeight - baseMarker);
      }
    }

    let current = headings[0];

    headings.forEach((heading) => {
      if (heading.getBoundingClientRect().top <= marker) current = heading;
    });

    setActive(current.id);
  }

  function syncFromHash() {
    if (!window.location.hash) return false;
    const targetId = decodeURIComponent(window.location.hash.slice(1));
    const heading = headingById(targetId);
    if (!heading) return false;
    const top = heading.getBoundingClientRect().top;
    if (top >= -20 && top <= window.innerHeight) {
      pinnedId = targetId;
      pinnedScrollY = window.scrollY;
      setActive(targetId);
      return true;
    }
    return false;
  }

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      updateActive(true);
      ticking = false;
    });
  }, { passive: true });

  window.addEventListener("hashchange", () => {
    if (!syncFromHash()) updateActive(false);
  });

  window.addEventListener("resize", () => updateActive(false));
  if (!syncFromHash()) updateActive(false);
})();
