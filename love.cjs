const {randomBytes,createHash}=require('node:crypto')
const hash=x=>createHash('sha256').update(x).digest('hex')
const week=604800000
const link='plink_1SIirVAzw2Myu5SqTc86dHcp'
const buy='https://buy.stripe.com/28E5kC4Ov5AA4L04Lqg7e01'
const activity=[
'Em uma caminhada, alternem três minutos de fala e três de escuta. Antes de responder, resumam o que ouviram.|On a walk, swap three minutes of speaking for three of listening. Summarize before replying.|En un paseo, alternen tres minutos de habla y tres de escucha. Resuman antes de responder.',
'Montem um calendário com uma noite reservada ao casal e outra com amigos. Deixem espaço para recusar convites.|Plan one date and one evening with friends. Leave room to decline plans.|Reserven una noche en pareja y otra con amigos. Dejen espacio para rechazar invitaciones.',
'Cada pessoa escreve dois gestos de carinho que gostaria de receber. Troquem as listas e escolham um para amanhã.|Each write down two gestures you would enjoy. Swap lists and pick one for tomorrow.|Anoten dos gestos que les gustaría recibir. Intercambien listas y elijan uno para mañana.',
'Em um bairro conhecido, cada um escolhe uma parada surpresa. Combinem antes o orçamento e o horário de volta.|In a familiar neighborhood, each pick a surprise stop. Agree on a budget and return time first.|En un barrio conocido, elijan una parada sorpresa por persona. Acuerden el presupuesto y la vuelta.',
'Anotem um objetivo para os próximos 30 dias. Marquem o primeiro passo e deixem a segunda etapa em aberto.|Write down a goal for the next 30 days. Schedule the first step and keep the next one flexible.|Anoten una meta para los próximos 30 días. Fijen el primer paso y dejen abierto el siguiente.']
const prompts=[
'Que sinal mostra que você precisa de uma pausa? Quando retomamos?|What tells me you need a break? When do we reconnect?|¿Qué señal indica que necesitas una pausa? ¿Cuándo retomamos?',
'Quanto tempo a dois é suficiente em uma semana cheia?|How much time together feels right in a busy week?|¿Cuánto tiempo en pareja basta en una semana ocupada?',
'Qual pequeno gesto recente fez você se sentir importante?|Which small gesture recently made you feel valued?|¿Qué pequeño gesto reciente te hizo sentir importante?',
'O que você gostaria de tentar se pudesse parar a qualquer momento?|What would you try if you could stop at any point?|¿Qué probarías si pudieras parar cuando quisieras?',
'Que parte da nossa rotina precisa de mais liberdade?|Where could our routine use more freedom?|¿Qué parte de nuestra rutina necesita más libertad?']
module.exports=function({app,db,limit,appOrigin,live}){
 db.exec('CREATE TABLE IF NOT EXISTS love(ref TEXT PRIMARY KEY, owner TEXT UNIQUE, scores TEXT, paid TEXT UNIQUE, created INTEGER, lang TEXT)')
 const find=db.prepare('SELECT * FROM love WHERE owner=? AND created>?')
 const clean=()=>db.prepare('DELETE FROM love WHERE created<=?').run(Date.now()-week)
 clean()
 const json=require('express').json({limit:'1kb'})
 app.post('/love/order',limit(12),json,(req,res)=>{
   if(!live||req.get('origin')!==appOrigin(req))return res.sendStatus(403)
   const {scores,lang,payment}=req.body||{}
   if(!Array.isArray(scores)||scores.length!==5||!scores.every(x=>Number.isInteger(x)&&x>=0&&x<=6)||!['pt','en','es'].includes(lang))return res.sendStatus(400)
   clean()
   const key=randomBytes(32).toString('hex'),ref='love_'+randomBytes(16).toString('hex')
   if(payment){
     if(typeof payment!=='string'||!/^cs_live_[a-zA-Z0-9]{20,180}$/.test(payment))return res.sendStatus(400)
     if(!db.prepare('UPDATE love SET owner=?,scores=?,lang=? WHERE paid=? AND owner IS NULL').run(hash(key),JSON.stringify(scores),lang,hash(payment)).changes)return res.sendStatus(409)
   }else db.prepare('INSERT INTO love VALUES(?,?,?,NULL,?,?)').run(ref,hash(key),JSON.stringify(scores),Date.now(),lang)
   res.cookie('__Host-love-'+ref,key,{secure:true,httpOnly:true,sameSite:'lax',path:'/',maxAge:week})
   res.json({ref,url:payment?null:buy+'?client_reference_id='+ref+'&locale='+lang})
 })
 app.post('/love/report',limit(50),json,(req,res)=>{
   if(req.get('origin')!==appOrigin(req))return res.sendStatus(403)
   const {ref,payment}=req.body||{}
   if(payment&&typeof payment==='string'&&/^cs_live_[a-zA-Z0-9]{20,180}$/.test(payment)){
     const row=db.prepare('SELECT owner,ref FROM love WHERE paid=? AND created>?').get(hash(payment),Date.now()-week)
     if(!row)return res.status(202).json({pending:true})
     if(!row.owner)return res.json({prepaid:true})
     req.body.ref=row.ref
   }
   const id=req.body?.ref
   if(typeof id!=='string'||!/^love_[a-f0-9]{32}$/.test(id))return res.sendStatus(401)
   const key=(req.get('cookie')||'').split(/; */).find(x=>x.startsWith('__Host-love-'+id+'='))?.split('=')[1]
   const row=key&&(find.get(hash(key),Date.now()-week)||db.prepare('SELECT * FROM love WHERE paid IS NOT NULL AND ref IN (SELECT id FROM report_access WHERE token=? AND expiry>?) AND created>?').get(hash(key),Date.now(),Date.now()-week))
   if(!row||row.ref!==id)return res.sendStatus(401)
   if(!row.paid)return res.status(202).json({pending:true})
   const scores=JSON.parse(row.scores)
   res.json({ref:id,lang:row.lang,scores,plan:scores.map((points,i)=>({i,points,activity:activity[i],prompt:prompts[i]})).sort((a,b)=>a.points-b.points)})
 })
 return function accept(s,stamp){
   if(s.payment_link!==link)return false
   clean()
   const ref=s.client_reference_id
   if(typeof ref==='string'&&/^love_[a-f0-9]{32}$/.test(ref)){
     const saved=db.prepare('UPDATE OR IGNORE love SET paid=?,created=? WHERE ref=? AND paid IS NULL').run(hash(s.id),stamp,ref)
     if(saved.changes)return true
   }
   db.prepare('INSERT OR IGNORE INTO love(ref,paid,created) VALUES(?,?,?)').run('love_'+randomBytes(16).toString('hex'),hash(s.id),stamp)
   return true
 }
}
module.exports.link=link