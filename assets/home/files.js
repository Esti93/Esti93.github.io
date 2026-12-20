const scene = document.querySelector('.opening');
const bio = document.querySelector('.bio');
const narrow = matchMedia('(max-width: 660px)');
const shortScreen = matchMedia('(max-height: 600px)');
const coverButton = scene.querySelector('.outside');
const openingFraction = 0.45;
let foldTravel = 0;
function measureFold() {
  // Keep travel stable while the mobile address bar collapses.
  const ruler = document.createElement('div');
  ruler.style.cssText = 'position:absolute;height:30svh;visibility:hidden';
  scene.append(ruler);
  foldTravel = ruler.getBoundingClientRect().height || innerHeight * 0.3;
  ruler.remove();
}
measureFold();
let foldWidth = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === foldWidth) return;
  foldWidth = innerWidth;
  measureFold();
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
  if (phoneFold) {
    // Keep some upward movement during the turn. Integrate smoothstep
    // so the page reaches native speed without a sudden release.
    const start = distance * 0.7;
    const span = distance * 0.9;
    const t = Math.min(1, Math.max(0, (depth - start) / span));
    const travel = 0.94 * (start + span / 2);
    const shift = 0.94 * (Math.min(start, Math.max(0, depth))
      + span * (t - t ** 3 + t ** 4 / 2));
    const root = document.documentElement.style;
    root.setProperty('--intro-travel', travel + 'px');
    root.setProperty('--intro-shift', shift + 'px');
  }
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