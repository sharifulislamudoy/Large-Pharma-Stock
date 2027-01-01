// Product search shared by the stock and count pages: Bangla or English, spelling mistakes allowed.
window.LPSearch=(()=>{
const BD={'০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9'};
const digits=s=>String(s).replace(/[০-৯]/g,d=>BD[d]);
const BN={'ক':'k','খ':'k','গ':'g','ঘ':'g','ঙ':'n','ং':'n','চ':'c','ছ':'s','জ':'j','ঝ':'j','ঞ':'n','ট':'t','ঠ':'t','ড':'d','ঢ':'d','ণ':'n','ত':'t','থ':'t','দ':'d','ধ':'d','ন':'n','প':'p','ফ':'f','ব':'b','ভ':'b','ম':'m','য':'j','র':'r','ল':'l','শ':'s','ষ':'s','স':'s','হ':'h','ড়':'r','ঢ়':'r','য়':'y','ৎ':'t','া':'a','ি':'i','ী':'i','ু':'u','ূ':'u','ে':'e','ৈ':'oi','ো':'o','ৌ':'ou','অ':'o','আ':'a','ই':'i','ঈ':'i','উ':'u','ঊ':'u','এ':'e','ঐ':'oi','ও':'o','ঔ':'ou','ঋ':'ri','ৃ':'ri'};
const latin=s=>digits(s).normalize('NFC').replace(/ড়/g,'r').replace(/ঢ়/g,'r').replace(/য়/g,'y').replace(/্য/g,'').replace(/[\u0980-\u09ff]/g,c=>BN[c]||'');
const words=s=>latin(s).toLowerCase().match(/\d+(?:\.\d+)?|[a-z]+/g)||[];
// sound form: spellings that sound alike become the same
const sound=w=>w.replace(/ph/g,'f').replace(/ch|sh/g,m=>m=='ch'?'c':'s').replace(/c(?=[eiy])/g,'s').replace(/ck|c|q/g,'k').replace(/x/g,'ks').replace(/z|g/g,'j').replace(/v/g,'b').replace(/th/g,'t').replace(/(?!^)h/g,'').replace(/w/g,'').replace(/[eiy]+/g,'i').replace(/[ou]+/g,'u').replace(/(.)\1+/g,'$1');
const bones=s=>s[0]+s.slice(1).replace(/[aiu]/g,'');
const lev=(a,b)=>{let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const r=[i];for(let j=1;j<=b.length;j++)r[j]=Math.min(p[j]+1,r[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=r}return p[b.length]};
const like=(a,b)=>1-lev(a,b)/Math.max(a.length,b.length,1);
const FORM=new Set(['tablet','tab','teblet','capsule','capsul','cap','syrup','syp','injection','inj','cream','ointment','suspension','drop','drops','pcs','mg','ml','gm'].concat(['টাবলেট','ট্যাবলেট','ক্যাপসুল','সিরাপ','ইনজেকশন','ক্রিম'].map(w=>latin(w))));
const squash=s=>s.toLowerCase().replace(/[^a-z0-9.]/g,'');
function index(p){p.w=words(p.n);p.s=squash(p.n);p.bs=squash(p.b);
  const t=p.w.filter(w=>/[a-z]/.test(w)&&!FORM.has(w)&&w.length>1).slice(0,5);
  p.k=t.concat(t.slice(1).map((w,i)=>t[i]+w)).map(sound).filter(Boolean).map(s=>[s,bones(s)]);return p}
function search(q,pool){
  const t=words(q);if(!t.length)return pool;const out=[];
  for(const p of pool){let sc=0,ok=true;
    for(const w of t){
      const at=p.w.indexOf(w);
      if(at>=0)sc+=at<2?10:8;
      else if(p.w.some(x=>x.startsWith(w)))sc+=/\d/.test(w)?2:7;
      else if(p.s.includes(w))sc+=3;else if(p.bs.includes(w))sc+=2;else{ok=false;break}}
    if(ok)out.push([sc-p.w.length*.05,p])}
  const j=squash(latin(q));
  if(j.length>3&&t.length>1)for(const p of pool)if(p.s.includes(j)&&!out.some(o=>o[1]===p))out.push([9,p]);
  if(out.length<4){
    const al=t.filter(w=>/[a-z]/.test(w)&&!FORM.has(w)),nu=t.filter(w=>/\d/.test(w)),seen=new Set(out.map(o=>o[1]));
    const qs=al.concat(al.length>1?[al.join('')]:[]).map(sound).filter(Boolean).map(s=>[s,bones(s)]);
    if(qs.length){const f=[];
      for(const p of pool){if(seen.has(p))continue;
        const m=qs.map(a=>{let b=0;for(const k of p.k)b=Math.max(b,.6*like(a[1],k[1])+.4*like(a[0],k[0]));return b});
        const one=m.slice(0,al.length),v=Math.max(one.reduce((a,b)=>a+b,0)/al.length,al.length>1?m[al.length]:0);
        if(v>=.62)f.push([v-3+nu.filter(n=>p.w.includes(n)).length*.15,p])}
      f.sort((a,b)=>b[0]-a[0]);out.push(...f.slice(0,25))}}
  return out.sort((a,b)=>b[0]-a[0]).map(o=>o[1])}
// "napa 500 stock 20" -> search "napa 500", quantity 20
function split(q){const m=digits(q).match(/^(.+?)\s+(?:stock|add|jog|স্টক|যোগ|এড|অ্যাড)\s*(\d{1,6})\s*$/i);return m?[m[1],m[2]]:[q,'']}
return{digits,index,search,split}})();
