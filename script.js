'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const header = $('.topbar');
const home = $('#home');
const themes = $('#themes');
const themeButton = $('#theme');
const menu = $('#menu');
const nav = $('#nav');
const motion = $('.motion');
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canAnimate = () => !systemMotion.matches && !root.classList.contains('paused');
const remember = (key, value) => {
  try { localStorage.setItem('ksb-' + key, value); } catch { /* Storage is optional. */ }
};

// Both popovers close on Escape, focus leaving the header, or outside click.
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
function setThemes(open) {
  themes.hidden = !open;
  themeButton.setAttribute('aria-expanded', String(open));
}
function closeMenus() { setMenu(false); setThemes(false); }
menu.addEventListener('click', () => {
  setThemes(false);
  setMenu(!nav.classList.contains('open'));
});
themeButton.addEventListener('click', () => {
  setMenu(false);
  setThemes(themes.hidden);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!themes.hidden) themeButton.focus();
  else if (nav.classList.contains('open')) menu.focus();
  closeMenus();
});
document.addEventListener('click', event => {
  if (!event.target.closest('.controls')) closeMenus();
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) closeMenus();
  else if (!event.target.closest('.controls')) setThemes(false);
});
const skyOptions = all('[data-sky]');
const colors = {dusk:'#0e1941',night:'#02061a',cosmic:'#100622',day:'#71c8ff',sunset:'#b492f3'};
function showTheme(key) {
  const current = skyOptions.find(button => button.dataset.sky === key);
  const name = current.textContent.trim();
  themeButton.querySelector('use').setAttribute('href', '#' + key);
  themeButton.querySelector('span').textContent = name;
  themeButton.setAttribute('aria-label', 'Theme: ' + name + '. Change theme');
  $('meta[name="theme-color"]').content = colors[key];
  skyOptions.forEach(button => button.setAttribute('aria-pressed', String(button === current)));
}

let selectedSky = root.dataset.theme;
showTheme(selectedSky);
skyOptions.forEach(option => {
  option.addEventListener('click', async () => {
    const key = option.dataset.sky;
    selectedSky = key;
    setThemes(false);
    themeButton.focus({preventScroll:true});
    if (key === root.dataset.theme) return;
    const backdrop = new Image();
    backdrop.src = 'assets/' + key + '.webp';
    try { await backdrop.decode(); } catch { return; }
    if (key !== selectedSky) return;
    const previous = $('.next');
    previous.style.backgroundImage = getComputedStyle($('.sky')).backgroundImage;
    root.dataset.theme = key;
    showTheme(key);
    remember('theme', key);
    if (canAnimate()) previous.animate([{opacity:1},{opacity:0}], {duration:450});
  });
});

// Highlight the visible section, including the short sections at the bottom.
const destinations = all('nav a').map(link => ({link, section:$(link.hash)}));
let scrollFrame = 0;
function markSection() {
  scrollFrame = 0;
  header.classList.toggle('scrolled', scrollY > 60);
  const bottom = innerHeight + scrollY >= root.scrollHeight - 4;
  const offset = Math.min(205,innerHeight * .34);
  let active = destinations[0];
  for (const item of destinations) {
    if (item.section.getBoundingClientRect().top <= offset || bottom) active = item;
  }
  for (const item of destinations) {
    if (item === active) item.link.setAttribute('aria-current','location');
    else item.link.removeAttribute('aria-current');
  }
  root.classList.toggle('offscreen', scrollY >= home.offsetHeight);
}
addEventListener('scroll', () => { scrollFrame ||= requestAnimationFrame(markSection); }, {passive:true});
addEventListener('resize', markSection);
markSection();

if ('IntersectionObserver' in window && canAnimate()) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({target,isIntersecting}) => {
      if (isIntersecting) {
        target.classList.remove('ready');
        observer.unobserve(target);
      }
    });
  }, {rootMargin:'0px 0px 60px'});
  all('.reveal').forEach(section => {
    if (section.getBoundingClientRect().top > innerHeight) {
      section.classList.add('ready');
      observer.observe(section);
    }
  });
}

