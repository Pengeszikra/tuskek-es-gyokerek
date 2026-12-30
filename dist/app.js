// Shared by all pages. Static English HTML works without scripts or a network.
const locales = {
 hu:'Magyar', en:'English', es:'Español', pt:'Português', fr:'Français',
 de:'Deutsch', ru:'Русский', ar:'العربية', hi:'हिन्दी', zh:'简体中文',
 ja:'日本語', id:'Bahasa Indonesia', sw:'Kiswahili', ha:'Hausa', am:'አማርኛ', yo:'Yorùbá'
};
const body = document.body;
const siteRoot = document.documentElement;
// Country flags are visual cues. The language name and code identify each link.
const flags = {hu:'hu',en:'gb',es:'es',pt:'pt',fr:'fr',de:'de',ru:'ru',ar:'sa',
 hi:'in',zh:'cn',ja:'jp',id:'id',sw:'tz',ha:'ne',am:'et',yo:'ng'};
const picker = document.querySelector('.languages');
picker.dir = 'ltr';
picker.setAttribute('role','group');
picker.setAttribute('aria-label','Language');
const choices = new Map();
function updateChoices(active) {
 for (const [code,link] of choices) {
  const url = new URL(location.href);
  url.searchParams.set('lang',code);
  link.href = url.href;
  link.setAttribute('aria-current',code === active ? 'true' : 'false');
 }
}
for (const [code,name] of Object.entries(locales)) {
 const link = document.createElement('a');
 link.lang = link.hreflang = code;
 link.title = name;
 link.setAttribute('aria-label',name);
 const flag = document.createElement('img');
 flag.src = 'flags/'+flags[code]+'.svg';
 flag.alt = '';
 flag.width = flag.height = 18;
 link.append(flag,code.toUpperCase());
 link.addEventListener('click',event=>{
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  try { localStorage.setItem('tg.language',code); } catch {}
 });
 choices.set(code,link);
 picker.append(link);
}
addEventListener('hashchange',()=>updateChoices(language));
const current = new URL(location.href);
const supported = code => Object.hasOwn(locales,code);
let preferred;
try { preferred = localStorage.getItem('tg.language'); } catch {}
const requested = [current.searchParams.get('lang'),preferred,
 ...navigator.languages.map(tag=>tag.split('-')[0]),'en'].find(supported);
updateChoices(requested);
let language = 'en';
let messages = {};
const tr = (key,fallback) => messages[key] || fallback;
window.workshopText = tr;
function links(lang) {
 for (const link of document.querySelectorAll('a[data-lang-link]')) {
  const dest = new URL(link.dataset.langLink || link.href,location.href);
  if (dest.origin !== location.origin || !dest.pathname.endsWith('.html')) continue;
  dest.searchParams.set('lang',lang);
  link.href = dest.href;
 }
}
async function localize() {
 try {
  const response = await fetch('lang/'+requested+'.json');
  if (!response.ok) throw Error(response.status);
  const data = await response.json();
  if (!data[body.dataset.pageTitle]) throw Error('Missing page title');
  messages = data;
  language = requested;
  siteRoot.lang = language === 'zh' ? 'zh-Hans' : language;
  siteRoot.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.title = data[body.dataset.pageTitle];
  picker.setAttribute('aria-label', data.language);
  document.querySelector('header nav').setAttribute('aria-label', data.menu);
  for (const el of document.querySelectorAll('[data-msg]')) {
   const value = data[el.dataset.msg];
   if (value) el.innerHTML = value;
  }
  const lead = document.querySelector('main .lead,main p:not(.eyebrow)');
  if (lead) document.querySelector('meta[name=description]')?.setAttribute('content',lead.textContent.trim());
 } catch (error) {
  console.warn('Using English HTML',error);
  updateChoices('en');
 }
 links(language);
 const url = new URL(location.href);
 url.searchParams.set('lang',language);
 history.replaceState(history.state,'',url);
 if (url.hash && !scrollY) document.getElementById(url.hash.slice(1))?.scrollIntoView();
 updateProgress();
}
links(requested);
const tryLabels={hu:'Próbáld ki!',en:'Try it',es:'Pruébalo',pt:'Experimenta',fr:'Essaie',de:'Ausprobieren',ru:'Попробовать',ar:'جرّب',hi:'आज़माएँ',zh:'试一试',ja:'試してみる',id:'Coba',sw:'Jaribu',ha:'Gwada',am:'ይሞክሩ',yo:'Gbìyànjú'};
const tryNav = document.querySelector('header nav a[data-lang-link="index.html#products"], header nav a#try-nav');
if (tryNav) {
 tryNav.dataset.langLink = 'index.html';
 tryNav.removeAttribute('data-msg');
 tryNav.textContent = tryLabels[requested] || tryLabels.en;
 const home = /\/(?:index\.html)?$/.test(location.pathname);
 if (home) tryNav.setAttribute('aria-current','page'); else tryNav.removeAttribute('aria-current');
 links(requested);
}
const localized = localize();
window.workshopReady = localized; // planet.js reads the translated texts from the page after this
localized.then(()=>{if(tryNav)tryNav.textContent=tryLabels[language]||tryLabels.en;});

