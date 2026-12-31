const day = document.querySelector('.day');
const desk = day.querySelector('.desk');
const canvas = desk.querySelector('canvas');
const scenes = [...desk.querySelectorAll('.scene')];
const light = desk.querySelector('.light');
const desktop = matchMedia('(min-width:961px) and (min-height:580px) and (prefers-reduced-motion:no-preference)');
const connection = navigator.connection;
const reducedData = matchMedia('(prefers-reduced-data: reduce)');
const anchor = document.createElement('span');
let clip, loading = false, frame = 0;

function draw() {
  frame = 0;
  const offset = desk.getBoundingClientRect().top - day.getBoundingClientRect().top;
  const unit = (day.offsetHeight - desk.offsetHeight) / 3.48;
  const distance = Math.max(0, offset / unit);
  const step = Math.min(4, Math.floor((distance + .66) / .86));
  const local = distance - step * .86;
  const transition = Math.max(0, Math.min(1, (local - .20) / .18));
  const progress = Math.min(4, step + transition);
  clip.setProgress(progress, true);
  light.style.opacity = progress / 4;
  scenes.forEach((scene, index) => {
    const t = distance - index * .86;
    const enter = index === 0 ? 1 : (t + .48) / .04;
    const leave = index === 4 ? 1 : (.20 - t) / .04;
    const opacity = Math.max(0, Math.min(1, enter, leave));
    scene.style.opacity = opacity < 1e-8 ? 0 : opacity;
    scene.inert = opacity < 1e-8;
  });
}

function schedule() {
  if (clip && !frame) frame = requestAnimationFrame(draw);
}

function stop() {
  if (!clip) return;
  const current = Math.min(4, Math.round((desk.getBoundingClientRect().top - day.getBoundingClientRect().top) / ((day.offsetHeight - desk.offsetHeight) / 3.48) / .86));
  const inside = day.getBoundingClientRect().top <= 56 && day.getBoundingClientRect().bottom > innerHeight;
  cancelAnimationFrame(frame);
  frame = 0;
  clip.dispose();
  clip = null;
  day.classList.remove('running');
  anchor.remove();
  scenes[1].id = 'p2';
  for (const scene of scenes) {
    scene.inert = false;
    scene.style.opacity = '';
  }
  if (inside) scenes[current]?.scrollIntoView();
}

function allowed() {
  return desktop.matches && !connection?.saveData && !/2g|3g/.test(connection?.effectiveType || '') &&
    !navigator.lowPowerMode && !reducedData.matches;
}

async function start() {
  if (!allowed()) return stop();
  if (loading || clip || location.hash || day.getBoundingClientRect().top < 0) return;
  loading = true;
  try {
    if (navigator.getBattery) {
      const battery = await navigator.getBattery();
      if (!battery.charging && battery.level <= .2) return;
    }
    if (!document.createElement('canvas').getContext('webgl2', {failIfMajorPerformanceCaveat:true})) return;
    const {mountClip} = await import('/assets/clip3d.js');
    if (!allowed() || day.getBoundingClientRect().top < 0) return;
    day.classList.add('preparing');
    const mounted = await mountClip(canvas, {anchorX:.73, anchorY:.54, lang:document.documentElement.lang === 'en' ? 'en' : 'zh'});
    if (!allowed() || day.getBoundingClientRect().top < 0) {
      mounted.dispose();
      return;
    }
    clip = mounted;
    scenes[1].removeAttribute('id');
    anchor.id = 'p2';
    day.prepend(anchor);
    day.classList.add('running');
    clip.setProgress(0, true);
    draw();
  } catch {
    stop();
  } finally {
    day.classList.remove('preparing');
    loading = false;
  }
}
canvas.addEventListener('webglcontextlost', stop);
desktop.addEventListener('change', start);
reducedData.addEventListener('change', start);
connection?.addEventListener('change', start);
window.addEventListener('scroll', schedule, {passive:true});
window.addEventListener('resize', schedule);
window.addEventListener('pagehide', event => { if (!event.persisted) stop(); });
scenes[0].querySelector('img').decode().catch(() => {}).then(() => {
  requestAnimationFrame(() => requestAnimationFrame(start));
});
