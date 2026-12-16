import { APP_REGISTRY } from './system/apps.js';
import { createWindow } from './system/window-manager.js';
import { initClock, toast } from './system/ui.js';
import './system/events.js';

const layer=document.querySelector('#windowLayer');
const launcher=document.querySelector('#launcher');
const grid=document.querySelector('#appGrid');
const quick=document.querySelector('#quickPanel');
const search=document.querySelector('#appSearch');
const desktop=document.querySelector('#desktop');

const ICONS={
 files:'<svg viewBox="0 0 24 24"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="M3 10h18"/></svg>',
 browser:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17M12 3c2.4 2.5 3.5 5.5 3.5 9s-1.1 6.5-3.5 9c-2.4-2.5-3.5-5.5-3.5-9S9.6 5.5 12 3z"/></svg>',
 notes:'<svg viewBox="0 0 24 24"><path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5v4h4M9 12h7M9 16h7"/></svg>',
 calculator:'<svg viewBox="0 0 24 24"><rect x="4" y="2.5" width="16" height="19" rx="3"/><path d="M7.5 6h9M8 11h.01M12 11h.01M16 11h.01M8 16h.01M12 16h.01M16 16h.01"/></svg>',
 settings:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="m19 13.5 1.2.9-1.6 2.8-1.4-.5a7.8 7.8 0 0 1-1.6.9l-.3 1.5h-3l-.3-1.5a7.8 7.8 0 0 1-1.6-.9l-1.4.5-1.6-2.8 1.2-.9a7 7 0 0 1 0-3l-1.2-.9L9 6.8l1.4.5a7.8 7.8 0 0 1 1.6-.9l.3-1.5h3l.3 1.5a7.8 7.8 0 0 1 1.6.9l1.4-.5 1.6 2.8-1.2.9a7 7 0 0 1 0 3z"/></svg>',
 about:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>'
};

document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=ICONS[el.dataset.icon]||ICONS.about});

function closePanels(){launcher.classList.add('hidden');quick.classList.add('hidden')}
function openApp(id){
 if(id==='launcher'){launcher.classList.toggle('hidden');quick.classList.add('hidden');if(!launcher.classList.contains('hidden'))search.focus();return}
 const app=APP_REGISTRY.find(item=>item.id===id);if(!app)return;
 closePanels();createWindow(app,layer);document.querySelector('#activeAppLabel').textContent=app.name;
}
function renderApps(filter=''){
 grid.innerHTML='';
 const matches=APP_REGISTRY.filter(app=>app.name.toLowerCase().includes(filter.toLowerCase()));
 matches.forEach(app=>{
  const b=document.createElement('button');b.className='app-tile';b.type='button';
  b.innerHTML='<span class="app-icon '+app.iconClass+'">'+(ICONS[app.id]||ICONS.about)+'</span><span>'+app.name+'</span>';
  b.addEventListener('click',()=>openApp(app.id));grid.append(b);
 });
 if(!matches.length){const empty=document.createElement('p');empty.className='start-empty';empty.textContent='No apps found';grid.append(empty)}
}
document.addEventListener('click',event=>{
 const target=event.target.closest('[data-open]');if(target)openApp(target.dataset.open);
 if(!event.target.closest('#launcher')&&!event.target.closest('.start-button')&&!event.target.closest('#brandMenu')&&!event.target.closest('#startSearchButton'))launcher.classList.add('hidden');
 if(!event.target.closest('#quickPanel')&&!event.target.closest('#quickSettings'))quick.classList.add('hidden');
});
document.querySelector('#quickSettings')?.addEventListener('click',()=>{quick.classList.toggle('hidden');launcher.classList.add('hidden')});
document.querySelector('#startSearchButton')?.addEventListener('click',()=>{launcher.classList.remove('hidden');quick.classList.add('hidden');search.focus()});
document.querySelector('#toggleTheme')?.addEventListener('click',()=>{
 document.body.classList.toggle('light-mode');
 const light=document.body.classList.contains('light-mode');
 localStorage.setItem('rohanos-theme',light?'light':'dark');
 toast(light?'Light appearance enabled':'Blue glass appearance enabled');
});
document.querySelectorAll('.quick-toggle').forEach(button=>{
 button.addEventListener('click',()=>{button.classList.toggle('active');button.setAttribute('aria-pressed',button.classList.contains('active')?'true':'false')});
});
const brightness=document.querySelector('.brightness-row input');
brightness?.addEventListener('input',()=>{desktop.style.filter='brightness('+Number(brightness.value)/85+')'});
document.querySelector('#allAppsLabel')?.addEventListener('click',()=>{search.value='';renderApps();search.focus()});
document.querySelector('#startPower')?.addEventListener('click',()=>toast('RohanOS is running in your browser'));
search.addEventListener('input',()=>renderApps(search.value));
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();launcher.classList.remove('hidden');quick.classList.add('hidden');search.focus()}
 if(e.key==='Escape')closePanels();
});
if(localStorage.getItem('rohanos-theme')==='light')document.body.classList.add('light-mode');
renderApps();initClock();
window.RohanOS={openApp,toast,changeWallpaper(){desktop.classList.toggle('alternate-wallpaper');toast('Wallpaper changed')}};
