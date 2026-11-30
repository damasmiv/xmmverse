document.addEventListener("DOMContentLoaded", () => {
  if (typeof feather !== "undefined") {
    feather.replace();
  }

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // Stack-aware Modal Focus Trap & Restoration (WCAG keyboard navigation)
  const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const focusTrapStack = [];

  const getFocusableIn = (container) => {
    if (!container) return [];
    return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      (el) => !el.hidden && !el.closest("[hidden]") && el.offsetParent !== null
    );
  };

  const pushFocusTrap = (container, preferredEl = null) => {
    if (!container) return;
    const opener =
      document.activeElement && document.activeElement !== document.body
        ? document.activeElement
        : null;
    // Avoid duplicating the same container on top of the stack
    const existingIdx = focusTrapStack.findIndex((item) => item.container === container);
    if (existingIdx !== -1) focusTrapStack.splice(existingIdx, 1);
    focusTrapStack.push({ container, opener });

    requestAnimationFrame(() => {
      if (container.hidden) return;
      const target =
        preferredEl &&
        !preferredEl.hidden &&
        !preferredEl.disabled &&
        preferredEl.offsetParent !== null
          ? preferredEl
          : getFocusableIn(container)[0];
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch (e) {
          target.focus();
        }
      }
    });
  };

  const popFocusTrap = (container) => {
    const idx = focusTrapStack.findIndex((item) => item.container === container);
    if (idx === -1) return;
    const [entry] = focusTrapStack.splice(idx, 1);
    if (
      entry &&
      entry.opener &&
      document.contains(entry.opener) &&
      !entry.opener.hidden &&
      !entry.opener.closest("[hidden]")
    ) {
      requestAnimationFrame(() => {
        try {
          entry.opener.focus({ preventScroll: true });
        } catch (e) {
          entry.opener.focus();
        }
      });
    }
  };

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !focusTrapStack.length) return;
    const active = focusTrapStack[focusTrapStack.length - 1];
    if (!active || active.container.hidden) return;
    const items = getFocusableIn(active.container);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !active.container.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (
      document.activeElement === last ||
      !active.container.contains(document.activeElement)
    ) {
      e.preventDefault();
      first.focus();
    }
  });

  /* ========================================
     0. WARM PAPER / DARKROOM THEME TOGGLE
     ======================================== */
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-toggle-label");
  const metaThemeColor = document.getElementById("meta-theme-color");
  const appleStatusBarMeta = document.querySelector(
    'meta[name="apple-mobile-web-app-status-bar-style"]'
  );

  const applyTheme = (theme, persist = true) => {
    const clean = theme === "darkroom" ? "darkroom" : "paper";
    htmlEl.setAttribute("data-theme", clean);
    if (themeLabel) {
      themeLabel.textContent = clean === "paper" ? "Gelap" : "Paper";
    }
    if (metaThemeColor) {
      metaThemeColor.setAttribute(
        "content",
        clean === "paper" ? "#f7f3eb" : "#131210"
      );
    }
    if (appleStatusBarMeta) {
      appleStatusBarMeta.setAttribute(
        "content",
        clean === "paper" ? "default" : "black"
      );
    }
    if (persist) {
      try {
        localStorage.setItem("mm23-theme", clean);
      } catch (e) {}
    }
  };

  applyTheme(htmlEl.getAttribute("data-theme") || "paper", false);

  if (themeToggle) {
    let isSwitchingTheme = false;

    themeToggle.addEventListener("click", (e) => {
      if (isSwitchingTheme) return;
      const next =
        htmlEl.getAttribute("data-theme") === "paper" ? "darkroom" : "paper";

      if (prefersReducedMotion) {
        applyTheme(next, true);
        return;
      }

      const rect = themeToggle.getBoundingClientRect();
      const x =
        e.clientX && e.clientX > 0 ? e.clientX : rect.left + rect.width / 2;
      const y =
        e.clientY && e.clientY > 0 ? e.clientY : rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      // Modern circular View Transition (Chrome, Edge, Safari 18+)
      if (typeof document.startViewTransition === "function") {
        isSwitchingTheme = true;
        htmlEl.classList.add("is-theme-transitioning");
        const transition = document.startViewTransition(() => {
          applyTheme(next, true);
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 680,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: "::view-transition-new(root)",
              }
            );
          })
          .catch(() => {});

        transition.finished
          .finally(() => {
            htmlEl.classList.remove("is-theme-transitioning");
            isSwitchingTheme = false;
          })
          .catch(() => {});
        return;
      }

      // Graceful radial veil fallback (Firefox / older Safari)
      isSwitchingTheme = true;
      const veil = document.createElement("div");
      veil.className = "theme-ripple-veil";
      veil.style.background = next === "darkroom" ? "#131210" : "#f7f3eb";
      veil.style.clipPath = `circle(0px at ${x}px ${y}px)`;
      document.body.appendChild(veil);

      requestAnimationFrame(() => {
        veil.style.clipPath = `circle(${endRadius}px at ${x}px ${y}px)`;
      });

      setTimeout(() => {
        applyTheme(next, true);
        veil.style.opacity = "0";
      }, 360);

      setTimeout(() => {
        veil.remove();
        isSwitchingTheme = false;
      }, 720);
    });
  }

  /* ========================================
     1. NAVBAR, SCROLL SPY & READING LINE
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
  navLinks.forEach((link) => link.addEventListener("click", closeMobileMenu));

  const updateOnScroll = () => {
    const scrollY = window.scrollY;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollY / docHeight) * 100) : 0;

    if (scrollProgress) scrollProgress.style.width = `${pct}%`;
    navbar.classList.toggle("scrolled", scrollY > 24);
    backToTopBtn.classList.toggle("visible", scrollY > 450);

    let currentId = "home";
    sections.forEach((sec) => {
      if (scrollY >= sec.offsetTop - 180) currentId = sec.id;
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ========================================
     2. GENTLE REVEAL ON SCROLL
     ======================================== */
  const revealEls = document.querySelectorAll(".reveal");
  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
    );
    revealEls.forEach((el) => obs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ========================================
     2B. LIVE TIME-CAPSULE COUNTER + COUNT-UP ON SCROLL
     ======================================== */
  const timeCapsuleEl = document.querySelector(".time-capsule");
  const daysSinceStartEl = document.getElementById("days-since-start");
  const clockSinceStartEl = document.getElementById("clock-since-start");
  const daysSinceGradEl = document.getElementById("days-since-grad");
  const clockSinceGradEl = document.getElementById("clock-since-grad");
  const gradCounterLabelEl = document.getElementById("grad-counter-label");

  if (daysSinceStartEl && daysSinceGradEl) {
    // Awal tahun ajaran Juli 2023 & Tanggal kelulusan 12 Mei 2026 (WIB +07:00)
    const startTs = new Date("2023-07-17T07:00:00+07:00").getTime();
    const gradTs = new Date("2026-05-12T00:00:00+07:00").getTime();

    const formatBreakdown = (diffMs) => {
      const totalSec = Math.max(0, Math.floor(diffMs / 1000));
      const daysNum = Math.floor(totalSec / 86400);
      const hrs = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      return {
        daysNum,
        days: daysNum.toLocaleString("id-ID"),
        clock: `${String(hrs).padStart(2, "0")}j : ${String(mins).padStart(
          2,
          "0"
        )}m : ${String(secs).padStart(2, "0")}d`,
      };
    };

    const getSnapshot = () => {
      const now = Date.now();
      const sinceStart = formatBreakdown(now - startTs);
      const gradDiff = now - gradTs;
      const gradInfo = formatBreakdown(Math.abs(gradDiff));
      return { sinceStart, gradDiff, gradInfo };
    };

    let countUpStarted = false;
    let isCountingUp = false;
    const canAnimateCountUp =
      !prefersReducedMotion && "IntersectionObserver" in window && timeCapsuleEl;

    const updateTimeCapsule = (skipDays = false) => {
      const { sinceStart, gradDiff, gradInfo } = getSnapshot();

      if (!skipDays) {
        daysSinceStartEl.textContent = sinceStart.days;
        daysSinceGradEl.textContent = gradInfo.days;
      }
      if (clockSinceStartEl) clockSinceStartEl.textContent = sinceStart.clock;
      if (clockSinceGradEl) clockSinceGradEl.textContent = gradInfo.clock;

      if (gradCounterLabelEl) {
        gradCounterLabelEl.textContent =
          gradDiff >= 0
            ? "Sejak resmi lulus · 12 Mei 2026"
            : "Menuju kelulusan · 12 Mei 2026";
      }
    };

    const runCountUp = () => {
      if (countUpStarted) return;
      countUpStarted = true;
      isCountingUp = true;

      const { sinceStart, gradInfo } = getSnapshot();
      const targetStart = sinceStart.daysNum;
      const targetGrad = gradInfo.daysNum;
      const duration = 1350;
      const t0 = performance.now();

      const step = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 4);

        daysSinceStartEl.textContent = Math.round(
          targetStart * eased
        ).toLocaleString("id-ID");
        daysSinceGradEl.textContent = Math.round(
          targetGrad * eased
        ).toLocaleString("id-ID");

        if (p < 1) {
          requestAnimationFrame(step);
        } else {
          isCountingUp = false;
          updateTimeCapsule(false);
        }
      };

      requestAnimationFrame(step);
    };

    if (canAnimateCountUp) {
      daysSinceStartEl.textContent = "0";
      daysSinceGradEl.textContent = "0";
      updateTimeCapsule(true);

      const capsuleObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              runCountUp();
              capsuleObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.25 }
      );
      capsuleObs.observe(timeCapsuleEl);
    } else {
      updateTimeCapsule(false);
    }

    setInterval(() => {
      updateTimeCapsule(canAnimateCountUp && (!countUpStarted || isCountingUp));
    }, 1000);
  }

  /* ========================================
     3. OPENING CURTAIN, BACKGROUND MP3 & SPOTIFY PLAYER
     ======================================== */
  const bgMusic = document.getElementById("bg-music");
  const openingCurtain = document.getElementById("opening-curtain");
  const openingEnterSound = document.getElementById("opening-enter-sound");
  const openingEnterSilent = document.getElementById("opening-enter-silent");
  const openingTrackHint = document.getElementById("opening-track-hint");
  const bgmToggleBtn = document.getElementById("bgm-toggle-btn");
  const bgmLabel = document.getElementById("bgm-label");

  const nowPlayingPill = document.getElementById("now-playing-pill");
  const npStatus = document.getElementById("np-status");
  const npTitle = document.getElementById("np-title");
  const npProgressFill = document.getElementById("np-progress-fill");
  const soundtrackBgmStatus = document.getElementById("soundtrack-bgm-status");
  const soundtrackBgmTitle = document.getElementById("soundtrack-bgm-title");
  const soundtrackBgmArtist = document.getElementById("soundtrack-bgm-artist");
  const soundtrackBgmBtn = document.getElementById("soundtrack-bgm-btn");

  const floatingToggle = document.getElementById("floating-music-toggle");
  const floatingPanel = document.getElementById("floating-music-panel");
  const floatingClose = document.getElementById("floating-music-close");
  const floatingIframe = document.getElementById("floating-spotify-iframe");
  const openFloatingBtn = document.getElementById("open-floating-player");
  const heroPlayJourney = document.getElementById("hero-play-journey");

  // Sync song title & artist from <audio data-title data-artist>
  const trackTitle =
    (bgMusic && bgMusic.dataset.title) || "Hyehwadong (or Ssangmundong)";
  const trackArtist =
    (bgMusic && bgMusic.dataset.artist) || "Reply 1988 OST";

  if (openingTrackHint) {
    openingTrackHint.textContent = `♪ ${trackTitle} — ${trackArtist}`;
  }
  if (npTitle) npTitle.textContent = trackTitle;
  if (soundtrackBgmTitle) soundtrackBgmTitle.textContent = trackTitle;
  if (soundtrackBgmArtist) soundtrackBgmArtist.textContent = trackArtist;

  let spotifyLoaded = false;
  let audioAvailable = true;
  let fadeTimer = null;

  if (bgMusic) {
    bgMusic.addEventListener("error", () => {
      audioAvailable = false;
    });
    const sourceEl = bgMusic.querySelector("source");
    if (sourceEl) {
      sourceEl.addEventListener("error", () => {
        audioAvailable = false;
      });
    }
    bgMusic.addEventListener("timeupdate", () => {
      if (npProgressFill && bgMusic.duration > 0) {
        const pct = (bgMusic.currentTime / bgMusic.duration) * 100;
        npProgressFill.style.width = `${Math.min(100, pct)}%`;
      }
    });
  }

  const updateBgmUI = (playing) => {
    if (bgmToggleBtn) {
      bgmToggleBtn.classList.toggle("is-playing", playing);
      const iconOff = bgmToggleBtn.querySelector("#bgm-icon-off");
      const iconOn = bgmToggleBtn.querySelector("#bgm-icon-on");
      if (iconOff) iconOff.hidden = playing;
      if (iconOn) iconOn.hidden = !playing;
      if (bgmLabel) bgmLabel.textContent = playing ? "Jeda" : "Musik";
    }
    if (nowPlayingPill) {
      nowPlayingPill.classList.toggle("is-playing", playing);
    }
    if (npStatus) {
      npStatus.textContent = playing ? "Sedang Diputar" : "Lagu Latar · Dijeda";
    }
    if (soundtrackBgmStatus) {
      soundtrackBgmStatus.textContent = playing
        ? "SEDANG DIPUTAR OTOMATIS"
        : "LAGU LATAR HALAMAN";
    }
    if (soundtrackBgmBtn) {
      soundtrackBgmBtn.textContent = playing ? "Jeda" : "Putar";
      soundtrackBgmBtn.classList.toggle("active", playing);
    }
  };

  const fadeAudioTo = (targetVol, durationMs = 1100, onDone) => {
    if (!bgMusic) return;
    clearInterval(fadeTimer);
    const startVol = bgMusic.volume;
    const steps = 22;
    const stepMs = durationMs / steps;
    let step = 0;
    fadeTimer = setInterval(() => {
      step++;
      const ratio = Math.min(1, step / steps);
      bgMusic.volume = Math.max(
        0,
        Math.min(1, startVol + (targetVol - startVol) * ratio)
      );
      if (step >= steps) {
        clearInterval(fadeTimer);
        if (onDone) onDone();
      }
    }, stepMs);
  };

  const supportsVolume = (() => {
    if (!bgMusic) return false;
    try {
      const prev = bgMusic.volume;
      bgMusic.volume = 0.5;
      const supported = Math.abs(bgMusic.volume - 0.5) < 0.05;
      bgMusic.volume = prev;
      return supported;
    } catch (e) {
      return false;
    }
  })();

  const startBgMusic = () => {
    if (!bgMusic || !audioAvailable) {
      // Fallback smoothly to Spotify Mini Player if audio/theme.mp3 isn't added yet
      setFloatingPlayer(true);
      return;
    }
    if (supportsVolume) bgMusic.volume = 0;
    const playPromise = bgMusic.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          updateBgmUI(true);
          if (supportsVolume) fadeAudioTo(0.5, 1400);
        })
        .catch(() => {
          audioAvailable = false;
          updateBgmUI(false);
          setFloatingPlayer(true);
        });
    }
  };

  const pauseBgMusic = () => {
    if (!bgMusic) return;
    if (!supportsVolume) {
      bgMusic.pause();
      updateBgmUI(false);
      return;
    }
    fadeAudioTo(0, 400, () => {
      bgMusic.pause();
      updateBgmUI(false);
    });
  };

  const setFloatingPlayer = (open) => {
    if (open && !spotifyLoaded && floatingIframe.dataset.src) {
      floatingIframe.src = floatingIframe.dataset.src;
      spotifyLoaded = true;
    }
    floatingPanel.classList.toggle("open", open);
    floatingPanel.setAttribute("aria-hidden", String(!open));
    floatingToggle.setAttribute("aria-expanded", String(open));
  };

  const closeOpeningCurtain = (withMusic) => {
    if (!openingCurtain || openingCurtain.classList.contains("is-exiting")) {
      return;
    }
    if (withMusic) startBgMusic();
    openingCurtain.classList.add("is-exiting");
    document.body.classList.remove("intro-locked");
    setTimeout(() => {
      openingCurtain.classList.add("is-done");
      if (nowPlayingPill && audioAvailable) {
        nowPlayingPill.classList.add("visible");
      }
    }, 1050);
  };

  const toggleBgMusic = () => {
    if (!bgMusic || !audioAvailable) {
      setFloatingPlayer(!floatingPanel.classList.contains("open"));
      return;
    }
    if (bgMusic.paused) startBgMusic();
    else pauseBgMusic();
  };

  if (openingEnterSound) {
    openingEnterSound.addEventListener("click", () => closeOpeningCurtain(true));
  }

  if (openingEnterSilent) {
    openingEnterSilent.addEventListener("click", () =>
      closeOpeningCurtain(false)
    );
  }

  if (bgmToggleBtn) {
    bgmToggleBtn.addEventListener("click", () => {
      closeMobileMenu();
      toggleBgMusic();
    });
  }

  if (nowPlayingPill) {
    nowPlayingPill.addEventListener("click", toggleBgMusic);
  }

  if (soundtrackBgmBtn) {
    soundtrackBgmBtn.addEventListener("click", toggleBgMusic);
  }

  floatingToggle.addEventListener("click", () => {
    setFloatingPlayer(!floatingPanel.classList.contains("open"));
  });

  floatingClose.addEventListener("click", () => setFloatingPlayer(false));

  if (openFloatingBtn) {
    openFloatingBtn.addEventListener("click", () => setFloatingPlayer(true));
  }

  if (heroPlayJourney) {
    heroPlayJourney.addEventListener("click", () => {
      if (bgMusic && audioAvailable && bgMusic.paused) {
        startBgMusic();
      } else {
        setFloatingPlayer(true);
      }
      const aboutSec = document.getElementById("about");
      if (aboutSec) aboutSec.scrollIntoView({ behavior: "smooth" });
    });
  }

  /* ========================================
     4. ANGGOTA KELAS: SEARCH, FILTER, SORT & MODAL
     ======================================== */
  const membersGrid = document.getElementById("members-grid");
  const memberCards = Array.from(membersGrid.querySelectorAll(".member-card"));
  const memberSearch = document.getElementById("member-search");
  const memberSearchClear = document.getElementById("member-search-clear");
  const filterBtns = document.querySelectorAll(".filter-btn");
  const sortBtn = document.getElementById("member-sort");
  const membersCountEl = document.getElementById("members-count");
  const membersEmptyEl = document.getElementById("members-empty");

  let activeFilter = "all";
  let activeSort = "absen";

  const applyMemberFilters = () => {
    const query = memberSearch.value.trim().toLowerCase();
    memberSearchClear.hidden = query.length === 0;

    const sorted = [...memberCards].sort((a, b) => {
      if (activeSort === "alpha") {
        return a.dataset.name.localeCompare(b.dataset.name);
      }
      return Number(a.dataset.absen) - Number(b.dataset.absen);
    });

    let visibleCount = 0;
    sorted.forEach((card) => {
      membersGrid.appendChild(card);
      const isOfficer = card.dataset.officer === "true";
      const matchFilter = activeFilter === "all" || isOfficer;
      const haystack =
        `${card.dataset.name} ${card.dataset.absen} absen ${card.dataset.role}`.toLowerCase();
      const matchQuery = !query || haystack.includes(query);
      const show = matchFilter && matchQuery;
      card.hidden = !show;
      if (show) visibleCount++;
    });

    membersCountEl.textContent = `Menampilkan ${visibleCount} dari ${memberCards.length} anggota`;
    membersEmptyEl.hidden = visibleCount > 0;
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
    sortBtn.textContent =
      activeSort === "absen" ? "Urut: Absen" : "Urut: A–Z";
    applyMemberFilters();
  });

  // Yearbook Detail Modal
  const memberModal = document.getElementById("member-modal");
  const memberModalImg = document.getElementById("member-modal-img");
  const memberModalAbsen = document.getElementById("member-modal-absen");
  const memberModalName = document.getElementById("member-modal-name");
  const memberModalRole = document.getElementById("member-modal-role");
  const memberModalCounter = document.getElementById("member-modal-counter");
  const memberModalClose = document.getElementById("member-modal-close");
  const memberModalPrev = document.getElementById("member-modal-prev");
  const memberModalNext = document.getElementById("member-modal-next");

  const memberDownloadCardBtn = document.getElementById("member-download-card");
  const memberDlLabel = document.getElementById("member-dl-label");
  const memberDlStatus = document.getElementById("member-dl-status");
  const memberOpenBoothBtn = document.getElementById("member-open-booth");
  const memberTplPills = document.querySelectorAll(".tpl-pill");
  const photoboothModal = document.getElementById("photobooth-modal");
  const saveImageModal = document.getElementById("save-image-modal");

  let visibleMembersForModal = [];
  let currentMemberIdx = 0;
  let activeMemberTpl = "paper";

  memberTplPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      memberTplPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      activeMemberTpl = pill.dataset.tpl || "paper";
      if (memberDlStatus) memberDlStatus.textContent = "";
    });
  });

  const renderMemberModal = () => {
    const card = visibleMembersForModal[currentMemberIdx];
    if (!card) return;
    const absenNum = String(card.dataset.absen).padStart(2, "0");
    memberModalImg.src = card.dataset.img;
    memberModalImg.alt = card.dataset.name;
    memberModalAbsen.textContent = `Absen No. ${absenNum}`;
    memberModalName.textContent = card.dataset.name;
    memberModalRole.textContent = card.dataset.role || "";
    memberModalRole.hidden = !card.dataset.role;
    memberModalCounter.textContent = `${String(currentMemberIdx + 1).padStart(
      2,
      "0"
    )} / ${String(visibleMembersForModal.length).padStart(2, "0")}`;
    if (memberDlStatus) memberDlStatus.textContent = "";
    if (memberDlLabel) memberDlLabel.textContent = "Unduh Kartu Absen";
  };

  const openMemberModal = (clickedCard) => {
    visibleMembersForModal = memberCards.filter((c) => !c.hidden);
    currentMemberIdx = Math.max(0, visibleMembersForModal.indexOf(clickedCard));
    renderMemberModal();
    memberModal.hidden = false;
    document.body.classList.add("modal-open");
    pushFocusTrap(memberModal, memberModalClose);
  };

  const closeMemberModal = () => {
    memberModal.hidden = true;
    popFocusTrap(memberModal);
    if (
      lightbox.hidden &&
      (!photoboothModal || photoboothModal.hidden) &&
      (!saveImageModal || saveImageModal.hidden)
    ) {
      document.body.classList.remove("modal-open");
    }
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

  /* ========================================
     5. GALERI KENANGAN: PROYEKTOR + ALBUM + LIGHTBOX
     ======================================== */
  const rawFrames = [
    { id: 8, w: 1600, h: 1200, note: "Jam pelajaran mode HP" },
    { id: 2, w: 1280, h: 853, note: "Kilas balik Multimedia 2023" },
    { id: 3, w: 1280, h: 853, note: "Selalu bersama" },
    { id: 4, w: 1600, h: 1200, note: "Hari biasa di sekolah" },
    { id: 5, w: 1600, h: 900, note: "Satu kelas dalam satu frame" },
    { id: 6, w: 1600, h: 1200, note: "Momen candid bersama" },
    { id: 7, w: 1600, h: 1200, note: "Kebersamaan MM2023" },
    { id: 1, w: 1280, h: 853, note: "Awal perjalanan kita" },
    { id: 9, w: 1280, h: 853, note: "Satu frame, satu keluarga" },
    { id: 10, w: 1200, h: 1600, note: "Selfie di lab komputer" },
    { id: 11, w: 1200, h: 1600, note: "Potret kenangan" },
    { id: 12, w: 1280, h: 960, note: "Cerita yang tak tergantikan" },
    { id: 13, w: 1600, h: 1200, note: "Angkatan 16 tetap solid" },
    { id: 14, w: 1600, h: 1067, note: "Malam penuh tawa" },
    { id: 15, w: 1600, h: 1067, note: "Karya dan kebersamaan" },
    { id: 16, w: 1600, h: 1067, note: "Dokumentasi kelas" },
    { id: 17, w: 1600, h: 1067, note: "Menjelang akhir masa sekolah" },
    { id: 18, w: 1600, h: 1067, note: "We're Multimedia, We Are Family" },
    { id: 20, w: 1600, h: 1067, note: "Tiga tahun bersama (2023–2026)" },
    { id: 21, w: 1600, h: 1067, note: "Perjalanan bersama di atas Jeep" },
    { id: 22, w: 1600, h: 1067, note: "Langkah menuju kelulusan" },
    { id: 23, w: 1600, h: 1067, note: "Penutup babak Angkatan 16" },
    { id: 24, w: 1600, h: 900, note: "Selfie bareng di koridor sekolah" },
    { id: 25, w: 1600, h: 1200, note: "Rebahan massal di lantai kelas" },
    { id: 26, w: 1280, h: 720, note: "Bulan Bahasa 2025 SMK Ariya Metta" },
    { id: 27, w: 1200, h: 1600, note: "Pose kompak di lapangan sekolah" },
    { id: 28, w: 1600, h: 900, note: "Foto bareng ibu guru di halaman sekolah" },
    { id: 29, w: 1600, h: 900, note: "Seru-seruan lomba & hadiah bareng kelas" },
    { id: 30, w: 1600, h: 1377, note: "Hari Batik bersama di SMK Ariya Metta" },
  ];

  const memoriesData = rawFrames.map((item, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    return {
      index: idx,
      num,
      label: `Foto ${num}`,
      note: item.note,
      src: `img/optimized/memories/${item.id}.jpg`,
      srcSm: `img/optimized/memories-sm/${item.id}.jpg`,
      thumb: `img/optimized/thumbs/${item.id}.jpg`,
      downloadName: `MM2023-Kenangan-${num}.jpg`,
      w: item.w,
      h: item.h,
    };
  });

  // Serve lighter 960px gallery photos on mobile screens, full 1600px on desktop/zoom/download
  const getDisplaySrc = (mem) =>
    window.innerWidth <= 900 ? mem.srcSm : mem.src;

  const heroGalleryLabel = document.getElementById("hero-gallery-label");
  const albumTabBtn = document.getElementById("album-tab-btn");
  if (heroGalleryLabel) {
    heroGalleryLabel.textContent = `Lihat ${memoriesData.length} Foto Kenangan`;
  }
  if (albumTabBtn) {
    albumTabBtn.textContent = `Album Foto (${memoriesData.length})`;
  }

  const galleryViewBtns = document.querySelectorAll(".gallery-view-btn");
  const viewPanels = {
    projector: document.getElementById("view-projector"),
    album: document.getElementById("view-album"),
  };

  const galleryCounter = document.getElementById("gallery-counter");
  const autoplayBtn = document.getElementById("gallery-autoplay");
  const shuffleBtn = document.getElementById("gallery-shuffle");
  const openLightboxBtn = document.getElementById("gallery-open-lightbox");

  const spotlightStage = document.getElementById("spotlight-stage");
  const spotlightBackdrop = document.getElementById("spotlight-backdrop");
  const spotlightImg = document.getElementById("spotlight-img");
  const spotlightClickZoom = document.getElementById("spotlight-click-zoom");
  const spotlightPrev = document.getElementById("spotlight-prev");
  const spotlightNext = document.getElementById("spotlight-next");
  const spotlightProgressBar = document.getElementById("spotlight-progress-bar");
  const spotlightCaptionIndex = document.getElementById("spotlight-caption-index");
  const spotlightCaptionMeta = document.getElementById("spotlight-caption-meta");
  const spotlightDownload = document.getElementById("spotlight-download");
  const spotlightExpand = document.getElementById("spotlight-expand");
  const filmstripTrack = document.getElementById("filmstrip-track");
  const albumGrid = document.getElementById("album-grid");

  // Lightbox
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
  let activeGalleryMode = "projector";
  let isAutoplay = false;
  let autoplayTimer = null;
  let progressInterval = null;
  const SLIDE_DURATION = 4800;

  const thumbBtns = [];
  const lightboxThumbBtns = [];

  memoriesData.forEach((mem, i) => {
    const tBtn = document.createElement("button");
    tBtn.type = "button";
    tBtn.className = "thumb-item" + (i === 0 ? " active" : "");
    tBtn.setAttribute("aria-label", `Lihat ${mem.label}`);
    tBtn.innerHTML = `<img src="${mem.thumb}" alt="${mem.note}" loading="lazy" />`;
    tBtn.addEventListener("click", () => {
      goToSlide(i);
      if (isAutoplay) restartAutoplayTimer();
    });
    filmstripTrack.appendChild(tBtn);
    thumbBtns.push(tBtn);

    const aCard = document.createElement("article");
    aCard.className = "album-card";
    aCard.tabIndex = 0;
    aCard.setAttribute("role", "button");
    aCard.setAttribute("aria-label", `Perbesar ${mem.label}: ${mem.note}`);
    aCard.innerHTML = `
      <div class="album-mat">
        <div class="album-img-wrap">
          <img src="${mem.thumb}" alt="${mem.note}" width="${mem.w}" height="${mem.h}" loading="lazy" />
        </div>
      </div>
      <div class="album-caption">
        <span>${mem.note}</span>
        <small>${mem.num}</small>
      </div>
    `;
    aCard.addEventListener("click", () => openLightbox(i));
    aCard.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(i);
      }
    });
    albumGrid.appendChild(aCard);

    const lBtn = document.createElement("button");
    lBtn.type = "button";
    lBtn.className = "lightbox-thumb" + (i === 0 ? " active" : "");
    lBtn.setAttribute("aria-label", `Pindah ke ${mem.label}`);
    lBtn.innerHTML = `<img src="${mem.thumb}" alt="${mem.note}" loading="lazy" />`;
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
      pre.src = getDisplaySrc(m);
    });
  };

  const spotlightCaptionEl = document.querySelector(".projector-caption");
  let slideSwitchTimer = null;
  let slideEnterTimer = null;
  let shutterTimer = null;

  const clearProjectorTransition = () => {
    clearTimeout(slideSwitchTimer);
    clearTimeout(slideEnterTimer);
    clearTimeout(shutterTimer);
    spotlightImg.classList.remove("is-switching");
    spotlightClickZoom.classList.remove(
      "is-exiting-next",
      "is-exiting-prev",
      "is-entering-next",
      "is-entering-prev"
    );
    spotlightStage.classList.remove("is-shuttering");
    if (spotlightCaptionEl) spotlightCaptionEl.classList.remove("is-updating");
  };

  const goToSlide = (idx, animate = true, dir = 0) => {
    const prevSlide = currentSlide;
    currentSlide = (idx + memoriesData.length) % memoriesData.length;
    const mem = memoriesData[currentSlide];
    const counterText = `${mem.num} / ${memoriesData.length}`;
    const direction = dir !== 0 ? dir : idx < prevSlide ? -1 : 1;

    galleryCounter.textContent = counterText;
    spotlightCaptionIndex.textContent = mem.label;
    spotlightCaptionMeta.textContent = mem.note;
    spotlightDownload.href = mem.src;
    spotlightDownload.download = mem.downloadName;

    clearProjectorTransition();

    if (animate && !prefersReducedMotion) {
      const exitClass = direction >= 0 ? "is-exiting-next" : "is-exiting-prev";
      const enterClass =
        direction >= 0 ? "is-entering-next" : "is-entering-prev";

      // Trigger brief analog shutter veil + directional slide out
      void spotlightStage.offsetWidth;
      spotlightStage.classList.add("is-shuttering");
      spotlightClickZoom.classList.add(exitClass);
      spotlightImg.classList.add("is-switching");

      if (spotlightCaptionEl) {
        void spotlightCaptionEl.offsetWidth;
        spotlightCaptionEl.classList.add("is-updating");
      }

      slideSwitchTimer = setTimeout(() => {
        const revealNewSlide = () => {
          spotlightClickZoom.classList.remove(exitClass);
          spotlightImg.classList.remove("is-switching");
          // Restart Ken Burns gently on the fresh frame
          spotlightImg.style.animation = "none";
          void spotlightImg.offsetWidth;
          spotlightImg.style.animation = "";

          spotlightClickZoom.classList.add(enterClass);
          slideEnterTimer = setTimeout(() => {
            spotlightClickZoom.classList.remove(enterClass);
            if (spotlightCaptionEl) {
              spotlightCaptionEl.classList.remove("is-updating");
            }
          }, 400);
        };

        const displaySrc = getDisplaySrc(mem);
        spotlightBackdrop.src = mem.thumb;
        spotlightImg.alt = mem.note;

        if (spotlightImg.getAttribute("src") === displaySrc) {
          revealNewSlide();
        } else {
          let revealed = false;
          const finish = () => {
            if (revealed) return;
            revealed = true;
            spotlightImg.onload = null;
            spotlightImg.onerror = null;
            revealNewSlide();
          };
          spotlightImg.onload = finish;
          spotlightImg.onerror = finish;
          spotlightImg.src = displaySrc;
          if (spotlightImg.complete) finish();
          else setTimeout(finish, 160);
        }
      }, 165);

      shutterTimer = setTimeout(() => {
        spotlightStage.classList.remove("is-shuttering");
      }, 450);
    } else {
      spotlightImg.src = getDisplaySrc(mem);
      spotlightImg.alt = mem.note;
      spotlightBackdrop.src = mem.thumb;
    }

    thumbBtns.forEach((btn, i) => {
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
    lightboxImg.src = getDisplaySrc(mem);
    lightboxImg.alt = mem.note;
    lightboxTitle.textContent = mem.note;
    lightboxCounter.textContent = counterText;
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
      if (activeGalleryMode !== "projector" && isAutoplay && lightbox.hidden) {
        stopAutoplay();
      }
    });
  });

  const updateAutoplayButtons = (playing) => {
    autoplayBtn.classList.toggle("is-active", playing);
    autoplayBtn.setAttribute("aria-pressed", String(playing));
    autoplayBtn.textContent = playing ? "Jeda" : "Putar Otomatis";
    lightboxAutoplay.classList.toggle("is-active", playing);
    lightboxAutoplay.textContent = playing ? "Jeda" : "Putar";
  };

  const restartAutoplayTimer = () => {
    clearTimeout(autoplayTimer);
    clearInterval(progressInterval);
    const start = Date.now();
    spotlightProgressBar.style.width = "0%";

    progressInterval = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / SLIDE_DURATION) * 100);
      spotlightProgressBar.style.width = `${pct}%`;
    }, 60);

    autoplayTimer = setTimeout(() => {
      goToSlide(currentSlide + 1, true, 1);
      if (isAutoplay) restartAutoplayTimer();
    }, SLIDE_DURATION);
  };

  const startAutoplay = () => {
    if (activeGalleryMode !== "projector" && lightbox.hidden) {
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
    if (activeGalleryMode !== "projector" && lightbox.hidden) {
      openLightbox(randIdx);
    } else {
      goToSlide(randIdx);
      if (isAutoplay) restartAutoplayTimer();
    }
  });

  spotlightPrev.addEventListener("click", () => {
    goToSlide(currentSlide - 1, true, -1);
    if (isAutoplay) restartAutoplayTimer();
  });

  spotlightNext.addEventListener("click", () => {
    goToSlide(currentSlide + 1, true, 1);
    if (isAutoplay) restartAutoplayTimer();
  });

  const updateZoomButton = (zoomed) => {
    lightboxZoom.classList.toggle("is-active", zoomed);
    lightboxZoom.textContent = zoomed ? "Perkecil" : "Perbesar";
  };

  const toggleLightboxZoom = () => {
    const zoomed = lightboxImg.classList.toggle("zoomed");
    if (zoomed) {
      const mem = memoriesData[currentSlide];
      if (mem && lightboxImg.getAttribute("src") !== mem.src) {
        lightboxImg.src = mem.src;
      }
    }
    updateZoomButton(zoomed);
  };

  const openLightbox = (idx = currentSlide) => {
    lightbox.hidden = false;
    document.body.classList.add("modal-open");
    goToSlide(idx, false);
    pushFocusTrap(lightbox, lightboxClose);
  };

  const closeLightbox = () => {
    lightbox.hidden = true;
    lightboxImg.classList.remove("zoomed");
    updateZoomButton(false);
    popFocusTrap(lightbox);
    if (
      memberModal.hidden &&
      (!photoboothModal || photoboothModal.hidden) &&
      (!saveImageModal || saveImageModal.hidden)
    ) {
      document.body.classList.remove("modal-open");
    }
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
      goToSlide(currentSlide + 1, true, 1);
      if (isAutoplay) restartAutoplayTimer();
    },
    () => {
      goToSlide(currentSlide - 1, true, -1);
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

  // Keyboard Shortcuts
  document.addEventListener("keydown", (e) => {
    if (openingCurtain && !openingCurtain.classList.contains("is-done")) {
      if (e.key === "Escape") closeOpeningCurtain(false);
      else if (e.key === "Enter") closeOpeningCurtain(true);
      return;
    }

    if (saveImageModal && !saveImageModal.hidden) {
      if (e.key === "Escape" && typeof closeSaveSheet === "function") {
        closeSaveSheet();
      }
      return;
    }

    if (photoboothModal && !photoboothModal.hidden) {
      if (e.key === "Escape" && typeof closePhotoboothModal === "function") {
        closePhotoboothModal();
      }
      return;
    }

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

  /* ========================================
     6. AMBIENT GOLDEN HOUR DUST & GRADUATION PETALS
     ======================================== */
  const ambientCanvas = document.getElementById("ambient-canvas");

  if (ambientCanvas && !prefersReducedMotion) {
    const ctx = ambientCanvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = 1;
    let motes = [];
    let petals = [];
    let rafId = null;

    const getPalette = () => {
      const dark = htmlEl.getAttribute("data-theme") === "darkroom";
      return dark
        ? {
            moteRGB: "235, 206, 142",
            petalColors: [
              "rgba(235, 211, 162, 0.42)",
              "rgba(216, 183, 114, 0.36)",
              "rgba(244, 232, 206, 0.32)",
            ],
          }
        : {
            moteRGB: "154, 116, 50",
            petalColors: [
              "rgba(182, 138, 74, 0.36)",
              "rgba(205, 162, 108, 0.34)",
              "rgba(162, 120, 68, 0.28)",
            ],
          };
    };

    const createMote = (randomY = true) => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + 10,
      r: 1.1 + Math.random() * 2.1,
      vy: -(0.12 + Math.random() * 0.24),
      vx: (Math.random() - 0.5) * 0.16,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.006 + Math.random() * 0.01,
      baseAlpha: 0.12 + Math.random() * 0.26,
    });

    const createPetal = (randomY = true) => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -20 - Math.random() * 40,
      size: 4.5 + Math.random() * 4.5,
      vy: 0.26 + Math.random() * 0.32,
      vx: 0.1 + Math.random() * 0.24,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.008 + Math.random() * 0.01,
      swayAmp: 0.28 + Math.random() * 0.35,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.012,
      flipPhase: Math.random() * Math.PI * 2,
      colorIdx: Math.floor(Math.random() * 3),
    });

    const setupAmbient = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      ambientCanvas.width = Math.floor(width * dpr);
      ambientCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 768;
      const targetMotes = isMobile ? 14 : 26;
      const targetPetals = isMobile ? 6 : 10;

      motes = Array.from({ length: targetMotes }, () => createMote(true));
      petals = Array.from({ length: targetPetals }, () => createPetal(true));
    };

    const drawPetal = (p, color) => {
      const s = p.size;
      const flip = 0.45 + 0.55 * Math.abs(Math.cos(p.flipPhase));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, flip);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.9, -s * 0.45, s * 0.8, s * 0.65, 0, s);
      ctx.bezierCurveTo(-s * 0.8, s * 0.65, -s * 0.9, -s * 0.45, 0, -s);
      ctx.fill();
      ctx.restore();
    };

    const tickAmbient = () => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const pal = getPalette();

      // 1. Golden Hour Dust Motes (drifting gently upward)
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.phase += m.phaseSpeed;
        m.x += m.vx + Math.sin(m.phase) * 0.14;
        m.y += m.vy;

        if (m.y < -12) motes[i] = createMote(false);
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;

        const alpha = m.baseAlpha * (0.55 + 0.45 * Math.sin(m.phase * 1.4));
        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.6);
        grad.addColorStop(0, `rgba(${pal.moteRGB}, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${pal.moteRGB}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Gentle Graduation Petals (floating lazily downward)
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.swayPhase += p.swaySpeed;
        p.flipPhase += p.swaySpeed * 1.3;
        p.rot += p.rotSpeed;
        p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
        p.y += p.vy;

        if (p.y > height + 24 || p.x > width + 30) {
          petals[i] = createPetal(false);
          if (Math.random() > 0.5) petals[i].x = Math.random() * width * 0.85;
        }
        drawPetal(p, pal.petalColors[p.colorIdx]);
      }

      rafId = requestAnimationFrame(tickAmbient);
    };

    setupAmbient();
    tickAmbient();

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(setupAmbient, 200);
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !rafId) {
        tickAmbient();
      }
    });
  }

  /* ========================================
     7. PRINTED PHOTO 3D TILT & WARM GLARE (DESKTOP ONLY)
     ======================================== */
  const canHoverFine = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  ).matches;

  if (canHoverFine && !prefersReducedMotion) {
    const attachPhotoTilt = (triggerEl, surfaceEl, maxTilt = 6) => {
      if (!triggerEl || !surfaceEl) return;
      let frameId = null;
      let lastEvent = null;

      const applyTilt = () => {
        frameId = null;
        if (!lastEvent) return;
        const rect = surfaceEl.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const px = Math.min(
          1,
          Math.max(0, (lastEvent.clientX - rect.left) / rect.width)
        );
        const py = Math.min(
          1,
          Math.max(0, (lastEvent.clientY - rect.top) / rect.height)
        );

        const rx = (0.5 - py) * maxTilt * 2;
        const ry = (px - 0.5) * maxTilt * 2;

        surfaceEl.classList.add("is-tilting");
        surfaceEl.style.transform = `perspective(900px) rotateX(${rx.toFixed(
          2
        )}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px) scale3d(1.01, 1.01, 1.01)`;
        surfaceEl.style.setProperty("--glare-x", `${(px * 100).toFixed(1)}%`);
        surfaceEl.style.setProperty("--glare-y", `${(py * 100).toFixed(1)}%`);
        surfaceEl.style.setProperty("--glare-opacity", "1");
      };

      const resetTilt = () => {
        if (frameId) {
          cancelAnimationFrame(frameId);
          frameId = null;
        }
        lastEvent = null;
        surfaceEl.classList.remove("is-tilting");
        surfaceEl.style.transform = "";
        surfaceEl.style.setProperty("--glare-opacity", "0");
      };

      triggerEl.addEventListener("mousemove", (e) => {
        lastEvent = e;
        if (!frameId) {
          frameId = requestAnimationFrame(applyTilt);
        }
      });

      triggerEl.addEventListener("mouseleave", resetTilt);
      triggerEl.addEventListener("pointercancel", resetTilt);
    };

    document.querySelectorAll(".member-card").forEach((card) => {
      attachPhotoTilt(card, card.querySelector(".member-frame"), 6);
    });

    document.querySelectorAll(".album-card").forEach((card) => {
      attachPhotoTilt(card, card.querySelector(".album-mat"), 5.5);
    });

    const aboutPoster = document.querySelector(".about-poster");
    if (aboutPoster) {
      attachPhotoTilt(aboutPoster, aboutPoster.querySelector(".photo-mat"), 3.8);
    }
  }

  /* ========================================
     8. STAGGERED "PHOTO DEVELOP" REVEAL (MEMBERS & ALBUM)
     ======================================== */
  const photoRevealCards = document.querySelectorAll(
    ".member-card, .album-card"
  );

  if (photoRevealCards.length) {
    photoRevealCards.forEach((card) => card.classList.add("photo-reveal"));

    if (!prefersReducedMotion && "IntersectionObserver" in window) {
      const developObs = new IntersectionObserver(
        (entries) => {
          const entering = entries.filter((entry) => entry.isIntersecting);
          entering.forEach((entry, idx) => {
            const delay = Math.min(idx, 7) * 55;
            entry.target.style.setProperty("--reveal-delay", `${delay}ms`);
            entry.target.classList.add("is-developed");
            developObs.unobserve(entry.target);
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
      );

      photoRevealCards.forEach((card) => developObs.observe(card));
    } else {
      photoRevealCards.forEach((card) => card.classList.add("is-developed"));
    }
  }

  /* ========================================
     9. INNER PHOTO PARALLAX ON SCROLL (HERO & POSTER)
     ======================================== */
  const parallaxEls = document.querySelectorAll(".parallax-inner[data-parallax]");

  if (parallaxEls.length && !prefersReducedMotion) {
    let parallaxRaf = null;

    const updateParallax = () => {
      parallaxRaf = null;
      const vh = window.innerHeight || 1;
      const mobileScale = window.innerWidth < 768 ? 0.55 : 1;

      parallaxEls.forEach((el) => {
        const container = el.parentElement;
        if (!container) return;
        const rect = container.getBoundingClientRect();
        if (rect.bottom < -80 || rect.top > vh + 80) return;

        const maxShift = (parseFloat(el.dataset.parallax) || 22) * mobileScale;
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const norm = Math.max(
          -1,
          Math.min(1, centerOffset / (vh / 2 + rect.height / 2))
        );
        const shiftY = -norm * maxShift;
        el.style.setProperty("--parallax-y", `${shiftY.toFixed(2)}px`);
      });
    };

    const requestParallax = () => {
      if (!parallaxRaf) {
        parallaxRaf = requestAnimationFrame(updateParallax);
      }
    };

    window.addEventListener("scroll", requestParallax, { passive: true });
    window.addEventListener("resize", requestParallax, { passive: true });
    updateParallax();
  }

  /* ========================================
     10. YEARBOOK CARD TEMPLATE DOWNLOADER & PHOTOBOOTH STUDIO
     ======================================== */
  const drawCoverImage = (ctx, source, x, y, w, h, mirror = false) => {
    const sw = source.videoWidth || source.naturalWidth || source.width;
    const sh = source.videoHeight || source.naturalHeight || source.height;
    if (!sw || !sh) return;

    const srcRatio = sw / sh;
    const dstRatio = w / h;
    let sx = 0;
    let sy = 0;
    let cw = sw;
    let ch = sh;

    if (srcRatio > dstRatio) {
      cw = sh * dstRatio;
      sx = (sw - cw) / 2;
    } else {
      ch = sw / dstRatio;
      sy = (sh - ch) / 2;
    }

    ctx.save();
    if (mirror) {
      ctx.translate(x + w, y);
      ctx.scale(-1, 1);
      ctx.drawImage(source, sx, sy, cw, ch, 0, 0, w, h);
    } else {
      ctx.drawImage(source, sx, sy, cw, ch, x, y, w, h);
    }
    ctx.restore();
  };

  const drawSprockets = (ctx, w, h, holeColor = "#0a0908") => {
    const holeW = 24;
    const holeH = 34;
    const step = 62;
    ctx.fillStyle = holeColor;
    for (let y = 36; y < h - 36; y += step) {
      ctx.beginPath();
      ctx.roundRect
        ? ctx.roundRect(14, y, holeW, holeH, 5)
        : ctx.rect(14, y, holeW, holeH);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect
        ? ctx.roundRect(w - 14 - holeW, y, holeW, holeH, 5)
        : ctx.rect(w - 14 - holeW, y, holeW, holeH);
      ctx.fill();
    }
  };

  const ua = navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isInAppBrowser = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|wv\)/i.test(
    ua
  );

  // Synchronous dataURL -> Blob (preserves iOS Safari/Chrome click user-gesture!)
  const dataURLToBlob = (dataUrl) => {
    const parts = dataUrl.split(",");
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/png";
    const binary = atob(parts[1]);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  };

  const canvasToBlobSync = (canvas, mime = "image/png", quality = 0.94) => {
    const dataUrl = canvas.toDataURL(mime, quality);
    return dataURLToBlob(dataUrl);
  };

  // Mobile-Safe Save Image Preview Sheet (guaranteed fallback on iOS/Chrome/WebView)
  const saveSheetCloseBtn = document.getElementById("save-sheet-close");
  const saveSheetTitle = document.getElementById("save-sheet-title");
  const saveSheetImg = document.getElementById("save-sheet-img");
  const saveSheetShareBtn = document.getElementById("save-sheet-share");
  const saveSheetDlLink = document.getElementById("save-sheet-dl");

  let activeSaveSheetUrl = null;
  let activeSaveSheetBlob = null;
  let activeSaveSheetFilename = "MM2023.png";
  let activeSaveSheetTitle = "Multimedia 2023";

  const closeSaveSheet = () => {
    if (!saveImageModal) return;
    saveImageModal.hidden = true;
    popFocusTrap(saveImageModal);
    if (
      memberModal.hidden &&
      lightbox.hidden &&
      (!photoboothModal || photoboothModal.hidden)
    ) {
      document.body.classList.remove("modal-open");
    }
  };

  const openSaveSheet = (blob, filename, title = "Kartu Siap Disimpan") => {
    if (!saveImageModal || !saveSheetImg) return;
    if (activeSaveSheetUrl) {
      URL.revokeObjectURL(activeSaveSheetUrl);
    }
    activeSaveSheetBlob = blob;
    activeSaveSheetFilename = filename;
    activeSaveSheetTitle = title;
    activeSaveSheetUrl = URL.createObjectURL(blob);

    saveSheetImg.src = activeSaveSheetUrl;
    if (saveSheetTitle) saveSheetTitle.textContent = title;
    if (saveSheetDlLink) {
      saveSheetDlLink.href = activeSaveSheetUrl;
      saveSheetDlLink.download = filename;
    }

    if (saveSheetShareBtn) {
      let canShareFile = false;
      try {
        const testFile = new File([blob], filename, {
          type: blob.type || "image/png",
        });
        canShareFile = Boolean(
          navigator.share &&
            navigator.canShare &&
            navigator.canShare({ files: [testFile] })
        );
      } catch (e) {}
      saveSheetShareBtn.hidden = !canShareFile;
    }

    saveImageModal.hidden = false;
    document.body.classList.add("modal-open");
    pushFocusTrap(saveImageModal, saveSheetCloseBtn);
  };

  if (saveSheetCloseBtn) {
    saveSheetCloseBtn.addEventListener("click", closeSaveSheet);
  }
  if (saveImageModal) {
    saveImageModal.addEventListener("click", (e) => {
      if (e.target === saveImageModal) closeSaveSheet();
    });
  }
  if (saveSheetShareBtn) {
    saveSheetShareBtn.addEventListener("click", () => {
      if (!activeSaveSheetBlob) return;
      try {
        const file = new File([activeSaveSheetBlob], activeSaveSheetFilename, {
          type: activeSaveSheetBlob.type || "image/png",
        });
        navigator
          .share({
            files: [file],
            title: activeSaveSheetTitle,
          })
          .catch(() => {});
      } catch (e) {}
    });
  }

  const triggerBlobLinkDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      link.remove();
    }, 300);
    // Keep Blob URL alive long enough for Android Chrome Download Manager
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 60000);
  };

  const saveBlobImage = (blob, filename, title = "Multimedia 2023") => {
    // 1. iOS Safari & iOS Chrome: open native Share Sheet ("Simpan Gambar") synchronously
    if (isIOS || isInAppBrowser) {
      try {
        const file = new File([blob], filename, {
          type: blob.type || "image/png",
        });
        if (
          navigator.share &&
          navigator.canShare &&
          navigator.canShare({ files: [file] })
        ) {
          navigator
            .share({
              files: [file],
              title,
            })
            .catch((err) => {
              if (err && err.name === "AbortError") return;
              openSaveSheet(blob, filename, title);
            });
          return "shared";
        }
      } catch (e) {}

      // Guaranteed fallback for iOS / in-app WebView: preview sheet with long-press save
      openSaveSheet(blob, filename, title);
      return "sheet";
    }

    // 2. Android Chrome & Desktop: reliable Blob ObjectURL download (no 2MB data-URI cap)
    triggerBlobLinkDownload(blob, filename);
    return "downloaded";
  };

  // Upgrade Gallery "Simpan Foto" links for iOS Safari / Chrome so they save cleanly to Photos
  const attachMobileGalleryDownload = (anchorEl) => {
    if (!anchorEl) return;
    anchorEl.addEventListener("click", (e) => {
      if (!isIOS && !isInAppBrowser) return;
      const href = anchorEl.getAttribute("href");
      const dlName = anchorEl.getAttribute("download") || "MM2023-Kenangan.jpg";
      if (!href || href === "#") return;
      e.preventDefault();

      fetch(href)
        .then((res) => {
          if (!res.ok) throw new Error("Fetch failed");
          return res.blob();
        })
        .then((blob) => {
          // Open save sheet (since fetch is async, sheet gives a fresh click for Share + long-press)
          openSaveSheet(blob, dlName, "Foto Kenangan Multimedia 2023");
        })
        .catch(() => {
          window.open(href, "_blank", "noopener");
        });
    });
  };
  attachMobileGalleryDownload(spotlightDownload);
  attachMobileGalleryDownload(lightboxDownload);

  const loadImageElement = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  // 10A. Member Yearbook Card Template Download (synchronous draw when image is ready!)
  const drawMemberYearbookCanvas = (card, img, style = "paper") => {
    const canvas = document.createElement("canvas");
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const themes = {
      paper: {
        bg: "#f7f3eb",
        surface: "#fcfaf5",
        ink: "#1f1d1a",
        muted: "#5d574e",
        faint: "#8e8679",
        accent: "#9a7432",
        line: "rgba(31, 29, 26, 0.14)",
      },
      darkroom: {
        bg: "#131210",
        surface: "#201e1a",
        ink: "#f2ece1",
        muted: "#b3aa9c",
        faint: "#7b7366",
        accent: "#d8b772",
        line: "rgba(242, 236, 225, 0.16)",
      },
      film: {
        bg: "#171513",
        surface: "#221f1c",
        ink: "#f4ede1",
        muted: "#bdb3a3",
        faint: "#8b8172",
        accent: "#e59a4c",
        line: "rgba(244, 237, 225, 0.15)",
      },
    };
    const t = themes[style] || themes.paper;
    const absenNum = String(card.dataset.absen).padStart(2, "0");
    const name = card.dataset.name || "Anggota";
    const role = card.dataset.role || "";

    // Background
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial paper warmth
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.25, 60, W * 0.5, H * 0.5, W * 0.85);
    glow.addColorStop(0, style === "paper" ? "rgba(255,252,244,0.65)" : "rgba(216,183,114,0.06)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    if (style === "film") {
      drawSprockets(ctx, W, H, "#0a0908");
    } else {
      ctx.strokeStyle = t.line;
      ctx.lineWidth = 2;
      ctx.strokeRect(42, 42, W - 84, H - 84);
      ctx.strokeStyle = t.accent;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.strokeRect(54, 54, W - 108, H - 108);
      ctx.globalAlpha = 1;
    }

    // Header
    ctx.textAlign = "center";
    ctx.fillStyle = t.faint;
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.fillText("MULTIMEDIA 2023  ·  ANGKATAN 16", W / 2, 118);

    ctx.fillStyle = t.accent;
    ctx.font = '500 25px "IBM Plex Mono", monospace';
    ctx.fillText(`YEARBOOK PORTRAIT  ·  ABSEN NO. ${absenNum}`, W / 2, 158);

    // Framed Portrait Mat
    const matX = 165;
    const matY = 200;
    const matSize = 750;
    const pad = 26;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = t.surface;
    ctx.fillRect(matX, matY, matSize, matSize);
    ctx.restore();

    ctx.strokeStyle = t.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(matX, matY, matSize, matSize);

    drawCoverImage(
      ctx,
      img,
      matX + pad,
      matY + pad,
      matSize - pad * 2,
      matSize - pad * 2,
      false
    );

    if (style === "film") {
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255, 146, 62, 0.88)";
      ctx.font = '500 24px "IBM Plex Mono", monospace';
      ctx.fillText("12 · 05 · 26", matX + matSize - pad - 18, matY + matSize - pad - 20);
      ctx.textAlign = "center";
    }

    // Member Name & Role
    ctx.fillStyle = t.ink;
    ctx.font = '400 74px "Instrument Serif", Georgia, serif';
    ctx.fillText(name, W / 2, 1052);

    let nextY = 1106;
    if (role) {
      ctx.fillStyle = t.accent;
      ctx.font = 'italic 400 38px "Instrument Serif", Georgia, serif';
      ctx.fillText(role, W / 2, 1102);
      nextY = 1146;
    }

    // Hairline Divider
    ctx.fillStyle = t.accent;
    ctx.fillRect(W / 2 - 42, nextY, 84, 2);

    // Quote & Footer
    ctx.fillStyle = t.muted;
    ctx.font = 'italic 400 32px "Instrument Serif", Georgia, serif';
    ctx.fillText("“We’re Multimedia, We Are Family.”", W / 2, nextY + 56);

    ctx.fillStyle = t.faint;
    ctx.font = '400 20px "IBM Plex Mono", monospace';
    ctx.fillText("SMK ARIYA METTA  ·  JULI 2023 – 12 MEI 2026", W / 2, H - 76);

    const safeSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return {
      canvas,
      filename: `MM2023-Absen-${absenNum}-${safeSlug}-${style}.png`,
      title: `Kartu Absen ${name}`,
    };
  };

  if (memberDownloadCardBtn) {
    memberDownloadCardBtn.addEventListener("click", () => {
      const card = visibleMembersForModal[currentMemberIdx];
      if (!card) return;
      if (memberDlStatus) memberDlStatus.textContent = "";

      const handleSuccess = (mode) => {
        if (memberDlLabel) memberDlLabel.textContent = "Siap ✓";
        if (memberDlStatus) {
          memberDlStatus.textContent =
            mode === "shared"
              ? "Pilih 'Simpan Gambar' di menu HP untuk masuk ke Galeri."
              : mode === "sheet"
              ? "Tekan lama gambar di pratinjau untuk menyimpan ke Galeri."
              : "Kartu absen PNG berhasil diunduh!";
        }
        setTimeout(() => {
          if (memberDlLabel) memberDlLabel.textContent = "Unduh Kartu Absen";
        }, 2200);
      };

      const handleError = () => {
        if (memberDlLabel) memberDlLabel.textContent = "Unduh Kartu Absen";
        if (memberDlStatus) {
          memberDlStatus.textContent =
            window.location.protocol === "file:"
              ? "Buka lewat Live Server / website online untuk mengunduh kartu foto absen."
              : "Gagal menyiapkan kartu. Coba lagi sebentar.";
        }
      };

      // Fast synchronous path (keeps iOS Safari/Chrome user gesture intact!)
      if (memberModalImg && memberModalImg.complete && memberModalImg.naturalWidth > 0) {
        try {
          const { canvas, filename, title } = drawMemberYearbookCanvas(
            card,
            memberModalImg,
            activeMemberTpl
          );
          const blob = canvasToBlobSync(canvas, "image/png");
          const mode = saveBlobImage(blob, filename, title);
          handleSuccess(mode);
        } catch (err) {
          handleError();
        }
        return;
      }

      // Async fallback if image wasn't loaded yet -> open save sheet on mobile
      if (memberDlLabel) memberDlLabel.textContent = "Menyiapkan...";
      loadImageElement(card.dataset.img)
        .then((img) => {
          const { canvas, filename, title } = drawMemberYearbookCanvas(
            card,
            img,
            activeMemberTpl
          );
          const blob = canvasToBlobSync(canvas, "image/png");
          if (isIOS || isInAppBrowser) {
            openSaveSheet(blob, filename, title);
            handleSuccess("sheet");
          } else {
            triggerBlobLinkDownload(blob, filename);
            handleSuccess("downloaded");
          }
        })
        .catch(handleError);
    });
  }

  // 10B. Fullscreen Photobooth Studio
  let closePhotoboothModal = null;

  if (photoboothModal) {
    const boothCloseBtn = document.getElementById("booth-close");
    const boothSwitchCameraBtn = document.getElementById("booth-switch-camera");
    const boothStatusPill = document.getElementById("booth-status-pill");
    const boothViewport = document.getElementById("booth-viewport");
    const boothVideo = document.getElementById("booth-video");
    const boothLiveCanvas = document.getElementById("booth-live-canvas");
    const boothCountdown = document.getElementById("booth-countdown");
    const boothFlash = document.getElementById("booth-flash");
    const boothShotDots = document.getElementById("booth-shot-dots");
    const shotDots = boothShotDots
      ? Array.from(boothShotDots.querySelectorAll(".shot-dot"))
      : [];
    const boothIdleOverlay = document.getElementById("booth-idle-overlay");
    const boothIdleMsg = document.getElementById("booth-idle-msg");
    const boothStartCameraBtn = document.getElementById("booth-start-camera");
    const boothUploadIdleBtn = document.getElementById("booth-upload-trigger-idle");
    const boothResultWrap = document.getElementById("booth-result-wrap");
    const boothResultCanvas = document.getElementById("booth-result-canvas");
    const boothResultImg = document.getElementById("booth-result-img");
    let latestBoothBlob = null;
    let latestBoothPreviewUrl = null;
    const boothLiveBar = document.getElementById("booth-live-bar");
    const boothResultBar = document.getElementById("booth-result-bar");
    const boothMirrorBtn = document.getElementById("booth-mirror-btn");
    const boothCaptureBtn = document.getElementById("booth-capture-btn");
    const boothCaptureLabel = document.getElementById("booth-capture-label");
    const boothUploadBtn = document.getElementById("booth-upload-btn");
    const boothRetakeBtn = document.getElementById("booth-retake-btn");
    const boothDownloadBtn = document.getElementById("booth-download-btn");
    const boothFileInput = document.getElementById("booth-file-input");
    const boothCaptionInput = document.getElementById("booth-caption-input");
    const boothHintNote = document.getElementById("booth-hint-note");

    const effectBtns = document.querySelectorAll("#booth-effect-grid .booth-chip");
    const layoutBtns = document.querySelectorAll("#booth-layout-row .booth-chip");
    const frameBtns = document.querySelectorAll("#booth-frame-row .booth-chip");
    const timerBtns = document.querySelectorAll("#booth-timer-row .booth-chip");

    const navBoothBtn = document.getElementById("nav-photobooth-btn");
    const galleryBoothBtn = document.getElementById("gallery-open-booth");
    const footerBoothBtn = document.getElementById("footer-photobooth-btn");

    const liveCtx = boothLiveCanvas.getContext("2d");
    const stageOff = document.createElement("canvas");
    stageOff.width = 720;
    stageOff.height = 540;
    const stageOffCtx = stageOff.getContext("2d");

    const pixelOff = document.createElement("canvas");
    pixelOff.width = 64;
    pixelOff.height = 48;
    const pixelOffCtx = pixelOff.getContext("2d");

    const vhsOff = document.createElement("canvas");
    vhsOff.width = 720;
    vhsOff.height = 540;
    const vhsOffCtx = vhsOff.getContext("2d");

    let boothStream = null;
    let boothRaf = null;
    let sourceMode = "idle"; // "idle" | "camera" | "image"
    let uploadedImages = []; // Array of HTMLImageElement
    let activeEffect = "original";
    let activeLayout = "polaroid"; // "polaroid" | "strip"
    let activeFrame = "paper"; // "paper" | "darkroom" | "film" | "grad"
    let timerSeconds = 3;
    let isMirrored = true;
    let isCapturing = false;
    let isResultView = false;
    let capturedRawCanvases = [];
    let captureRunToken = 0;

    const playShutterClick = () => {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ac = new AC();
        const bufferSize = Math.floor(ac.sampleRate * 0.045);
        const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
        }
        const src = ac.createBufferSource();
        src.buffer = buffer;
        const gain = ac.createGain();
        gain.gain.value = 0.22;
        src.connect(gain);
        gain.connect(ac.destination);
        src.start();
        setTimeout(() => ac.close().catch(() => {}), 150);
      } catch (e) {}
    };

    const triggerFlash = () => {
      boothFlash.classList.remove("is-flashing");
      void boothFlash.offsetWidth;
      boothFlash.classList.add("is-flashing");
      playShutterClick();
    };

    const setStatus = (txt) => {
      if (boothStatusPill) boothStatusPill.textContent = txt;
    };

    const stopCameraStream = () => {
      if (boothStream) {
        boothStream.getTracks().forEach((track) => track.stop());
        boothStream = null;
      }
      if (boothVideo) {
        boothVideo.srcObject = null;
      }
    };

    const stopLiveLoop = () => {
      if (boothRaf) {
        cancelAnimationFrame(boothRaf);
        boothRaf = null;
      }
    };

    // Apply any of the 8 real-time effects from rawCanvas -> outCtx
    const applyBoothEffect = (rawCanvas, outCtx, w, h, effect, timeSec = 0) => {
      outCtx.save();
      outCtx.clearRect(0, 0, w, h);

      if (effect === "original") {
        outCtx.drawImage(rawCanvas, 0, 0, w, h);
      } else if (effect === "film1988") {
        outCtx.filter = "sepia(0.28) contrast(1.06) saturate(1.12) brightness(1.02)";
        outCtx.drawImage(rawCanvas, 0, 0, w, h);
        outCtx.filter = "none";

        // Warm golden hour leak + vignette
        const leak = outCtx.createRadialGradient(w * 0.14, h * 0.16, 10, w * 0.14, h * 0.16, w * 0.72);
        leak.addColorStop(0, "rgba(255, 188, 96, 0.24)");
        leak.addColorStop(1, "rgba(255, 188, 96, 0)");
        outCtx.fillStyle = leak;
        outCtx.fillRect(0, 0, w, h);

        const vig = outCtx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.72);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, "rgba(26, 18, 10, 0.36)");
        outCtx.fillStyle = vig;
        outCtx.fillRect(0, 0, w, h);
      } else if (effect === "bw") {
        outCtx.filter = "grayscale(1) contrast(1.22) brightness(1.03)";
        outCtx.drawImage(rawCanvas, 0, 0, w, h);
        outCtx.filter = "none";

        const vig = outCtx.createRadialGradient(w / 2, h / 2, w * 0.26, w / 2, h / 2, w * 0.74);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, "rgba(0, 0, 0, 0.42)");
        outCtx.fillStyle = vig;
        outCtx.fillRect(0, 0, w, h);
      } else if (effect === "mirror") {
        // Funny left-right symmetrical twin mirror
        const half = Math.floor(w / 2);
        outCtx.drawImage(rawCanvas, 0, 0, rawCanvas.width / 2, rawCanvas.height, 0, 0, half, h);
        outCtx.save();
        outCtx.translate(w, 0);
        outCtx.scale(-1, 1);
        outCtx.drawImage(rawCanvas, 0, 0, rawCanvas.width / 2, rawCanvas.height, 0, 0, w - half, h);
        outCtx.restore();
      } else if (effect === "pixel") {
        const pw = 64;
        const ph = Math.max(36, Math.round((pw * h) / w));
        if (pixelOff.width !== pw || pixelOff.height !== ph) {
          pixelOff.width = pw;
          pixelOff.height = ph;
        }
        pixelOffCtx.imageSmoothingEnabled = true;
        pixelOffCtx.drawImage(rawCanvas, 0, 0, pw, ph);
        outCtx.imageSmoothingEnabled = false;
        outCtx.drawImage(pixelOff, 0, 0, pw, ph, 0, 0, w, h);
        outCtx.imageSmoothingEnabled = true;
      } else if (effect === "vhs") {
        // Vintage 90s VHS RGB split + scanlines + camcorder stamp
        outCtx.filter = "contrast(1.12) saturate(1.18)";
        outCtx.drawImage(rawCanvas, 0, 0, w, h);
        outCtx.filter = "none";

        if (vhsOff.width !== w || vhsOff.height !== h) {
          vhsOff.width = w;
          vhsOff.height = h;
        }
        vhsOffCtx.clearRect(0, 0, w, h);
        vhsOffCtx.drawImage(rawCanvas, 0, 0, w, h);

        outCtx.save();
        outCtx.globalAlpha = 0.24;
        outCtx.globalCompositeOperation = "screen";
        outCtx.fillStyle = "rgba(255, 45, 70, 0.35)";
        outCtx.drawImage(vhsOff, 6, 0, w, h);
        outCtx.drawImage(vhsOff, -6, 1, w, h);
        outCtx.restore();

        // Scanlines
        outCtx.fillStyle = "rgba(0, 0, 0, 0.16)";
        for (let y = 0; y < h; y += 4) {
          outCtx.fillRect(0, y, w, 1.5);
        }

        // Camcorder HUD
        const pad = Math.round(w * 0.04);
        const fontSize = Math.max(14, Math.round(w * 0.03));
        outCtx.font = `500 ${fontSize}px "IBM Plex Mono", monospace`;
        outCtx.fillStyle = "rgba(255, 255, 255, 0.9)";
        outCtx.shadowColor = "rgba(0,0,0,0.8)";
        outCtx.shadowBlur = 4;
        outCtx.textAlign = "left";
        outCtx.fillText("PLAY ▶", pad, pad + fontSize);

        outCtx.textAlign = "right";
        outCtx.fillStyle = "#ff5a52";
        outCtx.fillText("● REC", w - pad, pad + fontSize);
        outCtx.fillStyle = "rgba(255, 240, 210, 0.92)";
        outCtx.fillText("12.05.26  MM23", w - pad, h - pad);
      } else if (effect === "wavy") {
        // Funny funhouse wavy mirror distortion
        const strips = 56;
        const sh = rawCanvas.height / strips;
        const dh = h / strips;
        const amp = w * 0.025;
        outCtx.fillStyle = "#11100e";
        outCtx.fillRect(0, 0, w, h);
        for (let i = 0; i < strips; i++) {
          const offset = Math.sin((i / strips) * Math.PI * 4.5 + timeSec * 4.2) * amp;
          outCtx.drawImage(
            rawCanvas,
            0,
            i * sh,
            rawCanvas.width,
            sh + 1,
            offset,
            i * dh,
            w,
            dh + 1
          );
        }
      } else if (effect === "pop4") {
        // Funny 2x2 retro pop-art quad
        const hw = w / 2;
        const hh = h / 2;
        const quads = [
          { x: 0, y: 0, filter: "sepia(0.45) saturate(1.5) contrast(1.08)", tint: "rgba(216,183,114,0.16)" },
          { x: hw, y: 0, filter: "hue-rotate(-28deg) saturate(1.4) contrast(1.08)", tint: "rgba(220,120,130,0.15)" },
          { x: 0, y: hh, filter: "hue-rotate(145deg) saturate(1.15) contrast(1.08)", tint: "rgba(96,170,180,0.16)" },
          { x: hw, y: hh, filter: "grayscale(1) contrast(1.25)", tint: "rgba(20,18,16,0.08)" },
        ];
        quads.forEach((q) => {
          outCtx.save();
          outCtx.filter = q.filter;
          outCtx.drawImage(rawCanvas, q.x, q.y, hw, hh);
          outCtx.filter = "none";
          outCtx.fillStyle = q.tint;
          outCtx.fillRect(q.x, q.y, hw, hh);
          outCtx.restore();
        });
        outCtx.strokeStyle = "rgba(247, 243, 235, 0.72)";
        outCtx.lineWidth = Math.max(2, Math.round(w * 0.005));
        outCtx.beginPath();
        outCtx.moveTo(hw, 0);
        outCtx.lineTo(hw, h);
        outCtx.moveTo(0, hh);
        outCtx.lineTo(w, hh);
        outCtx.stroke();
      }

      outCtx.restore();
    };

    const drawSourceToOffscreen = (src, mirrorFlag) => {
      stageOffCtx.clearRect(0, 0, stageOff.width, stageOff.height);
      drawCoverImage(stageOffCtx, src, 0, 0, stageOff.width, stageOff.height, mirrorFlag);
    };

    const renderLiveFrame = (nowMs = 0) => {
      if (photoboothModal.hidden || isResultView) {
        boothRaf = null;
        return;
      }
      const timeSec = nowMs / 1000;

      if (sourceMode === "camera" && boothVideo.readyState >= 2) {
        drawSourceToOffscreen(boothVideo, isMirrored);
        applyBoothEffect(
          stageOff,
          liveCtx,
          boothLiveCanvas.width,
          boothLiveCanvas.height,
          activeEffect,
          timeSec
        );
      } else if (sourceMode === "image" && uploadedImages.length > 0) {
        drawSourceToOffscreen(uploadedImages[0], isMirrored);
        applyBoothEffect(
          stageOff,
          liveCtx,
          boothLiveCanvas.width,
          boothLiveCanvas.height,
          activeEffect,
          timeSec
        );
      }

      if (sourceMode === "camera" || (sourceMode === "image" && activeEffect === "wavy")) {
        boothRaf = requestAnimationFrame(renderLiveFrame);
      } else {
        boothRaf = null;
      }
    };

    const ensurePreviewRendering = () => {
      stopLiveLoop();
      if (sourceMode !== "idle" && !isResultView) {
        boothRaf = requestAnimationFrame(renderLiveFrame);
      }
    };

    const snapshotRawCanvas = (src, mirrorFlag) => {
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 540;
      const cx = c.getContext("2d");
      drawCoverImage(cx, src, 0, 0, c.width, c.height, mirrorFlag);
      return c;
    };

    const renderBoothResult = () => {
      if (!capturedRawCanvases.length) return;

      const isStrip = activeLayout === "strip";
      const W = isStrip ? 760 : 1080;
      const H = isStrip ? 1920 : 1350;
      boothResultCanvas.width = W;
      boothResultCanvas.height = H;
      const ctx = boothResultCanvas.getContext("2d");

      const palettes = {
        paper: {
          bg: "#f7f3eb",
          mat: "#fcfaf5",
          ink: "#1f1d1a",
          muted: "#5d574e",
          faint: "#8e8679",
          accent: "#9a7432",
          line: "rgba(31, 29, 26, 0.14)",
        },
        darkroom: {
          bg: "#131210",
          mat: "#201e1a",
          ink: "#f2ece1",
          muted: "#b3aa9c",
          faint: "#7b7366",
          accent: "#d8b772",
          line: "rgba(242, 236, 225, 0.16)",
        },
        film: {
          bg: "#171513",
          mat: "#221f1c",
          ink: "#f4ede1",
          muted: "#bdb3a3",
          faint: "#8b8172",
          accent: "#e59a4c",
          line: "rgba(244, 237, 225, 0.14)",
        },
        grad: {
          bg: "#faf5ea",
          mat: "#ffffff",
          ink: "#1f1d1a",
          muted: "#5d574e",
          faint: "#8e8679",
          accent: "#b5832e",
          line: "rgba(181, 131, 46, 0.25)",
        },
      };
      const p = palettes[activeFrame] || palettes.paper;
      const caption =
        (boothCaptionInput && boothCaptionInput.value.trim()) ||
        "We're Multimedia, We Are Family.";

      // Frame Background
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);

      if (activeFrame === "film") {
        drawSprockets(ctx, W, H, "#0a0908");
      } else {
        ctx.strokeStyle = p.line;
        ctx.lineWidth = 2;
        ctx.strokeRect(28, 28, W - 56, H - 56);
      }

      // Festive graduation sparkles & gold confetti for "grad" frame
      if (activeFrame === "grad") {
        const dots = [
          [82, 92, 6], [W - 92, 86, 7], [116, H - 140, 5], [W - 106, H - 118, 6],
          [W * 0.22, 74, 4], [W * 0.78, 72, 4], [W * 0.16, H - 82, 5], [W * 0.84, H - 86, 5],
        ];
        ctx.fillStyle = "rgba(181, 131, 46, 0.35)";
        dots.forEach(([dx, dy, dr]) => {
          ctx.beginPath();
          ctx.arc(dx, dy, dr, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Render photos with chosen funny effect
      const effectCanvas = document.createElement("canvas");

      if (isStrip) {
        const photoW = activeFrame === "film" ? 600 : 640;
        const photoH = Math.round((photoW * 3) / 4);
        const startX = Math.round((W - photoW) / 2);
        const topHeaderY = 92;

        ctx.textAlign = "center";
        ctx.fillStyle = p.accent;
        ctx.font = '500 20px "IBM Plex Mono", monospace';
        ctx.fillText(
          activeFrame === "grad"
            ? "✦  GRADUATION PHOTOBOOTH  ·  12 MEI 2026  ✦"
            : "MULTIMEDIA 2023  ·  ANGKATAN 16",
          W / 2,
          topHeaderY
        );

        const startY = 132;
        const gap = 36;
        effectCanvas.width = photoW;
        effectCanvas.height = photoH;
        const eCtx = effectCanvas.getContext("2d");

        for (let i = 0; i < 3; i++) {
          const raw = capturedRawCanvases[i % capturedRawCanvases.length];
          const py = startY + i * (photoH + gap);

          applyBoothEffect(raw, eCtx, photoW, photoH, activeEffect, 1.2 + i * 0.8);
          ctx.drawImage(effectCanvas, startX, py, photoW, photoH);
          ctx.strokeStyle = p.line;
          ctx.lineWidth = 2;
          ctx.strokeRect(startX, py, photoW, photoH);

          if (activeFrame === "film") {
            ctx.textAlign = "right";
            ctx.fillStyle = "rgba(255, 146, 62, 0.85)";
            ctx.font = '500 18px "IBM Plex Mono", monospace';
            ctx.fillText(`16${String.fromCharCode(65 + i)} · 12.05.26`, startX + photoW - 14, py + photoH - 14);
          }
        }

        const footY = startY + 3 * photoH + 2 * gap + 78;
        ctx.textAlign = "center";
        ctx.fillStyle = p.ink;
        ctx.font = 'italic 400 44px "Instrument Serif", Georgia, serif';
        ctx.fillText(caption, W / 2, footY);

        ctx.fillStyle = p.accent;
        ctx.fillRect(W / 2 - 36, footY + 26, 72, 2);

        ctx.fillStyle = p.faint;
        ctx.font = '400 19px "IBM Plex Mono", monospace';
        ctx.fillText("SMK ARIYA METTA  ·  2023–2026", W / 2, footY + 66);
      } else {
        // Polaroid (1 Foto)
        const photoW = activeFrame === "film" ? 880 : 940;
        const photoH = Math.round((photoW * 3) / 4);
        const startX = Math.round((W - photoW) / 2);
        const startY = 148;

        ctx.textAlign = "center";
        ctx.fillStyle = p.accent;
        ctx.font = '500 22px "IBM Plex Mono", monospace';
        ctx.fillText(
          activeFrame === "grad"
            ? "✦  LULUS 12 MEI 2026  ·  ANGKATAN 16  ✦"
            : "PHOTOBOOTH  ·  MULTIMEDIA 2023",
          W / 2,
          98
        );

        effectCanvas.width = photoW;
        effectCanvas.height = photoH;
        const eCtx = effectCanvas.getContext("2d");
        applyBoothEffect(capturedRawCanvases[0], eCtx, photoW, photoH, activeEffect, 1.4);

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.18)";
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 12;
        ctx.drawImage(effectCanvas, startX, startY, photoW, photoH);
        ctx.restore();

        ctx.strokeStyle = p.line;
        ctx.lineWidth = 2;
        ctx.strokeRect(startX, startY, photoW, photoH);

        if (activeFrame === "film") {
          ctx.textAlign = "right";
          ctx.fillStyle = "rgba(255, 146, 62, 0.88)";
          ctx.font = '500 24px "IBM Plex Mono", monospace';
          ctx.fillText("12 · 05 · 26", startX + photoW - 20, startY + photoH - 20);
        }

        const capY = startY + photoH + 148;
        ctx.textAlign = "center";
        ctx.fillStyle = p.ink;
        ctx.font = 'italic 400 62px "Instrument Serif", Georgia, serif';
        ctx.fillText(caption, W / 2, capY);

        ctx.fillStyle = p.accent;
        ctx.fillRect(W / 2 - 44, capY + 42, 88, 2);

        ctx.fillStyle = p.faint;
        ctx.font = '400 22px "IBM Plex Mono", monospace';
        ctx.fillText("MULTIMEDIA 2023  ·  ANGKATAN 16  ·  SMK ARIYA METTA", W / 2, H - 86);
      }

      // Sync rendered canvas to a real <img> + ready-to-save Blob (enables long-press & instant mobile download!)
      try {
        latestBoothBlob = canvasToBlobSync(boothResultCanvas, "image/png");
        if (latestBoothPreviewUrl) {
          URL.revokeObjectURL(latestBoothPreviewUrl);
        }
        latestBoothPreviewUrl = URL.createObjectURL(latestBoothBlob);
        if (boothResultImg) {
          boothResultImg.src = latestBoothPreviewUrl;
          boothResultImg.hidden = false;
          boothResultCanvas.hidden = true;
        }
      } catch (e) {
        latestBoothBlob = null;
        if (boothResultImg) boothResultImg.hidden = true;
        boothResultCanvas.hidden = false;
      }
    };

    const showResultScreen = () => {
      isResultView = true;
      stopLiveLoop();
      boothViewport.hidden = true;
      boothLiveBar.hidden = true;
      boothResultWrap.hidden = false;
      boothResultBar.hidden = false;
      boothShotDots.hidden = true;
      setStatus("Hasil Siap Diunduh");
      renderBoothResult();
    };

    const showLiveScreen = () => {
      isResultView = false;
      boothResultWrap.hidden = true;
      boothResultBar.hidden = true;
      boothViewport.hidden = false;
      boothLiveBar.hidden = false;
      boothShotDots.hidden = activeLayout !== "strip" || sourceMode === "idle";
      if (boothSwitchCameraBtn) {
        boothSwitchCameraBtn.hidden = sourceMode !== "image";
      }
      shotDots.forEach((d) => d.classList.remove("is-filled"));
      setStatus(
        sourceMode === "camera"
          ? "Kamera Aktif"
          : sourceMode === "image"
          ? "Mode Foto"
          : "Siap Memotret"
      );
      ensurePreviewRendering();
    };

    const runCountdown = (secs, token) =>
      new Promise((resolve) => {
        if (secs <= 0) {
          resolve(true);
          return;
        }
        let rem = secs;
        boothCountdown.textContent = String(rem);
        boothCountdown.hidden = false;

        const tick = () => {
          if (token !== captureRunToken || photoboothModal.hidden) {
            boothCountdown.hidden = true;
            resolve(false);
            return;
          }
          rem -= 1;
          if (rem <= 0) {
            boothCountdown.hidden = true;
            resolve(true);
          } else {
            boothCountdown.textContent = String(rem);
            setTimeout(tick, 900);
          }
        };
        setTimeout(tick, 900);
      });

    const startCaptureFlow = async () => {
      if (isCapturing || sourceMode === "idle") return;
      isCapturing = true;
      const myToken = ++captureRunToken;
      boothCaptureBtn.disabled = true;
      capturedRawCanvases = [];

      const totalShots = activeLayout === "strip" ? 3 : 1;

      if (sourceMode === "image") {
        // Immediate capture from uploaded image(s)
        triggerFlash();
        for (let i = 0; i < totalShots; i++) {
          const img = uploadedImages[i % uploadedImages.length];
          capturedRawCanvases.push(snapshotRawCanvas(img, isMirrored));
        }
        setTimeout(() => {
          if (myToken !== captureRunToken) return;
          isCapturing = false;
          boothCaptureBtn.disabled = false;
          showResultScreen();
        }, 260);
        return;
      }

      // Live camera capture (1 shot or 3-shot strip sequence)
      boothShotDots.hidden = totalShots === 1;
      shotDots.forEach((d) => d.classList.remove("is-filled"));

      for (let shot = 0; shot < totalShots; shot++) {
        setStatus(
          totalShots > 1 ? `Foto ${shot + 1} / ${totalShots}` : "Bersiap..."
        );
        const ok = await runCountdown(timerSeconds, myToken);
        if (!ok || myToken !== captureRunToken) {
          isCapturing = false;
          boothCaptureBtn.disabled = false;
          return;
        }
        triggerFlash();
        capturedRawCanvases.push(snapshotRawCanvas(boothVideo, isMirrored));
        if (shotDots[shot]) shotDots[shot].classList.add("is-filled");

        if (shot < totalShots - 1) {
          await new Promise((r) => setTimeout(r, 550));
          if (myToken !== captureRunToken) {
            isCapturing = false;
            boothCaptureBtn.disabled = false;
            return;
          }
        }
      }

      isCapturing = false;
      boothCaptureBtn.disabled = false;
      showResultScreen();
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        boothIdleMsg.textContent =
          "Browser ini belum mendukung akses kamera. Gunakan tombol Unggah Foto untuk tetap mencoba semua efek lucu!";
        return;
      }
      setStatus("Menyalakan Kamera...");
      try {
        stopCameraStream();
        boothStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        boothVideo.srcObject = boothStream;
        await boothVideo.play();
        sourceMode = "camera";
        uploadedImages = [];
        boothIdleOverlay.hidden = true;
        boothCaptureBtn.disabled = false;
        boothCaptureLabel.textContent =
          activeLayout === "strip" ? "Jepret 3x" : "Jepret";
        showLiveScreen();
      } catch (err) {
        setStatus("Izin Kamera Ditolak");
        boothIdleMsg.textContent =
          "Akses kamera tidak diizinkan atau tidak ditemukan. Kamu tetap bisa klik Unggah Foto dari galeri HP/laptop!";
      }
    };

    const loadStaticPhotoIntoBooth = async (src, labelNote = "") => {
      try {
        const img = await loadImageElement(src);
        stopCameraStream();
        sourceMode = "image";
        uploadedImages = [img];
        isMirrored = false;
        boothMirrorBtn.textContent = "Cermin: Off";
        boothMirrorBtn.setAttribute("aria-pressed", "false");
        boothIdleOverlay.hidden = true;
        boothCaptureBtn.disabled = false;
        boothCaptureLabel.textContent = "Buat Hasil";
        if (boothCaptionInput) {
          boothCaptionInput.value = labelNote || "";
        }
        showLiveScreen();
      } catch (e) {}
    };

    const openPhotoboothModal = (preloadSrc = null, preloadCaption = "") => {
      closeMobileMenu();
      photoboothModal.hidden = false;
      document.body.classList.add("modal-open");
      if (preloadSrc) {
        loadStaticPhotoIntoBooth(preloadSrc, preloadCaption);
      } else if (sourceMode === "idle") {
        boothIdleOverlay.hidden = false;
        boothCaptureBtn.disabled = true;
        showLiveScreen();
      } else {
        showLiveScreen();
      }
      pushFocusTrap(photoboothModal, boothCloseBtn);
    };

    closePhotoboothModal = () => {
      captureRunToken++;
      isCapturing = false;
      boothCountdown.hidden = true;
      stopLiveLoop();
      stopCameraStream();
      if (sourceMode === "camera") {
        sourceMode = "idle";
        boothIdleOverlay.hidden = false;
        boothCaptureBtn.disabled = true;
      }
      photoboothModal.hidden = true;
      popFocusTrap(photoboothModal);
      if (
        memberModal.hidden &&
        lightbox.hidden &&
        (!saveImageModal || saveImageModal.hidden)
      ) {
        document.body.classList.remove("modal-open");
      }
    };

    // Event bindings
    [navBoothBtn, galleryBoothBtn, footerBoothBtn].forEach((btn) => {
      if (btn) btn.addEventListener("click", () => openPhotoboothModal());
    });

    if (memberOpenBoothBtn) {
      memberOpenBoothBtn.addEventListener("click", () => {
        const card = visibleMembersForModal[currentMemberIdx];
        if (!card) return;
        const absenNum = String(card.dataset.absen).padStart(2, "0");
        const caption = `${card.dataset.name} · Absen ${absenNum}`;
        closeMemberModal();
        openPhotoboothModal(card.dataset.img, caption);
      });
    }

    if (boothCloseBtn) {
      boothCloseBtn.addEventListener("click", closePhotoboothModal);
    }

    if (boothStartCameraBtn) {
      boothStartCameraBtn.addEventListener("click", startCamera);
    }
    if (boothSwitchCameraBtn) {
      boothSwitchCameraBtn.addEventListener("click", startCamera);
    }

    const triggerUploadPicker = () => boothFileInput && boothFileInput.click();
    if (boothUploadIdleBtn) boothUploadIdleBtn.addEventListener("click", triggerUploadPicker);
    if (boothUploadBtn) boothUploadBtn.addEventListener("click", triggerUploadPicker);

    if (boothFileInput) {
      boothFileInput.addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []).slice(0, 3);
        if (!files.length) return;

        const dataUrls = await Promise.all(
          files.map(
            (file) =>
              new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(file);
              })
          )
        );
        const imgs = [];
        for (const url of dataUrls) {
          if (!url) continue;
          try {
            imgs.push(await loadImageElement(url));
          } catch (err) {}
        }
        boothFileInput.value = "";
        if (!imgs.length) return;

        stopCameraStream();
        sourceMode = "image";
        uploadedImages = imgs;
        isMirrored = false;
        boothMirrorBtn.textContent = "Cermin: Off";
        boothMirrorBtn.setAttribute("aria-pressed", "false");
        boothIdleOverlay.hidden = true;
        boothCaptureBtn.disabled = false;
        boothCaptureLabel.textContent = "Buat Hasil";

        if (imgs.length > 1) {
          // Auto-switch to Strip when 2-3 photos uploaded & show instant result!
          activeLayout = "strip";
          layoutBtns.forEach((b) =>
            b.classList.toggle("active", b.dataset.layout === "strip")
          );
          capturedRawCanvases = imgs.map((im) => snapshotRawCanvas(im, false));
          showResultScreen();
        } else {
          showLiveScreen();
        }
      });
    }

    if (boothMirrorBtn) {
      boothMirrorBtn.addEventListener("click", () => {
        isMirrored = !isMirrored;
        boothMirrorBtn.textContent = isMirrored ? "Cermin: On" : "Cermin: Off";
        boothMirrorBtn.setAttribute("aria-pressed", String(isMirrored));
        ensurePreviewRendering();
      });
    }

    if (boothCaptureBtn) {
      boothCaptureBtn.addEventListener("click", startCaptureFlow);
    }

    if (boothRetakeBtn) {
      boothRetakeBtn.addEventListener("click", () => {
        showLiveScreen();
      });
    }

    if (boothDownloadBtn) {
      boothDownloadBtn.addEventListener("click", () => {
        try {
          const blob =
            latestBoothBlob || canvasToBlobSync(boothResultCanvas, "image/png");
          const filename = `MM2023-Photobooth-${activeLayout}-${activeEffect}.png`;
          const mode = saveBlobImage(
            blob,
            filename,
            "Photobooth Multimedia 2023"
          );
          setStatus(
            mode === "shared"
              ? "Pilih 'Simpan Gambar'"
              : mode === "sheet"
              ? "Tekan Lama Foto"
              : "Berhasil Diunduh ✓"
          );
        } catch (err) {
          if (boothHintNote) {
            boothHintNote.textContent =
              "Untuk mengunduh foto kelas yang dipreload lewat file lokal, buka lewat Live Server / website online atau gunakan Kamera / Unggah Foto.";
          }
        }
      });
    }

    effectBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        effectBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeEffect = btn.dataset.effect || "original";
        if (isResultView) renderBoothResult();
        else ensurePreviewRendering();
      });
    });

    layoutBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        layoutBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeLayout = btn.dataset.layout || "polaroid";
        boothCaptureLabel.textContent =
          sourceMode === "image"
            ? "Buat Hasil"
            : activeLayout === "strip"
            ? "Jepret 3x"
            : "Jepret";
        boothShotDots.hidden =
          isResultView || activeLayout !== "strip" || sourceMode === "idle";
        if (isResultView) renderBoothResult();
      });
    });

    frameBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        frameBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeFrame = btn.dataset.frame || "paper";
        if (isResultView) renderBoothResult();
      });
    });

    timerBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        timerBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        timerSeconds = Number(btn.dataset.timer || 0);
      });
    });

    if (boothCaptionInput) {
      boothCaptionInput.addEventListener("input", () => {
        if (isResultView) renderBoothResult();
      });
    }
  }

  /* ========================================
     11. LIQUID GLASS INTERACTIVE SPECULAR SHEEN (DESKTOP)
     ======================================== */
  if (canHoverFine && !prefersReducedMotion) {
    const glassSurfaces = document.querySelectorAll(
      ".time-capsule, .bg-track-card, .now-playing-pill, .floating-music-panel"
    );

    glassSurfaces.forEach((surface) => {
      let sheenRaf = null;
      let lastEvt = null;

      const updateSheen = () => {
        sheenRaf = null;
        if (!lastEvt) return;
        const rect = surface.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = ((lastEvt.clientX - rect.left) / rect.width) * 100;
        const y = ((lastEvt.clientY - rect.top) / rect.height) * 100;
        surface.style.setProperty("--gx", `${x.toFixed(1)}%`);
        surface.style.setProperty("--gy", `${y.toFixed(1)}%`);
        surface.style.setProperty("--glass-sheen-opacity", "0.95");
      };

      surface.addEventListener("mousemove", (e) => {
        lastEvt = e;
        if (!sheenRaf) sheenRaf = requestAnimationFrame(updateSheen);
      });

      surface.addEventListener("mouseleave", () => {
        if (sheenRaf) {
          cancelAnimationFrame(sheenRaf);
          sheenRaf = null;
        }
        lastEvt = null;
        surface.style.removeProperty("--gx");
        surface.style.removeProperty("--gy");
        surface.style.removeProperty("--glass-sheen-opacity");
      });
    });
  }
});
