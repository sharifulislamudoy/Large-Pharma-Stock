// GET  /api/items?since=REV   -> {items:{id:record}, rev}
// POST /api/items {items:{..}} -> {items:{id:mergedRecord}}
// Env: DATABASE_URL (PostgreSQL), APP_PIN (access code, 8+ characters)
const {Pool}=require('pg');
const {createHash,timingSafeEqual}=require('crypto');
const {merge,valid}=require('../merge.js');
let pool,ready;
const url=()=>process.env.DATABASE_URL||process.env.POSTGRES_URL;
function db(){
  if(!pool)pool=new Pool({connectionString:url(),max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:10000});
  if(!ready)ready=pool.query(`CREATE SEQUENCE IF NOT EXISTS lp_stock_rev;
    CREATE TABLE IF NOT EXISTS lp_stock_items(id text PRIMARY KEY,data jsonb NOT NULL DEFAULT '{"e":[]}',rev bigint NOT NULL DEFAULT 0,updated_at timestamptz NOT NULL DEFAULT now());
    CREATE INDEX IF NOT EXISTS lp_stock_items_rev ON lp_stock_items(rev)`).catch(e=>{ready=null;throw e});
  return ready}
const hash=s=>createHash('sha256').update(String(s)).digest();
const pin=r=>{try{return decodeURIComponent(r.headers['x-pin']||'')}catch{return ''}};
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(!url()||!process.env.APP_PIN||process.env.APP_PIN.length<8)return res.status(503).json({error:'setup'});
  if(!timingSafeEqual(hash(pin(req)),hash(process.env.APP_PIN))){await new Promise(r=>setTimeout(r,600));return res.status(401).json({error:'pin'})}
  try{
    await db();
    if(req.method==='GET'){
      const since=Math.max(0,parseInt(req.query.since,10)||0);
      const r=await pool.query('SELECT id,data,rev FROM lp_stock_items WHERE rev>$1 ORDER BY rev',[since]);
      const items={};let rev=since;for(const x of r.rows){items[x.id]=x.data;rev=Math.max(rev,Number(x.rev))}
      return res.status(200).json({items,rev})}
    if(req.method==='POST'){
      const list=Object.entries((req.body&&req.body.items)||{}).sort((a,b)=>a[0]<b[0]?-1:1);
      if(!list.length||list.length>200||!list.every(([id,d])=>valid(id,d)))return res.status(400).json({error:'bad data'});
      const c=await pool.connect(),out={};
      try{await c.query('BEGIN');
        for(const [id,d] of list){
          await c.query('INSERT INTO lp_stock_items(id) VALUES($1) ON CONFLICT DO NOTHING',[id]);
          const old=(await c.query('SELECT data FROM lp_stock_items WHERE id=$1 FOR UPDATE',[id])).rows[0].data;
          out[id]=merge(old,d);
          await c.query("UPDATE lp_stock_items SET data=$2,rev=nextval('lp_stock_rev'),updated_at=now() WHERE id=$1",[id,JSON.stringify(out[id])])}
        await c.query('COMMIT')}
      catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}
      finally{c.release()}
      return res.status(200).json({items:out})}
    res.setHeader('Allow','GET, POST');return res.status(405).json({error:'method'})
  }catch(e){console.error(e);return res.status(500).json({error:'server'})}
};
