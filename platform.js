// Browser versions of the three services app.js uses: storage, file download, voice.
// Stock is kept in this browser's localStorage, one key per product, so it stays on this device.
{
const PRE='lp-item:',subs=[];
const all=()=>{const docs=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(PRE)){try{const v=JSON.parse(localStorage.getItem(k));docs.push({id:k.slice(PRE.length),data:()=>v})}catch{}}}return{docs,metadata:{fromCache:false}}};
const tell=()=>subs.forEach(f=>f(all()));
const db={
  doc:path=>({set:async d=>{try{localStorage.setItem(PRE+path.split('/')[1],JSON.stringify(d))}catch{throw{code:'quota_exceeded'}}}}),
  collection:()=>({onSnapshot:f=>{subs.push(f);setTimeout(()=>f(all()),0)}})};
addEventListener('storage',e=>{if(!e.key||e.key.startsWith(PRE))tell()}); // another tab changed the stock
const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function voice(){let rec=null,on=false,P=()=>{},F=()=>{},S=()=>{};
  return{onPartial:f=>P=f,onFinal:f=>F=f,onState:f=>S=f,active:()=>on,stop:async()=>rec?.stop(),
    start:()=>new Promise((ok,no)=>{rec=new SR();rec.lang='bn-BD';rec.interimResults=true;
      rec.onstart=()=>{on=true;S({state:'listening'});ok()};
      rec.onresult=e=>{const r=e.results[e.results.length-1],text=r[0].transcript;r.isFinal?F({text}):P({text})};
      rec.onerror=e=>no({code:e.error==='not-allowed'?'not_granted':'upstream_error'});
      rec.onend=()=>{on=false;S({state:'idle'})};
      try{rec.start()}catch{no({code:'upstream_error'})}})}}
window.claude={use:async n=>n==='db'?db:n==='downloads'?downloads:n==='dictation'&&SR?voice():null};
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

addEventListener('DOMContentLoaded',()=>{
  const $=i=>document.getElementById(i);
  $('bkS').onclick=()=>{const o={};for(const d of all().docs)o[d.id]=d.data();
    downloads.save({filename:`stock-backup-${new Date().toLocaleDateString('en-CA')}.json`,data:JSON.stringify({app:'large-pharma-stock',items:o})})};
  $('bkR').onclick=()=>$('bkF').click();
  // restore replaces a product only when the backup's copy is newer
  $('bkF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const b=JSON.parse(await f.text());if(b.app!=='large-pharma-stock'||!b.items)throw 0;let n=0;
      for(const id in b.items){const v=b.items[id];if(!/^[pn][a-z0-9]+$/.test(id)||!Array.isArray(v.e)||!v.e.every(x=>x&&Number.isInteger(x.q)&&x.q>0))continue;
        const old=JSON.parse(localStorage.getItem(PRE+id)||'null');if(old&&(old.u||0)>=(v.u||0))continue;localStorage.setItem(PRE+id,JSON.stringify(v));n++}
      tell();$('xS').textContent=n+'টা প্রোডাক্ট ব্যাকআপ থেকে এসেছে।'}
    catch{$('xS').textContent='এই ফাইলটা সঠিক ব্যাকআপ না।'}}});
}
