const {createHash,createHmac,randomBytes}=require('node:crypto')
const hash=s=>createHash('sha256').update(s).digest('hex')
const week=604800000
module.exports=function(app,db,env,limit,origin,send=fetch){
 const key=env.REPORT_MAIL_KEY,enabled=Boolean(key?.startsWith('re_'))
 db.exec('CREATE TABLE IF NOT EXISTS report_mail(receipt TEXT PRIMARY KEY,address TEXT,product TEXT,stamp INTEGER,last INTEGER DEFAULT 0);CREATE TABLE IF NOT EXISTS report_link(token TEXT PRIMARY KEY,receipt TEXT,expiry INTEGER);CREATE TABLE IF NOT EXISTS report_access(token TEXT PRIMARY KEY,id TEXT,expiry INTEGER)')
 const mac=email=>createHmac('sha256',env.NEXO_WEBHOOK_LIVE).update('report:'+email.trim().toLowerCase()).digest('hex')
 function clean(){
 for(const [table,col,ms] of [['report_mail','stamp',week],['report_link','expiry',0],['report_access','expiry',0]])db.prepare('DELETE FROM '+table+' WHERE '+col+'<=?').run(Date.now()-ms)
 }
 clean()
 function remember(s,product,stamp){
 const email=s.customer_details?.email||s.customer_email
 if(typeof email!=='string'||!email.trim())return
 clean()
 db.prepare('INSERT OR IGNORE INTO report_mail(receipt,address,product,stamp) VALUES(?,?,?,?)').run(hash(s.id),mac(email),product,stamp)
 }
 function lookup(p,r){
 return (p==='love'?db.prepare('SELECT ref AS id FROM love WHERE paid=? AND owner IS NOT NULL AND created>?').get(r,Date.now()-week):db.prepare('SELECT attempt AS id FROM receipts WHERE digest=? AND attempt IS NOT NULL AND created>?').get(Buffer.from(r,'hex'),Date.now()-week))?.id
 }
 const json=require('express').json({limit:'1kb'})
 app.post('/report-mail',limit(5),json,(req,res)=>{
 if(!enabled||!env.NEXO_WEBHOOK_LIVE)return res.sendStatus(503)
 if(req.get('origin')!==origin(req))return res.sendStatus(403)
 const {product:p,lang,email}=req.body||{}
 if(!['love','nexo'].includes(p)||!['pt','en','es'].includes(lang)||typeof email!=='string'||email.length>254||!/^[-a-zA-Z0-9_.+]+@[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}$/.test(email))return res.sendStatus(400)
 clean()
 const rows=db.prepare('SELECT receipt FROM report_mail WHERE product=? AND address=? AND last<? ORDER BY stamp DESC LIMIT 10').all(p,mac(email),Date.now()-60000)
 const urls=[]
 for(const {receipt:r} of rows){
 if(!lookup(p,r))continue
 const token=randomBytes(32).toString('hex')
 db.prepare('INSERT INTO report_link VALUES(?,?,?)').run(hash(token),r,Date.now()+900000)
 db.prepare('UPDATE report_mail SET last=? WHERE receipt=?').run(Date.now(),r)
 urls.push(origin(req)+'/recover?product='+p+'&lang='+lang+'#'+token)
 }
 res.sendStatus(202)
 if(!urls.length)return
 const name=p==='love'?'Love Match':'NEXO'
 const label={pt:'Abrir relatório',en:'Open report',es:'Abrir informe'}[lang]
 const note={pt:'Cada link funciona uma vez por até 15 minutos, dentro dos 7 dias de acesso. Se não solicitou, ignore.',en:'Each link works once for up to 15 minutes within your 7 days of access. Ignore if unsolicited.',es:'Cada enlace funciona una vez durante 15 minutos dentro de los 7 días de acceso. Si no lo pediste, ignóralo.'}[lang]
 Promise.resolve().then(()=>send('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({from:name+' <reports@madebypipa.com>',to:[email.toLowerCase()],subject:name+' · '+label,text:note+'\n\n'+urls.join('\n\n')}),signal:AbortSignal.timeout(12000)})).then(r=>{if(!r.ok)throw Error()}).catch(()=>console.error('Report delivery failed'))
 })
 app.post('/report-open',limit(20),json,(req,res)=>{
 if(req.get('origin')!==origin(req))return res.sendStatus(403)
 const token=req.body?.token
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return res.sendStatus(400)
 clean()
 const row=db.prepare('DELETE FROM report_link WHERE token=? RETURNING receipt').get(hash(token))
 const match=row&&db.prepare('SELECT * FROM report_mail WHERE receipt=?').get(row.receipt)
 const id=match&&lookup(match.product,row.receipt)
 if(!id)return res.sendStatus(410)
 const raw=randomBytes(32).toString('base64url')
 db.prepare('INSERT INTO report_access VALUES(?,?,?)').run(hash(raw),id,match.stamp+week)
 res.cookie('__Host-'+match.product+'-'+id,raw,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:match.stamp+week-Date.now()})
 res.json({product:match.product,id})
 })
 app.get('/recover',(req,res)=>res.sendFile(require('node:path').join(__dirname,'recover.html')))
 return {remember,enabled,clean}
}