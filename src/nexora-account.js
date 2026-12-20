import { cloudConfigured, getCloudClient, cloudUser, cloudSignIn, cloudSignOut, cloudGetProfile, cloudUpdateAccount, cloudSendPasswordReset } from './system/cloud.js';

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
  if(new URLSearchParams(location.search).get('reset')==='1') tell('You can now set a new password below.','success');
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
