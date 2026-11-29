const scene = document.querySelector('.opening');
const bio = document.querySelector('.bio');
const narrow = matchMedia('(max-width: 660px)');
const shortScreen = matchMedia('(max-height: 600px)');
const coverButton = scene.querySelector('.outside');
const openingFraction = 0.45;
let queued = false;

coverButton.addEventListener('click', () => {
  const sceneTop = window.scrollY + scene.getBoundingClientRect().top;
  window.scrollTo({ top: Math.ceil(sceneTop + scene.offsetHeight * openingFraction), behavior: 'smooth' });
});

function renderFolder() {
  queued = false;
  const animate = !motionPreference.matches && !shortScreen.matches;
  document.documentElement.classList.toggle('animated', animate);
  const distance = scene.offsetHeight * openingFraction;
  const progress = animate ? Math.min(1, Math.max(0, -scene.getBoundingClientRect().top / distance)) : 1;
  const eased = progress * progress * (3 - 2 * progress);
  const travel = narrow.matches ? 30 : 50;
  scene.style.setProperty('--turn', -180 * eased + 'deg');
  scene.style.setProperty('--offset', -50 + travel * eased + '%');
  scene.style.setProperty('--tilt', -6 * (1 - eased) + 'deg');
  scene.style.setProperty('--spread', eased);
  scene.style.setProperty('--cue-opacity', 1 - progress);
  coverButton.inert = progress >= 0.5;
  bio.inert = progress < 0.85;
}

function queueFolder() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(renderFolder);
}

addEventListener('scroll', queueFolder, { passive: true });
addEventListener('resize', queueFolder);
motionPreference.addEventListener('change', queueFolder);
renderFolder();
