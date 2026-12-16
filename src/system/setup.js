const KEY='rohanos-setup-complete-v1';
const overlay=document.querySelector('#setupOverlay');
const content=document.querySelector('#setupContent');
const stepLabel=document.querySelector('#setupStep');
const next=document.querySelector('#setupNext');
const back=document.querySelector('#setupBack');
let step=0;
const steps=[
 {label:'1 of 3',button:'Get started',title:'A fresh start.',body:'Welcome to your new RohanOS device. Let’s get a few things ready before you reach the desktop.',art:'<div class="setup-orb"><span>R</span></div>'},
 {label:'2 of 3',button:'Use this connection',title:'Let’s check your network.',body:'RohanOS will use the network connection your device is already using. It will not scan for other Wi-Fi networks or change your Wi-Fi settings.',art:'<div class="wifi-illustration"><span class="wifi-symbol">◔</span><span class="wifi-dot"></span></div><div class="network-status" id="networkStatus"><span class="status-dot"></span><span>Checking current connection…</span></div><p class="setup-note">For privacy, websites cannot see your Wi-Fi name or password. Your device controls the actual Wi-Fi connection.</p>'},
 {label:'3 of 3',button:'Finish setup',title:'You’re all set.',body:'Your RohanOS desktop is ready. You can open your apps from the launcher or the dock.',art:'<div class="ready-art"><div class="ready-window"><i></i><i></i><i></i><b>R</b></div></div>'}
];
function networkInfo(){
 const status=document.querySelector('#networkStatus');
 if(!status)return;
 const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 const online=navigator.onLine;
 const wifi=connection?.type==='wifi';
 const label=!online?'No internet connection detected':wifi?'This device is using Wi-Fi': 'This device is online';
 const detail=!online?'You can finish setup, then connect your device using its normal Wi-Fi controls.':wifi?'Using the Wi-Fi connection already selected on this device.':'Using the device’s existing network connection.';
 status.innerHTML='<span class="status-dot '+(online?'online':'offline')+'"></span><span><strong>'+label+'</strong><small>'+detail+'</small></span>';
}
function render(){
 const s=steps[step];stepLabel.textContent=s.label;content.innerHTML='<div class="setup-art">'+s.art+'</div><div class="setup-copy"><div class="setup-eyebrow">WELCOME TO ROHANOS</div><h1>'+s.title+'</h1><p>'+s.body+'</p></div>';
 next.textContent=s.button;back.classList.toggle('hidden',step===0);
 if(step===1)networkInfo();
}
function finish(){localStorage.setItem(KEY,'yes');overlay.classList.add('hidden');document.body.classList.remove('setup-active')}
export function initSetup(){
 if(localStorage.getItem(KEY)==='yes')return;
 document.body.classList.add('setup-active');overlay.classList.remove('hidden');render();
 next.addEventListener('click',()=>{if(step<2){step++;render()}else finish()});
 back.addEventListener('click',()=>{if(step>0){step--;render()}});
 window.addEventListener('online',networkInfo);window.addEventListener('offline',networkInfo);
}
