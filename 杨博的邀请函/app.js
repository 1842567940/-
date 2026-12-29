(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const on = (target, type, handler, options) => {
    if (target) target.addEventListener(type, handler, options);
  };
  const setHidden = (node, hide) => {
    if (!node) return;
    if (hide) node.setAttribute('hidden', '');
    else node.removeAttribute('hidden');
  };
  const setText = (node, text) => {
    if (node && typeof text === 'string') node.textContent = text;
  };
  const firstChar = (name) => {
    const chars = Array.from(String(name || '').trim());
    return chars.length ? chars[0] : '友';
  };

  const reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduceMotion = !!(reduceQuery && reduceQuery.matches);
  const reduceListeners = [];
  if (reduceQuery) {
    const onReduceChange = (ev) => {
      reduceMotion = !!ev.matches;
      reduceListeners.forEach((fn) => {
        try { fn(reduceMotion); } catch (e) {}
      });
    };
    if (typeof reduceQuery.addEventListener === 'function') reduceQuery.addEventListener('change', onReduceChange);
    else if (typeof reduceQuery.addListener === 'function') reduceQuery.addListener(onReduceChange);
  }

  const cfg = window.INVITATION_CONFIG || {};
  const filmCfg = cfg.film || {};
  const wallpaperCfg = cfg.wallpaper || {};
  const letterCfg = cfg.letter || {};
  const rsvpCfg = cfg.rsvp || {};
  const hostName = typeof cfg.host === 'string' && cfg.host.trim() ? cfg.host.trim() : '杨博';
  const brandSub = typeof cfg.brandSub === 'string' ? cfg.brandSub.trim() : '';
  const eventDate = typeof cfg.eventDate === 'string' ? cfg.eventDate.trim() : '';
  const apiUrl = typeof rsvpCfg.apiUrl === 'string' ? rsvpCfg.apiUrl.trim() : '';
  const isRemote = apiUrl !== '';
  const requestTimeoutMs = Number(rsvpCfg.requestTimeoutMs) > 0 ? Number(rsvpCfg.requestTimeoutMs) : 10000;
  const PAGE_SIZE = 5;
  const LS_OWN = 'yb2027.rsvp.own.v1';

  const filmScene = $('scene-film');
  const wallpaperScene = $('scene-wallpaper');
  const letterScene = $('scene-letter');
  const rsvpScene = $('scene-rsvp');
  const filmVideo = $('filmVideo');
  const filmGate = $('filmGate');
  const filmTitle = $('filmTitle');
  const filmStartBtn = $('filmStartBtn');
  const filmSkipBtn = $('filmSkipBtn');
  const gateSkipBtn = $('gateSkipBtn');
  const filmHud = $('filmHud');
  const filmSeek = $('filmSeek');
  const filmPlayBtn = $('filmPlayBtn');
  const filmMuteBtn = $('filmMuteBtn');
  const filmCurrent = $('filmCurrent');
  const filmDuration = $('filmDuration');
  const filmError = $('filmError');
  const filmRetryBtn = $('filmRetryBtn');
  const filmErrorSkipBtn = $('filmErrorSkipBtn');
  const filmBuffering = $('filmBuffering');
  const wallpaperStage = $('wallpaperStage');
  const wallpaperCanvas = $('wallpaperCanvas');
  const wallpaperTitle = $('wallpaperTitle');
  const wallpaperLink = $('wallpaperLink');
  const wallpaperReplayBtn = $('wallpaperReplayBtn');
  const toLetterBtn = $('toLetterBtn');
  const toRsvpBtn = $('toRsvpBtn');
  const letterBackBtn = $('letterBackBtn');
  const letterTitle = $('letterTitle');
  const letterBody = $('letterBody');
  const letterSignName = $('letterSignName');
  const letterSignDate = $('letterSignDate');
  const rsvpTitle = $('rsvpTitle');
  const rsvpForm = $('rsvpForm');
  const rsvpFormTitle = $('rsvpFormTitle');
  const rsvpPanelSub = $('rsvpPanelSub');
  const rsvpName = $('rsvpName');
  const rsvpPhone = $('rsvpPhone');
  const rsvpBlessing = $('rsvpBlessing');
  const rsvpWebsite = $('rsvpWebsite');
  const rsvpNameError = $('rsvpNameError');
  const rsvpPhoneError = $('rsvpPhoneError');
  const rsvpAttendError = $('rsvpAttendError');
  const rsvpBlessingError = $('rsvpBlessingError');
  const rsvpBlessingCount = $('rsvpBlessingCount');
  const rsvpSubmitBtn = $('rsvpSubmitBtn');
  const rsvpSubmitLabel = $('rsvpSubmitLabel');
  const submitSpinner = rsvpSubmitBtn ? rsvpSubmitBtn.querySelector('.btn-spinner') : null;
  const rsvpCancelEditBtn = $('rsvpCancelEditBtn');
  const rsvpReceipt = $('rsvpReceipt');
  const receiptKicker = $('receiptKicker');
  const receiptTitle = $('receiptTitle');
  const receiptName = $('receiptName');
  const receiptLead = $('receiptLead');
  const receiptAttend = $('receiptAttend');
  const receiptPhone = $('receiptPhone');
  const receiptBlessing = $('receiptBlessing');
  const receiptNote = $('receiptNote');
  const editRsvpBtn = $('editRsvpBtn');
  const deleteRsvpBtn = $('deleteRsvpBtn');
  const deleteDialog = $('deleteDialog');
  const deleteDialogError = $('deleteDialogError');
  const deleteConfirmBtn = $('deleteConfirmBtn');
  const deleteCancelBtn = $('deleteCancelBtn');
  const statTotal = $('statTotal');
  const statAttending = $('statAttending');
  const statBlessings = $('statBlessings');
  const wallSub = $('wallSub');
  const wallList = $('wallList');
  const wallEmpty = $('wallEmpty');
  const wallLoading = $('wallLoading');
  const wallError = $('wallError');
  const wallErrorText = $('wallErrorText');
  const wallMoreBtn = $('wallMoreBtn');
  const retryWallBtn = $('retryWallBtn');
  const loadDemoBtn = $('loadDemoBtn');
  const clearDemoBtn = $('clearDemoBtn');
  const emptyWriteBtn = $('emptyWriteBtn');
  const emptyDemoBtn = $('emptyDemoBtn');
  const demoBanner = $('demoBanner');
  const formAlert = $('formAlert');
  const formAlertList = $('formAlertList');
  const rsvpNetworkError = $('rsvpNetworkError');
  const rsvpModeNote = $('rsvpModeNote');
  const rsvpBackBtn = $('rsvpBackBtn');
  const toast = $('toast');
  const sceneVeil = $('sceneVeil');
  const liveRegion = $('liveRegion');

  const attendFieldset = rsvpForm ? rsvpForm.querySelector('.form-fieldset') : null;
  const fieldMap = {
    rsvpName: { input: rsvpName, error: rsvpNameError },
    rsvpPhone: { input: rsvpPhone, error: rsvpPhoneError },
    rsvpBlessing: { input: rsvpBlessing, error: rsvpBlessingError }
  };

  class AppError extends Error {
    constructor(message, code, status) {
      super(message);
      this.name = 'AppError';
      this.code = code || 'error';
      this.status = status || 0;
    }
  }

  function errorMessage(err) {
    if (err && typeof err.message === 'string' && err.message) return err.message;
    return '网络似乎不太稳定，请稍后再试。';
  }

  let toastTimer = 0;
  function showToast(message, duration) {
    if (!toast) return;
    toast.textContent = message;
    setHidden(toast, false);
    toast.style.animation = 'none';
    void toast.offsetWidth;
    toast.style.animation = '';
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      setHidden(toast, true);
    }, duration || 2600);
  }

  let announceTimer = 0;
  function announce(text) {
    if (!liveRegion) return;
    window.clearTimeout(announceTimer);
    liveRegion.textContent = '';
    announceTimer = window.setTimeout(() => {
      liveRegion.textContent = text;
    }, 60);
  }

  function focusQuietly(node) {
    if (!node || typeof node.focus !== 'function') return;
    try {
      node.focus({ preventScroll: true });
    } catch (e) {
      try { node.focus(); } catch (e2) {}
    }
  }

  function revealNode(node, block) {
    if (!node || typeof node.scrollIntoView !== 'function') return;
    try {
      node.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: block || 'start' });
    } catch (e) {
      try { node.scrollIntoView(); } catch (e2) {}
    }
  }

  function applyConfig() {
    document.querySelectorAll('.js-brand-name').forEach((node) => {
      node.textContent = hostName;
    });
    setText($('brandName'), hostName);
    if (brandSub) {
      document.querySelectorAll('.js-brand-sub').forEach((node) => {
        node.textContent = brandSub;
      });
    }
    const titleBits = [];
    if (letterCfg.heading) titleBits.push(letterCfg.heading);
    if (brandSub) titleBits.push(brandSub);
    if (titleBits.length) document.title = titleBits.join(' · ');

    if (filmCfg.src) {
      const source = filmVideo ? filmVideo.querySelector('source') : null;
      if (source && source.getAttribute('src') !== filmCfg.src) {
        source.setAttribute('src', filmCfg.src);
        try { filmVideo.load(); } catch (e) {}
      }
    }
    if (filmCfg.poster && filmVideo) filmVideo.setAttribute('poster', filmCfg.poster);

    const zero = document.querySelector('.wp-title-zero');
    if (zero && wallpaperCfg.title !== undefined) zero.textContent = String(wallpaperCfg.title);
    const shareSpan = wallpaperLink ? wallpaperLink.querySelector('span') : null;
    if (shareSpan && typeof wallpaperCfg.shareText === 'string' && wallpaperCfg.shareText) {
      shareSpan.textContent = wallpaperCfg.shareText;
    }
    if (typeof wallpaperCfg.url === 'string' && wallpaperCfg.url) {
      if (wallpaperLink) wallpaperLink.setAttribute('href', wallpaperCfg.url);
      document.querySelectorAll('#scene-wallpaper .wp-actions a.btn--ghost').forEach((a) => {
        a.setAttribute('href', wallpaperCfg.url);
      });
    }
    const coverImg = document.querySelector('#scene-wallpaper .wp-cover img');
    if (coverImg && wallpaperCfg.image) coverImg.setAttribute('src', wallpaperCfg.image);

    if (letterCfg.heading && letterTitle) letterTitle.textContent = letterCfg.heading;
    renderLetter();

    if (eventDate) {
      document.querySelectorAll('.scene-foot').forEach((foot) => {
        const last = foot.lastElementChild;
        if (last && last.tagName === 'SPAN') last.textContent = eventDate + ' · 元旦';
      });
    }
  }

  function renderLetter() {
    if (!letterBody) return;
    letterBody.textContent = '';
    const lines = [];
    if (typeof letterCfg.salutation === 'string' && letterCfg.salutation.trim()) lines.push(letterCfg.salutation.trim());
    const paragraphs = Array.isArray(letterCfg.paragraphs) ? letterCfg.paragraphs : [];
    paragraphs.forEach((text) => {
      if (typeof text === 'string' && text.trim()) lines.push(text.trim());
    });
    const frag = document.createDocumentFragment();
    lines.forEach((line, index) => {
      const p = document.createElement('p');
      p.textContent = line;
      p.style.setProperty('--i', String(index));
      frag.appendChild(p);
    });
    letterBody.appendChild(frag);
    setText(letterSignName, typeof letterCfg.signName === 'string' ? letterCfg.signName : '');
    setText(letterSignDate, typeof letterCfg.signDate === 'string' ? letterCfg.signDate : '');
  }

  const iconPause = filmPlayBtn ? filmPlayBtn.querySelector('.js-icon-pause') : null;
  const iconPlay = filmPlayBtn ? filmPlayBtn.querySelector('.js-icon-play') : null;
  const iconVolume = filmMuteBtn ? filmMuteBtn.querySelector('.js-icon-volume') : null;
  const iconMuted = filmMuteBtn ? filmMuteBtn.querySelector('.js-icon-muted') : null;
  let filmStarted = false;
  let filmHintShown = false;

  function formatClock(seconds, round) {
    const total = Math.max(0, round ? Math.round(Number(seconds) || 0) : Math.floor(Number(seconds) || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function syncPlayUi() {
    if (!filmVideo) return;
    const playing = !filmVideo.paused && !filmVideo.ended;
    setHidden(iconPause, !playing);
    setHidden(iconPlay, playing);
    if (filmPlayBtn) filmPlayBtn.setAttribute('aria-label', playing ? '暂停影片' : '继续播放');
  }

  function syncMuteUi() {
    if (!filmVideo) return;
    const muted = !!filmVideo.muted || filmVideo.volume === 0;
    setHidden(iconVolume, muted);
    setHidden(iconMuted, !muted);
    if (filmMuteBtn) filmMuteBtn.setAttribute('aria-label', muted ? '开启声音' : '静音');
  }

  function updateTimeUi() {
    if (!filmVideo) return;
    const dur = Number.isFinite(filmVideo.duration) && filmVideo.duration > 0 ? filmVideo.duration : 0;
    setText(filmCurrent, formatClock(filmVideo.currentTime || 0, false));
    if (dur > 0) setText(filmDuration, formatClock(dur, true));
    const pct = dur > 0 ? Math.min(100, Math.max(0, ((filmVideo.currentTime || 0) / dur) * 100)) : 0;
    if (filmSeek) {
      filmSeek.value = pct.toFixed(1);
      filmSeek.style.setProperty('--seek', pct.toFixed(1) + '%');
      filmSeek.setAttribute('aria-valuetext', formatClock(filmVideo.currentTime || 0, false) + ' / ' + formatClock(dur, true));
    }
  }

  function showFilmGate() {
    filmStarted = false;
    setHidden(filmGate, false);
    setHidden(filmHud, true);
    setHidden(filmError, true);
    setHidden(filmBuffering, true);
    if (filmScene) filmScene.classList.remove('has-hud');
    try { filmVideo.pause(); } catch (e) {}
    focusQuietly(filmTitle);
  }

  function showFilmError() {
    filmStarted = false;
    setHidden(filmGate, true);
    setHidden(filmHud, true);
    setHidden(filmBuffering, true);
    if (filmScene) filmScene.classList.remove('has-hud');
    setHidden(filmError, false);
    focusQuietly(filmRetryBtn);
  }

  function onFilmStarted() {
    filmStarted = true;
    setHidden(filmGate, true);
    setHidden(filmError, true);
    setHidden(filmBuffering, true);
    setHidden(filmHud, false);
    if (filmScene) filmScene.classList.add('has-hud');
    syncPlayUi();
    syncMuteUi();
    updateTimeUi();
  }

  async function startFilm(fromGesture) {
    if (!filmVideo) return;
    setHidden(filmError, true);
    if (!fromGesture) {
      filmVideo.muted = false;
      syncMuteUi();
    }
    let firstError = null;
    try {
      await filmVideo.play();
      onFilmStarted();
      return;
    } catch (err) {
      firstError = err;
    }
    if (firstError && firstError.name === 'AbortError') return;
    if (firstError && firstError.name === 'NotAllowedError' && !fromGesture) {
      filmVideo.muted = true;
      syncMuteUi();
      try {
        await filmVideo.play();
        onFilmStarted();
        if (!filmHintShown) {
          filmHintShown = true;
          showToast('影片已静音播放，点右下角的小喇叭开启声音。', 3800);
        }
        return;
      } catch (err2) {
        if (err2 && err2.name === 'AbortError') return;
        if (currentScene !== 'film') return;
        if (err2 && err2.name === 'NotAllowedError') showFilmGate();
        else showFilmError();
        return;
      }
    }
    if (currentScene !== 'film') return;
    if (firstError && firstError.name === 'NotAllowedError') showFilmGate();
    else showFilmError();
  }

  function retryFilm() {
    if (currentScene !== 'film' || !filmVideo) return;
    setHidden(filmError, true);
    filmStarted = false;
    try { filmVideo.pause(); } catch (e) {}
    try { filmVideo.load(); } catch (e) {}
    filmVideo.muted = false;
    syncMuteUi();
    updateTimeUi();
    startFilm(true);
  }

  function resetFilmForLeave() {
    filmStarted = false;
    setHidden(filmGate, true);
    setHidden(filmHud, true);
    setHidden(filmError, true);
    setHidden(filmBuffering, true);
    if (filmScene) filmScene.classList.remove('has-hud');
    if (filmVideo) {
      filmVideo.muted = false;
      try { filmVideo.pause(); } catch (e) {}
      try {
        if (filmVideo.readyState > 0) filmVideo.currentTime = 0;
      } catch (e) {}
    }
    syncPlayUi();
    syncMuteUi();
    updateTimeUi();
  }

  function restartFilm() {
    if (!filmVideo) return;
    setHidden(filmGate, true);
    setHidden(filmError, true);
    setHidden(filmHud, true);
    setHidden(filmBuffering, true);
    if (filmScene) filmScene.classList.remove('has-hud');
    filmStarted = false;
    try {
      if (filmVideo.readyState > 0) filmVideo.currentTime = 0;
    } catch (e) {}
    filmVideo.muted = false;
    syncMuteUi();
    updateTimeUi();
    startFilm(true);
  }

  function replayFilm() {
    if (transitioning) return;
    if (currentScene === 'film') {
      restartFilm();
      return;
    }
    goToScene('film', { after: restartFilm });
  }

  function initFilm() {
    if (!filmVideo) return;
    filmVideo.setAttribute('tabindex', '-1');
    on(filmVideo, 'loadedmetadata', updateTimeUi);
    on(filmVideo, 'durationchange', updateTimeUi);
    on(filmVideo, 'timeupdate', updateTimeUi);
    on(filmVideo, 'play', syncPlayUi);
    on(filmVideo, 'pause', () => {
      syncPlayUi();
      setHidden(filmBuffering, true);
    });
    on(filmVideo, 'playing', () => {
      setHidden(filmBuffering, true);
      if (currentScene === 'film') onFilmStarted();
    });
    on(filmVideo, 'waiting', () => {
      if (currentScene === 'film' && filmStarted && !filmVideo.paused && !filmVideo.ended) {
        setHidden(filmBuffering, false);
      }
    });
    ['canplay', 'seeked'].forEach((type) => {
      on(filmVideo, type, () => setHidden(filmBuffering, true));
    });
    on(filmVideo, 'volumechange', syncMuteUi);
    on(filmVideo, 'ended', () => {
      if (currentScene === 'film') goToScene('wallpaper');
      else updateTimeUi();
    });
    on(filmVideo, 'error', () => {
      if (currentScene === 'film') showFilmError();
    });
    const source = filmVideo.querySelector('source');
    on(source, 'error', () => {
      if (currentScene === 'film') showFilmError();
    });
    on(filmVideo, 'click', () => {
      if (currentScene !== 'film' || !filmStarted) return;
      if (filmVideo.paused) {
        filmVideo.play().catch(() => {
          if (currentScene === 'film') showFilmError();
        });
      } else {
        filmVideo.pause();
      }
    });
    on(filmSeek, 'input', () => {
      const dur = filmVideo.duration;
      if (Number.isFinite(dur) && dur > 0) {
        const next = (parseFloat(filmSeek.value) / 100) * dur;
        if (Number.isFinite(next)) {
          try {
            filmVideo.currentTime = Math.min(Math.max(0, dur - 0.05), Math.max(0, next));
          } catch (e) {}
        }
      }
      updateTimeUi();
    });
    on(filmPlayBtn, 'click', () => {
      if (!filmStarted) return;
      if (filmVideo.paused) {
        filmVideo.play().catch(() => {
          if (currentScene === 'film') showFilmError();
        });
      } else {
        filmVideo.pause();
      }
    });
    on(filmMuteBtn, 'click', () => {
      filmVideo.muted = !filmVideo.muted;
      syncMuteUi();
    });
    on(filmStartBtn, 'click', () => {
      startFilm(true);
    });
    on(filmSkipBtn, 'click', () => goToScene('wallpaper'));
    on(gateSkipBtn, 'click', () => goToScene('wallpaper'));
    on(filmErrorSkipBtn, 'click', () => goToScene('wallpaper'));
    on(filmRetryBtn, 'click', retryFilm);
    syncPlayUi();
    syncMuteUi();
  }

  const wpState = {
    ctx: null,
    running: false,
    raf: 0,
    last: 0,
    w: 0,
    h: 0,
    petals: [],
    dust: []
  };
  const wpPointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  const wpPalette = {
    petals: [[240, 188, 201], [215, 154, 170], [141, 68, 92], [245, 220, 162], [204, 136, 156]],
    gold: [245, 220, 162],
    rose: [240, 188, 201]
  };
  if (wallpaperCanvas) {
    try { wpState.ctx = wallpaperCanvas.getContext('2d'); } catch (e) { wpState.ctx = null; }
  }

  function wpRand(a, b) {
    return a + Math.random() * (b - a);
  }

  function wpSeed() {
    const w = wpState.w;
    const h = wpState.h;
    const petalCount = Math.max(10, Math.min(20, Math.round((w * h) / 70000)));
    const dustCount = Math.max(24, Math.min(64, Math.round((w * h) / 20000)));
    const petals = [];
    for (let i = 0; i < petalCount; i += 1) {
      petals.push({
        x: wpRand(-30, w + 30),
        y: wpRand(-30, h),
        s: wpRand(5, 13) * (w < 560 ? 0.82 : 1),
        vy: wpRand(13, 34),
        vx: wpRand(-11, 11),
        rot: wpRand(0, Math.PI * 2),
        vr: wpRand(-0.55, 0.55),
        sway: wpRand(14, 36),
        phase: wpRand(0, Math.PI * 2),
        swaySpeed: wpRand(0.45, 1.05),
        alpha: wpRand(0.3, 0.74),
        flare: wpRand(0.62, 1),
        color: wpPalette.petals[Math.floor(Math.random() * wpPalette.petals.length)]
      });
    }
    const dust = [];
    for (let i = 0; i < dustCount; i += 1) {
      dust.push({
        x: wpRand(0, w),
        y: wpRand(0, h),
        r: wpRand(0.6, 2.1),
        vy: wpRand(-21, -6),
        vx: wpRand(-7, 7),
        phase: wpRand(0, Math.PI * 2),
        tw: wpRand(0.6, 1.8),
        alpha: wpRand(0.24, 0.66),
        color: Math.random() < 0.72 ? wpPalette.gold : wpPalette.rose
      });
    }
    wpState.petals = petals;
    wpState.dust = dust;
  }

  function wpResize() {
    if (!wpState.ctx || !wallpaperScene || !wallpaperCanvas) return;
    const rect = wallpaperScene.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    wpState.w = w;
    wpState.h = h;
    wallpaperCanvas.width = Math.round(w * dpr);
    wallpaperCanvas.height = Math.round(h * dpr);
    wpState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wpSeed();
  }

  function wpDrawPetal(ctx, p) {
    const s = p.s;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(p.flare, 1);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = 'rgb(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ')';
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.96, -s * 0.6, s * 0.84, s * 0.64, 0, s);
    ctx.bezierCurveTo(-s * 0.84, s * 0.64, -s * 0.96, -s * 0.6, 0, -s);
    ctx.fill();
    ctx.globalAlpha = p.alpha * 0.5;
    ctx.strokeStyle = 'rgba(255, 243, 228, 0.85)';
    ctx.lineWidth = Math.max(0.5, s * 0.07);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.72);
    ctx.quadraticCurveTo(s * 0.14, 0, 0, s * 0.8);
    ctx.stroke();
    ctx.restore();
  }

  function wpDrawDust(ctx, d) {
    ctx.globalAlpha = Math.max(0, d.alpha * (0.55 + 0.45 * Math.sin(d.phase)));
    ctx.fillStyle = 'rgb(' + d.color[0] + ',' + d.color[1] + ',' + d.color[2] + ')';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function wpDraw() {
    const ctx = wpState.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, wpState.w, wpState.h);
    for (let i = 0; i < wpState.dust.length; i += 1) wpDrawDust(ctx, wpState.dust[i]);
    for (let i = 0; i < wpState.petals.length; i += 1) wpDrawPetal(ctx, wpState.petals[i]);
    ctx.globalAlpha = 1;
  }

  function wpStep(dt) {
    const w = wpState.w;
    const h = wpState.h;
    wpPointer.x += (wpPointer.tx - wpPointer.x) * Math.min(1, dt * 4);
    wpPointer.y += (wpPointer.ty - wpPointer.y) * Math.min(1, dt * 4);
    const px = wpPointer.x - 0.5;
    const py = wpPointer.y - 0.5;
    if (wallpaperStage) {
      wallpaperStage.style.setProperty('--mx', px.toFixed(3));
      wallpaperStage.style.setProperty('--my', py.toFixed(3));
    }
    for (let i = 0; i < wpState.petals.length; i += 1) {
      const p = wpState.petals[i];
      p.phase += p.swaySpeed * dt;
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(p.phase) * p.sway + px * 34) * dt;
      p.rot += p.vr * dt;
      if (p.y - p.s > h + 20) {
        p.y = -p.s - 20;
        p.x = wpRand(-20, w + 20);
      }
      if (p.x < -60) p.x = w + 50;
      else if (p.x > w + 60) p.x = -50;
    }
    for (let i = 0; i < wpState.dust.length; i += 1) {
      const d = wpState.dust[i];
      d.phase += d.tw * dt;
      d.y += d.vy * dt;
      d.x += (d.vx + px * 20) * dt;
      if (d.y < -12) {
        d.y = h + 10;
        d.x = wpRand(0, w);
      }
      if (d.x < -14) d.x = w + 12;
      else if (d.x > w + 14) d.x = -12;
    }
    void py;
  }

  function wpFrame(now) {
    wpState.raf = 0;
    if (!wpState.running || reduceMotion || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - wpState.last) / 1000 || 0.016));
    wpState.last = now;
    wpStep(dt);
    wpDraw();
    if (!document.hidden) wpState.raf = window.requestAnimationFrame(wpFrame);
  }

  function wpCenterPointer() {
    wpPointer.x = 0.5;
    wpPointer.y = 0.5;
    wpPointer.tx = 0.5;
    wpPointer.ty = 0.5;
    if (wallpaperStage) {
      wallpaperStage.style.setProperty('--mx', '0');
      wallpaperStage.style.setProperty('--my', '0');
    }
  }

  function wpStart() {
    if (!wpState.ctx) return;
    wpState.running = true;
    wpCenterPointer();
    wpResize();
    if (reduceMotion) {
      wpDraw();
      return;
    }
    if (!wpState.raf && !document.hidden) {
      wpState.last = performance.now();
      wpState.raf = window.requestAnimationFrame(wpFrame);
    }
  }

  function wpStop() {
    wpState.running = false;
    if (wpState.raf) {
      window.cancelAnimationFrame(wpState.raf);
      wpState.raf = 0;
    }
    if (wpState.ctx) wpState.ctx.clearRect(0, 0, wpState.w, wpState.h);
    wpCenterPointer();
  }

  function initWallpaper() {
    on(window, 'resize', () => {
      if (currentScene !== 'wallpaper' || !wpState.ctx) return;
      wpResize();
      if (reduceMotion) wpDraw();
    });
    on(wallpaperScene, 'pointermove', (ev) => {
      if (reduceMotion || ev.pointerType === 'touch') return;
      wpPointer.tx = Math.min(1, Math.max(0, ev.clientX / Math.max(1, window.innerWidth)));
      wpPointer.ty = Math.min(1, Math.max(0, ev.clientY / Math.max(1, window.innerHeight)));
    });
    on(wallpaperScene, 'pointerleave', wpCenterPointer);
    on(wallpaperScene, 'pointercancel', wpCenterPointer);
    on(document, 'visibilitychange', () => {
      if (document.hidden) {
        if (wpState.raf) {
          window.cancelAnimationFrame(wpState.raf);
          wpState.raf = 0;
        }
      } else if (currentScene === 'wallpaper' && wpState.running && !reduceMotion && !wpState.raf) {
        wpState.last = performance.now();
        wpState.raf = window.requestAnimationFrame(wpFrame);
      }
    });
    reduceListeners.push(() => {
      if (currentScene !== 'wallpaper') return;
      if (wpState.raf) {
        window.cancelAnimationFrame(wpState.raf);
        wpState.raf = 0;
      }
      if (reduceMotion) {
        wpCenterPointer();
        wpDraw();
      } else if (wpState.running && !document.hidden) {
        wpState.last = performance.now();
        wpState.raf = window.requestAnimationFrame(wpFrame);
      }
    });
  }

  const scenes = {
    film: { el: filmScene, label: '第一幕：开场影片' },
    wallpaper: { el: wallpaperScene, label: '第二幕：动态壁纸《' + (wallpaperCfg.title !== undefined ? wallpaperCfg.title : '0') + '》' },
    letter: { el: letterScene, label: '第三幕：' + (letterCfg.heading || '杨博给你的一封信') },
    rsvp: { el: rsvpScene, label: '第四幕：赴约回执' }
  };
  let currentScene = 'film';
  let transitioning = false;

  function focusTargetFor(name) {
    if (name === 'film') return filmGate && filmGate.hidden === false ? filmTitle : filmVideo;
    if (name === 'wallpaper') return wallpaperTitle;
    if (name === 'letter') return letterTitle;
    if (name === 'rsvp') return rsvpTitle;
    return null;
  }

  function showSceneNow(name) {
    Object.keys(scenes).forEach((key) => {
      setHidden(scenes[key].el, key !== name);
    });
    currentScene = name;
    document.body.dataset.scene = name;
    document.body.style.overflow = (name === 'film' || name === 'wallpaper') ? 'hidden' : '';
    window.scrollTo(0, 0);
    if (name === 'wallpaper') wpStart();
    else wpStop();
    announce(scenes[name].label);
  }

  function goToScene(name, opts) {
    const options = opts || {};
    if (!scenes[name] || transitioning) return;
    if (name === currentScene) {
      if (typeof options.after === 'function') options.after();
      return;
    }
    const finish = () => {
      if (currentScene === 'film') resetFilmForLeave();
      showSceneNow(name);
      if (typeof options.after === 'function') options.after();
      if (options.focus !== false) focusQuietly(focusTargetFor(name));
    };
    if (reduceMotion || !sceneVeil) {
      transitioning = false;
      finish();
      return;
    }
    transitioning = true;
    sceneVeil.classList.add('is-active');
    window.setTimeout(() => {
      finish();
      window.setTimeout(() => {
        sceneVeil.classList.remove('is-active');
        transitioning = false;
      }, 200);
    }, 250);
  }

  function safeParse(raw) {
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  function isValidDate(value) {
    return typeof value === 'string' && value !== '' && !Number.isNaN(Date.parse(value));
  }

  function newLocalId() {
    return 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function readOwn() {
    let raw = null;
    try { raw = window.localStorage.getItem(LS_OWN); } catch (e) { return null; }
    if (!raw) return null;
    const data = safeParse(raw);
    if (!data || typeof data !== 'object' || !data.entry) return null;
    const entry = normalizeLocalEntry(data.entry);
    if (!entry) return null;
    return {
      id: entry.id,
      token: typeof data.token === 'string' ? data.token : '',
      entry: entry
    };
  }

  function writeOwn(own) {
    try {
      window.localStorage.setItem(LS_OWN, JSON.stringify(own));
      return true;
    } catch (e) {
      return false;
    }
  }

  function clearOwnStorage() {
    try { window.localStorage.removeItem(LS_OWN); } catch (e) {}
  }

  function normalizeLocalEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = typeof raw.id === 'string' ? raw.id : '';
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    const attending = raw.attending === 'yes' || raw.attending === 'no' ? raw.attending : '';
    if (!id || !name || !attending) return null;
    const now = new Date().toISOString();
    const createdAt = isValidDate(raw.createdAt) ? raw.createdAt : now;
    return {
      id: id,
      name: name,
      attending: attending,
      blessing: typeof raw.blessing === 'string' ? raw.blessing.trim() : '',
      phone: typeof raw.phone === 'string' ? raw.phone : '',
      createdAt: createdAt,
      updatedAt: isValidDate(raw.updatedAt) ? raw.updatedAt : createdAt
    };
  }

  function normalizeRemoteEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = typeof raw.id === 'string' ? raw.id : '';
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    const attending = raw.attending === 'yes' || raw.attending === 'no' ? raw.attending : '';
    if (!id || !name || !attending) return null;
    const now = new Date().toISOString();
    const createdAt = isValidDate(raw.createdAt) ? raw.createdAt : now;
    return {
      id: id,
      name: name,
      attending: attending,
      blessing: typeof raw.blessing === 'string' ? raw.blessing.trim() : '',
      createdAt: createdAt,
      updatedAt: isValidDate(raw.updatedAt) ? raw.updatedAt : createdAt
    };
  }

  function toPublicEntry(entry) {
    const out = {
      id: entry.id,
      name: entry.name,
      attending: entry.attending,
      blessing: entry.blessing,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt
    };
    if (entry.sample) out.sample = true;
    return out;
  }

  function sampleEntries() {
    const list = Array.isArray(rsvpCfg.sampleEntries) ? rsvpCfg.sampleEntries : [];
    const out = [];
    list.forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const name = typeof raw.name === 'string' ? raw.name.trim() : '';
      const attending = raw.attending === 'yes' || raw.attending === 'no' ? raw.attending : '';
      const blessing = typeof raw.blessing === 'string' ? raw.blessing.trim() : '';
      if (!name || !attending || !blessing) return;
      const now = new Date().toISOString();
      const createdAt = isValidDate(raw.createdAt) ? raw.createdAt : now;
      out.push({
        id: typeof raw.id === 'string' && raw.id ? raw.id : 'sample-' + Math.random().toString(36).slice(2, 8),
        name: name,
        attending: attending,
        blessing: blessing,
        createdAt: createdAt,
        updatedAt: isValidDate(raw.updatedAt) ? raw.updatedAt : createdAt,
        sample: true
      });
    });
    return out;
  }

  const hasSamples = sampleEntries().length > 0;

  const rsvpState = {
    loading: false,
    loaded: false,
    error: '',
    entries: [],
    own: null,
    editing: false,
    submitting: false,
    demo: false,
    visible: PAGE_SIZE,
    justUpdated: false
  };
  let deleting = false;

  function upsertEntry(list, entry) {
    const index = list.findIndex((item) => item.id === entry.id);
    if (index >= 0) list[index] = Object.assign({}, list[index], entry);
    else list.unshift(entry);
  }

  function timeOf(entry) {
    const stamp = Date.parse(entry.updatedAt || entry.createdAt || '');
    return Number.isNaN(stamp) ? 0 : stamp;
  }

  function realEntries() {
    const base = rsvpState.entries.slice();
    if ((rsvpState.loaded || !isRemote) && rsvpState.own && rsvpState.own.entry) {
      if (!base.some((entry) => entry.id === rsvpState.own.entry.id)) {
        base.push(toPublicEntry(rsvpState.own.entry));
      }
    }
    return base;
  }

  function formatStamp(iso) {
    const stamp = Date.parse(iso || '');
    if (Number.isNaN(stamp)) return '';
    const date = new Date(stamp);
    const now = new Date();
    const prefix = date.getFullYear() === now.getFullYear() ? '' : date.getFullYear() + ' 年 ';
    return prefix + (date.getMonth() + 1) + ' 月 ' + date.getDate() + ' 日';
  }

  function buildBlessing(entry) {
    const li = document.createElement('li');
    const isOwn = !!(rsvpState.own && rsvpState.own.entry && rsvpState.own.entry.id === entry.id);
    li.className = 'blessing' + (isOwn ? ' is-own' : '');

    const head = document.createElement('div');
    head.className = 'blessing-head';

    const avatar = document.createElement('span');
    avatar.className = 'blessing-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = firstChar(entry.name);

    const name = document.createElement('span');
    name.className = 'blessing-name';
    name.textContent = entry.name;

    const badge = document.createElement('span');
    badge.className = 'badge ' + (entry.attending === 'yes' ? 'badge--yes' : 'badge--no');
    badge.textContent = entry.attending === 'yes' ? '欣然赴约' : '遗憾缺席';

    head.appendChild(avatar);
    head.appendChild(name);
    head.appendChild(badge);

    if (entry.sample) {
      const sampleBadge = document.createElement('span');
      sampleBadge.className = 'badge badge--sample';
      sampleBadge.textContent = '示例';
      head.appendChild(sampleBadge);
    }

    const iso = entry.updatedAt || entry.createdAt || '';
    const stamp = formatStamp(iso);
    if (stamp) {
      const time = document.createElement('time');
      time.className = 'blessing-time';
      time.dateTime = iso;
      time.textContent = stamp;
      head.appendChild(time);
    }

    const text = document.createElement('p');
    text.className = 'blessing-text';
    text.textContent = entry.blessing;

    li.appendChild(head);
    li.appendChild(text);
    return li;
  }

  function renderWall() {
    const real = realEntries();
    const demos = rsvpState.demo ? sampleEntries() : [];
    const all = real.concat(demos).sort((a, b) => timeOf(b) - timeOf(a));
    const total = real.length;
    const attending = real.filter((entry) => entry.attending === 'yes').length;
    const blessings = real.filter((entry) => entry.blessing && entry.blessing.trim()).length;

    setText(statTotal, String(total));
    setText(statAttending, String(attending));
    setText(statBlessings, String(blessings));

    const loading = rsvpState.loading;
    const hasError = !!rsvpState.error && !loading;
    setHidden(wallLoading, !loading);
    setHidden(wallError, !hasError);
    if (hasError) setText(wallErrorText, rsvpState.error);
    setHidden(demoBanner, !rsvpState.demo);
    setHidden(loadDemoBtn, rsvpState.demo || !hasSamples);
    setHidden(emptyDemoBtn, !hasSamples);

    const limit = Math.max(PAGE_SIZE, rsvpState.visible);
    const slice = all.slice(0, limit);
    if (wallList) {
      wallList.textContent = '';
      const frag = document.createDocumentFragment();
      slice.forEach((entry) => frag.appendChild(buildBlessing(entry)));
      wallList.appendChild(frag);
    }
    setHidden(wallList, slice.length === 0);
    setHidden(wallMoreBtn, all.length <= slice.length);
    setHidden(wallEmpty, !(all.length === 0 && !loading && !hasError));

    if (rsvpState.demo) setText(wallSub, '示例回执仅用于预览，不会计入统计，也不会提交给主办方。');
    else if (total > 0) setText(wallSub, '已有 ' + total + ' 份回执，' + attending + ' 位朋友欣然赴约。');
    else setText(wallSub, '每一句，都会被带到新年的现场。');
  }

  function setPanelSub(suffix) {
    if (!rsvpPanelSub) return;
    rsvpPanelSub.textContent = '';
    rsvpPanelSub.appendChild(document.createTextNode('带 '));
    const star = document.createElement('span');
    star.className = 'req';
    star.setAttribute('aria-hidden', 'true');
    star.textContent = '*';
    rsvpPanelSub.appendChild(star);
    rsvpPanelSub.appendChild(document.createTextNode(suffix ? ' 的项目为必填，' + suffix : ' 的项目为必填'));
  }

  function setFormBusy(busy) {
    rsvpState.submitting = !!busy;
    if (rsvpSubmitBtn) rsvpSubmitBtn.disabled = !!busy;
    setHidden(submitSpinner, !busy);
    if (busy) setText(rsvpSubmitLabel, rsvpState.editing ? '正在保存…' : '正在递交…');
    else setText(rsvpSubmitLabel, rsvpState.editing ? '保存修改' : '递交回执');
  }

  function renderReceipt() {
    const entry = rsvpState.own && rsvpState.own.entry;
    if (!entry) return;
    setText(receiptName, entry.name);
    setText(receiptKicker, rsvpState.justUpdated ? '回执已更新' : '回执已收到');
    setText(receiptAttend, entry.attending === 'yes' ? '欣然赴约' : '遗憾缺席');
    setText(receiptPhone, entry.phone || '—');
    setText(receiptBlessing, entry.blessing || '—');
    setText(receiptLead, entry.attending === 'yes'
      ? '你的赴约已经记下，' + hostName + '会尽快与你确认。'
      : '谢谢你的祝福，我们会把它带到新年的现场。');
    setText(receiptNote, isRemote
      ? '修改与删除凭证保存在这台浏览器中，请勿清除浏览器数据。'
      : '仅在这台设备上保留修改与删除凭证。');
  }

  function syncRsvpView() {
    const hasOwn = !!(rsvpState.own && rsvpState.own.entry);
    if (hasOwn && !rsvpState.editing) {
      setHidden(rsvpForm, true);
      setHidden(rsvpReceipt, false);
      renderReceipt();
      setText(rsvpFormTitle, '我的回执');
      if (rsvpPanelSub) rsvpPanelSub.textContent = '回执已保存，可随时修改或删除';
    } else {
      setHidden(rsvpReceipt, true);
      setHidden(rsvpForm, false);
      setText(rsvpFormTitle, rsvpState.editing ? '修改回执' : '填写回执');
      setPanelSub(rsvpState.editing ? '改好后请保存' : '');
      setHidden(rsvpCancelEditBtn, !rsvpState.editing);
    }
    setFormBusy(rsvpState.submitting);
  }

  function setAttending(value) {
    if (!rsvpForm) return;
    rsvpForm.querySelectorAll('input[name="attending"]').forEach((radio) => {
      radio.checked = radio.value === value;
    });
  }

  function setCharCount() {
    const length = rsvpBlessing ? rsvpBlessing.value.length : 0;
    setText(rsvpBlessingCount, length + ' / 80');
  }

  function fillForm(entry) {
    if (rsvpName) rsvpName.value = entry.name || '';
    if (rsvpPhone) rsvpPhone.value = entry.phone || '';
    setAttending(entry.attending || '');
    if (rsvpBlessing) rsvpBlessing.value = entry.blessing || '';
    setCharCount();
  }

  function resetForm() {
    if (rsvpForm) rsvpForm.reset();
    setAttending('');
    if (rsvpWebsite) rsvpWebsite.value = '';
    setCharCount();
    clearAllErrors();
    hideNetworkError();
  }

  function clearFieldError(field) {
    if (field === 'attending') {
      if (attendFieldset) attendFieldset.removeAttribute('data-invalid');
      if (rsvpAttendError) {
        rsvpAttendError.textContent = '';
        setHidden(rsvpAttendError, true);
      }
      return;
    }
    const pair = fieldMap[field];
    if (!pair) return;
    if (pair.input) pair.input.removeAttribute('aria-invalid');
    if (pair.error) {
      pair.error.textContent = '';
      setHidden(pair.error, true);
    }
  }

  function clearAllErrors() {
    Object.keys(fieldMap).forEach(clearFieldError);
    clearFieldError('attending');
    if (formAlertList) formAlertList.textContent = '';
    setHidden(formAlert, true);
  }

  function focusField(id) {
    let node = $(id);
    if (id === 'rsvpAttending' && rsvpForm) {
      node = rsvpForm.querySelector('input[name="attending"]:checked') || rsvpForm.querySelector('input[name="attending"]');
    }
    if (!node) return;
    focusQuietly(node);
    revealNode(node, 'center');
  }

  function showErrors(errors) {
    clearAllErrors();
    const frag = document.createDocumentFragment();
    errors.forEach((err) => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#' + err.focus;
      link.textContent = err.message;
      link.addEventListener('click', (ev) => {
        ev.preventDefault();
        focusField(err.focus);
      });
      li.appendChild(link);
      frag.appendChild(li);
      if (err.field === 'attending') {
        if (attendFieldset) attendFieldset.setAttribute('data-invalid', 'true');
        if (rsvpAttendError) {
          rsvpAttendError.textContent = err.message;
          setHidden(rsvpAttendError, false);
        }
      } else {
        const pair = fieldMap[err.field];
        if (pair && pair.input && pair.error) {
          pair.input.setAttribute('aria-invalid', 'true');
          pair.error.textContent = err.message;
          setHidden(pair.error, false);
        }
      }
    });
    if (formAlertList) formAlertList.appendChild(frag);
    setHidden(formAlert, false);
    focusField(errors[0].focus);
  }

  function validateForm() {
    const errors = [];
    const name = rsvpName ? rsvpName.value.trim().replace(/\s+/g, ' ') : '';
    const phone = rsvpPhone ? rsvpPhone.value.replace(/[\s\-—–()（）]/g, '') : '';
    const checked = rsvpForm ? rsvpForm.querySelector('input[name="attending"]:checked') : null;
    const attending = checked ? checked.value : '';
    const blessing = rsvpBlessing ? rsvpBlessing.value.trim() : '';

    if (!name) errors.push({ field: 'rsvpName', focus: 'rsvpName', message: '请填写你的姓名' });
    else if (Array.from(name).length > 20) errors.push({ field: 'rsvpName', focus: 'rsvpName', message: '姓名最多 20 个字' });

    if (!phone) errors.push({ field: 'rsvpPhone', focus: 'rsvpPhone', message: '请填写联系电话' });
    else if (!/^1[3-9]\d{9}$/.test(phone)) errors.push({ field: 'rsvpPhone', focus: 'rsvpPhone', message: '请填写 11 位手机号码（例如 138 0013 8000）' });

    if (attending !== 'yes' && attending !== 'no') errors.push({ field: 'attending', focus: 'rsvpAttending', message: '请选择欣然赴约或遗憾缺席' });

    if (!blessing) errors.push({ field: 'rsvpBlessing', focus: 'rsvpBlessing', message: '写一句祝福再递交吧' });
    else if (Array.from(blessing).length > 80) errors.push({ field: 'rsvpBlessing', focus: 'rsvpBlessing', message: '祝福最多 80 个字' });

    return {
      ok: errors.length === 0,
      errors: errors,
      values: { name: name, phone: phone, attending: attending, blessing: blessing }
    };
  }

  function showNetworkError(message) {
    if (!rsvpNetworkError) return;
    rsvpNetworkError.textContent = message;
    setHidden(rsvpNetworkError, false);
  }

  function hideNetworkError() {
    if (!rsvpNetworkError) return;
    rsvpNetworkError.textContent = '';
    setHidden(rsvpNetworkError, true);
  }

  async function apiRequest(action, payload, method) {
    const verb = method || 'POST';
    const url = apiUrl + (apiUrl.indexOf('?') >= 0 ? '&' : '?') + 'action=' + encodeURIComponent(action);
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    let timer = 0;
    if (controller) {
      timer = window.setTimeout(() => {
        try { controller.abort(); } catch (e) {}
      }, requestTimeoutMs);
    }
    let res = null;
    try {
      res = await fetch(url, {
        method: verb,
        headers: verb === 'GET'
          ? { Accept: 'application/json' }
          : { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: verb === 'GET' ? undefined : JSON.stringify(payload || {}),
        signal: controller ? controller.signal : undefined,
        cache: 'no-store',
        credentials: 'same-origin'
      });
    } catch (err) {
      if (err && err.name === 'AbortError') throw new AppError('请求超时了，请检查网络后再试。', 'timeout');
      throw new AppError('暂时无法连接服务器，请检查网络后再试。', 'network');
    } finally {
      if (timer) window.clearTimeout(timer);
    }
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok || !data || data.ok !== true) {
      const fallback = '服务器开了个小差（' + res.status + '），请稍后再试。';
      const message = data && typeof data.error === 'string' && data.error ? data.error : fallback;
      throw new AppError(message, (data && data.code) || 'server', res.status);
    }
    return data;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (rsvpState.submitting) return;
    if (rsvpWebsite && rsvpWebsite.value.trim() !== '') return;
    hideNetworkError();
    const result = validateForm();
    if (!result.ok) {
      showErrors(result.errors);
      return;
    }
    clearAllErrors();
    const values = result.values;
    if (rsvpPhone) rsvpPhone.value = values.phone;
    const creating = !(rsvpState.own && rsvpState.own.entry);
    setFormBusy(true);
    try {
      if (creating) {
        let toastMessage = '回执已保存，谢谢你。';
        let toastDuration = 2600;
        if (!isRemote) {
          const now = new Date().toISOString();
          const entry = {
            id: newLocalId(),
            name: values.name,
            phone: values.phone,
            attending: values.attending,
            blessing: values.blessing,
            createdAt: now,
            updatedAt: now
          };
          const own = { id: entry.id, token: '', entry: entry };
          if (!writeOwn(own)) {
            throw new AppError('浏览器没能保存这份回执（可能是隐私模式或存储空间不足）。请检查浏览器设置，或稍后再试。', 'storage');
          }
          rsvpState.own = own;
          upsertEntry(rsvpState.entries, toPublicEntry(entry));
        } else {
          const data = await apiRequest('create', values);
          const entry = normalizeRemoteEntry(data.entry);
          if (!entry) throw new AppError('服务器返回的内容不完整，请稍后再试。', 'bad_response');
          const own = {
            id: entry.id,
            token: typeof data.token === 'string' ? data.token : '',
            entry: Object.assign({}, entry, { phone: values.phone })
          };
          const stored = writeOwn(own);
          rsvpState.own = own;
          upsertEntry(rsvpState.entries, toPublicEntry(own.entry));
          toastMessage = '回执已递交，谢谢你。';
          if (!stored) {
            toastMessage = '回执已递交，但本机未能保存修改凭证。';
            toastDuration = 4200;
          }
        }
        rsvpState.editing = false;
        rsvpState.justUpdated = false;
        rsvpState.visible = PAGE_SIZE;
        resetForm();
        setFormBusy(false);
        syncRsvpView();
        renderWall();
        showToast(toastMessage, toastDuration);
        revealNode(rsvpReceipt, 'start');
        focusQuietly(receiptTitle);
        return;
      }

      const own = rsvpState.own;
      if (!isRemote) {
        const updated = Object.assign({}, own.entry, values, { updatedAt: new Date().toISOString() });
        const nextOwn = { id: own.id, token: own.token || '', entry: updated };
        if (!writeOwn(nextOwn)) {
          throw new AppError('浏览器没能保存这次修改（可能是隐私模式或存储空间不足）。请检查浏览器设置后再试。', 'storage');
        }
        rsvpState.own = nextOwn;
        upsertEntry(rsvpState.entries, toPublicEntry(updated));
      } else {
        const data = await apiRequest('update', Object.assign({ id: own.id, token: own.token || '' }, values));
        const entry = normalizeRemoteEntry(data.entry) || Object.assign({}, toPublicEntry(own.entry), values, { updatedAt: new Date().toISOString() });
        const nextOwn = {
          id: own.id,
          token: own.token || '',
          entry: Object.assign({}, entry, {
            phone: values.phone,
            name: values.name,
            attending: values.attending,
            blessing: values.blessing
          })
        };
        writeOwn(nextOwn);
        rsvpState.own = nextOwn;
        upsertEntry(rsvpState.entries, toPublicEntry(nextOwn.entry));
      }
      rsvpState.editing = false;
      rsvpState.justUpdated = true;
      rsvpState.visible = PAGE_SIZE;
      resetForm();
      setFormBusy(false);
      syncRsvpView();
      renderWall();
      showToast('回执已更新。');
      revealNode(rsvpReceipt, 'start');
      focusQuietly(receiptTitle);
    } catch (err) {
      showNetworkError(errorMessage(err));
      if (rsvpState.editing) setFormBusy(false);
    } finally {
      if (rsvpState.submitting) setFormBusy(false);
    }
  }

  function startEdit() {
    const entry = rsvpState.own && rsvpState.own.entry;
    if (!entry || rsvpState.submitting) return;
    rsvpState.editing = true;
    clearAllErrors();
    hideNetworkError();
    fillForm(entry);
    syncRsvpView();
    focusField('rsvpName');
  }

  function cancelEdit() {
    if (!rsvpState.editing || rsvpState.submitting) return;
    rsvpState.editing = false;
    resetForm();
    syncRsvpView();
    focusQuietly(editRsvpBtn);
  }

  function setDeleteBusy(busy) {
    deleting = !!busy;
    if (deleteConfirmBtn) deleteConfirmBtn.disabled = !!busy;
    if (deleteCancelBtn) deleteCancelBtn.disabled = !!busy;
    setText(deleteConfirmBtn, busy ? '正在删除…' : '确认删除');
  }

  function closeDeleteDialog() {
    if (!deleteDialog) return;
    if (deleteDialog.open && typeof deleteDialog.close === 'function') deleteDialog.close();
  }

  function openDeleteDialog() {
    if (rsvpState.submitting || deleting) return;
    setHidden(deleteDialogError, true);
    if (deleteDialogError) deleteDialogError.textContent = '';
    if (deleteDialog && typeof deleteDialog.showModal === 'function') {
      if (!deleteDialog.open) deleteDialog.showModal();
    } else {
      confirmDelete();
    }
  }

  async function confirmDelete() {
    if (deleting) return;
    const own = rsvpState.own;
    if (!own || !own.entry) {
      closeDeleteDialog();
      return;
    }
    setDeleteBusy(true);
    setHidden(deleteDialogError, true);
    try {
      if (isRemote) {
        try {
          await apiRequest('delete', { id: own.entry.id, token: own.token || '' });
        } catch (err) {
          const alreadyGone = err instanceof AppError && err.status === 404;
          if (!alreadyGone) throw err;
        }
      }
      clearOwnStorage();
      rsvpState.own = null;
      rsvpState.editing = false;
      rsvpState.justUpdated = false;
      rsvpState.visible = PAGE_SIZE;
      rsvpState.entries = rsvpState.entries.filter((entry) => entry.id !== own.entry.id);
      closeDeleteDialog();
      resetForm();
      syncRsvpView();
      renderWall();
      showToast('回执已删除。');
      focusQuietly(rsvpName);
    } catch (err) {
      const message = errorMessage(err);
      if (deleteDialog && deleteDialog.open) {
        if (deleteDialogError) deleteDialogError.textContent = message;
        setHidden(deleteDialogError, false);
      } else {
        showToast(message, 3600);
      }
    } finally {
      setDeleteBusy(false);
    }
  }

  async function loadRsvp() {
    if (rsvpState.loading) return;
    rsvpState.error = '';
    if (!isRemote) {
      rsvpState.own = readOwn();
      rsvpState.entries = rsvpState.own && rsvpState.own.entry ? [toPublicEntry(rsvpState.own.entry)] : [];
      rsvpState.loaded = true;
      rsvpState.loading = false;
      syncRsvpView();
      renderWall();
      return;
    }
    rsvpState.loading = true;
    renderWall();
    try {
      const data = await apiRequest('list', null, 'GET');
      const list = Array.isArray(data.entries) ? data.entries.map(normalizeRemoteEntry).filter(Boolean) : [];
      rsvpState.entries = list;
      rsvpState.loaded = true;
      const own = readOwn();
      if (own) {
        const match = list.find((entry) => entry.id === own.entry.id);
        if (match) {
          own.entry = Object.assign({}, own.entry, match, { phone: own.entry.phone || '' });
          rsvpState.own = own;
          writeOwn(own);
        } else {
          rsvpState.own = null;
          clearOwnStorage();
        }
      } else {
        rsvpState.own = null;
      }
      rsvpState.error = '';
    } catch (err) {
      rsvpState.error = errorMessage(err);
      rsvpState.loaded = false;
      rsvpState.own = readOwn();
    } finally {
      rsvpState.loading = false;
      syncRsvpView();
      renderWall();
    }
  }

  function enableDemo() {
    if (!hasSamples) return;
    rsvpState.demo = true;
    rsvpState.visible = PAGE_SIZE;
    renderWall();
    showToast('已载入示例回执，仅用于预览。');
  }

  function disableDemo() {
    rsvpState.demo = false;
    rsvpState.visible = PAGE_SIZE;
    renderWall();
    showToast('已清除示例回执。');
  }

  function setupRsvp() {
    if (rsvpModeNote) {
      rsvpModeNote.textContent = isRemote
        ? '当前为在线模式：回执会提交给主办方，并显示在祝福墙上。'
        : '当前为本地模式：回执保存在这台设备的当前浏览器中。';
    }
    if (wallList) wallList.setAttribute('aria-live', 'off');

    on(rsvpForm, 'submit', handleSubmit);
    on(rsvpName, 'input', () => clearFieldError('rsvpName'));
    on(rsvpPhone, 'input', () => clearFieldError('rsvpPhone'));
    if (rsvpForm) {
      rsvpForm.querySelectorAll('input[name="attending"]').forEach((radio) => {
        on(radio, 'change', () => clearFieldError('attending'));
      });
    }
    on(rsvpBlessing, 'input', () => {
      clearFieldError('rsvpBlessing');
      setCharCount();
    });
    on(editRsvpBtn, 'click', startEdit);
    on(rsvpCancelEditBtn, 'click', cancelEdit);
    on(deleteRsvpBtn, 'click', openDeleteDialog);
    on(deleteCancelBtn, 'click', () => {
      if (!deleting) closeDeleteDialog();
    });
    on(deleteConfirmBtn, 'click', confirmDelete);
    on(deleteDialog, 'cancel', (ev) => {
      if (deleting) {
        ev.preventDefault();
        return;
      }
      setHidden(deleteDialogError, true);
    });
    on(deleteDialog, 'click', (ev) => {
      if (ev.target === deleteDialog && !deleting) closeDeleteDialog();
    });
    on(loadDemoBtn, 'click', enableDemo);
    on(emptyDemoBtn, 'click', enableDemo);
    on(clearDemoBtn, 'click', disableDemo);
    on(retryWallBtn, 'click', () => {
      loadRsvp();
    });
    on(wallMoreBtn, 'click', () => {
      rsvpState.visible += PAGE_SIZE;
      renderWall();
    });
    on(emptyWriteBtn, 'click', () => focusField('rsvpName'));
    on(rsvpBackBtn, 'click', () => goToScene('letter'));
    on(toRsvpBtn, 'click', () => goToScene('rsvp'));
    setCharCount();
  }

  function init() {
    applyConfig();
    initFilm();
    initWallpaper();
    setupRsvp();
    on(wallpaperReplayBtn, 'click', replayFilm);
    on(toLetterBtn, 'click', () => goToScene('letter'));
    on(letterBackBtn, 'click', () => goToScene('wallpaper'));
    document.querySelectorAll('.js-replay-film').forEach((button) => {
      on(button, 'click', replayFilm);
    });
    currentScene = 'film';
    document.body.dataset.scene = 'film';
    document.body.style.overflow = 'hidden';
    loadRsvp();
    startFilm(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
