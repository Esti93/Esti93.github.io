const scene = document.querySelector('.opening');
const bio = document.querySelector('.bio');
const narrow = matchMedia('(max-width: 660px)');
const shortScreen = matchMedia('(max-height: 600px)');
const coverButton = scene.querySelector('.outside');
const openingFraction = 0.45;
const foldTravel = 174;
scene.style.setProperty('--fold-travel', foldTravel + 'px');
let queued = false;

const cue = scene.querySelector('.folder-cue');
let mobileOpen = false;

// On phones the same biography and photograph share the stationary board.
if (scene.classList.contains('spread-folder')) {
  const back = scene.querySelector('.back');
  const lining = scene.querySelector('.lining');
  const placeBiography = () => (narrow.matches ? back : lining).append(bio);
  placeBiography();
  narrow.addEventListener('change', placeBiography);
}

function openingDistance() {
  return narrow.matches && scene.classList.contains('spread-folder')
    ? foldTravel
    : scene.offsetHeight * openingFraction;
}

function openFolder() {
  if (narrow.matches && !scene.classList.contains('spread-folder')) {
    mobileOpen = true;
    renderFolder();
    return;
  }
  const sceneTop = window.scrollY + scene.getBoundingClientRect().top;
  window.scrollTo({ top: Math.ceil((narrow.matches ? 0 : sceneTop) + openingDistance()), behavior: motionPreference.matches ? 'instant' : 'smooth' });
}
coverButton.addEventListener('click', openFolder);


function renderFolder(renderFromScroll = false) {
  queued = false;
  if (narrow.matches && !scene.classList.contains('spread-folder')) {
    document.documentElement.classList.remove('animated');
    const depth = -scene.getBoundingClientRect().top;
    if (depth > 85 || motionPreference.matches) mobileOpen = true;
    if (window.scrollY === 0 && !motionPreference.matches && renderFromScroll) mobileOpen = false;
    scene.classList.toggle('file-unfolded', mobileOpen);
    scene.style.setProperty('--spread', mobileOpen ? 1 : 0);
    coverButton.inert = mobileOpen;
    cue.hidden = mobileOpen;
    bio.inert = !mobileOpen;
    return;
  }
  scene.classList.remove('file-unfolded');
  const phoneFold = narrow.matches && scene.classList.contains('spread-folder');
  const animate = !motionPreference.matches && (phoneFold || !shortScreen.matches);
  document.documentElement.classList.toggle('animated', animate);
  const distance = openingDistance();
  const depth = narrow.matches ? window.scrollY : -scene.getBoundingClientRect().top;
  let progress = animate ? Math.min(1, Math.max(0, depth / distance)) : 1;
  if (phoneFold && !animate) progress = depth > 24 ? 1 : 0;
  const eased = progress * progress * (3 - 2 * progress);

  scene.style.setProperty('--turn', (phoneFold ? -360 : -180) * eased + 'deg');
  scene.style.setProperty('--cover-layer', eased > 0.5 ? 0 : 2);
  scene.style.setProperty('--offset', (-50 + 50 * eased) + '%');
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

// Use the visible ink edges rather than the side bearings of the first and last letters.
async function alignCoverName() {
  const name = scene.querySelector('.cover-name');
  if (!name) return;
  const lettering = name.querySelector('text');
  const font = '550 60px PortfolioRubik';
  await document.fonts.load(font, lettering.textContent);
  const context = document.createElement('canvas').getContext('2d');
  context.font = font;
  context.letterSpacing = getComputedStyle(lettering).letterSpacing;
  const ink = context.measureText(lettering.textContent);
  const top = lettering.y.baseVal[0].value - ink.actualBoundingBoxAscent;
  name.setAttribute('viewBox', [
    -ink.actualBoundingBoxLeft, top,
    ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight,
    ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent
  ].join(' '));
}
alignCoverName();
