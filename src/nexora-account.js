import { cloudConfigured, getCloudClient, cloudUser, cloudSignIn, cloudSignOut, cloudGetProfile, cloudUpdateAccount, cloudSendPasswordReset, cloudListWorkspaceFiles, cloudUploadWorkspaceFile, cloudWorkspaceFileUrl, cloudDeleteWorkspaceFile, cloudSetAccountPin, cloudRemoveAccountPin, cloudListMfaFactors, cloudEnrollTotp, cloudVerifyTotpEnrollment, cloudRemoveMfaFactor, cloudGetMfaAssurance, cloudChallengeMfa, cloudVerifyMfaChallenge } from './system/cloud.js';

const $ = selector => document.querySelector(selector);
const notice = $('#notice');
function tell(message, kind='info') { notice.textContent=message; notice.className='notice '+kind; notice.hidden=false; }
function busy(button, active, label) { if(active){button.dataset.label=button.textContent;button.disabled=true;button.textContent=label||'Please wait…';}else{button.disabled=false;button.textContent=button.dataset.label||button.textContent;} }
function showSignedOut(){ $('#loading').hidden=true; $('#accountContent').hidden=true; $('#signedOut').hidden=false; }
async function loadAccount(){
  $('#loading').hidden=false; $('#signedOut').hidden=true; $('#accountContent').hidden=true;
  if(!cloudConfigured()) throw new Error('Nexora cloud is not configured. Open RohanOS and check Developer Studio → Cloud & domains.');
  const user=await cloudUser();
  if(!user){showSignedOut();return;}
  $('#loading').hidden=true; $('#accountContent').hidden=false;
  $('#emailAddress').value=user.email||'';
  $('#sessionEmail').textContent=user.email||'';
  $('#displayName').value=user.user_metadata?.display_name||'';
  $('#avatar').textContent=(user.user_metadata?.display_name||user.email||'N').charAt(0).toUpperCase();
  $('#verifiedStatus').textContent=user.email_confirmed_at?'Email verified':'Verification pending';
  $('#verifiedStatus').classList.toggle('verified',!!user.email_confirmed_at);
  try { const profile=await cloudGetProfile(); if(profile?.display_name) $('#displayName').value=profile.display_name; } catch(error) { tell('Your account is open, but profile details could not be loaded: '+error.message,'warning'); }
  if(new URLSearchParams(location.search).get('reset')==='1') tell('Set your new Nexora password in Password and security below.','success');
  await checkMfaChallenge();
  loadAccountFiles().catch(error=>{const box=$('#accountFiles');if(box)box.textContent=error.message;});
  refreshMfa();
}
$('#loginButton').onclick=async()=>{
  const button=$('#loginButton'); busy(button,true,'Signing in…');
  try{await cloudSignIn($('#loginEmail').value,$('#loginPassword').value);$('#loginPassword').value='';await loadAccount();tell('You are signed in to Nexora.','success');}
  catch(error){tell(error.message,'error');}finally{busy(button,false);}
};
$('#resetFromLogin').onclick=async()=>{
  try{await cloudSendPasswordReset($('#loginEmail').value);tell('If that account exists, a password reset email has been sent.','success');}
  catch(error){tell(error.message,'error');}
};
$('#saveProfile').onclick=async()=>{
  const button=$('#saveProfile');busy(button,true,'Saving…');
  try{
    const name=$('#displayName').value.trim();
    await cloudUpdateAccount({displayName:name});
    const client=await getCloudClient(), user=await cloudUser();
    const {error}=await client.from('nexora_profiles').update({display_name:name}).eq('user_id',user.id);
    if(error) throw error;
    $('#avatar').textContent=(name||user.email||'N').charAt(0).toUpperCase();
    tell('Your profile has been updated.','success');
  }catch(error){tell(error.message,'error');}finally{busy(button,false);}
};
$('#changeEmail').onclick=async()=>{
  const button=$('#changeEmail');busy(button,true,'Sending confirmation…');
  try{await cloudUpdateAccount({email:$('#newEmail').value});$('#newEmail').value='';tell('A confirmation link has been sent to your new email address. Your sign-in email changes after you confirm it.','success');}
  catch(error){tell(error.message,'error');}finally{busy(button,false);}
};
$('#changePassword').onclick=async()=>{
  const password=$('#newPassword').value, confirm=$('#confirmPassword').value;
  if(password.length<8){tell('Use a password with at least 8 characters.','error');return;}
  if(password!==confirm){tell('The passwords do not match.','error');return;}
  const button=$('#changePassword');busy(button,true,'Updating password…');
  try{await cloudUpdateAccount({password});$('#newPassword').value='';$('#confirmPassword').value='';tell('Your Nexora password has been changed.','success');}
  catch(error){tell(error.message,'error');}finally{busy(button,false);}
};
$('#sendReset').onclick=async()=>{
  try{const user=await cloudUser();if(!user?.email)throw new Error('Sign in again to request a password reset.');await cloudSendPasswordReset(user.email);tell('A password reset link has been sent to your email.','success');}
  catch(error){tell(error.message,'error');}
};
$('#signOut').onclick=async()=>{
  try{await cloudSignOut();showSignedOut();tell('You have signed out.','success');}
  catch(error){tell(error.message,'error');}
};
try{await loadAccount();}catch(error){$('#loading').hidden=true;showSignedOut();tell(error.message,'error');}


