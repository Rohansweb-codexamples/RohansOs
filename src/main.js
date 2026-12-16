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

function openApp(id){if(id==='launcher'){launcher.classList.toggle('hidden');quick.classList.add('hidden');return}const app=APP_REGISTRY.find(item=>item.id===id);if(!app)return;launcher.classList.add('hidden');quick.classList.add('hidden');createWindow(app,layer);document.querySelector('#activeAppLabel').textContent=app.name}
function renderApps(filter=''){grid.innerHTML='';APP_REGISTRY.filter(app=>app.name.toLowerCase().includes(filter.toLowerCase())).forEach(app=>{const b=document.createElement('button');b.className='app-tile';b.innerHTML='<span class="app-icon '+app.iconClass+'">'+app.symbol+'</span><span>'+app.name+'</span>';b.addEventListener('click',()=>openApp(app.id));grid.append(b)})}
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