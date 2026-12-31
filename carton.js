// Cartons. Closing a carton saves one record, items/k<id> = {e:[], k:[entry ids], no, at}.
// Stock entries are never changed: an entry in no closed carton belongs to the open one.
// The page's elements are made here so an older cached index.html or app.js still works without cartons.
{
const A=window.LPApp;
if(A&&window.LP&&LP.V>=2){
const {el,fmt}=A;
const list=()=>Object.entries(A.items()).filter(([id,d])=>id[0]==='k'&&!d.del&&Array.isArray(d.k)).map(([id,d])=>({id,no:d.no,at:d.at,k:d.k})).sort((a,b)=>a.at-b.at||(a.id<b.id?-1:1));
const owner=cs=>{const m=new Map();for(const c of cs)for(const i of c.k)if(!m.has(i))m.set(i,c);return m};
// products and quantities of one carton (id) or of the open one (undefined), in the app's order
function rows(cs,id){const m=owner(cs),out=[];for(const p of A.prods()){let q=0;for(const x of A.items()[p.id]?.e||[])if(m.get(x.i)?.id===id)q+=x.q;if(q)out.push({p,q})}return out}
const sum=r=>r.reduce((a,x)=>a+x.q,0);
const next=cs=>cs.reduce((a,c)=>Math.max(a,c.no),0)+1;
const when=t=>new Date(t).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const info=r=>`${fmt(r.length)}টা প্রোডাক্ট, মোট ${fmt(sum(r))}`;

const css=el('style');css.textContent=`
#cBar{display:flex;gap:12px;align-items:center;justify-content:space-between;width:calc(100% - 32px);margin:12px 16px 0;min-height:56px;text-align:start;background:var(--zone)}
#cBar span{display:grid;line-height:1.3}#cBar small{font-size:14px;color:var(--mute);font-weight:400}#cBar b{color:var(--act)}
#cNow,#cOld{list-style:none;margin:0;padding:0}#cNow{max-height:38vh;overflow:auto;border-block:1px solid var(--line)}#cNow:empty{display:none}
#cNow li,#cOld li{display:flex;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}#cNow li:first-child{border:0}
#cNow span,#cOld span{flex:1;overflow-wrap:anywhere}#cOld small{display:block;color:var(--mute);font-size:14px}
#dC h3{margin:8px 0 0;font-size:17px}
#slip{display:none}
@media print{@page{size:A5;margin:8mm}
html,body{background:#fff!important}body>*:not(#slip){display:none!important}
#slip{display:block;color:#000;background:#fff;font-size:12px;line-height:1.3}
#slip header{display:flex;justify-content:space-between;align-items:end;gap:12px;background:none;color:#000;padding:0 0 6px}
#slip h1{font-size:26px;margin:0}#slip p{margin:0;text-align:right}
#slip table{width:100%;border-collapse:collapse}#slip th,#slip td{border:1px solid #777;padding:3px 5px;text-align:left}
#slip thead{display:table-header-group}#slip tr{break-inside:avoid}#slip .n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}#slip td.n:last-child{font-weight:700;font-size:14px}}`;
document.head.append(css);

const bar=el('button');bar.id='cBar';const bt=el('span');bar.append(bt,el('b','','স্লিপ'));document.querySelector('.tools').before(bar);
const dlg=el('dialog');dlg.id='dC';dlg.setAttribute('aria-labelledby','cT');
dlg.innerHTML=`<div><div class="top"><div><h2 id="cT"></h2><p id="cI"></p></div><button id="cX">বন্ধ</button></div>
<ul id="cNow"></ul><button class="go" id="cEnd">কার্টুন শেষ, স্লিপ প্রিন্ট</button><p id="cP"></p><h3 id="cH">আগের কার্টুন</h3><ul id="cOld"></ul></div>`;
document.body.append(dlg);
const slip=el('section');slip.id='slip';document.body.append(slip);
const $=i=>document.getElementById(i);

function draw(){const cs=list(),r=rows(cs),n=next(cs);
  bt.replaceChildren(el('strong','','কার্টুন '+n+' চলছে'),el('small','',r.length?info(r):'এখনো কিছু ঢোকেনি'));
  if(dlg.open)fill()}
function fill(){const cs=list(),r=rows(cs),n=next(cs);
  $('cT').textContent='কার্টুন '+n;$('cI').textContent=r.length?info(r):'এখনো কিছু ঢোকেনি';
  $('cNow').replaceChildren(...r.map(x=>{const li=el('li');li.append(el('span','',x.p.n),el('b','',fmt(x.q)));return li}));
  $('cEnd').disabled=!r.length||!A.ready();
  $('cP').textContent=`শেষ করলে পরের এন্ট্রি কার্টুন ${n+1}-এ যাবে। মোট স্টক বদলাবে না।`;$('cP').hidden=!r.length;
  $('cH').hidden=!cs.length;
  $('cOld').replaceChildren(...[...cs].reverse().map((c,i)=>{const li=el('li'),s=el('span','','কার্টুন '+c.no),b=el('button','','প্রিন্ট');
    s.append(el('small','',when(c.at)+' · '+info(rows(cs,c.id))));b.dataset.p=c.id;li.append(s);
    if(!i&&!r.length){const o=el('button','','আবার খুলুন');o.dataset.o=c.id;li.append(o)}
    li.append(b);return li}))}
function printSlip(id){const cs=list(),c=cs.find(x=>x.id===id);if(!c)return;const r=rows(cs,id);
  const h=el('header'),l=el('div'),w=el('p','',when(c.at));l.append(el('h1','','কার্টুন '+c.no),el('div','','Large Pharma'));w.append(el('br'),info(r));h.append(l,w);
  const t=el('table'),hd=el('thead'),tb=el('tbody'),tr=(cells,tag)=>{const e=el('tr');cells.forEach((v,i)=>e.append(el(tag,i===0||i===3?'n':'',v)));return e};
  hd.append(tr(['SL','Product','Company','Qty'],'th'));r.forEach((x,i)=>tb.append(tr([i+1,x.p.n,x.p.b,fmt(x.q)],'td')));tb.append(tr(['','Total','',fmt(sum(r))],'td'));
  t.append(hd,tb);slip.replaceChildren(h,t);
  if(dlg.open)dlg.close();
  const old=document.title;document.title='Carton '+c.no+' slip';addEventListener('afterprint',()=>document.title=old,{once:true});
  requestAnimationFrame(()=>window.print())}
bar.onclick=()=>{fill();dlg.showModal()};
$('cX').onclick=()=>dlg.close();
$('cEnd').onclick=()=>{if(!A.ready())return;const cs=list(),m=owner(cs),k=[];
  for(const p of A.prods())for(const x of A.items()[p.id]?.e||[])if(!m.has(x.i))k.push(x.i);
  if(!k.length)return;const id='k'+A.uid();
  A.commit(id,{e:[],k,no:next(cs),at:Date.now()});A.draw();printSlip(id)};
$('cOld').onclick=e=>{const {p,o}=e.target.dataset;if(p)printSlip(p);
  if(o&&A.ready()&&!rows(list()).length){const d=A.copy(o);d.del=true;A.commit(o,d);A.draw()}};
window.LPCarton={draw,label:i=>{const cs=list(),c=owner(cs).get(i);return ' · কার্টুন '+(c?c.no:next(cs))}};
draw();
}}
