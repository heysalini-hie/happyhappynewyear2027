(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initStars() {
    const canvas = document.querySelector('[data-stars]');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let stars = [];
    let shooting = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(190, Math.floor(window.innerWidth * window.innerHeight / 7000));
      stars = Array.from({length: count}, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 1.25 + .15,
        a: Math.random() * .7 + .15,
        phase: Math.random() * Math.PI * 2
      }));
    }

    function draw(time) {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      stars.forEach(star => {
        const alpha = star.a + Math.sin(time * .0012 + star.phase) * .22;
        ctx.beginPath();
        ctx.fillStyle = `rgba(220,229,255,${Math.max(.08, alpha)})`;
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!reducedMotion && Math.random() < .0028) {
        shooting.push({x: Math.random() * window.innerWidth * .7, y: Math.random() * window.innerHeight * .35, life: 1});
      }
      shooting.forEach(s => {
        const gradient = ctx.createLinearGradient(s.x, s.y, s.x - 110, s.y + 55);
        gradient.addColorStop(0, `rgba(244,223,171,${s.life})`);
        gradient.addColorStop(1, 'rgba(244,223,171,0)');
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - 110, s.y + 55);
        ctx.stroke();
        s.x += 5;
        s.y += 2.5;
        s.life -= .018;
      });
      shooting = shooting.filter(s => s.life > 0);
      requestAnimationFrame(draw);
    }
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(draw);
  }

  function initNavigation() {
    const toggle = document.querySelector('.nav-toggle');
    const links = document.querySelector('.nav-links');
    if (toggle && links) {
      toggle.addEventListener('click', () => {
        const open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
      links.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          links.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          const transition = document.querySelector('.page-transition');
          if (transition) transition.classList.add('active');
        });
      });
    }
  }

  function initReveal() {
    const items = document.querySelectorAll('.scroll-reveal');
    if (reducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(item => item.classList.add('visible'));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, {threshold: .12});
    items.forEach(item => observer.observe(item));
  }

  function initMusic() {
    const audio = document.querySelector('#background-music');
    if (!audio) return;
    const player = document.querySelector('.music-player');
    const button = document.querySelector('.music-toggle');
    const labelToggle = document.querySelector('.music-label-toggle');
    const options = document.querySelector('.music-options');
    const status = document.querySelector('.music-status');
    const volume = document.querySelector('.volume-control');

    const navigationEntry = performance.getEntriesByType('navigation')[0];
    const navigationType = navigationEntry ? navigationEntry.type : 'navigate';
    const intendedDestination = sessionStorage.getItem('rasmalai-music-navigation');
    const internalNavigation = navigationType === 'navigate' && intendedDestination === location.pathname;
    const historyNavigation = navigationType === 'back_forward';

    if (navigationType === 'reload' || (!internalNavigation && !historyNavigation)) {
      sessionStorage.removeItem('rasmalai-music-time');
      sessionStorage.removeItem('rasmalai-music-wanted');
      sessionStorage.removeItem('rasmalai-music-started');
      sessionStorage.removeItem('rasmalai-music-navigation');
    } else if (internalNavigation) {
      sessionStorage.removeItem('rasmalai-music-navigation');
    }

    const savedVolume = sessionStorage.getItem('rasmalai-volume');
    if (savedVolume !== null) {
      audio.volume = Number(savedVolume);
      if (volume) volume.value = savedVolume;
    } else {
      audio.volume = volume ? Number(volume.value) : .35;
    }

    let hasStarted = sessionStorage.getItem('rasmalai-music-started') === 'true';
    const initialTime = Number(sessionStorage.getItem('rasmalai-music-time') || 0);
    let restoringPosition = initialTime > 0;
    let navigatingInternally = false;

    function updatePlayer(playing, customStatus) {
      player && player.classList.toggle('playing', playing);
      if (status) {
        status.textContent = customStatus || (playing
          ? 'Let the melody find its way to you... ✨'
          : audio.error
            ? 'The melody is unavailable just now.'
            : hasStarted
              ? 'A little magic is on pause...'
              : "There's something waiting for your ears...");
      }
      if (button) {
        const label = playing ? 'Pause the melody' : 'Unwrap This Melody ♡';
        button.setAttribute('aria-label', label);
        button.title = label;
      }
    }

    function loadMusicOnRequest() {
      if (!audio.getAttribute('src')) {
        audio.src = audio.dataset.source;
        audio.load();
      }
    }

    function savePosition() {
      if (!restoringPosition && !audio.seeking && audio.readyState > 0 && Number.isFinite(audio.currentTime)) {
        sessionStorage.setItem('rasmalai-music-time', String(audio.currentTime));
      }
    }

    function markInternalNavigation(event) {
      const target = event.target;
      const link = target && target.closest ? target.closest('a[href]') : null;
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') return;

      const destination = new URL(link.href, location.href);
      const pageNames = ['index.html', 'memories.html', 'messages.html', 'letter.html', 'finale.html'];
      const destinationName = destination.pathname.split('/').pop();
      if (destination.origin !== location.origin || !pageNames.includes(destinationName) || destination.pathname === location.pathname) return;

      savePosition();
      sessionStorage.setItem('rasmalai-music-navigation', destination.pathname);
      sessionStorage.setItem('rasmalai-music-wanted', String(!audio.paused));
      navigatingInternally = true;
    }

    document.addEventListener('click', markInternalNavigation);

    if (labelToggle && options) {
      labelToggle.addEventListener('click', () => {
        options.hidden = !options.hidden;
        labelToggle.setAttribute('aria-expanded', String(!options.hidden));
      });
      document.addEventListener('click', event => {
        if (!player.contains(event.target) && !options.hidden) {
          options.hidden = true;
          labelToggle.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !options.hidden) {
          options.hidden = true;
          labelToggle.setAttribute('aria-expanded', 'false');
          labelToggle.focus();
        }
      });
    }

    audio.addEventListener('loadedmetadata', () => {
      const resumeAt = initialTime;
      if (resumeAt > 0 && resumeAt < audio.duration) {
        restoringPosition = true;
        audio.currentTime = resumeAt;
        if (!audio.seeking && Math.abs(audio.currentTime - resumeAt) < .25) restoringPosition = false;
      } else {
        restoringPosition = false;
      }
    });
    audio.addEventListener('seeked', () => {
      restoringPosition = false;
      savePosition();
    });

    button && button.addEventListener('click', () => {
      if (audio.paused) {
        loadMusicOnRequest();
        hasStarted = true;
        sessionStorage.setItem('rasmalai-music-started', 'true');
        sessionStorage.setItem('rasmalai-music-wanted', 'true');
        updatePlayer(false, 'Unwrapping your melody…');
        audio.play().then(() => {
          sessionStorage.setItem('rasmalai-music-wanted', 'true');
          updatePlayer(true);
        }).catch(() => {
          updatePlayer(false);
        });
      } else {
        audio.pause();
        sessionStorage.setItem('rasmalai-music-wanted', 'false');
        updatePlayer(false);
      }
    });
    volume && volume.addEventListener('input', () => {
      audio.volume = Number(volume.value);
      sessionStorage.setItem('rasmalai-volume', volume.value);
    });
    audio.addEventListener('timeupdate', () => {
      if (!audio.paused) savePosition();
    });
    audio.addEventListener('pause', () => {
      savePosition();
      updatePlayer(false);
    });
    window.addEventListener('pagehide', () => {
      if (!navigatingInternally) savePosition();
    });
    audio.addEventListener('play', () => updatePlayer(true));
    audio.addEventListener('error', () => {
      updatePlayer(false, 'The melody is unavailable just now.');
    });

    const shouldResume = sessionStorage.getItem('rasmalai-music-wanted') === 'true';
    if (initialTime > 0 || shouldResume) loadMusicOnRequest();
    if (shouldResume) {
      audio.play().then(() => updatePlayer(true)).catch(() => {
        updatePlayer(false);
      });
    } else {
      updatePlayer(false);
    }

  }

  function initPlaceholders() {
    document.querySelectorAll('[data-fallback]').forEach(img => {
      if (!img.hasAttribute('src')) img.classList.add('photo-placeholder');
      img.addEventListener('error', () => {
        img.classList.add('photo-placeholder');
        img.removeAttribute('src');
        img.alt = 'Photograph placeholder';
      });
    });
  }

  function initLightbox() {
    const lightbox = document.querySelector('.lightbox');
    if (!lightbox) return;
    const image = lightbox.querySelector('img');
    const caption = lightbox.querySelector('figcaption');
    const close = lightbox.querySelector('.lightbox-close');

    document.querySelectorAll('.photo-frame').forEach(frame => {
      frame.addEventListener('click', () => {
        image.src = frame.dataset.full;
        image.onerror = () => {
          image.style.display = 'none';
          caption.textContent = frame.dataset.caption + ' — Photograph placeholder';
        };
        image.onload = () => { image.style.display = 'block'; };
        caption.textContent = frame.dataset.caption;
        lightbox.hidden = false;
        close.focus();
      });
    });
    function closeLightbox() {
      lightbox.hidden = true;
      image.src = '';
    }
    close.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !lightbox.hidden) closeLightbox(); });
  }

  function initMessageCards() {
    const grid = document.querySelector('.message-grid');
    if (!grid) return;
    grid.querySelectorAll('.message-card').forEach(card => {
      const toggle = card.querySelector('.chapter-toggle');
      const reveal = card.querySelector('.card-reveal');
      const close = card.querySelector('.chapter-close');
      const label = toggle.querySelector('.chapter-action-label');
      const isPromise = card.dataset.chapter === '07';

      close.textContent = '×';
      close.setAttribute('aria-label', 'Back to chapters');
      close.title = 'Back to chapters';

      function setOpen(isOpen) {
        card.classList.toggle('open', isOpen);
        toggle.setAttribute('aria-expanded', String(isOpen));
        label.textContent = isOpen ? 'Reading this chapter' : 'Read this chapter';
        reveal.setAttribute('aria-hidden', String(!isOpen));
        reveal.inert = !isOpen;
        if (isPromise) grid.classList.toggle('promise-open', isOpen);
      }

      toggle.addEventListener('click', () => {
        setOpen(toggle.getAttribute('aria-expanded') !== 'true');
      });
      close.addEventListener('click', () => {
        setOpen(false);
        toggle.focus();
      });
      setOpen(false);
    });
  }

  function initLetter() {
    const button = document.querySelector('#openLetter');
    const wrap = document.querySelector('#envelopeWrap');
    const letter = document.querySelector('#handwrittenLetter');
    if (!button || !wrap || !letter) return;
    button.addEventListener('click', () => {
      button.disabled = true;
      wrap.classList.add('opening');
      setTimeout(() => {
        wrap.parentElement.hidden = true;
        letter.hidden = false;
        letter.scrollIntoView({behavior: reducedMotion ? 'auto' : 'smooth', block: 'start'});
      }, reducedMotion ? 50 : 950);
    }, {once: true});
  }

  function initFireworks() {
    const canvas = document.querySelector('#fireworks');
    const surpriseButton = document.querySelector('#lastSurprise');
    if (!canvas || !surpriseButton) return;
    const ctx = canvas.getContext('2d');
    let particles = [];
    let active = false;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      canvas.style.width = innerWidth + 'px';
      canvas.style.height = innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function burst() {
      const x = Math.random() * innerWidth * .8 + innerWidth * .1;
      const y = Math.random() * innerHeight * .45 + 80;
      const colors = ['#dfc17a', '#f6f3e8', '#aeb8df', '#f1cf8a'];
      for (let i = 0; i < 70; i++) {
        const angle = Math.PI * 2 * i / 70;
        const speed = Math.random() * 3 + 1.2;
        particles.push({x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color: colors[i % colors.length]});
      }
    }
    function animate() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += .025;
        p.vx *= .99;
        p.life -= .012;
        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      particles = particles.filter(p => p.life > 0);
      if (active && !reducedMotion && Math.random() < .035) burst();
      requestAnimationFrame(animate);
    }
    resize();
    window.addEventListener('resize', resize);
    animate();
    surpriseButton.addEventListener('click', () => {
      const message = document.querySelector('#lastSurpriseMessage');
      if (message) message.hidden = false;
      surpriseButton.hidden = true;
      active = true;
      for (let i = 0; i < 5; i++) setTimeout(burst, i * 220);
      setTimeout(() => { active = false; }, 7000);
    }, {once: true});
  }

  initStars();
  initNavigation();
  initReveal();
  initMusic();
  initPlaceholders();
  initLightbox();
  initMessageCards();
  initLetter();
  initFireworks();
})();