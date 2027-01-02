// Offers to put the app on the phone's home screen. Chrome on Android installs with one tap; iPhone needs the Share menu.
{
const KEY='lp-install-later',standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const later=()=>{try{return +localStorage.getItem(KEY)>Date.now()}catch{return false}};
let ask=null,box=null;
function show(text,action){if(box||standalone||later())return;
  const css=document.createElement('style');css.textContent='#inst{position:fixed;inset:auto 12px 12px;z-index:6;max-width:560px;margin:auto;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:14px;box-shadow:0 6px 24px #0005;display:grid;gap:10px}#inst p{margin:0;color:inherit}#inst div{display:flex;gap:8px}#inst button{flex:1}@media print{#inst{display:none}}';
  box=document.createElement('section');box.id='inst';box.setAttribute('aria-label','অ্যাপ ইনস্টল');
  const p=document.createElement('p'),d=document.createElement('div'),no=document.createElement('button');p.textContent=text;no.textContent=action?'পরে':'বুঝেছি';
  no.onclick=()=>{try{localStorage.setItem(KEY,Date.now()+14*864e5)}catch{}hide()};d.append(no);
  if(action){const yes=document.createElement('button');yes.className='go';yes.textContent='ইনস্টল করুন';yes.onclick=action;d.append(yes)}
  box.append(p,d);document.head.append(css);document.body.append(box)}
const hide=()=>{box?.remove();box=null};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;show('অ্যাপটা মোবাইলে নামিয়ে রাখুন। হোম স্ক্রিন থেকে এক চাপে খুলবে।',async()=>{const a=ask;ask=null;hide();if(a)await a.prompt()})});
addEventListener('appinstalled',hide);
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if(ios)show('অ্যাপ হিসেবে রাখতে নিচের Share বাটন চাপুন, তারপর “Add to Home Screen” দিন।');
}