async function loadAccountFiles(){
  const box=$('#accountFiles'); if(!box) return;
  const files=await cloudListWorkspaceFiles();
  box.innerHTML=files.map(file=>'<div class="account-file-row"><span>'+String(file.name).replace(/[&<>"]/g,'')+'</span><button type="button" data-file-download="'+file.path.replace(/["<>]/g,'')+'">Download</button><button type="button" data-file-delete="'+file.path.replace(/["<>]/g,'')+'">Delete</button></div>').join('')||'<p class="hint">No files uploaded yet.</p>';
}
const accountUpload=$('#accountFileUpload');
if(accountUpload) accountUpload.addEventListener('change',async()=>{
  const files=[...accountUpload.files]; if(!files.length)return;
  try{for(const file of files)await cloudUploadWorkspaceFile(file);tell('Your files have been uploaded to Nexora.','success');await loadAccountFiles();}
  catch(error){tell(error.message,'error');}
  finally{accountUpload.value='';}
});
document.addEventListener('click',async event=>{
  const download=event.target.closest('[data-file-download]');
  const remove=event.target.closest('[data-file-delete]');
  if(download){try{location.href=await cloudWorkspaceFileUrl(download.dataset.fileDownload);}catch(error){tell(error.message,'error');}}
  if(remove){try{await cloudDeleteWorkspaceFile(remove.dataset.fileDelete);await loadAccountFiles();tell('File deleted.','success');}catch(error){tell(error.message,'error');}}
});


let pendingMfaFactor = null;
async function refreshMfa() {
  const status=$('#mfaStatus'), box=$('#mfaFactors');
  if(!status||!box)return;
  try {
    const factors=await cloudListMfaFactors();
    const verified=factors.totp?.filter(f=>f.status==='verified')||[];
    status.textContent=verified.length?'MFA enabled':'MFA not enabled';
    const start=$('#startMfa'); if(start){start.disabled=!!verified.length;start.textContent=verified.length?'Authenticator already enabled':'Set up authenticator';}
    status.classList.toggle('verified',!!verified.length);
    box.innerHTML=verified.map(f=>'<div class="account-file-row"><span>'+String(f.friendly_name||'Authenticator').replace(/[&<>"]/g,'')+'</span><span class="hint">Verified</span><button type="button" data-mfa-remove="'+f.id+'">Remove</button></div>').join('')||'<p class="hint">No verified authenticator is connected.</p>';
    box.querySelectorAll('[data-mfa-remove]').forEach(button=>button.onclick=async()=>{if(!confirm('Remove this authenticator from your Nexora account?'))return;try{await cloudRemoveMfaFactor(button.dataset.mfaRemove);await refreshMfa();tell('Authenticator removed.','success');}catch(error){tell(error.message,'error');}});
  } catch(error) { status.textContent='Unavailable'; tell('Could not load MFA settings: '+error.message,'warning'); }
}
$('#saveAccountPin')?.addEventListener('click',async()=>{
  const pin=$('#accountPin').value, confirmPin=$('#accountPinConfirm').value;
  if(!/^\d{4,8}$/.test(pin)){tell('Choose a PIN containing 4 to 8 digits.','error');return;}
  if(pin!==confirmPin){tell('The PIN entries do not match.','error');return;}
  try{await cloudSetAccountPin(pin);$('#accountPin').value='';$('#accountPinConfirm').value='';tell('Your Nexora account PIN has been saved securely.','success');}
  catch(error){tell(error.message,'error');}
});
$('#removeAccountPin')?.addEventListener('click',async()=>{
  if(!confirm('Remove the PIN saved to your Nexora account?'))return;
  try{await cloudRemoveAccountPin();tell('Your account PIN has been removed.','success');}
  catch(error){tell(error.message,'error');}
});
$('#startMfa')?.addEventListener('click',async()=>{
  try{
    const result=await cloudEnrollTotp();pendingMfaFactor=result.id;
    $('#mfaQr').innerHTML=result.totp.qr_code;
    $('#mfaSecret').value=result.totp.secret;
    $('#mfaEnroll').hidden=false;
    tell('Scan the QR code with an authenticator app, then verify the code.','info');
  }catch(error){tell(error.message,'error');}
});
$('#verifyMfa')?.addEventListener('click',async()=>{
  const code=$('#mfaCode').value.trim();
  if(!pendingMfaFactor||!/^\d{6}$/.test(code)){tell('Enter the six-digit code from your authenticator.','error');return;}
  try{await cloudVerifyTotpEnrollment(pendingMfaFactor,code);pendingMfaFactor=null;$('#mfaEnroll').hidden=true;$('#mfaCode').value='';await refreshMfa();tell('Multi-factor authentication is now enabled.','success');}
  catch(error){tell(error.message,'error');}
});

let activeMfaChallenge = null;
async function checkMfaChallenge() {
  const panel=$('#mfaChallenge');
  if(!panel)return;
  try {
    const assurance=await cloudGetMfaAssurance();
    if(assurance.nextLevel!=='aal2'||assurance.currentLevel==='aal2'){
      panel.hidden=true;
      $('#accountContent').classList.remove('mfa-locked');
      if(new URLSearchParams(location.search).get('return')==='rohanos')location.href='index.html';
    else if(new URLSearchParams(location.search).get('return')==='nexora')location.href='nexora.html';
      else if(new URLSearchParams(location.search).get('return')==='nexora')location.href='nexora.html';
      return;
    }
    const factors=await cloudListMfaFactors();
    const factor=factors.totp?.find(item=>item.status==='verified');
    if(!factor)throw new Error('MFA is required but no verified authenticator is available.');
    const challenge=await cloudChallengeMfa(factor.id);
    activeMfaChallenge={factorId:factor.id,challengeId:challenge.id};
    panel.hidden=false;
    $('#accountContent').classList.add('mfa-locked');
    tell('Enter the code from your authenticator to finish signing in.','warning');
  } catch(error) { $('#accountContent').classList.add('mfa-locked'); panel.hidden=false; tell('MFA verification is required: '+error.message,'error'); }
}
$('#completeMfa')?.addEventListener('click',async()=>{
  const code=$('#mfaLoginCode').value.trim();
  if(!activeMfaChallenge||!/^\d{6}$/.test(code)){tell('Enter the six-digit authenticator code.','error');return;}
  try{
    await cloudVerifyMfaChallenge(activeMfaChallenge.factorId,activeMfaChallenge.challengeId,code);
    activeMfaChallenge=null;$('#mfaChallenge').hidden=true;$('#mfaLoginCode').value='';$('#accountContent').classList.remove('mfa-locked');
    tell('Your Nexora sign-in is verified.','success');
    if(new URLSearchParams(location.search).get('return')==='rohanos')location.href='index.html';
  }catch(error){tell(error.message,'error');}
});
