import { glyph } from '../../src/system/icons.js';
import {
  cloudConfigured, cloudUser, cloudListBusinessMemberships, cloudListWorkspaceFiles,
  cloudWorkspaceFileUrl, cloudUploadWorkspaceFile, cloudListWorkItems, cloudSaveWorkItem
} from '../../src/system/cloud.js';

const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm|mp4)$/i;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time = value => { if (!Number.isFinite(value)) return '0:00'; const n=Math.max(0,Math.floor(value)); return Math.floor(n/60)+':'+String(n%60).padStart(2,'0'); };

export const mediaPlayerApp = {
  id:'media-player', name:'Media Player', icon:'music', width:1120, height:760,
  render(root, api) {
    let user=null, tracks=[], queue=[], current=-1, view='library', shuffle=false, repeat=false, playlists=[], currentPlaylist=null, activeUrl='', loadToken=0;
    root.innerHTML=`
      <div class="nmp">
        <style>
          .nmp{height:100%;min-height:0;display:flex;flex-direction:column;background:#11131a;color:#f6f3ef;font:13px Inter,system-ui,sans-serif;overflow:hidden}
          .nmp *{box-sizing:border-box}.nmp button{font:inherit;cursor:pointer}
          .nmp-head{height:64px;display:flex;align-items:center;padding:0 22px;gap:13px;border-bottom:1px solid #ffffff12;flex:none}
          .nmp-mark{width:35px;height:35px;border-radius:12px;background:linear-gradient(145deg,#ffb36b,#ec7138);display:grid;place-items:center;color:#26170f}
          .nmp-brand{font-size:15px;font-weight:850;letter-spacing:-.03em}.nmp-sub{font-size:11px;color:#9398a5;margin-top:3px}.nmp-grow{flex:1}
          .nmp-btn{border:1px solid #ffffff20;border-radius:11px;padding:10px 14px;background:#ffffff0c;color:#f8f5f0;font-weight:650}.nmp-btn.primary{background:#ff9b5d;border-color:transparent;color:#24160f}
          .nmp-layout{display:grid;grid-template-columns:210px minmax(0,1fr);min-height:0;flex:1}
          .nmp-side{padding:20px 13px;border-right:1px solid #ffffff12;display:flex;flex-direction:column;gap:5px;overflow:auto}
          .nmp-section{padding:8px 11px 5px;color:#777f8d;font-size:10px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}
          .nmp-nav{border:0;background:transparent;color:#bfc2cb;text-align:left;border-radius:10px;padding:11px 12px;display:flex;align-items:center;gap:11px}.nmp-nav.active,.nmp-nav:hover{background:#ffffff12;color:#ffad77}
          .nmp-main{min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
          .nmp-toolbar{height:66px;display:flex;align-items:center;padding:0 24px;gap:12px;flex:none}
          .nmp-toolbar h2{font-size:19px;letter-spacing:-.04em;margin:0}.nmp-search{width:min(310px,40%);background:#ffffff0c;border:1px solid #ffffff18;border-radius:11px;padding:10px 13px;color:white;outline:none}
          .nmp-scroll{min-height:0;overflow:auto;padding:0 24px 24px;flex:1}
          .nmp-hero{display:grid;grid-template-columns:190px minmax(0,1fr);gap:24px;align-items:center;padding:22px;border:1px solid #ffffff13;border-radius:20px;background:radial-gradient(circle at 10% 20%,#71462f66,transparent 45%),linear-gradient(125deg,#24232a,#191a22);margin-bottom:22px}
          .nmp-cover{aspect-ratio:1;border-radius:16px;background:linear-gradient(145deg,#f8bd82,#9d594b 48%,#342b46);display:grid;place-items:center;color:#fff;box-shadow:0 16px 40px #0005}.nmp-cover .glyph{width:62px;height:62px}
          .nmp-kicker{color:#ffb17c;font-size:10px;letter-spacing:.16em;font-weight:850;text-transform:uppercase}.nmp-hero h3{font-size:clamp(23px,3vw,36px);line-height:1.08;letter-spacing:-.055em;margin:10px 0}.nmp-hero p{color:#a7a8b2;line-height:1.6;margin:0 0 16px}
          .nmp-list{border-top:1px solid #ffffff12}.nmp-row{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:13px;align-items:center;padding:11px 10px;border-bottom:1px solid #ffffff0b;border-radius:9px}.nmp-row:hover,.nmp-row.active{background:#ffffff0b}
          .nmp-thumb{width:36px;height:36px;border-radius:9px;background:linear-gradient(145deg,#eaa46e,#815d83);display:grid;place-items:center;color:#201610}
          .nmp-track{min-width:0;border:0;background:none;color:#f6f2ee;text-align:left;padding:0}.nmp-track b,.nmp-track small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nmp-track small{font-size:11px;color:#9297a3;margin-top:4px}.nmp-meta{color:#9297a3;font-size:11px}
          .nmp-empty{min-height:250px;display:grid;place-content:center;justify-items:center;text-align:center;gap:11px;color:#a1a5af}.nmp-empty h3{color:#f4f0eb;margin:0;font-size:18px}.nmp-empty p{margin:0;max-width:360px;line-height:1.6}
          .nmp-player{flex:none;border-top:1px solid #ffffff16;background:#191a21;padding:12px 20px 14px;display:grid;grid-template-columns:minmax(140px,1fr) minmax(240px,1.5fr) minmax(120px,1fr);align-items:center;gap:18px}
          .nmp-playing{display:flex;align-items:center;gap:11px;min-width:0}.nmp-playing .nmp-thumb{width:44px;height:44px;flex:none}.nmp-playing b,.nmp-playing small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nmp-playing small{color:#969aa4;font-size:11px;margin-top:4px}
          .nmp-center{display:grid;gap:8px}.nmp-controls{display:flex;justify-content:center;align-items:center;gap:13px}.nmp-control{width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:#c9c9ce;display:grid;place-items:center}.nmp-control.on{color:#ffae79}.nmp-control.play{width:39px;height:39px;background:#ff9b5d;color:#21140e}
          .nmp-progress{display:grid;grid-template-columns:36px minmax(0,1fr) 36px;gap:9px;align-items:center;color:#9297a3;font-size:10px}.nmp-progress input{width:100%;accent-color:#ff9b5d}
          .nmp-right{display:flex;justify-content:flex-end;align-items:center;gap:9px;color:#9da1aa}.nmp-right input{width:80px;accent-color:#ff9b5d}
          .nmp-playlist{display:flex;gap:9px;flex-wrap:wrap;margin:0 0 18px}.nmp-chip{border:1px solid #ffffff1d;background:#ffffff0b;color:#e8e4df;padding:8px 12px;border-radius:99px}
          @media(max-width:720px){.nmp-layout{grid-template-columns:1fr}.nmp-side{flex-direction:row;overflow:auto;padding:8px;border-right:0;border-bottom:1px solid #ffffff12}.nmp-section{display:none}.nmp-nav{white-space:nowrap}.nmp-toolbar{padding:0 14px}.nmp-scroll{padding:0 14px 18px}.nmp-hero{grid-template-columns:100px minmax(0,1fr);padding:13px;gap:14px}.nmp-player{grid-template-columns:1fr;gap:8px}.nmp-playing{display:none}.nmp-right{justify-content:center}.nmp-head{padding:0 12px}.nmp-sub{display:none}}
        </style>
        <header class="nmp-head"><div class="nmp-mark">${glyph('music')}</div><div><div class="nmp-brand">RohanOS Music</div><div class="nmp-sub">Your Nexora music library</div></div><span class="nmp-grow"></span><button class="nmp-btn" id="nmpRefresh">Refresh library</button><button class="nmp-btn primary" id="nmpImport">Import music</button><input id="nmpFiles" type="file" accept="audio/*" multiple hidden></header>
        <div class="nmp-layout"><aside class="nmp-side"><div class="nmp-section">Your library</div>
          <button class="nmp-nav active" data-view="library">${glyph('music')} Music library</button><button class="nmp-nav" data-view="playlists">${glyph('list')} Playlists</button><button class="nmp-nav" data-view="queue">${glyph('queue')} Playing queue</button>
          <div class="nmp-section">Nexora storage</div><button class="nmp-nav" data-view="personal">${glyph('cloud')} My Nexora files</button><button class="nmp-nav" data-view="business">${glyph('building')} Business Hub</button>
          <div style="margin-top:auto;padding:12px;color:#818692;font-size:10px;line-height:1.6">Music you import is uploaded to your private Nexora account. It is available when you sign in on another device.</div>
        </aside><main class="nmp-main"><div class="nmp-toolbar"><h2 id="nmpHeading">Your music</h2><span class="nmp-grow"></span><input class="nmp-search" id="nmpSearch" placeholder="Search your music"></div><div class="nmp-scroll" id="nmpContent"></div></main></div>
        <footer class="nmp-player"><div class="nmp-playing"><div class="nmp-thumb">${glyph('music')}</div><div><b id="nmpTitle">Nothing playing</b><small id="nmpArtist">Choose a song from your library</small></div></div>
          <div class="nmp-center"><div class="nmp-controls"><button class="nmp-control" id="nmpShuffle" title="Shuffle">${glyph('shuffle')}</button><button class="nmp-control" id="nmpPrev" title="Previous">${glyph('skip-back')}</button><button class="nmp-control play" id="nmpPlay" title="Play">${glyph('play')}</button><button class="nmp-control" id="nmpNext" title="Next">${glyph('skip-forward')}</button><button class="nmp-control" id="nmpRepeat" title="Repeat">${glyph('repeat')}</button></div><div class="nmp-progress"><span id="nmpElapsed">0:00</span><input id="nmpSeek" type="range" min="0" max="1000" value="0"><span id="nmpDuration">0:00</span></div></div>
          <div class="nmp-right">${glyph('volume')}<input id="nmpVolume" type="range" min="0" max="1" step=".01" value=".8"></div><audio id="nmpAudio" preload="metadata"></audio></footer>
      </div>`;
    const $=id=>root.querySelector('#'+id), audio=$('nmpAudio'), content=$('nmpContent');
    function release(){if(activeUrl.startsWith('blob:'))URL.revokeObjectURL(activeUrl);activeUrl='';}
    function setView(next){view=next;root.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('nmpHeading').textContent=({library:'Your music',playlists:'Your playlists',queue:'Playing queue',personal:'My Nexora files',business:'Business Hub'})[view];render();}
    function empty(title,desc,action=''){content.innerHTML='<div class="nmp-empty"><div class="nmp-mark">'+glyph('music')+'</div><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p>'+action+'</div>';content.querySelector('[data-action]')?.addEventListener('click',()=>$(content.querySelector('[data-action]').dataset.action).click());}
    function render(){
      const q=$('nmpSearch').value.trim().toLowerCase();
      if(view==='playlists'){content.innerHTML='<div class="nmp-playlist">'+playlists.map((p,i)=>'<button class="nmp-chip" data-list="'+i+'">'+esc(p.title)+'</button>').join('')+'<button class="nmp-chip" id="nmpNewPlaylist">+ New playlist</button></div><div class="nmp-list">'+(currentPlaylist?.tracks||[]).map((t,i)=>row(t,i)).join('')+'</div>';content.querySelector('#nmpNewPlaylist')?.addEventListener('click',createPlaylist);content.querySelectorAll('[data-list]').forEach(b=>b.onclick=()=>{currentPlaylist=playlists[Number(b.dataset.list)];queue=currentPlaylist.tracks||[];current=0;render();});wireRows();return;}
      let rows=view==='queue'?queue:tracks.filter(t=>view==='business'?t.scope==='business':view==='personal'?t.scope==='personal':true);
      rows=rows.filter(t=>(t.name||'').toLowerCase().includes(q));
      if(!rows.length){empty('Your music library is ready','Import songs to your private Nexora storage, or browse audio already in your Nexora Files and Business Hub.','<button class="nmp-btn primary" data-action="nmpImport">Import music</button>');return;}
      content.innerHTML='<div class="nmp-hero"><div class="nmp-cover">'+glyph('music')+'</div><div><div class="nmp-kicker">NEXORA MUSIC LIBRARY</div><h3>'+(view==='business'?'Business Hub audio':view==='personal'?'Your Nexora files':view==='queue'?'Up next':'All your music')+'</h3><p>'+tracks.length+' tracks available in your account. Your imported music is stored privately in Nexora.</p><button class="nmp-btn primary" id="nmpPlayAll">Play all</button></div></div><div class="nmp-list">'+rows.map((t,i)=>row(t,i)).join('')+'</div>';
      $('nmpPlayAll')?.addEventListener('click',()=>{queue=rows;current=0;playCurrent();});
      wireRows();
    }
    function row(t,i){return '<div class="nmp-row '+(queue[current]?.path===t.path?'active':'')+'"><div class="nmp-thumb">'+glyph('music')+'</div><button class="nmp-track" data-track="'+i+'"><b>'+esc(t.name.replace(/\.[^.]+$/,''))+'</b><small>'+esc(t.origin||'Personal Nexora files')+'</small></button><span class="nmp-meta">'+esc(t.scope==='business'?'Business':'Personal')+'</span></div>';}
    function wireRows(){content.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>{let rows=view==='queue'?queue:view==='playlists'?(currentPlaylist?.tracks||[]):tracks.filter(t=>view==='business'?t.scope==='business':view==='personal'?t.scope==='personal':true).filter(t=>(t.name||'').toLowerCase().includes($('nmpSearch').value.trim().toLowerCase()));queue=rows;current=Number(b.dataset.track);playCurrent();});}
    async function playCurrent(){const item=queue[current];if(!item)return;const token=++loadToken;try{const url=await cloudWorkspaceFileUrl(item.path, 3600);if(token!==loadToken)return;release();activeUrl=url;audio.src=url;audio.load();$('nmpTitle').textContent=item.name.replace(/\.[^.]+$/,'');$('nmpArtist').textContent=item.origin||'Nexora Music';api.setTitle('RohanOS Music — '+item.name);audio.play().catch(()=>{});render();}catch(e){api.toast(e.message||'Could not play this file.');}}
    function step(direction){if(!queue.length)return;current=shuffle&&direction>0?Math.floor(Math.random()*queue.length):(current+direction+queue.length)%queue.length;playCurrent();}
    async function refresh(){const u=await cloudUser();if(!u)throw new Error('Sign in to Nexora before opening your music library.');user=u;const personal=await cloudListWorkspaceFiles();const memberships=await cloudListBusinessMemberships();const business=await Promise.all(memberships.map(async m=>(await cloudListWorkspaceFiles(m.business_id)).map(f=>({...f,scope:'business',origin:m.nexora_businesses?.name||'Business Hub'}))));tracks=[...personal.filter(f=>AUDIO_EXT.test(f.name||'')).map(f=>({...f,scope:'personal',origin:'My Nexora files'})),...business.flat().filter(f=>AUDIO_EXT.test(f.name||''))];const saved=await cloudListWorkItems();const library=saved.find(x=>x.kind==='app'&&x.title==='RohanOS Music Playlists');playlists=library?.content?.playlists||[];render();}
    async function importFiles(files){if(!files.length)return;const button=$('nmpImport');button.disabled=true;try{for(let i=0;i<files.length;i++){const file=files[i];if(!AUDIO_EXT.test(file.name))continue;await cloudUploadWorkspaceFile(file);}$('nmpFiles').value='';await refresh();api.toast('Music uploaded to your Nexora account.');}catch(e){api.toast(e.message||'Music upload failed.');}finally{button.disabled=false;}}
    async function createPlaylist(){const title=prompt('Name your playlist');if(!title?.trim())return;playlists.push({id:crypto.randomUUID(),title:title.trim().slice(0,60),tracks:[]});await savePlaylists();render();}
    async function savePlaylists(){const old=(await cloudListWorkItems()).find(x=>x.kind==='app'&&x.title==='RohanOS Music Playlists');await cloudSaveWorkItem({id:old?.id,kind:'app',title:'RohanOS Music Playlists',content:{playlists}});}
    $('nmpImport').onclick=()=>$('nmpFiles').click();$('nmpFiles').onchange=e=>importFiles([...(e.target.files||[])]);$('nmpRefresh').onclick=()=>refresh().catch(e=>api.toast(e.message));$('nmpPlay').onclick=()=>audio.src?(audio.paused?audio.play():audio.pause()):playCurrent();$('nmpPrev').onclick=()=>step(-1);$('nmpNext').onclick=()=>step(1);$('nmpShuffle').onclick=()=>{shuffle=!shuffle;$('nmpShuffle').classList.toggle('on',shuffle);};$('nmpRepeat').onclick=()=>{repeat=!repeat;audio.loop=repeat;$('nmpRepeat').classList.toggle('on',repeat);};$('nmpVolume').oninput=e=>audio.volume=Number(e.target.value);$('nmpSeek').oninput=e=>{if(audio.duration)audio.currentTime=audio.duration*Number(e.target.value)/1000;};$('nmpSearch').oninput=render;
    audio.volume=.8;audio.addEventListener('play',()=>$('nmpPlay').innerHTML=glyph('pause'));audio.addEventListener('pause',()=>$('nmpPlay').innerHTML=glyph('play'));audio.addEventListener('timeupdate',()=>{$('nmpElapsed').textContent=time(audio.currentTime);$('nmpDuration').textContent=time(audio.duration);$('nmpSeek').value=audio.duration?Math.round(audio.currentTime/audio.duration*1000):0;});audio.addEventListener('ended',()=>{if(!repeat)step(1);});
    root.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
    api.onClose(()=>{audio.pause();release();});
    cloudConfigured()?refresh().catch(e=>empty('Sign in to Nexora',e.message,'<button class="nmp-btn primary" data-action="nmpRefresh">Refresh after sign-in</button>')):empty('Nexora is not configured','Connect your Nexora account before using cloud music.');
  }
};
