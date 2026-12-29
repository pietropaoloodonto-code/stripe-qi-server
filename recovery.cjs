const {createHash,createHmac,randomBytes}=require('node:crypto')
const hash=s=>createHash('sha256').update(s).digest('hex')
const accessPeriod=2592000000
module.exports=function(app,db,env,limit,origin,send=fetch){
 const key=env.REPORT_MAIL_KEY,enabled=Boolean(key?.startsWith('re_'))
 db.exec('CREATE TABLE IF NOT EXISTS report_mail(receipt TEXT PRIMARY KEY,address TEXT,product TEXT,stamp INTEGER,last INTEGER DEFAULT 0);CREATE TABLE IF NOT EXISTS report_link(token TEXT PRIMARY KEY,receipt TEXT,expiry INTEGER);CREATE TABLE IF NOT EXISTS report_access(token TEXT PRIMARY KEY,id TEXT,expiry INTEGER)')
 const mac=email=>createHmac('sha256',env.NEXO_WEBHOOK_LIVE).update('report:'+email.trim().toLowerCase()).digest('hex')
 function clean(){
 for(const [table,col,ms] of [['report_mail','stamp',accessPeriod],['report_link','expiry',0],['report_access','expiry',0]])db.prepare('DELETE FROM '+table+' WHERE '+col+'<=?').run(Date.now()-ms)
 }
 clean()
 async function remember(s,product,stamp,host){
 const email=s.customer_details?.email||s.customer_email
 if(typeof email!=='string'||!email.trim())return
 clean()
 const inserted=db.prepare('INSERT OR IGNORE INTO report_mail(receipt,address,product,stamp) VALUES(?,?,?,?)').run(hash(s.id),mac(email),product,stamp)
 if(!enabled||!inserted.changes)return
 const r=hash(s.id),pref=(product==='love'?db.prepare('SELECT lang FROM love WHERE paid=?').get(r)?.lang:null)||s.locale||s.customer_details?.preferred_locales?.[0]||'pt'
 const locale=String(pref).split('-')[0],lang=['pt','en','es'].includes(locale)?locale:'pt'
 await deliver([{receipt:r}],email,product,lang,host,true)
 }
 function lookup(p,r){
 return (p==='love'?db.prepare('SELECT ref AS id FROM love WHERE paid=? AND owner IS NOT NULL AND created>?').get(r,Date.now()-accessPeriod):db.prepare('SELECT attempt AS id FROM receipts WHERE digest=? AND attempt IS NOT NULL AND created>?').get(Buffer.from(r,'hex'),Date.now()-accessPeriod))?.id
 }
 const json=require('express').json({limit:'1kb'})
 app.post('/report-mail',limit(5),json,(req,res)=>{
 if(!enabled||!env.NEXO_WEBHOOK_LIVE)return res.sendStatus(503)
 if(req.get('origin')!==origin(req))return res.sendStatus(403)
 const {product:p,lang,email}=req.body||{}
 if(!['love','nexo'].includes(p)||!['pt','en','es'].includes(lang)||typeof email!=='string'||email.length>254||!/^[-a-zA-Z0-9_.+]+@[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}$/.test(email))return res.sendStatus(400)
 clean()
 const rows=db.prepare('SELECT receipt FROM report_mail WHERE product=? AND address=? AND last<? ORDER BY stamp DESC LIMIT 10').all(p,mac(email),Date.now()-60000)
 res.sendStatus(202)
 void deliver(rows,email,p,lang,origin(req),false).catch(()=>console.error('Delivery failed'))
 })
 async function deliver(rows,email,p,lang,host,auto){
 const urls=[]
 for(const {receipt:r} of rows){

 const token=randomBytes(32).toString('hex')
 db.prepare('INSERT INTO report_link VALUES(?,?,?)').run(hash(token),r,Date.now()+900000)
 db.prepare('UPDATE report_mail SET last=? WHERE receipt=?').run(Date.now(),r)
 urls.push(host+'/recover?product='+p+'&lang='+lang+'#'+token)
 }
 if(!urls.length)return
 const name=p==='love'?'Love Match':'NEXO'
 const label={pt:'Abrir relatório',en:'Open report',es:'Abrir informe'}[lang]
 const intro=auto?{pt:'Pagamento confirmado. Abra sua compra pelo link abaixo. Se ainda não concluiu o teste, finalize-o para gerar seu relatório. Depois de 15 minutos, solicite um novo link em ',en:'Payment confirmed. Open your purchase below and complete the quiz if needed. After 15 minutes request a new link at ',es:'Pago confirmado. Abre tu compra y completa el test si hace falta. Después de 15 minutos pide otro enlace en '}[lang]+host+'/recover?product='+p+'&lang='+lang+'\n\n':''
 const note={pt:'Cada link funciona uma vez por até 15 minutos, dentro dos 30 dias de acesso. Se não solicitou, ignore.',en:'Each link works once for up to 15 minutes within your 30 days of access. Ignore if unsolicited.',es:'Cada enlace funciona una vez durante 15 minutos dentro de los 30 días de acceso. Si no lo pediste, ignóralo.'}[lang]
 await Promise.resolve().then(()=>send('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({from:name+' <reports@madebypipa.com>',to:[email.toLowerCase()],subject:name+' · '+label,text:intro+note+'\n\n'+urls.join('\n\n')}),signal:AbortSignal.timeout(12000)})).then(r=>{if(!r.ok)throw Error()}).catch(()=>{
 for(const url of urls)db.prepare('DELETE FROM report_link WHERE token=?').run(hash(url.split('#')[1]))
 for(const {receipt} of rows)db.prepare('UPDATE report_mail SET last=0 WHERE receipt=?').run(receipt)
 console.error('Report delivery failed')
 })
 }
 app.post('/report-open',limit(20),json,(req,res)=>{
 if(req.get('origin')!==origin(req))return res.sendStatus(403)
 const token=req.body?.token
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return res.sendStatus(400)
 clean()
 const row=db.prepare('DELETE FROM report_link WHERE token=? RETURNING receipt').get(hash(token))
 const match=row&&db.prepare('SELECT * FROM report_mail WHERE receipt=?').get(row.receipt)
 const id=match&&lookup(match.product,row.receipt)
 if(!match)return res.sendStatus(410)
 if(!id){
 const valid=match.product==='love'?db.prepare('SELECT 1 FROM love WHERE paid=? AND owner IS NULL').get(row.receipt):db.prepare('SELECT 1 FROM receipts WHERE digest=? AND attempt IS NULL').get(Buffer.from(row.receipt,'hex'))
 if(!valid)return res.sendStatus(410)
 const payment='claim_'+randomBytes(32).toString('hex')
 db.prepare('INSERT INTO report_access VALUES(?,?,?)').run(hash(payment),row.receipt,Math.min(Date.now()+86400000,match.stamp+accessPeriod))
 return res.json({product:match.product,payment})
 }
 const raw=randomBytes(32).toString('base64url')
 db.prepare('INSERT INTO report_access VALUES(?,?,?)').run(hash(raw),id,match.stamp+accessPeriod)
 res.cookie('__Host-'+match.product+'-'+id,raw,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:match.stamp+accessPeriod-Date.now()})
 res.json({product:match.product,id})
 })
 app.get('/recover',(req,res)=>res.sendFile(require('node:path').join(__dirname,'recover.html')))
 return {remember,enabled,clean}
}