// A slow parallax layer and a faster one give the island depth.
const sky = $('.scene');
const stars = $('.stars');
const island = $('.portrait');
const starField = document.createDocumentFragment();
for (let i=0;i<86;i++) {
  const star = document.createElement('i');
  const big = i%10 === 0;
  if (big) star.className = 'cross';
  const size = big ? 9 + Math.random()*6 : 1 + Math.random()*1.6;
  const x = Math.random()*100;
  let y = Math.random()*84;
  if (x < 53 && x > 6 && y > 24 && y < 71) y *= .32;
  Object.assign(star.style, {left:x+'%',top:y+'%',width:size+'px',height:size+'px',
    animationDelay:-Math.random()*6+'s',animationDuration:2+Math.random()*4+'s'});
  starField.append(star);
}
stars.append(starField);

let aimX = 0, aimY = 0, x = 0, y = 0, frame = 0, lastTrail = 0;
function pan() {
  x += (aimX-x)*.105;
  y += (aimY-y)*.105;
  for (const [el, prefix, fx, fy] of [[sky,'s',-10,-6],[stars,'d',-21,-16],[island,'p',13,10]]) {
    el.style.setProperty('--'+prefix+'x',x*fx+'px');
    el.style.setProperty('--'+prefix+'y',y*fy+'px');
  }
  frame = Math.abs(x-aimX)+Math.abs(y-aimY) > .003 ? requestAnimationFrame(pan) : 0;
}
function homePosition() { aimX = aimY = 0; frame ||= requestAnimationFrame(pan); }
document.addEventListener('pointerleave',homePosition);
window.addEventListener('blur',homePosition);
const particles = new Set();
function spark(className,left,top,text,color,frames,timing) {
  if (!canAnimate() || particles.size > 90) return;
  const el = document.createElement('span');
  el.className = className;
  el.ariaHidden = 'true';
  el.textContent = text;
  Object.assign(el.style,{left:left+'px',top:top+'px',color,backgroundColor:text ? '' : color});
  document.body.append(el);
  particles.add(el);
  const animation = el.animate(frames,{...timing,fill:'both'});
  animation.onfinish = animation.oncancel = () => { particles.delete(el); el.remove(); };
}
window.addEventListener('pointermove',event => {
  if (event.pointerType !== 'mouse' || !canAnimate() || root.classList.contains('offscreen')) return;
  aimX = event.clientX/innerWidth*2-1;
  aimY = event.clientY/innerHeight*2-1;
  frame ||= requestAnimationFrame(pan);
  if (performance.now()-lastTrail < 45 || !event.target.closest('#home')) return;
  lastTrail = performance.now();
  const dx = Math.random()*22-11;
  spark('trail',event.clientX-4,event.clientY+4,'',Math.random()>.5?'var(--accent)':'#ffe89a',
    [{opacity:.97,transform:'scale(1)'},{opacity:0,transform:'translate('+dx+'px,22px) scale(.15)'}],
    {duration:480,easing:'ease-out'});
},{passive:true});

