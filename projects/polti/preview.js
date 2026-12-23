// A short, synchronized preview. Each phone remains a native scroll region.
const phones = Array.from(document.querySelectorAll('.scroll-phone'));
const toggle = document.querySelector('#preview-motion');
const section = document.querySelector('.phones');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let visible = false;
let frame = 0;
let elapsed = 0;
let previous = 0;
let origins = [];
let playing = !reducedMotion.matches;
const duration = 8500;

function draw(time) {
  if (previous) elapsed += Math.min(time - previous, 80);
  previous = time;
  const progress = Math.min(1, Math.max(0, (elapsed - 900) / (duration - 900)));
  const eased = progress * progress * (3 - 2 * progress);
  phones.forEach((phone, index) => {
    phone.scrollTop = origins[index] + eased * Math.min(phone.clientHeight * 1.25,
      phone.scrollHeight - phone.clientHeight - origins[index]);
  });
  if (progress < 1) frame = requestAnimationFrame(draw);
  else {
    playing = false;
    sync();
  }
}

function sync() {
  cancelAnimationFrame(frame);
  previous = 0;
  toggle.textContent = playing ? 'Pause preview' : elapsed >= duration ? 'Replay preview' : 'Play preview';
  if (playing && visible && !document.hidden) frame = requestAnimationFrame(draw);
}

function stop() {
  playing = false;
  sync();
}

phones.forEach(phone => {
  for (const event of ['wheel', 'pointerdown', 'keydown', 'focus']) {
    phone.addEventListener(event, stop, { passive: true });
  }
});
toggle.addEventListener('click', () => {
  if (!playing) {
    if (elapsed >= duration) phones.forEach(phone => { phone.scrollTop = 0; });
    origins = phones.map(phone => phone.scrollTop);
    elapsed = 0;
  }
  playing = !playing;
  sync();
});
origins = phones.map(phone => phone.scrollTop);
toggle.hidden = false;
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}, { threshold: 0.35 }).observe(section);
document.addEventListener('visibilitychange', sync);
reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) stop(); });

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