function updateProgress() {
 const bar = document.getElementById('progress');
 if (!bar) return;
 const total = document.documentElement.scrollHeight - innerHeight;
 bar.style.width = `${total > 0 ? scrollY / total * 100 : 0}%`;
}
addEventListener('scroll', updateProgress, {passive:true});

// Scrolled down, the masthead folds its language strip away; near the top it shows it again. Two thresholds, so the
// header's own change of height cannot make it flicker at the edge.
const masthead = document.querySelector('body > header');
let compactFrame = 0;
function updateMasthead() {
 compactFrame = 0;
 if (!masthead) return;
 const compact = masthead.classList.contains('compact');
 if (!compact && scrollY > 120) masthead.classList.add('compact');
 else if (compact && scrollY < 24) masthead.classList.remove('compact');
}
addEventListener('scroll', () => { compactFrame ||= requestAnimationFrame(updateMasthead); }, {passive:true});
updateMasthead();
addEventListener('resize', updateProgress);
updateProgress();

// Click-to-play YouTube: a thumbnail first, the player only after a click.
document.querySelectorAll('.yt[data-id]').forEach(el => {
 const id = el.dataset.id;
 if (!el.querySelector('img')) {
  const img = document.createElement('img');
  img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  img.alt = '';
  img.loading = 'lazy';
  el.prepend(img);
 }
 el.addEventListener('click', () => {
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  iframe.title = el.getAttribute('aria-label') || 'YouTube video';
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  el.replaceChildren(iframe);
  el.classList.add('playing');
 }, {once:true});
});

// Latest public posts from the same DEV account as the RSS feed.
const feedList = document.getElementById('feed-list');
if (feedList) localized.then(() => {
 fetch('https://dev.to/api/articles?username=pengeszikra&per_page=4', {headers:{Accept:'application/vnd.forem.api-v1+json'}})
  .then(r => { if (!r.ok) throw Error(String(r.status)); return r.json(); })
  .then(posts => {
   if (!Array.isArray(posts) || !posts.length) throw Error('empty feed');
   feedList.replaceChildren(...posts.map(post => {
    const article = document.createElement('article');
    const a = document.createElement('a');
    a.href = post.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    const title = document.createElement('h3');
    title.textContent = post.title;
    const meta = document.createElement('small');
    meta.textContent = new Date(post.published_at).toLocaleDateString(siteRoot.lang, {year:'numeric',month:'short',day:'numeric'});
    a.append(title, meta);
    article.append(a);
    return article;
   }));
  })
  .catch(() => {
   feedList.textContent = tr('offline','Posts unavailable. Try RSS below.');
  });
});

// Copy buttons: <button data-copy="#selector">
document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
 const source = document.querySelector(button.dataset.copy);
 const label = button.textContent;
 try { await navigator.clipboard.writeText(source.textContent.trim()); button.textContent = tr('copied','Copied ✓'); }
 catch { button.textContent = tr('manual','Select and copy'); }
 setTimeout(() => { button.textContent = label; }, 1800);
}));

const terminalLaunch = document.getElementById('terminal-launch');
terminalLaunch?.addEventListener('click', () => {
 const host = document.getElementById('workshop-terminal-frame');
 const iframe = document.createElement('iframe');
 iframe.src = 'https://terminal-is-your-friend.vercel.app/';
 iframe.title = 'Terminal Is Your Friend — TS/JS/TSX Sandbox Terminal with AI mentor';
 iframe.allow = 'clipboard-read; clipboard-write';
 host.replaceChildren(iframe);
 host.hidden = false;
 terminalLaunch.setAttribute('aria-expanded', 'true');
 terminalLaunch.hidden = true;
});
