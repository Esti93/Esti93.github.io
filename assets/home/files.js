const scene = document.querySelector('.opening');
const bio = document.querySelector('.bio');
const narrow = matchMedia('(max-width: 660px)');
const shortScreen = matchMedia('(max-height: 600px)');
const coverButton = scene.querySelector('.outside');
const openingFraction = 0.45;
const compactPhone = matchMedia('(max-width: 660px) and (max-height: 635px) and (orientation: portrait)');
compactPhone.addEventListener('change', alignMobileWork);
let foldWidth = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === foldWidth) return;
  foldWidth = innerWidth;
  alignMobileWork();
});
let queued = false;

const cue = scene.querySelector('.folder-cue');
const destination = scene.querySelector('.destination');
let phoneDistance = 0;
let lastPhoneProgress;

// On phones the same biography and photograph share the stationary board.
if (scene.classList.contains('spread-folder')) {
  const back = scene.querySelector('.back');
  const lining = scene.querySelector('.lining');
  const work = document.querySelector('#work');
  const content = document.createElement('div');
  content.className = 'work-content';
  // Keep the Work link anchored to the section while its contents stay pinned.
  const placeMobileContent = () => {
    (narrow.matches ? back : lining).append(bio);
    if (narrow.matches) {
      content.append(...work.childNodes);
      work.append(content);
    } else if (content.parentNode) {
      content.replaceWith(...content.childNodes);
    }
  };
  placeMobileContent();
  narrow.addEventListener('change', placeMobileContent);
}

function openFolder() {
  if (narrow.matches) {
    window.scrollTo({ top: phoneDistance, behavior: 'smooth' });
    return;
  }
  const sceneTop = window.scrollY + scene.getBoundingClientRect().top;
  window.scrollTo({ top: Math.ceil(sceneTop + scene.offsetHeight * openingFraction),
    behavior: motionPreference.matches ? 'instant' : 'smooth' });
}
coverButton.addEventListener('click', openFolder);

function renderFolder(measure = false) {
  queued = false;
  const phone = narrow.matches;
  const animate = !motionPreference.matches && (phone || !shortScreen.matches);
  document.documentElement.classList.toggle('animated', animate);
  if (phone) {
    // The About anchor marks the end of the fold, independent of the reading pause.
    if (measure || lastPhoneProgress === undefined) phoneDistance = destination.offsetTop;
    const progress = animate && phoneDistance > 0 ? Math.min(1, Math.max(0, window.scrollY / phoneDistance)) : 1;
    if (progress === lastPhoneProgress) return;
    lastPhoneProgress = progress;
    scene.classList.toggle('phone-open', progress === 1);
    paintFolder(progress, true);
    return;
  }
  if (lastPhoneProgress !== undefined) {
    lastPhoneProgress = undefined;
    scene.classList.remove('phone-open');
  }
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
  const moveFocus = phoneFold && progress >= 0.5 && coverButton.matches(':focus-visible');
  coverButton.inert = progress >= 0.5;
  bio.inert = progress < (phoneFold ? 0.5 : 0.85);
  if (moveFocus) bio.querySelector('a')?.focus({ preventScroll: true });
}

function queueFolder() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => renderFolder());
}

addEventListener('scroll', queueFolder, { passive: true });
addEventListener('resize', () => renderFolder(true));
motionPreference.addEventListener('change', () => renderFolder(true));
renderFolder();
// WebKit can report a provisional anchor offset before the first styled layout.
new ResizeObserver(() => {
  if (narrow.matches) renderFolder(true);
}).observe(scene);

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
  work.style.setProperty('--hero-height', scene.querySelector('.hero').getBoundingClientRect().height + 'px');
  const belowFolder = scene.querySelector('.hero').getBoundingClientRect().bottom
    - scene.querySelector('.back').getBoundingClientRect().bottom;
  work.style.setProperty('--work-gap', (48 - belowFolder - (inkTop - bounds.top)) + 'px');
  const border = parseFloat(getComputedStyle(tab.parentElement).borderTopWidth);
  work.style.setProperty('--files-gap', (30 + tab.offsetHeight - border - (bounds.bottom - inkBottom)) + 'px');
}
document.fonts.ready.then(alignMobileWork);