// Tap, click or press Enter to cycle through the character reactions.
const avatar = $('#avatar');
const bubble = $('.bubble span');
const hint = $('.tap');
const actions = [
  {pose:'break',name:'Coffee break',symbol:'',duration:2600},
  {pose:'boost',name:'Power up',symbol:'++',duration:1600},
  {pose:'beat',name:'Beat drop',symbol:'♫',duration:3000},
  {pose:'stars',name:'Star burst',symbol:'✦',duration:1750}
];
let action = 0, resetId, movement;
function cue() {
  const next = actions[action];
  avatar.classList.toggle('show-label',!!next.symbol);
  bubble.textContent = next.symbol;
  hint.textContent = action ? next.name+'!' : (matchMedia('(pointer:coarse)').matches ? 'Tap me!' : 'Click me!');
  avatar.setAttribute('aria-label', 'Play avatar animation: '+next.name);
}
function rest() {
  avatar.dataset.pose = 'coder';
  avatar.classList.remove('busy');
  if (movement) movement.cancel();
  cue();
}
cue();
function react(pose) {
  const box = avatar.getBoundingClientRect();
  const size = box.width;
  const cx = box.left + size*.5, cy = box.top + size*.43;
  const float = (s,ox,oy,dx,dy,delay,color,duration=910) => {
    spark('particle',cx+ox*size,cy+oy*size,s,color,[
      {opacity:0,transform:'translate(-50%,-50%) scale(.3)'},
      {opacity:1,offset:.2},
      {opacity:1,offset:.66},
      {opacity:0,transform:'translate('+(dx*size)+'px,'+(dy*size)+'px) scale(1.25)'}
    ],{delay,duration,easing:'ease-out'});
  };
  if (pose === 'break') {
    for (let i=0;i<5;i++) float(i%2 ? '+' : '✦',-.25,-.12,-.09-Math.random()*.08,-.26,i*340,'#ffe69d');
    hint.textContent = '+1 energy';
    bubble.textContent = '+1';
  } else if (pose === 'boost') {
    const jump = Math.min(size*.17,Math.max(22,box.top-100));
    movement = avatar.animate([
      {transform:'translateY(0)'},{transform:'translateY(3%)',offset:.16},
      {transform:'translateY(-'+jump+'px)',offset:.35},{transform:'translateY(-'+jump*.8+'px)',offset:.6},
      {transform:'translateY(1%)',offset:.91},{transform:'translateY(0)'}
    ],{duration:1480,easing:'ease-in-out'});
    for (let i=0;i<24;i++) {
      float(i%3 ? '♦' : '✦',Math.random()*.44-.22,.35,Math.random()*.22-.11,.2+Math.random()*.16,
        220+i*28,i%2 ? '#ffbe58' : '#85faff',470);
    }
    hint.textContent = 'Level up!';
    bubble.textContent = 'XP';
  } else if (pose === 'beat') {
    movement = avatar.animate({transform:['none','translateY(-3%) rotate(-2deg)','none','translateY(-2%) rotate(2deg)','none']},
      {duration:920,easing:'ease-in-out',iterations:3});
    for (let i=0;i<14;i++) {
      const side = i%2?1:-1;
      float(i%3?'♪':'♫',.26*side,-.13,side*(.12+Math.random()*.13),-.18-Math.random()*.14,i*155,i%2?'#ffc570':'#bdf4ff');
    }
    hint.textContent = 'Vibing';
    bubble.textContent = '♫';
  } else {
    for (let i=0;i<32;i++) {
      const angle = Math.PI*i/16;
      const radius = .16+Math.random()*.2;
      float(i%2?'✦':'+',.27*Math.cos(angle),.34*Math.sin(angle),radius*Math.cos(angle),radius*Math.sin(angle),
        i*14,['#ffca63','#9eeaff','#f5f6ff','#cf95ff'][i%4]);
    }
    movement = avatar.animate({transform:['none','translateY(2%)','translateY(-4%)','none']},{duration:720,easing:'ease-in-out'});
    hint.textContent = 'GG!';
    bubble.textContent = '★';
  }
  avatar.classList.add('busy','show-label');
}
avatar.addEventListener('click', () => {
  clearTimeout(resetId);
  rest();
  const current = actions[action];
  if (canAnimate()) {
    avatar.dataset.pose = current.pose;
    react(current.pose);
    resetId = setTimeout(rest,current.duration);
    action = (action+1) % actions.length;
    avatar.setAttribute('aria-label','Play avatar animation: '+actions[action].name);
  } else {
    avatar.dataset.pose = action ? 'coder' : 'break';
    action = action ? 0 : 1;
    avatar.classList.toggle('show-label',!!action);
    bubble.textContent = '</>';
    hint.textContent = action ? 'Back to code' : 'Coffee break';
    avatar.setAttribute('aria-label',hint.textContent);
  }
});
function syncMotion() {
  const off = !canAnimate();
  motion.setAttribute('aria-pressed',String(off));
  motion.disabled = systemMotion.matches;
  motion.title = systemMotion.matches ? 'Reduced motion is on in your device settings' : '';
  clearTimeout(resetId);
  action = 0;
  rest();
  if (off) {
    particles.forEach(el => el.getAnimations().forEach(animation => animation.cancel()));
    x = y = 0;
    homePosition();
  }
}
motion.addEventListener('click', () => {
  remember('pause',root.classList.toggle('paused'));
  syncMotion();
});
systemMotion.addEventListener('change',syncMotion);
syncMotion();

let copyTimer;
$('#copy').addEventListener('click', async () => {
  const email = $('.email a');
  const status = $('#copy-result');
  try {
    await navigator.clipboard.writeText(email.textContent);
    status.textContent = 'Copied!';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(email);
    status.textContent = 'Email selected. Use Copy.';
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => status.textContent = '',2300);
});
