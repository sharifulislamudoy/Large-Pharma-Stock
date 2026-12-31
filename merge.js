// One product's record: {e:[{i,q,t,m}], x:{removedEntryId:1}, n?,c?,b?,del?, fu, u}
// A closed carton is a record too: id k..., {e:[], k:[entry ids], no, at, del?}
// Merging is per entry, so two phones adding stock to the same product both count.
(function(root){
  const F=['n','c','b','del','k','no','at'];
  function merge(a,b){
    if(!a)return b;if(!b)return a;
    const x=Object.assign({},a.x,b.x),by=new Map();
    for(const r of [...(a.e||[]),...(b.e||[])]){if(x[r.i])continue;const o=by.get(r.i);if(!o||(r.m||r.t)>(o.m||o.t))by.set(r.i,r)}
    const f=(b.fu||0)>(a.fu||0)?b:a,d={e:[...by.values()].sort((p,q)=>p.t-q.t||(p.i<q.i?-1:1)),x,fu:f.fu||0,u:Math.max(a.u||0,b.u||0)};
    for(const k of F)if(f[k]!=null)d[k]=f[k];
    // an older app version may have dropped these; they never change once set
    for(const k of ['k','no','at'])if(d[k]==null){const v=a[k]??b[k];if(v!=null)d[k]=v}
    return d}
  // what changed on this device since the stored copy
  function stamp(old,d,now){
    old=old||{e:[],x:{}};const o=new Map((old.e||[]).map(r=>[r.i,r])),keep=new Set((d.e||[]).map(r=>r.i)),x=Object.assign({},old.x,d.x);
    for(const i of o.keys())if(!keep.has(i))x[i]=1;
    const e=(d.e||[]).map(r=>{const p=o.get(r.i);return p&&p.q===r.q?p:{i:r.i,q:r.q,t:r.t,m:now}});
    const ch=F.some(k=>(old[k]??null)!==(d[k]??null)),n={e,x,fu:ch?now:old.fu||0,u:d.u||now};
    for(const k of F)if(d[k]!=null)n[k]=d[k];
    return n}
  const str=(v,m)=>v==null||(typeof v==='string'&&v.length<=m);
  const carton=d=>d&&typeof d==='object'&&Array.isArray(d.e)&&!d.e.length&&Array.isArray(d.k)&&d.k.length<=5000&&d.k.every(i=>typeof i==='string'&&/^[a-z0-9]{1,30}$/.test(i))
    &&Number.isInteger(d.no)&&d.no>0&&d.no<1e6&&Number.isFinite(d.at)&&(d.del==null||typeof d.del==='boolean');
  function valid(id,d){if(/^k[a-z0-9]{1,30}$/.test(id))return !!carton(d);return /^[pn][a-z0-9]{1,30}$/.test(id)&&d&&typeof d==='object'&&Array.isArray(d.e)&&d.e.length<=2000
    &&d.e.every(r=>r&&/^[a-z0-9]{1,30}$/.test(r.i)&&Number.isInteger(r.q)&&r.q>0&&r.q<1e8&&Number.isFinite(r.t)&&(r.m==null||Number.isFinite(r.m)))
    &&(d.x==null||(typeof d.x==='object'&&!Array.isArray(d.x)&&Object.keys(d.x).length<=5000&&Object.keys(d.x).every(k=>/^[a-z0-9]{1,30}$/.test(k))))&&str(d.n,200)&&str(d.c,100)&&str(d.b,150)&&(d.del==null||typeof d.del==='boolean')}
  const api={merge,stamp,valid,V:2};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LP=api;
})(this);
