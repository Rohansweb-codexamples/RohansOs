import { glyph } from '../../src/system/icons.js';
import { cloudGetMfaAssurance } from '../../src/system/cloud.js';
export const nexoraApp = {
  id:'nexora', name:'Nexora', icon:'apps', width:1180, height:780,
  render(root){
    root.innerHTML='<div style="height:100%;display:flex;flex-direction:column;background:#f5f7fb"><div style="height:42px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;background:#fff;border-bottom:1px solid #e5eaf1;font:600 11px Inter;color:#53647a"><span>'+glyph('apps')+' Nexora workspace</span><button id="nexoraOpenFull" style="border:0;background:#fff0df;color:#b65020;padding:7px 11px;border-radius:8px;font:700 10px Inter;cursor:pointer">Open in browser</button></div><iframe title="Nexora workspace" style="width:100%;height:100%;border:0" allow="clipboard-read; clipboard-write" src="'+new URL('../../account.html?return=nexora&mfa=required',import.meta.url).href+'"></iframe></div>';
    const frame=root.querySelector('iframe');
    const workspace=new URL('../../nexora.html',import.meta.url).href;
    const account=new URL('../../account.html?return=nexora&mfa=required',import.meta.url).href;
    cloudGetMfaAssurance().then(level=>{if(level.nextLevel!=='aal2'||level.currentLevel==='aal2')frame.src=workspace;}).catch(()=>{frame.src=account;});
    root.querySelector('#nexoraOpenFull').onclick=()=>window.open(frame.src||account,'_blank','noopener');
  }
};