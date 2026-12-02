// Replay saved DNA scenes in the native Spider-Paint workshop, not a mock renderer.
const HOST='https://spider-paint.vercel.app/';
async function pack(scene){
 const bytes=new TextEncoder().encode(JSON.stringify(scene));
 const compressed=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
 let binary='';for(let i=0;i<compressed.length;i+=8192)binary+=String.fromCharCode(...compressed.subarray(i,i+8192));
 return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function say(card,en,hu){
 const status=card.querySelector('.dna-status span');status.dataset.en=en;status.dataset.hu=hu;
 status.textContent=document.documentElement.lang==='hu'?hu:en;
}
async function load(card){
 if(card.dataset.started)return;card.dataset.started='1';
 const frame=card.querySelector('iframe'),link=card.querySelector('.dna-full');
 try{
  const response=await fetch(card.dataset.dnaScene);if(!response.ok)throw Error('HTTP '+response.status);
  const scene=await response.json();if(scene.format!=='3draft-scene'||!Array.isArray(scene.objects))throw Error('Invalid scene');
  const target=HOST+'?workshop=1#scene='+await pack(scene);
  link.href=target;frame.src=target;
  say(card,'Drag to orbit · scroll to zoom · open for full editor','Egérhúzással forgatható · görgetéssel nagyítható · megnyitható a teljes szerkesztő');
 }catch(error){
  console.error('DNA chat replay:',error);frame.hidden=true;
  say(card,'Scene could not be embedded. Use Open to download the scene file.','A jelenet nem ágyazható be. A Megnyitás gombbal letölthető a jelenetfájl.');
 }
}
const cards=document.querySelectorAll('[data-dna-scene]');
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);load(entry.target);}}, {rootMargin:'250px'});
 cards.forEach(card=>observer.observe(card));
}else cards.forEach(load);
