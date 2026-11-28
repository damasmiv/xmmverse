document.addEventListener("DOMContentLoaded", () => {
  if (typeof feather !== "undefined") {
    feather.replace();
  }

  /* ========================================
     0. WARM PAPER / DARKROOM THEME TOGGLE
     ======================================== */
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-toggle-label");
  const metaThemeColor = document.getElementById("meta-theme-color");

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
    if (persist) {
      try {
        localStorage.setItem("mm23-theme", clean);
      } catch (e) {}
    }
  };

  applyTheme(htmlEl.getAttribute("data-theme") || "paper", false);

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next =
        htmlEl.getAttribute("data-theme") === "paper" ? "darkroom" : "paper";
      applyTheme(next, true);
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
  if ("IntersectionObserver" in window) {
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
     2B. LIVE TIME-CAPSULE COUNTER
     ======================================== */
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
      const days = Math.floor(totalSec / 86400);
      const hrs = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      return {
        days: days.toLocaleString("id-ID"),
        clock: `${String(hrs).padStart(2, "0")}j : ${String(mins).padStart(
          2,
          "0"
        )}m : ${String(secs).padStart(2, "0")}d`,
      };
    };

    const updateTimeCapsule = () => {
      const now = Date.now();
      const sinceStart = formatBreakdown(now - startTs);
      daysSinceStartEl.textContent = sinceStart.days;
      if (clockSinceStartEl) clockSinceStartEl.textContent = sinceStart.clock;

      const gradDiff = now - gradTs;
      if (gradDiff >= 0) {
        if (gradCounterLabelEl) {
          gradCounterLabelEl.textContent = "Sejak resmi lulus · 12 Mei 2026";
        }
        const sinceGrad = formatBreakdown(gradDiff);
        daysSinceGradEl.textContent = sinceGrad.days;
        if (clockSinceGradEl) clockSinceGradEl.textContent = sinceGrad.clock;
      } else {
        if (gradCounterLabelEl) {
          gradCounterLabelEl.textContent = "Menuju kelulusan · 12 Mei 2026";
        }
        const untilGrad = formatBreakdown(Math.abs(gradDiff));
        daysSinceGradEl.textContent = untilGrad.days;
        if (clockSinceGradEl) clockSinceGradEl.textContent = untilGrad.clock;
      }
    };

    updateTimeCapsule();
    setInterval(updateTimeCapsule, 1000);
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

  let visibleMembersForModal = [];
  let currentMemberIdx = 0;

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
  };

  const openMemberModal = (clickedCard) => {
    visibleMembersForModal = memberCards.filter((c) => !c.hidden);
    currentMemberIdx = Math.max(0, visibleMembersForModal.indexOf(clickedCard));
    renderMemberModal();
    memberModal.hidden = false;
    document.body.classList.add("modal-open");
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
      thumb: `img/optimized/thumbs/${item.id}.jpg`,
      downloadName: `MM2023-Kenangan-${num}.jpg`,
      w: item.w,
      h: item.h,
    };
  });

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
      pre.src = m.src;
    });
  };

  const goToSlide = (idx, animate = true) => {
    currentSlide = (idx + memoriesData.length) % memoriesData.length;
    const mem = memoriesData[currentSlide];
    const counterText = `${mem.num} / ${memoriesData.length}`;

    galleryCounter.textContent = counterText;
    spotlightCaptionIndex.textContent = mem.label;
    spotlightCaptionMeta.textContent = mem.note;
    spotlightDownload.href = mem.src;
    spotlightDownload.download = mem.downloadName;

    if (animate) {
      spotlightImg.classList.add("is-switching");
      setTimeout(() => {
        spotlightImg.src = mem.src;
        spotlightImg.alt = mem.note;
        spotlightBackdrop.src = mem.thumb;
        spotlightImg.classList.remove("is-switching");
      }, 180);
    } else {
      spotlightImg.src = mem.src;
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
    lightboxImg.src = mem.src;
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
      goToSlide(currentSlide + 1);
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
    goToSlide(currentSlide - 1);
    if (isAutoplay) restartAutoplayTimer();
  });

  spotlightNext.addEventListener("click", () => {
    goToSlide(currentSlide + 1);
    if (isAutoplay) restartAutoplayTimer();
  });

  const updateZoomButton = (zoomed) => {
    lightboxZoom.classList.toggle("is-active", zoomed);
    lightboxZoom.textContent = zoomed ? "Perkecil" : "Perbesar";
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

  // Keyboard Shortcuts
  document.addEventListener("keydown", (e) => {
    if (openingCurtain && !openingCurtain.classList.contains("is-done")) {
      if (e.key === "Escape") closeOpeningCurtain(false);
      else if (e.key === "Enter") closeOpeningCurtain(true);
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
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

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
});
