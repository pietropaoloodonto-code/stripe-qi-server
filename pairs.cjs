const {randomBytes,createHash}=require('node:crypto')
const token=()=>randomBytes(32).toString('hex')
const digest=x=>createHash('sha256').update(x).digest('hex')
const day=86400000
module.exports=({app,db,limit,appOrigin,live,stripe})=>{
 db.exec(`CREATE TABLE IF NOT EXISTS pairs(
 ref TEXT PRIMARY KEY REFERENCES love(ref) ON DELETE CASCADE,
 mode TEXT, invite TEXT UNIQUE, guest TEXT UNIQUE, firstAnswers TEXT,
 session TEXT UNIQUE, attempt TEXT, payer TEXT, since INTEGER)`)
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const get=(sql,...args)=>db.prepare(sql).get(...args)
 const read=ref=>get('SELECT * FROM pairs JOIN love USING(ref) WHERE ref=? AND created>?',ref,Date.now()-30*day)
 const cookie=(res,ref,key)=>res.cookie('__Host-love-'+ref,key,{secure:true,httpOnly:true,sameSite:'lax',path:'/',maxAge:30*day})
 const partner=(req,ref)=>{
  const key=(req.get('cookie')||'').split(/; */).find(x=>x.startsWith('__Host-love-'+ref+'='))?.split('=')[1]
  if(!key)return
  const pair=read(ref)
  if(!pair||(!pair.paid&&pair.created<=Date.now()-7*day))return
  const h=digest(key)
  if(h===pair.owner)return {...pair,role:'owner'}
  if(h===pair.guest)return {...pair,role:'guest'}
  if(pair.paid&&get('SELECT 1 FROM report_access WHERE token=? AND id=? AND expiry>?',h,ref,Date.now()))return {...pair,role:pair.payer||'owner'}
 }
 const check=req=>partner(req,req.body.ref)
 const serialize=p=>({ref:p.ref,mode:p.mode,role:p.role,paid:!!p.paid,submitted:!!p.scores||!!p.firstAnswers&&p.role==='owner',joined:!!p.guest,scores:p.scores?JSON.parse(p.scores):null,expires:p.created+(p.paid?30:7)*day})
 const route=(name,n,fn)=>app.post('/love/'+name,limit(n),require('express').json({limit:'1kb'}),async(req,res)=>{
  res.set('Cache-Control','no-store')
  if(!live||req.get('origin')!==appOrigin(req))return res.sendStatus(403)
  if(!req.body||typeof req.body!=='object')return res.sendStatus(400)
  run('DELETE FROM love WHERE ref IN (SELECT ref FROM pairs) AND created<=? - CASE WHEN paid IS NULL THEN 7 ELSE 30 END * 86400000',Date.now())
  run('DELETE FROM pairs WHERE ref NOT IN (SELECT ref FROM love)')
  if(['new','join'].includes(name))return fn(req,res)
  const p=typeof req.body.ref==='string'&&check(req)
  return p?fn(req,res,p):res.sendStatus(401)
 })
 route('new',10,(req,res)=>{
  const {mode,lang}=req.body
  if(!['distance','gift','together'].includes(mode)||!['pt','en','es'].includes(lang))return res.sendStatus(400)
  if(mode==='gift'&&!stripe)return res.sendStatus(503)
  const ref='love_'+token().slice(0,32),key=token()
  db.exec('BEGIN IMMEDIATE')
  try{
   run('INSERT INTO love(ref,owner,created,lang) VALUES(?,?,?,?)',ref,digest(key),Date.now(),lang)
   run('INSERT INTO pairs(ref,mode) VALUES(?,?)',ref,mode);db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  cookie(res,ref,key);res.json(serialize({...read(ref),role:'owner'}))
 })
 route('state',45,(req,res,p)=>res.json(serialize(p)))
 route('invite',12,(req,res,p)=>{
  if(p.mode==='together'||p.role!=='owner'||p.guest||!p.firstAnswers)return res.sendStatus(409)
  const code=token()
  run('UPDATE pairs SET invite=? WHERE ref=?',digest(code),p.ref)
  res.json({url:appOrigin(req)+'/made-by-pipa?lang='+p.lang+'#invite='+code})
 })
 route('join',12,(req,res)=>{
  const {code}=req.body
  if(typeof code!=='string'||!/^[0-9a-f]{64}$/.test(code))return res.sendStatus(400)
  const row=get('SELECT ref FROM pairs WHERE invite=? AND guest IS NULL',digest(code))
  if(!row||partner(req,row.ref))return res.sendStatus(409)
  const key=token()
  if(!run('UPDATE pairs SET guest=?,invite=NULL WHERE invite=? AND guest IS NULL',digest(key),digest(code)).changes)return res.sendStatus(409)
  cookie(res,row.ref,key);res.json(serialize({...read(row.ref),role:'guest'}))
 })
 route('answer',16,(req,res,p)=>{
  const a=req.body.answers
  if(!Array.isArray(a)||a.length!==(p.mode==='together'?30:15)||!a.every(x=>Number.isInteger(x)&&x>=0&&x<=2))return res.sendStatus(400)
  if(p.scores||(p.mode==='gift'&&!p.paid))return res.sendStatus(409)
  if(p.role==='owner'&&p.mode!=='together'){
   if(p.firstAnswers)return res.sendStatus(409)
   run('UPDATE pairs SET firstAnswers=? WHERE ref=?',JSON.stringify(a),p.ref)
  }else{
   const both=p.mode==='together'?a:JSON.parse(p.firstAnswers).concat(a)
   const scores=Array.from({length:5},(_,i)=>6-[0,1,2].reduce((s,j)=>s+Math.abs(both[3*i+j]-both[15+3*i+j]),0))
   db.exec('BEGIN IMMEDIATE')
   try{run('UPDATE love SET scores=? WHERE ref=?',JSON.stringify(scores),p.ref)
   run('UPDATE pairs SET firstAnswers=NULL,invite=NULL WHERE ref=?',p.ref);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
  }
  res.json(serialize(check(req)))
 })
 route('checkout',10,async(req,res,p)=>{
  if(!stripe)return res.sendStatus(503)
  if(p.paid||(!p.scores&&p.mode!=='gift'))return res.sendStatus(409)
  const {ref,role}=p
  if(!p.paid&&p.created<Date.now()-7*day+3700000)return res.sendStatus(410)
  if(p.session){
   const old=await stripe.checkout.sessions.retrieve(p.session)
   if(old.status==='open'&&p.payer===role)return res.json({url:old.url})
   if(old.status!=='expired')return res.sendStatus(409)
   if(!run('UPDATE pairs SET session=NULL,attempt=NULL,payer=NULL WHERE ref=? AND session=?',ref,p.session).changes)return res.sendStatus(409)
   p.attempt=null
  }
  if(p.attempt&&!p.session&&p.since*1000<Date.now()-3600000){
   if(!run('UPDATE pairs SET attempt=NULL,payer=NULL WHERE ref=? AND session IS NULL AND attempt=?',ref,p.attempt).changes)return res.sendStatus(409)
   p.attempt=null
  }
  if(p.attempt&&!p.session&&p.since*1000<Date.now()-1700000)return res.sendStatus(409)
  if(!p.attempt){
   p.attempt=token();p.since=Math.floor(Date.now()/1000)
   if(!run('UPDATE pairs SET attempt=?,payer=?,since=? WHERE ref=? AND attempt IS NULL',p.attempt,role,p.since,ref).changes)return res.sendStatus(409)
  }else if(p.payer!==role)return res.sendStatus(409)
  const base=appOrigin(req)+'/made-by-pipa?lang='+p.lang
  const session=await stripe.checkout.sessions.create({mode:'payment',client_reference_id:ref,locale:p.lang==='pt'?'pt-BR':p.lang,
   allowed_payment_method_types:['card'],expires_at:p.since+3600,
   line_items:[{price_data:{currency:'usd',unit_amount:699,product_data:{name:'Love Match QA'}},quantity:1}],
   success_url:base+'#payment={CHECKOUT_SESSION_ID}',cancel_url:base+'#pair='+ref,
   metadata:{product:'love_pair',attempt:p.attempt}
  },{idempotencyKey:'love-'+p.attempt})
  if(!run('UPDATE pairs SET session=? WHERE ref=? AND attempt=?',session.id,ref,p.attempt).changes)return res.sendStatus(409)
  if(session.livemode!==false||!session.id.startsWith('cs_test_'))return res.sendStatus(403);res.json({url:session.url})
 })
 return {partner,match:s=>s.payment_link==null&&s.metadata?.product==='love_pair'&&typeof s.client_reference_id==='string'&&typeof s.id==='string'&&!!get('SELECT 1 FROM pairs WHERE ref=? AND session=? AND attempt=?',s.client_reference_id,s.id,s.metadata.attempt||'')}
}