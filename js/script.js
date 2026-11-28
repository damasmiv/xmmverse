document.addEventListener("DOMContentLoaded", () => {
  if (typeof feather !== "undefined") {
    feather.replace();
  }

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ========================================
     0. PERSONA BROADCAST INTRO & NAV SLASH FX
     ======================================== */
  const personaIntro = document.getElementById("persona-intro");
  const personaSlash = document.getElementById("persona-slash");

  const finishIntro = () => {
    if (!personaIntro || personaIntro.classList.contains("is-done")) return;
    personaIntro.classList.add("is-exiting");
    document.body.classList.add("hero-ready");
    setTimeout(() => {
      personaIntro.classList.add("is-done");
    }, 480);
  };

  if (personaIntro) {
    if (prefersReducedMotion) {
      personaIntro.classList.add("is-done");
      document.body.classList.add("hero-ready");
    } else {
      const introTimer = setTimeout(finishIntro, 820);
      personaIntro.addEventListener("click", () => {
        clearTimeout(introTimer);
        finishIntro();
      });
    }
  } else {
    document.body.classList.add("hero-ready");
  }

  const triggerNavSlash = () => {
    if (!personaSlash || prefersReducedMotion) return;
    personaSlash.classList.remove("is-firing");
    void personaSlash.offsetWidth;
    personaSlash.classList.add("is-firing");
    setTimeout(() => personaSlash.classList.remove("is-firing"), 420);
  };

  /* ========================================
     1. NAVBAR, SCROLL SPY & PROGRESS METER
     ======================================== */
  const navbar = document.getElementById("navbar");
  const navbarNav = document.getElementById("navbar-nav");
  const navOverlay = document.getElementById("nav-overlay");
  const menuToggle = document.getElementById("menu-toggle");
  const scrollProgress = document.getElementById("scroll-progress");
  const backToTopBtn = document.getElementById("back-to-top");
  const navLinks = document.querySelectorAll('.nav-link[href^="#"]');
  const sections = document.querySelectorAll("section[id]");

  const closeMobileMenu = () => {
    navbarNav.classList.remove("active");
    navOverlay.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
  };

  menuToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = navbarNav.classList.toggle("active");
    navOverlay.classList.toggle("active", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navOverlay.addEventListener("click", closeMobileMenu);
  navLinks.forEach((link) =>
    link.addEventListener("click", () => {
      closeMobileMenu();
      triggerNavSlash();
    })
  );

  const updateOnScroll = () => {
    const scrollY = window.scrollY;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollY / docHeight) * 100) : 0;

    if (scrollProgress) scrollProgress.style.width = `${pct}%`;
    navbar.classList.toggle("scrolled", scrollY > 40);
    backToTopBtn.classList.toggle("visible", scrollY > 480);

    let currentId = "home";
    sections.forEach((sec) => {
      if (scrollY >= sec.offsetTop - 170) currentId = sec.id;
    });

    navLinks.forEach((link) => {
      link.classList.toggle(
        "active",
        link.getAttribute("href") === `#${currentId}`
      );
    });
  };

  window.addEventListener("scroll", updateOnScroll, { passive: true });
  updateOnScroll();

  backToTopBtn.addEventListener("click", () => {
    triggerNavSlash();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ========================================
     2. KINETIC SCROLL REVEAL
     ======================================== */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );
    revealEls.forEach((el) => obs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ========================================
     3. FLOATING MINI TAPE SPOTIFY DECK
     ======================================== */
  const floatingToggle = document.getElementById("floating-music-toggle");
  const floatingPanel = document.getElementById("floating-music-panel");
  const floatingClose = document.getElementById("floating-music-close");
  const floatingIframe = document.getElementById("floating-spotify-iframe");
  const navTapeBtn = document.getElementById("nav-tape-btn");
  const openFloatingBtn = document.getElementById("open-floating-player");

  let spotifyLoaded = false;

  const setFloatingPlayer = (open) => {
    if (open && !spotifyLoaded && floatingIframe.dataset.src) {
      floatingIframe.src = floatingIframe.dataset.src;
      spotifyLoaded = true;
    }
    floatingPanel.classList.toggle("open", open);
    floatingPanel.setAttribute("aria-hidden", String(!open));
    floatingToggle.setAttribute("aria-expanded", String(open));
  };

  floatingToggle.addEventListener("click", () => {
    setFloatingPlayer(!floatingPanel.classList.contains("open"));
  });

  floatingClose.addEventListener("click", () => setFloatingPlayer(false));

  if (navTapeBtn) {
    navTapeBtn.addEventListener("click", () => {
      closeMobileMenu();
      setFloatingPlayer(!floatingPanel.classList.contains("open"));
    });
  }

  if (openFloatingBtn) {
    openFloatingBtn.addEventListener("click", () => setFloatingPlayer(true));
  }

  /* ========================================
     4. ROSTER: PRINTS + PERSONA CUT-IN INDEX + CONFIDANT PASS
     ======================================== */
  const membersGrid = document.getElementById("members-grid");
  const membersIndexWrap = document.getElementById("members-index-wrap");
  const rosterIndexList = document.getElementById("roster-index-list");
  const rosterPreviewBox = document.getElementById("roster-preview-box");
  const rosterPreviewImg = document.getElementById("roster-preview-img");
  const rosterPreviewCode = document.getElementById("roster-preview-code");
  const rosterPreviewName = document.getElementById("roster-preview-name");
  const rosterPreviewRole = document.getElementById("roster-preview-role");

  const memberCards = Array.from(membersGrid.querySelectorAll(".member-card"));
  const memberSearch = document.getElementById("member-search");
  const memberSearchClear = document.getElementById("member-search-clear");
  const filterBtns = document.querySelectorAll(".filter-btn");
  const sortBtn = document.getElementById("member-sort");
  const rosterViewBtns = document.querySelectorAll(".roster-view-btn");
  const membersCountEl = document.getElementById("members-count");
  const membersEmptyEl = document.getElementById("members-empty");

  let activeFilter = "all";
  let activeSort = "absen";
  let activeRosterView = "cards";
  let lastCutInAbsen = null;

  const updateIndexPreview = (card, animate = true) => {
    if (!card) return;
    const num = String(card.dataset.absen).padStart(2, "0");
    rosterPreviewImg.src = card.dataset.img;
    rosterPreviewImg.alt = card.dataset.name;
    rosterPreviewCode.textContent = `NO.${num}`;
    rosterPreviewName.textContent = card.dataset.name;
    rosterPreviewRole.textContent = card.dataset.role
      ? `★ ${card.dataset.role.toUpperCase()}`
      : "MM2023 CONFIDANT";

    // Trigger Persona diagonal Cut-In flash when switching subject
    if (animate && !prefersReducedMotion && lastCutInAbsen !== num) {
      rosterPreviewBox.classList.remove("is-cutin");
      void rosterPreviewBox.offsetWidth;
      rosterPreviewBox.classList.add("is-cutin");
    }
    lastCutInAbsen = num;
  };

  const renderIndexList = (visibleCards) => {
    rosterIndexList.innerHTML = "";
    visibleCards.forEach((card, idx) => {
      const num = String(card.dataset.absen).padStart(2, "0");
      const row = document.createElement("button");
      row.type = "button";
      row.className = "index-row" + (idx === 0 ? " is-focused" : "");
      row.innerHTML = `
        <span class="index-row-num">${num}</span>
        <span class="index-row-name">${card.dataset.name}</span>
        <span class="index-row-role">${card.dataset.role || ""}</span>
        <span class="index-row-go">PASS &nearr;</span>
      `;
      const focusPreview = () => {
        rosterIndexList
          .querySelectorAll(".index-row")
          .forEach((r) => r.classList.remove("is-focused"));
        row.classList.add("is-focused");
        updateIndexPreview(card, true);
      };
      row.addEventListener("mouseenter", focusPreview);
      row.addEventListener("focus", focusPreview);
      row.addEventListener("click", () => openMemberModal(card));
      rosterIndexList.appendChild(row);
    });
    if (visibleCards.length > 0) {
      updateIndexPreview(visibleCards[0], false);
    }
  };

  const applyMemberFilters = () => {
    const query = memberSearch.value.trim().toLowerCase();
    memberSearchClear.hidden = query.length === 0;

    const sorted = [...memberCards].sort((a, b) => {
      if (activeSort === "alpha") {
        return a.dataset.name.localeCompare(b.dataset.name);
      }
      return Number(a.dataset.absen) - Number(b.dataset.absen);
    });

    const visibleCards = [];
    sorted.forEach((card) => {
      membersGrid.appendChild(card);
      const isOfficer = card.dataset.officer === "true";
      const matchFilter = activeFilter === "all" || isOfficer;
      const haystack =
        `${card.dataset.name} ${card.dataset.absen} absen ${card.dataset.role}`.toLowerCase();
      const matchQuery = !query || haystack.includes(query);
      const show = matchFilter && matchQuery;
      card.hidden = !show;
      if (show) visibleCards.push(card);
    });

    membersCountEl.textContent = `SHOWING ${String(
      visibleCards.length
    ).padStart(2, "0")} / ${memberCards.length} SUBJECTS`;

    const hasResults = visibleCards.length > 0;
    membersEmptyEl.hidden = hasResults;
    membersGrid.hidden = !hasResults || activeRosterView !== "cards";
    membersIndexWrap.hidden = !hasResults || activeRosterView !== "index";

    renderIndexList(visibleCards);
  };

  memberSearch.addEventListener("input", applyMemberFilters);
  memberSearchClear.addEventListener("click", () => {
    memberSearch.value = "";
    applyMemberFilters();
    memberSearch.focus();
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      applyMemberFilters();
    });
  });

  sortBtn.addEventListener("click", () => {
    activeSort = activeSort === "absen" ? "alpha" : "absen";
    sortBtn.dataset.sort = activeSort;
    sortBtn.textContent = activeSort === "absen" ? "SORT: ABSEN" : "SORT: A–Z";
    applyMemberFilters();
  });

  rosterViewBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeRosterView = btn.dataset.rosterView;
      rosterViewBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      applyMemberFilters();
    });
  });

  // Confidant Student Pass Modal
  const memberModal = document.getElementById("member-modal");
  const memberModalCard = document.getElementById("member-modal-card");
  const memberModalImg = document.getElementById("member-modal-img");
  const memberModalAbsen = document.getElementById("member-modal-absen");
  const memberModalName = document.getElementById("member-modal-name");
  const memberModalRole = document.getElementById("member-modal-role");
  const memberModalRank = document.getElementById("member-modal-rank");
  const memberModalCounter = document.getElementById("member-modal-counter");
  const memberModalClose = document.getElementById("member-modal-close");
  const memberModalPrev = document.getElementById("member-modal-prev");
  const memberModalNext = document.getElementById("member-modal-next");

  let visibleMembersForModal = [];
  let currentMemberIdx = 0;

  const renderMemberModal = () => {
    const card = visibleMembersForModal[currentMemberIdx];
    if (!card) return;
    const absenNum = String(card.dataset.absen).padStart(2, "0");
    memberModalImg.src = card.dataset.img;
    memberModalImg.alt = card.dataset.name;
    memberModalAbsen.textContent = `ABSEN NO. ${absenNum}`;
    memberModalName.textContent = card.dataset.name;
    memberModalRank.textContent = card.dataset.role
      ? `CONFIDANT // ${card.dataset.role.toUpperCase()}`
      : `CONFIDANT PASS // NO.${absenNum}`;

    if (card.dataset.role) {
      const solid =
        card.dataset.role === "Chairman of the Class"
          ? " role-stamp-solid"
          : "";
      memberModalRole.innerHTML = `<span class="role-stamp${solid}">${card.dataset.role.toUpperCase()}</span>`;
    } else {
      memberModalRole.innerHTML = "";
    }

    memberModalCounter.textContent = `${String(currentMemberIdx + 1).padStart(
      2,
      "0"
    )} / ${String(visibleMembersForModal.length).padStart(2, "0")}`;

    // Re-trigger snappy Confidant Slam
    if (!prefersReducedMotion) {
      memberModalCard.style.animation = "none";
      void memberModalCard.offsetWidth;
      memberModalCard.style.animation = "";
    }
  };

  const openMemberModal = (clickedCard) => {
    visibleMembersForModal = memberCards.filter((c) => !c.hidden);
    currentMemberIdx = Math.max(0, visibleMembersForModal.indexOf(clickedCard));
    memberModal.hidden = false;
    document.body.classList.add("modal-open");
    renderMemberModal();
  };

  const closeMemberModal = () => {
    memberModal.hidden = true;
    if (lightbox.hidden) document.body.classList.remove("modal-open");
  };

  memberCards.forEach((card) => {
    card.addEventListener("click", () => openMemberModal(card));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMemberModal(card);
      }
    });
  });

  memberModalClose.addEventListener("click", closeMemberModal);
  memberModal.addEventListener("click", (e) => {
    if (e.target === memberModal) closeMemberModal();
  });
  memberModalPrev.addEventListener("click", () => {
    currentMemberIdx =
      (currentMemberIdx - 1 + visibleMembersForModal.length) %
      visibleMembersForModal.length;
    renderMemberModal();
  });
  memberModalNext.addEventListener("click", () => {
    currentMemberIdx = (currentMemberIdx + 1) % visibleMembersForModal.length;
    renderMemberModal();
  });

  applyMemberFilters();

  /* ========================================
     5. 3-MODE FILM ARCHIVE + SHUTTER CHANNEL FX
     ======================================== */
  const rawFrames = [
    { id: 8, w: 1600, h: 1200, note: "jam pelajaran mode hp" },
    { id: 2, w: 1280, h: 853, note: "mm23 throwback" },
    { id: 3, w: 1280, h: 853, note: "bareng-bareng terus" },
    { id: 4, w: 1600, h: 1200, note: "cerita di sekolah" },
    { id: 5, w: 1600, h: 900, note: "wide shot kelas" },
    { id: 6, w: 1600, h: 1200, note: "candid moment" },
    { id: 7, w: 1600, h: 1200, note: "squad mm23" },
    { id: 1, w: 1280, h: 853, note: "awal perjalanan" },
    { id: 9, w: 1280, h: 853, note: "satu frame, satu keluarga" },
    { id: 10, w: 1200, h: 1600, note: "selfie lab komputer" },
    { id: 11, w: 1200, h: 1600, note: "portrait kenangan" },
    { id: 12, w: 1280, h: 960, note: "momen gak terlupakan" },
    { id: 13, w: 1600, h: 1200, note: "angkatan 16 solid" },
    { id: 14, w: 1600, h: 1067, note: "flash night & batik pants" },
    { id: 15, w: 1600, h: 1067, note: "karya & tawa" },
    { id: 16, w: 1600, h: 1067, note: "dokumentasi mm23" },
    { id: 17, w: 1600, h: 1067, note: "hari-hari terakhir" },
    { id: 18, w: 1600, h: 1067, note: "we are family" },
    { id: 20, w: 1600, h: 1067, note: "kebersamaan 2023-2026" },
    { id: 21, w: 1600, h: 1067, note: "jeep squad trip!" },
    { id: 22, w: 1600, h: 1067, note: "menuju kelulusan" },
    { id: 23, w: 1600, h: 1067, note: "end of roll #16" },
  ];

  const tilts = [-2.2, 1.4, -1.1, 2.0, -1.8, 0.9, -0.8, 1.7];

  const memoriesData = rawFrames.map((item, idx) => {
    const code = `${String(idx + 1).padStart(2, "0")}A`;
    return {
      index: idx,
      code,
      label: `FRAME ${code}`,
      note: item.note,
      src: `img/optimized/memories/${item.id}.jpg`,
      thumb: `img/optimized/thumbs/${item.id}.jpg`,
      downloadName: `MM2023-Frame-${code}.jpg`,
      w: item.w,
      h: item.h,
      tilt: tilts[idx % tilts.length],
      tapeRot: idx % 2 === 0 ? -3.5 : 3,
    };
  });

  const galleryViewBtns = document.querySelectorAll(".gallery-view-btn");
  const viewPanels = {
    film: document.getElementById("view-film"),
    contact: document.getElementById("view-contact"),
    scrapbook: document.getElementById("view-scrapbook"),
  };

  const galleryCounter = document.getElementById("gallery-counter");
  const autoplayBtn = document.getElementById("gallery-autoplay");
  const shuffleBtn = document.getElementById("gallery-shuffle");
  const openLightboxBtn = document.getElementById("gallery-open-lightbox");

  const spotlightStage = document.getElementById("spotlight-stage");
  const spotlightBackdrop = document.getElementById("spotlight-backdrop");
  const spotlightImg = document.getElementById("spotlight-img");
  const shutterWipe = document.getElementById("shutter-wipe");
  const spotlightClickZoom = document.getElementById("spotlight-click-zoom");
  const spotlightPrev = document.getElementById("spotlight-prev");
  const spotlightNext = document.getElementById("spotlight-next");
  const spotlightProgressBar = document.getElementById("spotlight-progress-bar");
  const spotlightCaptionIndex = document.getElementById("spotlight-caption-index");
  const spotlightCaptionMeta = document.getElementById("spotlight-caption-meta");
  const filmEdgeCodeTop = document.getElementById("film-edge-code-top");
  const spotlightDownload = document.getElementById("spotlight-download");
  const spotlightExpand = document.getElementById("spotlight-expand");
  const filmstripTrack = document.getElementById("filmstrip-track");
  const contactGrid = document.getElementById("contact-grid");
  const scrapbookGrid = document.getElementById("scrapbook-grid");

  // Lightbox elements
  const lightbox = document.getElementById("lightbox");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxZoom = document.getElementById("lightbox-zoom");
  const lightboxAutoplay = document.getElementById("lightbox-autoplay");
  const lightboxDownload = document.getElementById("lightbox-download");
  const lightboxThumbs = document.getElementById("lightbox-thumbs");
  const lightboxStage = document.getElementById("lightbox-stage");

  let currentSlide = 0;
  let activeGalleryMode = "film";
  let isAutoplay = false;
  let autoplayTimer = null;
  let progressInterval = null;
  const SLIDE_DURATION = 4200;

  const filmstripBtns = [];
  const lightboxThumbBtns = [];

  memoriesData.forEach((mem, i) => {
    const fBtn = document.createElement("button");
    fBtn.type = "button";
    fBtn.className = "filmstrip-item" + (i === 0 ? " active" : "");
    fBtn.setAttribute("aria-label", `Buka ${mem.label}`);
    fBtn.innerHTML = `
      <img src="${mem.thumb}" alt="${mem.label}" loading="lazy" />
      <span class="filmstrip-num">&#9656; ${mem.code}</span>
    `;
    fBtn.addEventListener("click", () => {
      goToSlide(i);
      if (isAutoplay) restartAutoplayTimer();
    });
    filmstripTrack.appendChild(fBtn);
    filmstripBtns.push(fBtn);

    const cCell = document.createElement("div");
    cCell.className = "contact-cell";
    cCell.tabIndex = 0;
    cCell.setAttribute("role", "button");
    cCell.setAttribute("aria-label", `Lihat ${mem.label} di Darkroom`);
    cCell.innerHTML = `
      <div class="contact-img-wrap">
        <img src="${mem.thumb}" alt="${mem.label}" width="${mem.w}" height="${mem.h}" loading="lazy" />
      </div>
      <div class="contact-cell-foot">
        <span>&#9656; ${mem.code}</span>
        <span>${mem.w}&times;${mem.h}</span>
      </div>
    `;
    cCell.addEventListener("click", () => openLightbox(i));
    cCell.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(i);
      }
    });
    contactGrid.appendChild(cCell);

    const sCard = document.createElement("div");
    sCard.className = "scrap-print";
    sCard.tabIndex = 0;
    sCard.style.setProperty("--tilt", `${mem.tilt}deg`);
    sCard.style.setProperty("--tape-rot", `${mem.tapeRot}deg`);
    sCard.setAttribute("role", "button");
    sCard.setAttribute("aria-label", `Lihat ${mem.label} fullscreen`);
    sCard.innerHTML = `
      <img src="${mem.thumb}" alt="${mem.label}" width="${mem.w}" height="${mem.h}" loading="lazy" />
      <div class="scrap-caption">
        <span class="scrap-hand">${mem.note}</span>
        <span class="scrap-code">#${mem.code}</span>
      </div>
    `;
    sCard.addEventListener("click", () => openLightbox(i));
    sCard.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(i);
      }
    });
    scrapbookGrid.appendChild(sCard);

    const lBtn = document.createElement("button");
    lBtn.type = "button";
    lBtn.className = "lightbox-thumb" + (i === 0 ? " active" : "");
    lBtn.setAttribute("aria-label", `Pindah ke ${mem.label}`);
    lBtn.innerHTML = `<img src="${mem.thumb}" alt="${mem.label}" loading="lazy" />`;
    lBtn.addEventListener("click", () => {
      goToSlide(i, false);
      if (isAutoplay) restartAutoplayTimer();
    });
    lightboxThumbs.appendChild(lBtn);
    lightboxThumbBtns.push(lBtn);
  });

  const preloadAdjacent = (idx) => {
    const next = memoriesData[(idx + 1) % memoriesData.length];
    const prev =
      memoriesData[(idx - 1 + memoriesData.length) % memoriesData.length];
    [next, prev].forEach((m) => {
      const pre = new Image();
      pre.src = m.src;
    });
  };

  const triggerShutterWipe = () => {
    if (!shutterWipe || prefersReducedMotion) return;
    shutterWipe.classList.remove("is-wiping");
    void shutterWipe.offsetWidth;
    shutterWipe.classList.add("is-wiping");
  };

  const goToSlide = (idx, animate = true) => {
    currentSlide = (idx + memoriesData.length) % memoriesData.length;
    const mem = memoriesData[currentSlide];
    const counterText = `${mem.code} / ${String(memoriesData.length).padStart(
      2,
      "0"
    )}`;

    galleryCounter.textContent = counterText;
    filmEdgeCodeTop.textContent = `▸ ${mem.code}`;
    spotlightCaptionIndex.textContent = mem.label;
    spotlightCaptionMeta.textContent = `${mem.note.toUpperCase()} — KLIK UNTUK DARKROOM`;
    spotlightDownload.href = mem.src;
    spotlightDownload.download = mem.downloadName;

    if (animate && !prefersReducedMotion) {
      triggerShutterWipe();
      spotlightImg.classList.add("is-switching");
      setTimeout(() => {
        spotlightImg.src = mem.src;
        spotlightImg.alt = mem.label;
        spotlightBackdrop.src = mem.thumb;
        spotlightImg.classList.remove("is-switching");
      }, 115);
    } else {
      spotlightImg.src = mem.src;
      spotlightImg.alt = mem.label;
      spotlightBackdrop.src = mem.thumb;
    }

    filmstripBtns.forEach((btn, i) => {
      const active = i === currentSlide;
      btn.classList.toggle("active", active);
      if (active) {
        const scrollTarget =
          btn.offsetLeft -
          filmstripTrack.clientWidth / 2 +
          btn.clientWidth / 2;
        filmstripTrack.scrollTo({
          left: Math.max(0, scrollTarget),
          behavior: "smooth",
        });
      }
    });

    lightboxImg.classList.remove("zoomed");
    updateZoomButton(false);
    lightboxImg.src = mem.src;
    lightboxImg.alt = mem.label;
    lightboxTitle.textContent = `${mem.label} — ${mem.note.toUpperCase()}`;
    lightboxCounter.textContent = `${String(currentSlide + 1).padStart(
      2,
      "0"
    )} / ${memoriesData.length}`;
    lightboxDownload.href = mem.src;
    lightboxDownload.download = mem.downloadName;

    lightboxThumbBtns.forEach((btn, i) => {
      const active = i === currentSlide;
      btn.classList.toggle("active", active);
      if (active && !lightbox.hidden) {
        btn.scrollIntoView({
          behavior: "smooth",
          inline: "center",
          block: "nearest",
        });
      }
    });

    preloadAdjacent(currentSlide);
  };

  galleryViewBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeGalleryMode = btn.dataset.view;
      galleryViewBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      Object.entries(viewPanels).forEach(([key, panel]) => {
        panel.hidden = key !== activeGalleryMode;
      });
      if (activeGalleryMode !== "film" && isAutoplay && lightbox.hidden) {
        stopAutoplay();
      }
    });
  });

  const updateAutoplayButtons = (playing) => {
    autoplayBtn.classList.toggle("is-active", playing);
    autoplayBtn.setAttribute("aria-pressed", String(playing));
    autoplayBtn.textContent = playing ? "❚❚ PAUSE" : "▶ ROLL";
    lightboxAutoplay.classList.toggle("is-active", playing);
    lightboxAutoplay.textContent = playing ? "❚❚ PAUSE" : "▶ ROLL";
  };

  const restartAutoplayTimer = () => {
    clearTimeout(autoplayTimer);
    clearInterval(progressInterval);
    const start = Date.now();
    spotlightProgressBar.style.width = "0%";

    progressInterval = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / SLIDE_DURATION) * 100);
      spotlightProgressBar.style.width = `${pct}%`;
    }, 50);

    autoplayTimer = setTimeout(() => {
      goToSlide(currentSlide + 1);
      if (isAutoplay) restartAutoplayTimer();
    }, SLIDE_DURATION);
  };

  const startAutoplay = () => {
    if (activeGalleryMode !== "film" && lightbox.hidden) {
      galleryViewBtns[0].click();
    }
    isAutoplay = true;
    updateAutoplayButtons(true);
    restartAutoplayTimer();
  };

  const stopAutoplay = () => {
    isAutoplay = false;
    clearTimeout(autoplayTimer);
    clearInterval(progressInterval);
    spotlightProgressBar.style.width = "0%";
    updateAutoplayButtons(false);
  };

  const toggleAutoplay = () => (isAutoplay ? stopAutoplay() : startAutoplay());

  autoplayBtn.addEventListener("click", toggleAutoplay);
  lightboxAutoplay.addEventListener("click", toggleAutoplay);

  shuffleBtn.addEventListener("click", () => {
    let randIdx = currentSlide;
    while (randIdx === currentSlide && memoriesData.length > 1) {
      randIdx = Math.floor(Math.random() * memoriesData.length);
    }
    if (activeGalleryMode !== "film" && lightbox.hidden) {
      openLightbox(randIdx);
    } else {
      goToSlide(randIdx);
      if (isAutoplay) restartAutoplayTimer();
    }
  });

  spotlightPrev.addEventListener("click", () => {
    goToSlide(currentSlide - 1);
    if (isAutoplay) restartAutoplayTimer();
  });

  spotlightNext.addEventListener("click", () => {
    goToSlide(currentSlide + 1);
    if (isAutoplay) restartAutoplayTimer();
  });

  // Darkroom Lightbox
  const updateZoomButton = (zoomed) => {
    lightboxZoom.classList.toggle("is-active", zoomed);
    lightboxZoom.textContent = zoomed ? "ZOOM -" : "ZOOM +";
  };

  const toggleLightboxZoom = () => {
    const zoomed = lightboxImg.classList.toggle("zoomed");
    updateZoomButton(zoomed);
  };

  const openLightbox = (idx = currentSlide) => {
    lightbox.hidden = false;
    document.body.classList.add("modal-open");
    goToSlide(idx, false);
  };

  const closeLightbox = () => {
    lightbox.hidden = true;
    lightboxImg.classList.remove("zoomed");
    updateZoomButton(false);
    if (memberModal.hidden) document.body.classList.remove("modal-open");
  };

  openLightboxBtn.addEventListener("click", () => openLightbox(currentSlide));
  spotlightExpand.addEventListener("click", () => openLightbox(currentSlide));
  spotlightClickZoom.addEventListener("click", () =>
    openLightbox(currentSlide)
  );
  lightboxClose.addEventListener("click", closeLightbox);
  lightboxZoom.addEventListener("click", toggleLightboxZoom);
  lightboxImg.addEventListener("click", toggleLightboxZoom);

  lightboxPrev.addEventListener("click", () => {
    goToSlide(currentSlide - 1, false);
    if (isAutoplay) restartAutoplayTimer();
  });

  lightboxNext.addEventListener("click", () => {
    goToSlide(currentSlide + 1, false);
    if (isAutoplay) restartAutoplayTimer();
  });

  lightboxStage.addEventListener("click", (e) => {
    if (e.target === lightboxStage) closeLightbox();
  });

  // Touch Swipe Support
  const attachSwipe = (el, onLeft, onRight) => {
    let sx = 0;
    let sy = 0;
    el.addEventListener(
      "touchstart",
      (e) => {
        sx = e.changedTouches[0].clientX;
        sy = e.changedTouches[0].clientY;
      },
      { passive: true }
    );
    el.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) onLeft();
          else onRight();
        }
      },
      { passive: true }
    );
  };

  attachSwipe(
    spotlightStage,
    () => {
      goToSlide(currentSlide + 1);
      if (isAutoplay) restartAutoplayTimer();
    },
    () => {
      goToSlide(currentSlide - 1);
      if (isAutoplay) restartAutoplayTimer();
    }
  );

  attachSwipe(
    lightboxStage,
    () => {
      if (!lightboxImg.classList.contains("zoomed")) {
        goToSlide(currentSlide + 1, false);
        if (isAutoplay) restartAutoplayTimer();
      }
    },
    () => {
      if (!lightboxImg.classList.contains("zoomed")) {
        goToSlide(currentSlide - 1, false);
        if (isAutoplay) restartAutoplayTimer();
      }
    }
  );

  // Keyboard Navigation
  document.addEventListener("keydown", (e) => {
    if (!lightbox.hidden) {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") {
        goToSlide(currentSlide + 1, false);
        if (isAutoplay) restartAutoplayTimer();
      } else if (e.key === "ArrowLeft") {
        goToSlide(currentSlide - 1, false);
        if (isAutoplay) restartAutoplayTimer();
      }
      return;
    }

    if (!memberModal.hidden) {
      if (e.key === "Escape") closeMemberModal();
      else if (e.key === "ArrowRight") memberModalNext.click();
      else if (e.key === "ArrowLeft") memberModalPrev.click();
      return;
    }

    if (e.key === "Escape") {
      closeMobileMenu();
      if (floatingPanel.classList.contains("open")) {
        setFloatingPlayer(false);
      }
    }
  });

  goToSlide(0, false);
});
