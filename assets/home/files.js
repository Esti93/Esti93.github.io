const scene = document.querySelector('.opening');
const bio = document.querySelector('.bio');
const narrow = matchMedia('(max-width: 660px)');
const shortScreen = matchMedia('(max-height: 600px)');
const coverButton = scene.querySelector('.outside');
const openingFraction = 0.45;
let foldWidth = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === foldWidth) return;
  foldWidth = innerWidth;
  alignMobileWork();
});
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

// On phones only the cover and icons animate. The browser owns all page movement.
let phoneProgress = 0;
let animationFrame = 0;
function setPhoneOpen(open, instant = false) {
  const target = Number(open);
  if (!instant && mobileOpen === open && (animationFrame || phoneProgress === target)) return;
  mobileOpen = open;
  cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  const from = phoneProgress;
  const duration = 610 * Math.abs(target - from);
  if (instant || motionPreference.matches || !duration) {
    phoneProgress = target;
    paintFolder(target, true);
    return;
  }
  const start = performance.now();
  function tick(now) {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    phoneProgress = from + (target - from) * t;
    paintFolder(phoneProgress, true);
    animationFrame = t < 1 ? requestAnimationFrame(tick) : 0;
  }
  animationFrame = requestAnimationFrame(tick);
}

function openFolder() {
  if (narrow.matches) {
    setPhoneOpen(true);
    return;
  }
  const sceneTop = window.scrollY + scene.getBoundingClientRect().top;
  window.scrollTo({ top: Math.ceil(sceneTop + scene.offsetHeight * openingFraction),
    behavior: motionPreference.matches ? 'instant' : 'smooth' });
}
coverButton.addEventListener('click', openFolder);

let wasPhone;
function renderFolder(fromScroll = false) {
  queued = false;
  const phone = narrow.matches;
  const changed = wasPhone !== phone;
  wasPhone = phone;
  const animate = !motionPreference.matches && (phone || !shortScreen.matches);
  document.documentElement.classList.toggle('animated', animate);
  if (phone) {
    if (changed) setPhoneOpen(window.scrollY > 8, true);
    else if (fromScroll && window.scrollY > 8) setPhoneOpen(true);
    else if (fromScroll && window.scrollY <= 0) setPhoneOpen(false);
    else if (!animate) setPhoneOpen(mobileOpen, true);
    return;
  }
  cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  const depth = -scene.getBoundingClientRect().top;
  const distance = scene.offsetHeight * openingFraction;
  paintFolder(animate ? Math.min(1, Math.max(0, depth / distance)) : 1, false);
}

function paintFolder(progress, phoneFold) {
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
addEventListener('resize', () => renderFolder());
motionPreference.addEventListener('change', () => renderFolder());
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

// Align the painted title with the folder edge and the first file tab on phones.
function alignMobileWork() {
  if (!narrow.matches) return;
  const work = document.querySelector('#work');
  const title = work.querySelector('h2');
  const tab = work.querySelector('.stack article .tab');
  const marker = document.createElement('span');
  marker.style.display = 'inline-block';
  title.append(marker);
  const baseline = marker.getBoundingClientRect().bottom;
  marker.remove();
  const canvas = document.createElement('canvas').getContext('2d');
  const metrics = [title.firstChild, title.querySelector('em')].map(node => {
    const style = getComputedStyle(node.nodeType === 3 ? title : node);
    canvas.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
    return canvas.measureText(node.textContent);
  });
  const bounds = title.getBoundingClientRect();
  const inkTop = baseline - Math.max(...metrics.map(m => m.actualBoundingBoxAscent));
  const inkBottom = baseline + Math.max(...metrics.map(m => m.actualBoundingBoxDescent));
  const belowFolder = scene.querySelector('.hero').getBoundingClientRect().bottom
    - scene.querySelector('.back').getBoundingClientRect().bottom;
  work.style.setProperty('--work-gap', (60 - belowFolder - (inkTop - bounds.top)) + 'px');
  const border = parseFloat(getComputedStyle(tab.parentElement).borderTopWidth);
  work.style.setProperty('--files-gap', (30 + tab.offsetHeight - border - (bounds.bottom - inkBottom)) + 'px');
}
document.fonts.ready.then(alignMobileWork);