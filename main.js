(() => {
  // Mouse-like click sound
  let audioCtx;
  const click = () => {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const t = audioCtx.currentTime;
      // transient noise burst
      const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.04, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 4);
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1800;
      filter.Q.value = 0.8;
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      // soft thud under the click
      const osc = audioCtx.createOscillator();
      const og = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(140, t);
      og.gain.setValueAtTime(0.08, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      osc.connect(og);
      og.connect(audioCtx.destination);
      noise.start(t);
      osc.start(t);
      osc.stop(t + 0.07);
    } catch (_) {}
  };

  document.addEventListener(
    "click",
    () => {
      click();
    },
    true
  );

  // Page fade-in
  requestAnimationFrame(() => {
    document.body.classList.add("page-ready");
  });

  // Hero: Uh Oh <-> main sentence, every 20s
  const hero = document.querySelector(".hero-swap");
  const showUhOh = () => {
    if (!hero) return;
    hero.classList.remove("is-final");
    setTimeout(() => hero.classList.add("is-final"), 1100);
  };
  showUhOh();
  setInterval(showUhOh, 20000);

  // Split chapter titles into words for the staggered entrance.
  document.querySelectorAll(".chapter-title:not(.hero-swap)").forEach((title) => {
    const words = title.textContent.trim().split(/\s+/).filter(Boolean);
    title.innerHTML = words
      .map((w, i) => `<span class="w" style="transition-delay:${i * 70}ms">${w}</span>`)
      .join(" ");
  });

  const chapters = document.querySelectorAll(".chapter");
  const chapterIo = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
      });
    },
    { threshold: 0.25 }
  );
  chapters.forEach((c) => chapterIo.observe(c));

  const revealIo = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        revealIo.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 5) * 70}ms`;
    revealIo.observe(el);
  });

  // Office photos: fade all three together when the row enters
  const office = document.querySelector(".office");
  if (office) {
    const officeImgs = [...office.querySelectorAll("img")];
    const officeIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          office.classList.add("is-in");
          officeImgs.forEach((img, i) => {
            img.style.transitionDelay = `${i * 120}ms`;
            img.classList.add("in");
          });
          officeIo.unobserve(office);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    officeIo.observe(office);
  }

  // Farza: YouTube hover preview + click lightbox
  const YT_ID = "Zmo5kLlvKf4";
  const farzaFrame = document.querySelector(".farza-frame");
  const farzaHoverHost = document.querySelector(".farza-yt-hover");
  const lightbox = document.getElementById("farzaLightbox");
  const lightboxYt = document.querySelector(".farza-lightbox-yt");
  const closeBtn = document.querySelector(".farza-close");
  let farzaHoverIframe = null;
  let hoverTimer = null;

  const ytEmbed = (opts) => {
    const p = new URLSearchParams({
      autoplay: opts.autoplay ? "1" : "0",
      mute: opts.mute ? "1" : "0",
      controls: opts.controls ? "1" : "0",
      rel: "0",
      modestbranding: "1",
      playsinline: "1",
      enablejsapi: "1",
    });
    if (opts.loop) {
      p.set("loop", "1");
      p.set("playlist", YT_ID);
    }
    return `https://www.youtube-nocookie.com/embed/${YT_ID}?${p.toString()}`;
  };

  const ensureHoverPlayer = () => {
    if (!farzaHoverHost || farzaHoverIframe) return;
    farzaHoverIframe = document.createElement("iframe");
    farzaHoverIframe.title = "Farza review preview";
    farzaHoverIframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    farzaHoverIframe.setAttribute("allowfullscreen", "");
    farzaHoverIframe.src = ytEmbed({ autoplay: true, mute: true, controls: false, loop: true });
    farzaHoverHost.appendChild(farzaHoverIframe);
  };

  const stopHoverPlayer = () => {
    if (!farzaHoverIframe) return;
    farzaHoverIframe.remove();
    farzaHoverIframe = null;
    if (farzaHoverHost) farzaHoverHost.innerHTML = "";
  };

  const openLightbox = () => {
    if (!lightbox || !lightboxYt) return;
    clearTimeout(hoverTimer);
    farzaFrame?.classList.remove("is-playing");
    stopHoverPlayer();
    lightbox.hidden = false;
    lightboxYt.src = ytEmbed({ autoplay: true, mute: false, controls: true, loop: false });
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = () => {
    if (!lightbox || !lightboxYt) return;
    lightbox.hidden = true;
    lightboxYt.removeAttribute("src");
    document.body.style.overflow = "";
    farzaFrame?.classList.remove("is-playing");
  };

  if (farzaFrame) {
    farzaFrame.addEventListener("pointerenter", () => {
      if (lightbox && !lightbox.hidden) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        ensureHoverPlayer();
        farzaFrame.classList.add("is-playing");
      }, 120);
    });
    farzaFrame.addEventListener("pointerleave", () => {
      if (lightbox && !lightbox.hidden) return;
      clearTimeout(hoverTimer);
      farzaFrame.classList.remove("is-playing");
      stopHoverPlayer();
    });
    farzaFrame.addEventListener("click", (e) => {
      if (e.target.closest(".buildspace-on-farza")) return;
      openLightbox();
    });
    farzaFrame.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox();
      }
    });
  }

  closeBtn?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

  // Gallery pile: shuffle order, scatter, drag.
  const pile = document.getElementById("pile");
  if (pile) {
    const imgs = [...pile.querySelectorAll(":scope > img")];

    for (let i = imgs.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      pile.insertBefore(imgs[j], imgs[i]);
      const tmp = imgs[i];
      imgs[i] = imgs[j];
      imgs[j] = tmp;
    }

    const cards = [...pile.querySelectorAll(":scope > img")];
    let top = cards.length;

    const scatter = () => {
      const w = pile.clientWidth;
      const h = pile.clientHeight;
      let seed = Math.floor(Math.random() * 10000) || 11;
      const rand = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };
      cards.forEach((img, i) => {
        const cardW = img.offsetWidth || 120;
        const cardH = img.offsetHeight || 120;
        const x = rand() * Math.max(8, w - cardW - 8);
        const y = rand() * Math.max(8, h - cardH - 8);
        const rot = rand() * 28 - 14;
        img.style.left = `${x}px`;
        img.style.top = `${y}px`;
        img.style.setProperty("--rot", `${rot}deg`);
        img.style.transform = `rotate(${rot}deg)`;
        img.style.zIndex = String(Math.floor(rand() * cards.length) + 1);
        img.classList.remove("drift-a", "drift-b", "drift-c");
        const kind = ["drift-a", "drift-b", "drift-c"][i % 3];
        img.classList.add(kind);
        img.style.setProperty("--drift-dur", `${5.5 + rand() * 4.5}s`);
        img.style.setProperty("--drift-delay", `${-rand() * 8}s`);
      });
    };

    cards.forEach((img) => {
      img.draggable = false;
      img.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        click();
        img.setPointerCapture(e.pointerId);
        img.classList.add("dragging");
        img.style.zIndex = String(++top);
        const startX = e.clientX;
        const startY = e.clientY;
        const left = parseFloat(img.style.left) || 0;
        const topPos = parseFloat(img.style.top) || 0;
        const move = (ev) => {
          img.style.left = `${left + ev.clientX - startX}px`;
          img.style.top = `${topPos + ev.clientY - startY}px`;
        };
        const up = () => {
          img.classList.remove("dragging");
          img.removeEventListener("pointermove", move);
          img.removeEventListener("pointerup", up);
        };
        img.addEventListener("pointermove", move);
        img.addEventListener("pointerup", up);
      });
    });

    window.addEventListener("load", scatter);
    window.addEventListener("resize", scatter);
    setTimeout(scatter, 50);
  }

  const videoIo = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.target.closest(".farza-frame")) return;
        if (entry.target.classList.contains("farza-lightbox-yt")) return;
        if (entry.isIntersecting) entry.target.play().catch(() => {});
        else entry.target.pause();
      });
    },
    { threshold: 0.2 }
  );
  document.querySelectorAll("video").forEach((v) => videoIo.observe(v));
})();
