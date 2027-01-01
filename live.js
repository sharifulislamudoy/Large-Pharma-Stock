// Shared by the live pages: access code, and reading an address again and again while the page is on screen.
window.LPLive=(()=>{
const $=i=>document.getElementById(i);
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const clock=t=>new Date(t).toLocaleTimeString('bn-BD',{timeZone:'Asia/Dhaka'});
const say=(t,bad)=>{$('st').textContent=t;$('st').classList.toggle('bad',!!bad)};
const MSG={503:'সেটআপ বাকি: Vercel-এ সাইটের লগইন বসানো হয়নি।',424:'সাইটে লগইন হয়নি। পাসওয়ার্ড বদলানো হলে Vercel-এ নতুনটা দিন।',400:'সময়ের রেঞ্জ ঠিক না (সর্বোচ্চ ৩১ দিন)।'};
function ask(again,m){let k=$('k');if(!k){k=document.createElement('dialog');k.id='k';k.innerHTML='<form id="kf"><strong>অ্যাক্সেস কোড</strong><p>স্টক অ্যাপের কোডটাই দিন।</p><input id="ki" type="password" autocomplete="current-password" aria-label="অ্যাক্সেস কোড" required><p id="ke" role="alert"></p><button class="go">ঠিক আছে</button></form>';document.body.append(k)}
  $('ke').textContent=m||'';$('kf').onsubmit=e=>{e.preventDefault();const v=$('ki').value.trim();if(!v)return;put('lp-pin',v);$('ki').value='';k.close();again()};say('কোড দিন');if(!k.open)k.showModal()}
// url: function giving the address; done: function taking the data. Returns {now, restart}
function poll(url,every,done){let timer,turn=0,good=0;
  async function load(){clearTimeout(timer);if(document.hidden)return;if(!get('lp-pin',''))return ask(load);
    const me=++turn;let wait=every;
    try{const r=await fetch(url(),{headers:{'x-pin':encodeURIComponent(get('lp-pin',''))},signal:AbortSignal.timeout(45000)});
      if(me!==turn)return;if(r.status===401){localStorage.removeItem('lp-pin');return ask(load,'কোড মেলেনি, আবার দিন।')}
      if(!r.ok)throw{status:r.status};const j=await r.json();if(me!==turn)return;good=Date.now();done(j);say('লাইভ · সর্বশেষ '+clock(good))
    }catch(e){if(me!==turn)return;if(!e.status&&e.name!=='TypeError'&&e.name!=='TimeoutError'&&e.name!=='AbortError')console.error(e);if(e.status===503||e.status===424)wait=60000;
      // never let an old number look current
      say((MSG[e.status]||'আপডেট আসছে না, আবার চেষ্টা হচ্ছে।')+(good?' নিচের তালিকা '+clock(good)+'-এর।':''),true)}
    timer=setTimeout(load,wait)}
  document.addEventListener('visibilitychange',()=>document.hidden||load());addEventListener('online',load);load();
  return{now:load,restart(){good=0;say('লোড হচ্ছে…');load()}}}
const awake=()=>{if(!document.hidden)navigator.wakeLock?.request('screen').catch(()=>{})};document.addEventListener('visibilitychange',awake);awake(); // keep the phone's screen on
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
return{$,get,put,clock,say,poll}})();
