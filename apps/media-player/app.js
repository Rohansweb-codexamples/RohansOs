import { VFS, subscribeFs } from '../../src/system/fs.js';
import { glyph } from '../../src/system/icons.js';
import { chooseFile, toast } from '../../src/system/ui.js';
import { cloudConfigured, cloudListBusinessMemberships, cloudListWorkspaceFiles, cloudWorkspaceFileUrl } from '../../src/system/cloud.js';

const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm|mp4)$/i;
const isAudio = item => item?.kind === 'audio' || AUDIO_EXT.test(item?.name || '');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const formatTime = value => {
  if (!Number.isFinite(value)) return '0:00';
  const n = Math.max(0, Math.floor(value));
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
};

export const mediaPlayerApp = {
  id: 'media-player', name: 'Media Player', icon: 'music', width: 1040, height: 700,
  render(root, api) {
    let queue = [], current = -1, sourceTab = 'files', shuffle = false, repeat = false, businessList = [];
    let objectUrls = [], activeUrl = '';
    root.innerHTML = `
      <div class="ro-media">
        <style>
          .ro-media{height:100%;min-height:0;display:flex;flex-direction:column;background:var(--window-body,#10131d);color:var(--text,#eef2f8);font:13px Inter,system-ui,sans-serif}
          .ro-media *{box-sizing:border-box}.ro-media button{font:inherit;cursor:pointer;color:inherit}
          .mp-top{height:54px;display:flex;align-items:center;gap:12px;padding:0 18px;border-bottom:1px solid var(--border,rgba(255,255,255,.1));flex:none}
          .mp-brand{display:flex;align-items:center;gap:10px;font-weight:750;font-size:14px}.mp-brand .glyph{color:var(--accent,#f28a55)}
          .mp-top small{color:var(--muted,#8d98aa);font-size:11px}.mp-spacer{flex:1}
          .mp-layout{display:grid;grid-template-columns:220px minmax(0,1fr);flex:1;min-height:0}
          .mp-side{padding:16px 12px;border-right:1px solid var(--border,rgba(255,255,255,.1));overflow:auto}
          .mp-label{padding:8px 10px;color:var(--muted,#8d98aa);font-size:10px;font-weight:800;letter-spacing:1.1px;text-transform:uppercase}
          .mp-nav{width:100%;display:flex;align-items:center;gap:10px;padding:11px 12px;margin:2px 0;border:0;border-radius:11px;background:transparent;text-align:left}
          .mp-nav.active,.mp-nav:hover{background:var(--active,rgba(255,140,80,.14));color:var(--accent,#f28a55)}
          .mp-content{min-width:0;min-height:0;display:flex;flex-direction:column}
          .mp-toolbar{height:58px;display:flex;align-items:center;gap:9px;padding:0 20px;border-bottom:1px solid var(--border,rgba(255,255,255,.1));flex:none}
          .mp-toolbar h2{font-size:16px;margin:0}.mp-btn{border:1px solid var(--border,rgba(255,255,255,.12));background:var(--glass,rgba(255,255,255,.05));padding:8px 12px;border-radius:10px}
          .mp-btn.primary{background:var(--accent,#f28a55);color:#241711;border-color:transparent;font-weight:750}
          .mp-list{padding:12px 18px;overflow:auto;flex:1;min-height:0}
          .mp-track{display:grid;grid-template-columns:38px minmax(0,1fr) auto;align-items:center;gap:12px;padding:10px;border-radius:12px;border:1px solid transparent}
          .mp-track:hover{background:var(--hover,rgba(255,255,255,.05))}.mp-track.active{background:var(--active,rgba(255,140,80,.13));border-color:var(--border-strong,rgba(255,140,80,.2))}
          .mp-track button{border:0;background:transparent;text-align:left;min-width:0}.mp-track b,.mp-track small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mp-track small{color:var(--muted,#8d98aa);font-size:11px;margin-top:4px}
          .mp-art{width:36px;height:36px;display:grid;place-items:center;border-radius:10px;background:linear-gradient(140deg,#f4a46f,#9b5bc0);color:white}
          .mp-empty{height:100%;min-height:180px;display:grid;place-content:center;justify-items:center;text-align:center;color:var(--muted,#8d98aa);gap:10px}.mp-empty .glyph{width:42px;height:42px;opacity:.55}
          .mp-player{padding:16px 20px 14px;border-top:1px solid var(--border,rgba(255,255,255,.1));background:var(--glass,rgba(255,255,255,.035));flex:none}
          .mp-now{display:grid;grid-template-columns:42px minmax(0,1fr) auto;align-items:center;gap:12px;margin-bottom:12px}
          .mp-now b,.mp-now small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mp-now small{font-size:11px;color:var(--muted,#8d98aa);margin-top:3px}
          .mp-controls{display:flex;justify-content:center;align-items:center;gap:12px;margin:6px 0 10px}
          .mp-control{width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:50%;background:transparent}
          .mp-control:hover,.mp-control.on{background:var(--active,rgba(255,140,80,.15));color:var(--accent,#f28a55)}
          .mp-control.play{width:46px;height:46px;background:var(--accent,#f28a55);color:#241711}
          .mp-progress{display:grid;grid-template-columns:42px minmax(0,1fr) 42px;align-items:center;gap:10px;color:var(--muted,#8d98aa);font-size:10px}
          .mp-progress input{width:100%;accent-color:var(--accent,#f28a55)}.mp-volume{display:flex;align-items:center;gap:8px}.mp-volume input{width:88px;accent-color:var(--accent,#f28a55)}
          .mp-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px;color:var(--muted,#8d98aa);font-size:10px}
          @media(max-width:680px){.mp-layout{grid-template-columns:1fr}.mp-side{display:flex;gap:5px;overflow:auto;padding:8px;border-right:0;border-bottom:1px solid var(--border,rgba(255,255,255,.1))}.mp-label{display:none}.mp-nav{white-space:nowrap;width:auto}.mp-track{grid-template-columns:34px minmax(0,1fr)}.mp-track>small{display:none}.mp-top small{display:none}.mp-footer{flex-wrap:wrap}.mp-volume input{width:65px}}
        </style>
        <header class="mp-top"><div class="mp-brand">${glyph('music')}<span>Media Player</span></div><small>Music from your PC and Nexora workspace</small><span class="mp-spacer"></span><button class="mp-btn" id="mpUpgrade">${glyph('download')} Install Plus</button><button class="mp-btn primary" id="mpOpen">${glyph('open')} Open music</button><input id="mpPicker" type="file" accept="audio/*" multiple hidden></header>
        <div class="mp-layout">
          <aside class="mp-side"><div class="mp-label">Library</div>
            <button class="mp-nav active" data-source="files">${glyph('music')} This device</button>
            <button class="mp-nav" data-source="business">${glyph('cloud')} Business Hub</button>
            <button class="mp-nav" data-source="queue">${glyph('list')} Now playing</button>
          </aside>
          <section class="mp-content">
            <div class="mp-toolbar"><h2 id="mpHeading">Music on this device</h2><span class="mp-spacer"></span><button class="mp-btn" id="mpRefresh">${glyph('refresh')} Refresh</button></div>
            <div class="mp-list" id="mpList"><div class="mp-empty">${glyph('music')}<b>Your music library</b><span>Open music files or browse your Music folder.</span><button class="mp-btn primary" id="mpEmptyOpen">Open music</button></div></div>
            <div class="mp-player">
              <div class="mp-now"><div class="mp-art">${glyph('music')}</div><div><b id="mpTitle">Nothing playing</b><small id="mpArtist">Choose a track to get started</small></div><div class="mp-volume">${glyph('volume')}<input id="mpVolume" type="range" min="0" max="1" step=".01" value=".8"></div></div>
              <div class="mp-controls"><button class="mp-control" id="mpShuffle" title="Shuffle">${glyph('shuffle')}</button><button class="mp-control" id="mpPrev" title="Previous">${glyph('arrowLeft')}</button><button class="mp-control play" id="mpPlay" title="Play">${glyph('play')}</button><button class="mp-control" id="mpNext" title="Next">${glyph('arrowRight')}</button><button class="mp-control" id="mpRepeat" title="Repeat">${glyph('refresh')}</button></div>
              <div class="mp-progress"><span id="mpElapsed">0:00</span><input id="mpSeek" type="range" min="0" max="1000" value="0"><span id="mpDuration">0:00</span></div>
              <div class="mp-footer"><span id="mpSourceNote">Ready to play</span><span>MP3 · M4A · WAV · OGG · FLAC · AAC</span></div>
              <audio id="mpAudio" preload="metadata"></audio>
            </div>
          </section>
        </div>
      </div>`;
    const $ = id => root.querySelector('#'+id), audio=$('mpAudio'), list=$('mpList');
    const localTracks = () => Object.values(VFS.get('music') ? VFS.children('music') : {}).filter(isAudio);
    function allLocalTracks() {
      const all=[]; const walk=id=>VFS.children(id).forEach(item=>{if(item.type==='folder')walk(item.id);else if(isAudio(item))all.push(item);});
      walk('root'); return all;
    }
    function releaseUrl(){ if(activeUrl.startsWith('blob:')) URL.revokeObjectURL(activeUrl); activeUrl=''; }
    function renderList(){
      $('mpHeading').textContent=sourceTab==='business'?'Business Hub music':sourceTab==='queue'?'Now playing':'Music on this device';
      const rows=sourceTab==='business'?businessList:sourceTab==='queue'?queue:allLocalTracks();
      if(!rows.length){list.innerHTML='<div class="mp-empty">'+glyph('music')+'<b>No music found</b><span>'+(sourceTab==='business'?'No audio files found in your available business workspaces.':'Add music to your Music folder or choose Open music.')+'</span><button class="mp-btn primary" id="mpEmptyOpen">Open music</button></div>'; $('mpEmptyOpen')?.addEventListener('click',()=> $('mpPicker').click()); return;}
      list.innerHTML=rows.map((t,i)=>'<div class="mp-track'+(queue[current]?.id===t.id?' active':'')+'"><span class="mp-art">'+glyph('music')+'</span><button data-play="'+i+'"><b>'+esc(t.name)+'</b><small>'+esc(t.origin||'This device')+'</small></button><small>'+esc(t.metadata?.mimetype||t.kind||'Audio')+'</small></div>').join('');
      list.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>playFromList(Number(b.dataset.play),rows));
    }
    async function playFromList(index, rows){
      if(sourceTab==='business') {
        const item=rows[index]; if(!item)return;
        try{ const url=await cloudWorkspaceFileUrl(item.path); queue=rows.map(x=>({...x,remote:true})); current=index; await loadTrack(item,url); }
        catch(e){api.toast(e.message||'Could not open this business audio file.');}
      } else { queue=rows.map(x=>({...x,remote:false})); current=index; const item=queue[current]; if(item) await loadTrack(item,item.content); }
      renderList();
    }
    async function loadTrack(item,url){
      if(!url){api.toast('This audio file has no playable content.');return;}
      releaseUrl(); activeUrl=url; audio.src=url; audio.load();
      $('mpTitle').textContent=item.name.replace(/\.[^.]+$/,''); $('mpArtist').textContent=item.origin||'RohanOS music library';
      api.setTitle('Media Player — '+item.name); audio.play().then(()=>updatePlay()).catch(()=>{updatePlay();api.toast('Press Play to start this track.');});
    }
    function updatePlay(){ $('mpPlay').innerHTML=glyph(audio.paused?'play':'pause'); $('mpPlay').title=audio.paused?'Play':'Pause'; }
    function next(direction=1){
      if(!queue.length)return;
      if(shuffle&&direction>0&&queue.length>1){let n=current;while(n===current)n=Math.floor(Math.random()*queue.length);current=n;}
      else current=(current+direction+queue.length)%queue.length;
      const item=queue[current];
      if(item.remote) cloudWorkspaceFileUrl(item.path).then(url=>loadTrack(item,url)).catch(e=>api.toast(e.message));
      else loadTrack(item,item.content);
      renderList();
    }
    $('mpPlay').onclick=()=>{if(!audio.src){if(sourceTab==='files'&&allLocalTracks().length)playFromList(0,allLocalTracks());else $('mpPicker').click();return;} if(audio.paused)audio.play().catch(()=>{});else audio.pause();updatePlay();};
    $('mpPrev').onclick=()=>next(-1);$('mpNext').onclick=()=>next(1);
    $('mpShuffle').onclick=()=>{shuffle=!shuffle;$('mpShuffle').classList.toggle('on',shuffle);};
    $('mpRepeat').onclick=()=>{repeat=!repeat;$('mpRepeat').classList.toggle('on',repeat);audio.loop=repeat;};
    $('mpVolume').oninput=e=>audio.volume=Number(e.target.value);
    $('mpSeek').oninput=e=>{if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=audio.duration*Number(e.target.value)/1000;};
    audio.volume=.8;
    audio.addEventListener('timeupdate',()=>{$('mpElapsed').textContent=formatTime(audio.currentTime);$('mpDuration').textContent=formatTime(audio.duration);$('mpSeek').value=audio.duration?Math.round(audio.currentTime/audio.duration*1000):0;});
    audio.addEventListener('play',updatePlay);audio.addEventListener('pause',updatePlay);
    audio.addEventListener('ended',()=>{if(!repeat)next(1);});
    function openPicker(){ $('mpPicker').click(); }
    $('mpOpen').onclick=openPicker;$('mpEmptyOpen').onclick=openPicker;
    $('mpPicker').onchange=async e=>{
      const files=[...(e.target.files||[])];e.target.value='';
      if(!files.length)return;
      queue=files.map((file,i)=>({id:'picked-'+i+'-'+Date.now(),name:file.name,origin:'Opened from this device',content:URL.createObjectURL(file),kind:'audio',temporary:true}));
      queue.forEach(item=>{if(item.content.startsWith('blob:'))objectUrls.push(item.content);});
      current=0;sourceTab='queue';root.querySelectorAll('[data-source]').forEach(b=>b.classList.toggle('active',b.dataset.source==='queue'));
      await loadTrack(queue[0],queue[0].content);renderList();
    };
    async function loadBusiness(){
      if(!cloudConfigured()){businessList=[];api.toast('Connect your Nexora account to browse Business Hub files.');renderList();return;}
      try{
        const memberships=await cloudListBusinessMemberships();
        const sources=[{id:null,name:'Personal Nexora files'},...memberships.map(m=>({id:m.business_id,name:m.nexora_businesses?.name||'Business workspace'}))];
        const results=await Promise.all(sources.map(async source=>{
          const files=await cloudListWorkspaceFiles(source.id);
          return files.filter(file=>AUDIO_EXT.test(file.name||'')).map(file=>({...file,id:file.path,origin:source.name,remote:true,metadata:file.metadata||{}}));
        }));
        businessList=results.flat();renderList();
      }catch(e){api.toast(e.message||'Could not load Business Hub music.');businessList=[];renderList();}
    }
    root.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>{
      sourceTab=b.dataset.source;root.querySelectorAll('[data-source]').forEach(x=>x.classList.toggle('active',x===b));
      if(sourceTab==='business')loadBusiness();else renderList();
    });
    $('mpRefresh').onclick=()=>sourceTab==='business'?loadBusiness():renderList();
    function makePlusPackage(){
      const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Media Player Plus</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(circle at 80% 10%,#653b73,transparent 35%),linear-gradient(135deg,#11182c,#24213b);color:#f8f6ff;font:15px system-ui;display:grid;place-items:center;padding:24px}.player{width:min(760px,100%);padding:32px;border:1px solid #ffffff24;border-radius:28px;background:#ffffff12;backdrop-filter:blur(24px);box-shadow:0 30px 90px #0006}.eyebrow{color:#ffb17b;font-size:11px;letter-spacing:2px;font-weight:800}.disc{width:170px;height:170px;border-radius:50%;margin:24px auto;background:repeating-radial-gradient(circle,#171a2b 0 5px,#272d46 6px 8px);display:grid;place-items:center;animation:spin 8s linear infinite;animation-play-state:paused}.disc:after{content:"";width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#ffb27a,#d66b77);box-shadow:0 0 0 8px #11182c}@keyframes spin{to{transform:rotate(360deg)}}h1{text-align:center;font-size:28px;margin:0}p{text-align:center;color:#b5bdd0}input[type=range]{width:100%;accent-color:#ff9b68}button{border:0;border-radius:13px;padding:12px 17px;background:#ff9d6b;color:#24182a;font-weight:750;cursor:pointer}.actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:18px 0}.muted{background:#ffffff18;color:#fff}audio{width:100%}</style></head><body><main class="player"><div class="eyebrow">NEXORA · MEDIA PLAYER PLUS</div><div class="disc" id="disc"></div><h1 id="title">Your music, your space</h1><p id="sub">A focused player with a full-screen listening view.</p><div class="actions"><label class="muted" style="padding:12px 17px;border-radius:13px;cursor:pointer">Open music<input id="file" type="file" accept="audio/*" multiple hidden></label><button id="play">Play</button><button id="prev" class="muted">Previous</button><button id="next" class="muted">Next</button></div><audio id="audio" controls></audio><p id="status">Choose audio files to build your listening queue.</p><div id="queue"></div></main><script>const a=document.querySelector("#audio"),f=document.querySelector("#file"),q=[];let i=0;function load(){if(!q.length)return;a.src=URL.createObjectURL(q[i]);document.querySelector("#title").textContent=q[i].name;document.querySelector("#sub").textContent=(i+1)+" of "+q.length+" tracks";document.querySelector("#disc").style.animationPlayState="running";a.play().catch(()=>{});document.querySelector("#queue").textContent=q.map((x,n)=>(n===i?"▶ ":"")+x.name).join(" · ")}f.onchange=()=>{q.splice(0,q.length,...f.files);i=0;load()};document.querySelector("#play").onclick=()=>a.paused?a.play():a.pause();document.querySelector("#prev").onclick=()=>{i=(i-1+q.length)%q.length;load()};document.querySelector("#next").onclick=()=>{i=(i+1)%q.length;load()};a.onended=()=>{i=(i+1)%q.length;load()};</script></body></html>';
      return {format:'nexora-app',packageVersion:1,name:'Media Player Plus',slug:'media-player-plus',kind:'app',metadata:{description:'An expanded, immersive music player with a vinyl-inspired listening screen and multi-track queue.',creator:'RohanOS',version:'1.0.0',icon:'music',permissions:{}},files:{html,css:'',js:''},publisher:'RohanOS',createdWith:'RohanOS Media Player'};
    }
    $('mpUpgrade').onclick=()=>{
      const pack=makePlusPackage();const file=VFS.create('downloads',{name:'media-player-plus.nexapp',type:'file',kind:'package',content:JSON.stringify(pack)});
      api.toast('Media Player Plus package added to Downloads. Opening the installer.');
      api.openApp('app-store',{packageFileId:file.id});
    };
    const off=subscribeFs(()=>{if(sourceTab==='files')renderList();});
    api.onClose(()=>{off();audio.pause();releaseUrl();objectUrls.forEach(url=>URL.revokeObjectURL(url));});
    api.onReopen=()=>{renderList();};
    renderList();
  }
};
