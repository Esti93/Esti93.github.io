const scene = document.querySelector('.opening');
const bio = document.querySelector('.bio');
const narrow = matchMedia('(max-width: 660px)');
const shortScreen = matchMedia('(max-height: 600px)');
const coverButton = scene.querySelector('.outside');
const openingFraction = 0.45;
let queued = false;

const cue = scene.querySelector('.folder-cue');
let mobileOpen = false;

function openFolder() {
  if (narrow.matches) {
    mobileOpen = true;
    renderFolder();
    return;
  }
  const sceneTop = window.scrollY + scene.getBoundingClientRect().top;
  window.scrollTo({ top: Math.ceil(sceneTop + scene.offsetHeight * openingFraction), behavior: 'smooth' });
}
coverButton.addEventListener('click', openFolder);
cue.addEventListener('click', openFolder);

function renderFolder(renderFromScroll = false) {
  queued = false;
  if (narrow.matches) {
    document.documentElement.classList.remove('animated');
    const depth = -scene.getBoundingClientRect().top;
    if (depth > 85 || motionPreference.matches) mobileOpen = true;
    if (window.scrollY === 0 && !motionPreference.matches && renderFromScroll) mobileOpen = false;
    scene.classList.toggle('file-unfolded', mobileOpen);
    coverButton.inert = mobileOpen;
    cue.hidden = mobileOpen;
    bio.inert = !mobileOpen;
    return;
  }
  scene.classList.remove('file-unfolded');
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
  cue.hidden = progress >= 0.5;
  coverButton.inert = progress >= 0.5;
  bio.inert = progress < 0.85;
}

function queueFolder() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => renderFolder(true));
}

addEventListener('scroll', queueFolder, { passive: true });
addEventListener('resize', queueFolder);
motionPreference.addEventListener('change', queueFolder);
renderFolder();
