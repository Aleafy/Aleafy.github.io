(() => {
  const links = [...document.querySelectorAll('.nav-links a')];
  const sections = links.map(link => document.querySelector(link.hash)).filter(Boolean);
  const filter = document.querySelector('.work-filter');
  const buttons = [...filter.querySelectorAll('button')];
  const papers = [...document.querySelectorAll('#work-list .paper')];

  for (const toggle of document.querySelectorAll('.author-toggle')) {
    const authors = document.getElementById(toggle.getAttribute('aria-controls'));
    function setExpanded(expanded) {
      authors.hidden = !expanded;
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.textContent = expanded ? 'Show fewer' : `+ ${toggle.dataset.count} authors`;
    }
    setExpanded(false);
    toggle.hidden = false;
    toggle.addEventListener('click', () => setExpanded(authors.hidden));
  }

  function showWorks(mode) {
    for (const paper of papers) {
      paper.hidden = mode === 'selected' && !paper.hasAttribute('data-selected');
      if (paper.hidden) paper.querySelector('video')?.pause();
    }
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === mode));
    }
  }

  function revealLinkedWork() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.closest('.paper')?.hidden) {
      showWorks('all');
      target.scrollIntoView();
    }
  }

  filter.hidden = false;
  showWorks('all');
  revealLinkedWork();
  window.addEventListener('hashchange', revealLinkedWork);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      showWorks(button.dataset.filter);
      if (document.getElementById(location.hash.slice(1))?.closest('.paper')?.hidden) {
        history.replaceState(null, '', '#publications');
      }
    });
  }

  let scheduled = false;
  function updateNavigation() {
    const header = document.querySelector('.masthead').offsetHeight;
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= header + 100) current = section;
    }
    for (const link of links) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    scheduled = false;
  }
  window.addEventListener('scroll', () => {
    if (!scheduled) { scheduled = true; requestAnimationFrame(updateNavigation); }
  }, { passive: true });
  window.addEventListener('resize', updateNavigation);
  updateNavigation();

  const wechatDialog = document.querySelector('#wechat-dialog');
  let wechatOpener;
  document.querySelectorAll('.wechat-trigger').forEach(button => {
    button.addEventListener('click', () => {
      wechatOpener = button;
      wechatDialog.showModal();
      document.documentElement.classList.add('modal-open');
    });
  });
  wechatDialog.querySelector('.dialog-close').addEventListener('click', () => wechatDialog.close());
  wechatDialog.addEventListener('click', event => {
    if (event.target !== wechatDialog) return;
    const rect = wechatDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) wechatDialog.close();
  });
  wechatDialog.addEventListener('close', () => {
    document.documentElement.classList.remove('modal-open');
    wechatOpener?.focus();
  });

  const videos = [...document.querySelectorAll('.paper-video')];
  const motionToggle = document.querySelector('.motion-toggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedMotion.matches || Boolean(navigator.connection?.saveData);
  const visible = new Set();
  function updateVideo(video) {
    if ((video.dataset.clickPreview && video.dataset.active !== 'true') ||
        (paused && video.dataset.explicitPlay !== 'true') || document.hidden || !visible.has(video)) {
      video.pause();
      return;
    }
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    video.muted = true;
    const request = video.play();
    if (request) request.catch(() => { /* The poster remains if autoplay is blocked. */ });
  }
  function updateMotion() {
    motionToggle.textContent = paused ? 'Play previews' : 'Pause previews';
    motionToggle.setAttribute('aria-pressed', String(paused));
    document.documentElement.classList.toggle('previews-paused', paused);
    videos.forEach(updateVideo);
  }
  motionToggle.hidden = videos.length === 0;
  motionToggle.addEventListener('click', () => {
    paused = !paused;
    videos.forEach(video => { delete video.dataset.explicitPlay; });
    updateMotion();
  });
  reducedMotion.addEventListener('change', event => { paused = event.matches; updateMotion(); });
  document.addEventListener('visibilitychange', () => videos.forEach(updateVideo));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) visible.add(target); else visible.delete(target);
        updateVideo(target);
      });
    }, { threshold: 0.1 });
    videos.forEach(video => observer.observe(video));
  } else {
    // Fall back to posters until the user explicitly enables playback.
    videos.forEach(video => visible.add(video));
    paused = true;
  }
  document.querySelectorAll('.click-preview').forEach(button => {
    const video = button.querySelector('video');
    const teaser = button.querySelector('.demo-teaser');
    const label = button.dataset.label;
    function showDemo(active) {
      video.dataset.active = String(active);
      video.dataset.explicitPlay = String(active);
      video.hidden = !active;
      teaser.hidden = active;
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', active ? `Show ${label} cover` : `Play ${label} demos`);
      button.title = active ? 'Click to return to teaser' : 'Click to play demos';
      if (active) { visible.add(video); video.currentTime = 0; }
      updateVideo(video);
    }
    button.addEventListener('click', () => showDemo(video.dataset.active !== 'true'));
    video.addEventListener('error', () => showDemo(false));
  });
  updateMotion();
})();
