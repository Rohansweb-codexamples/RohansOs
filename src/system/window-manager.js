let zIndex=30;
export function createWindow(app,layer){
  const existing=layer.querySelector('[data-window="'+app.id+'"]');
  if(existing){existing.classList.remove('window-minimized');existing.style.zIndex=++zIndex;return}
  const win=document.createElement('section');win.className='os-window';win.dataset.window=app.id;win.style.zIndex=++zIndex;
  win.innerHTML='<header class="window-titlebar"><div class="window-title"><span>'+app.symbol+'</span><span>'+app.name+'</span></div><div class="window-controls"><button data-minimize aria-label="Minimize"></button><button data-maximize aria-label="Maximize"></button><button data-close aria-label="Close"></button></div></header><div class="window-body"></div>';
  layer.append(win);const body=win.querySelector('.window-body');app.render(body);
  win.querySelector('[data-close]').onclick=()=>win.remove();
  win.querySelector('[data-minimize]').onclick=()=>win.classList.add('window-minimized');
  win.querySelector('[data-maximize]').onclick=()=>win.classList.toggle('window-maximized');
  win.addEventListener('pointerdown',()=>win.style.zIndex=++zIndex);
  const bar=win.querySelector('.window-titlebar');let drag=null;
  bar.addEventListener('pointerdown',e=>{if(e.target.closest('button')||win.classList.contains('window-maximized'))return;const r=win.getBoundingClientRect();drag={x:e.clientX-r.left,y:e.clientY-r.top};bar.setPointerCapture(e.pointerId)});
  bar.addEventListener('pointermove',e=>{if(!drag)return;const x=Math.max(0,Math.min(innerWidth-win.offsetWidth,e.clientX-drag.x));const y=Math.max(48,Math.min(innerHeight-100,e.clientY-drag.y));win.style.left=x+'px';win.style.top=y+'px';win.style.transform='none'});
  bar.addEventListener('pointerup',()=>drag=null);bar.addEventListener('pointercancel',()=>drag=null);
}