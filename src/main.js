import { APP_REGISTRY } from './system/apps.js';
import { createWindow } from './system/window-manager.js';
import { initClock, toast } from './system/ui.js';
import './system/events.js';
import { initSetup } from './system/setup.js';

const layer=document.querySelector('#windowLayer');
const launcher=document.querySelector('#launcher');
const grid=document.querySelector('#appGrid');
const quick=document.querySelector('#quickPanel');
const search=document.querySelector('#appSearch');

const ICONS={files:'<svg viewBox="0 0 24 24"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="M3 10h18"/></svg>',browser:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17M12 3c2.4 2.5 3.5 5.5 3.5 9s-1.1 6.5-3.5 9c-2.4-2.5-3.5-5.5-3.5-9S9.6 5.5 12 3z"/></svg>',notes:'<svg viewBox="0 0 24 24"><path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5v4h4M9 12h7M9 16h7"/></svg>',calculator:'<svg viewBox="0 0 24 24"><rect x="4" y="2.5" width="16" height="19" rx="3"/><path d="M7.5 6h9M8 11h.01M12 11h.01M16 11h.01M8 16h.01M12 16h.01M16 16h.01"/></svg>',settings:'<svg viewBox="0 0 24 24"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/><path d="m19.4 13.5 1.1.9-1.5 2.6-1.4-.5a7.8 7.8 0 0 1-1.6.9l-.3 1.5h-3l-.3-1.5a7.8 7.8 0 0 1-1.6-.9l-1.4.5-1.5-2.6 1.1-.9a7 7 0 0 1 0-1.8l-1.1-.9 1.5-2.6 1.4.5a7.8 7.8 0 0 1 1.6-.9l.3-1.5h3l.3 1.5a7.8 7.8 0 0 1 1.6.9l1.4-.5 1.5 2.6-1.1.9a7 7 0 0 1 0 1.8z" transform="translate(-1 -1)"/></svg>',about:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>'};
document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=ICONS[el.dataset.icon]||''});
function openApp(id){if(id==='launcher'){launcher.classList.toggle('hidden');quick.classList.add('hidden');return}const app=APP_REGISTRY.find(item=>item.id===id);if(!app)return;launcher.classList.add('hidden');quick.classList.add('hidden');createWindow(app,layer);document.querySelector('#activeAppLabel').textContent=app.name}
function renderApps(filter=''){grid.innerHTML='';APP_REGISTRY.filter(app=>app.name.toLowerCase().includes(filter.toLowerCase())).forEach(app=>{const b=document.createElement('button');b.className='app-tile';b.innerHTML='<span class="app-icon '+app.iconClass+'">'+(ICONS[app.id]||ICONS.about)+'</span><span>'+app.name+'</span>';b.addEventListener('click',()=>openApp(app.id));grid.append(b)})}
document.addEventListener('click',event=>{const target=event.target.closest('[data-open]');if(target)openApp(target.dataset.open)});
document.querySelector('#brandMenu').addEventListener('click',()=>openApp('launcher'));
document.querySelector('#quickSettings').addEventListener('click',()=>{quick.classList.toggle('hidden');launcher.classList.add('hidden')});
document.querySelector('#toggleTheme').addEventListener('click',()=>{document.body.classList.toggle('light-mode');toast('Appearance updated')});
document.querySelector('#changeWallpaper').addEventListener('click',()=>{document.querySelector('.desktop').classList.toggle('alternate-wallpaper');document.querySelector('.desktop').style.background='radial-gradient(ellipse at 75% 15%,#a34c2d 0,transparent 36%),linear-gradient(135deg,#17131e,#39222b)';toast('Wallpaper refreshed')});
document.querySelector('#showAbout').addEventListener('click',()=>openApp('about'));
search.addEventListener('input',()=>renderApps(search.value));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){launcher.classList.add('hidden');quick.classList.add('hidden')}})
renderApps();initClock();initSetup();
window.RohanOS={openApp,toast};