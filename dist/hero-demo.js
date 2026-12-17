// Public site demo: only prepares the saved scene URL.
// All modelling, rendering, editor panels and shortcuts belong to native spi3der.
const HOST='https://spi3der.cloud.run/';
const sceneFile='assets/hero-playground.scene.json';
const frame=document.getElementById('spi3der-demo-frame');
const status=document.getElementById('spi3der-demo-status');
const fullLink=document.getElementById('spi3der-demo-full');
const fallback=document.getElementById('spi3der-demo-fallback');
let ready=false;

const say=(key,fallback)=>{
  status.dataset.msg=key;
  status.textContent=window.workshopText(key,fallback);
};

async function compressedFragment(scene){
  if(typeof CompressionStream!=='function') throw new Error('CompressionStream is unavailable');
  const bytes=new TextEncoder().encode(JSON.stringify(scene));
  const compressed=new Uint8Array(await new Response(
    new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  ).arrayBuffer());
  let binary='';
  for(let i=0;i<compressed.length;i+=8192)
    binary+=String.fromCharCode(...compressed.subarray(i,i+8192));
  return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

window.addEventListener('message',event=>{
  if(event.origin!==new URL(HOST).origin||event.source!==frame.contentWindow)return;
  const data=event.data;
  if(data?.source!=='spi3der-native')return;
  if(data.phase==='native_scene_loaded'){
    ready=true;
    say('orbit','Drag to orbit · scroll to zoom · use the native controls');
  }else if(data.phase==='native_scene_error'){
    say('spi3der306','The embedded editor could not load the spider scene.');
  }
});

async function openSpider(){
  try{
    say('spi3der307','Preparing the playground scene…');
    const response=await fetch(sceneFile,{cache:'no-cache'});
    if(!response.ok)throw new Error('Scene HTTP '+response.status);
    const scene=await response.json();
    if(scene.format!=='3draft-scene'||!Array.isArray(scene.objects)||scene.objects.length<10)
      throw new Error('Invalid spi3der scene');
    const packed=await compressedFragment(scene);
    if(packed.length>1800000)throw new Error('Compressed scene is too large');
    const target=HOST+'?target=garden#scene='+packed;
    frame.src=target;fullLink.href=target;frame.addEventListener('load',()=>say('orbit','Use the native controls to rearrange the scene.'),{once:true});
    say('loading','Loading the native spi3der editor…');
  }catch(error){
    console.error('[Tüskék és Gyökerek] spi3der demo:',error);
    frame.hidden=true;
    fallback.hidden=false;
    fullLink.href=HOST;
    say('spi3der306','The embedded demo is unavailable in this browser. Open spi3der directly or download the scene.');
  }
}
openSpider();

