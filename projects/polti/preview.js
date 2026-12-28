// Each preview advances while its phone is visible. Each phone remains a native scroll region.
const phones = Array.from(document.querySelectorAll('.scroll-phone'));
const previews = phones.map((phone, index) => ({ phone, delay: 500 + index * 420, visible: false, elapsed: 0 }));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let frame = 0;
let previous = 0;
const duration = 8500;

function draw(time) {
  if (reducedMotion.matches) return;
  const delta = previous ? Math.min(time - previous, 80) : 0;
  previous = time;
  for (const preview of previews) {
    if (!preview.visible || preview.elapsed >= duration) continue;
    preview.elapsed += delta;
    const { phone, elapsed, delay } = preview;
    const progress = Math.min(1, Math.max(0, (elapsed - delay) / (duration - delay)));
    const eased = progress * progress * (3 - 2 * progress);
    phone.scrollTop = eased * Math.min(phone.clientHeight * 1.25,
      phone.scrollHeight - phone.clientHeight);
  }
  schedulePhones();
}

function schedulePhones() {
  if (!document.hidden && !reducedMotion.matches &&
      previews.some(item => item.visible && item.elapsed < duration)) {
    frame = requestAnimationFrame(draw);
  }
}

function sync() {
  cancelAnimationFrame(frame);
  previous = 0;
  schedulePhones();
}

previews.forEach(item => {
  for (const event of ['wheel', 'pointerdown', 'keydown', 'focus']) {
    item.phone.addEventListener(event, () => {
      item.elapsed = duration;
    }, { passive: true });
  }
});
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const item = previews.find(item => item.phone === entry.target);
    item.visible = entry.intersectionRatio >= 0.35;
  }
  sync();
}, { threshold: 0.35 });
phones.forEach(phone => observer.observe(phone));
document.addEventListener('visibilitychange', sync);
reducedMotion.addEventListener('change', sync);

const tour = document.querySelector('.storefront-tour');
const studioPhoto = tour.closest('.studio-photo');
new ResizeObserver(([entry]) => {
  // The screen projection is calibrated in pixels of the 1774px-wide photograph.
  studioPhoto.style.setProperty('--photo-scale', entry.contentRect.width / 1774);
}).observe(studioPhoto);
let tourInView = false;

function updateTour() {
  if (tourInView && !document.hidden && !reducedMotion.matches) {
    tour.play().catch(() => { /* Keep the poster if autoplay is unavailable. */ });
  } else {
    tour.pause();
  }
}

new IntersectionObserver(([entry]) => {
  tourInView = entry.isIntersecting;
  updateTour();
}, { threshold: 0.25 }).observe(tour);
document.addEventListener('visibilitychange', updateTour);
reducedMotion.addEventListener('change', updateTour);

// Keep a separate count so scrolling past one sample never uses up another's turns.
const details = Array.from(document.querySelectorAll('.product-zoom, .button-samples span, .model, .gallery-angle'),
  element => ({ element, visible: false, count: 0, ready: 0 }));
let detailTimer;
let activeDetail;

function scheduleDetail() {
  clearTimeout(detailTimer);
  const enabled = !reducedMotion.matches && !document.hidden;
  if (activeDetail) {
    if (enabled && activeDetail.visible) {
      detailTimer = setTimeout(finishDetail, Math.max(0, activeDetail.end - performance.now()));
      return;
    }
    activeDetail.element.classList.remove('is-active');
    activeDetail = null;
  }
  if (!enabled) return;

  const next = details.filter(item => item.visible && item.count < 3)
    .sort((a, b) => a.count - b.count)[0];
  if (!next) return;
  detailTimer = setTimeout(() => {
    activeDetail = next;
    if (next.element.matches('.gallery-angle')) {
      Array.from(next.element.children).forEach((image, index) => {
        image.classList.toggle('current', index === next.count);
      });
    }
    next.element.classList.add('is-active');
    const hold = next.element.matches('.gallery-angle') ? 1800 : 750;
    next.end = performance.now() + hold;
    detailTimer = setTimeout(finishDetail, hold);
  }, Math.max(350, next.ready - performance.now()));
}

function finishDetail() {
  activeDetail.element.classList.remove('is-active');
  activeDetail.count++;
  const round = activeDetail.count;
  activeDetail = null;
  if (details.every(item => !item.visible || item.count >= round)) {
    for (const item of details) {
      if (item.visible) item.ready = performance.now() + 2300;
    }
  }
  scheduleDetail();
}

const detailObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    details.find(item => item.element === entry.target).visible = entry.intersectionRatio >= 0.4;
  }
  scheduleDetail();
}, { threshold: 0.4, rootMargin: '-60px 0px 0px' });
details.forEach(item => detailObserver.observe(item.element));
document.addEventListener('visibilitychange', scheduleDetail);
reducedMotion.addEventListener('change', scheduleDetail);
