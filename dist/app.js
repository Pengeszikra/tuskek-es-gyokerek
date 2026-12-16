// Shared by all pages. Static English HTML works without scripts or a network.
const locales = {
 hu:'Magyar', en:'English', es:'Español', pt:'Português', fr:'Français',
 de:'Deutsch', ru:'Русский', ar:'العربية', hi:'हिन्दी', zh:'简体中文',
 ja:'日本語', id:'Bahasa Indonesia', sw:'Kiswahili', ha:'Hausa', am:'አማርኛ', yo:'Yorùbá'
};
const body = document.body;
const siteRoot = document.documentElement;
const picker = document.createElement('select');
picker.dir = 'ltr';
picker.setAttribute('aria-label','Language');
for (const [code,name] of Object.entries(locales)) {
 const option = new Option(name,code);
 option.lang = code;
 option.dir = 'auto';
 picker.add(option);
}
document.querySelector('.languages').replaceChildren(picker);
const current = new URL(location.href);
const supported = code => Object.hasOwn(locales,code);
let preferred;
try { preferred = localStorage.getItem('tg.language'); } catch {}
const requested = [current.searchParams.get('lang'),preferred,
 ...navigator.languages.map(tag=>tag.split('-')[0]),'en'].find(supported);
picker.value = requested;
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
picker.addEventListener('change',()=>{
 const url = new URL(location.href);
 url.searchParams.set('lang',picker.value);
 try { localStorage.setItem('tg.language',picker.value); } catch {}
 location.assign(url);
});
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
  if (data.setup) showGuide(data);
  document.querySelectorAll('.languages')[0].setAttribute('aria-label',data.language);
  const lead = document.querySelector('main .lead,main p:not(.eyebrow)');
  if (lead) document.querySelector('meta[name=description]')?.setAttribute('content',lead.textContent.trim());
 } catch (error) {
  console.warn('Using English HTML',error);
  picker.value = 'en';
 }
 links(language);
 const url = new URL(location.href);
 url.searchParams.set('lang',language);
 history.replaceState(history.state,'',url);
 if (url.hash && !scrollY) document.getElementById(url.hash.slice(1))?.scrollIntoView();
 updateProgress();
}
links(requested);
const localized = localize();

function updateProgress() {
 const bar = document.getElementById('progress');
 if (!bar) return;
 const total = document.documentElement.scrollHeight - innerHeight;
 bar.style.width = `${total > 0 ? scrollY / total * 100 : 0}%`;
}
addEventListener('scroll', updateProgress, {passive:true});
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


// The short editions reuse the original interactive elements and link to both long editions.
function showGuide(t) {
 const main = document.querySelector('main');
 const page = body.dataset.pageTitle.replace(/\d+$/, '');
 const find = selector => main.querySelector(selector);
 const remove = selectors => main.querySelectorAll(selectors).forEach(el=>el.remove());
 const section = document.createElement('section');
 section.className = 'sec tan quick-guide';
 const box = document.createElement('div');
 box.className = 'sec-inner';
 section.append(box);
 function add(tag, text, id) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (id) el.id = id;
  box.append(el);
  return el;
 }
 const source = document.createElement('div');
 source.className = 'links originals';
 source.append(t.original);
 for (const code of ['en','hu']) {
  const a = document.createElement('a');
  const url = new URL(location.href);
  url.searchParams.set('lang',code);
  a.href = url.href;
  a.lang = code;
  a.textContent = locales[code]+' ↗';
  source.append(a);
 }
 if (page === 'index') {
  find('.family-card[href*="science"] h3').textContent = t['five-percent18'];
  remove('#workshop,.mcp-grid > div:first-child,.mcp-connection > span,.wasm-art small');
  find('.loader-loading').textContent = t.loading;
  find('.loader-bar strong').textContent = 'R45';
  find('.principles span').textContent = 'TS + |> · WebAssembly';
  find('#mcp h2').textContent = 'MCP';
  main.append(source);
  return;
 }
 if (page === 'spider-docs') {
  find('h1').textContent = 'Spider Paint · '+t['five-percent16'];
  find('.sd-nav').lang = 'en';
  find('.sd-hero').append(source);
  return;
 }
 if (page === 'spi3der-film') {
  find('.film-show').lang = 'en';
  find('.film-show').dir = 'ltr';
  find('#cc-replay').lang = language;
  main.append(source);
  return;
 }
 remove('figcaption,.spi-kicker,.showcase-top,a[href="#benchmark"]');
 if (page !== 'legal') add('h2',t.use);
 switch (page) {
  case 'legal': add('p',t.legal147); break;
  case 'five-percent': add('p',t.quest); break;
  case 'terminal':
   add('p',t.deno,'deno');
   add('pre','cargo install spi3derr');
   add('pre','deno run -A --unstable-webgpu bin/spider-term.mjs globe');
   break;
  case 'science':
   add('p',t.gaia);
   for (const demo of main.querySelectorAll('.dna-app')) box.append(demo);
   break;
  case 'spider-paint':
   add('p',t.edit);
   add('p',t.fly);
   add('h3','MCP');
   add('p',t.index129);
   if (find('.endpoint')) box.append(find('.endpoint'));
   add('p',t.index131);
   break;
  case 'spider-diorama':
   add('p',t.drive,'play');
   box.append(find('.diorama-play'));
   break;
  case 'spi3der': {
   add('p',t.setup,'install');
   add('p',t.index131,'usage');
   const demo = find('#spi3der-live');
   add('h3','spi3der','live');
   box.append(demo);
   const film = add('a',t.film+' →');
   film.dataset.langLink = 'spi3der-film.html';
   break;
  }
 }
 remove('main > section:not(.page-hero,.video-top,.spi-hero)');
 box.append(source);
 main.append(section);
}
