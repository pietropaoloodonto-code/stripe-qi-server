function deliverPdf(req,res,file,render){
 const name=decodeURIComponent(req.get('x-pdf-name')||'').trim().slice(0,55)||'Made by Pipa'
 const l=['pt','en','es'].indexOf(req.get('x-pdf-lang'))
 return res.set('Cache-Control','private, no-store').attachment(file+'.pdf').type('application/pdf').send(render(l<0?0:l,name==='PIPA DEMO'?'Pipa':name))
}
const {randomBytes,createHash}=require('node:crypto')
const hash=x=>createHash('sha256').update(x).digest('hex')
const accessPeriod=2592000000
const link='plink_1SIirVAzw2Myu5SqTc86dHcp'
const buy='https://buy.stripe.com/28E5kC4Ov5AA4L04Lqg7e01'
const content=[[["Um precisa falar logo e o outro precisa de tempo. Combinem uma pausa de 20 minutos e quem chama de volta.|One of you talks right away, the other needs time. Agree on a 20-minute break and who restarts the talk.|Uno necesita hablar ya y el otro necesita tiempo. Acuerden una pausa de 20 minutos y quién retoma.","O que eu faço numa discussão que faz você se fechar?|What do I do in a disagreement that makes you shut down?|¿Qué hago en una discusión que hace que te cierres?"],["Façam uma conversa de 10 minutos em que cada um só pode perguntar, sem dar solução.|Have a 10-minute talk where each of you can only ask questions, with no solutions.|Tengan una charla de 10 minutos en la que solo puedan preguntar, sin dar soluciones.","Quando você quer conselho e quando só quer ser ouvido?|When do you want advice, and when do you just want to be heard?|¿Cuándo quieres un consejo y cuándo solo que te escuchen?"],["Vocês conversam de um jeito parecido. Usem isso para falar de um assunto que vêm adiando.|You talk things through in similar ways. Use that to bring up a topic you have been putting off.|Hablan de forma parecida. Aprovéchenlo para tratar un tema que han ido dejando.","Qual conversa nossa você lembra com carinho?|Which of our conversations do you remember fondly?|¿Qué conversación nuestra recuerdas con cariño?"]],[["Cada um escolhe um programa da semana: um a dois e um com amigos. Ajustem os planos até que os dois se sintam à vontade.|Each of you picks one plan this week: one for two, one with friends. Adjust both plans until you both feel comfortable.|Cada uno elige un plan de la semana: uno en pareja y otro con amigos. Ajusten los planes hasta que ambos se sientan cómodos.","Como sei que você precisa de gente, ou de sossego?|How can I tell when you need people, or quiet?|¿Cómo sé si necesitas gente o tranquilidad?"],["Convidem dois amigos para algo curto e guardem a última hora só para vocês.|Invite two friends for something short and keep the last hour for yourselves.|Inviten a dos amigos a algo corto y guarden la última hora para ustedes.","Qual encontro com amigos foi bom para nós dois?|Which time with friends was good for both of us?|¿Qué encuentro con amigos nos gustó a los dos?"],["Vocês gostam do mesmo ritmo social. Criem um programa fixo por mês e deem um nome a ele.|You enjoy the same social pace. Create one monthly plan and give it a name.|Disfrutan del mismo ritmo social. Creen un plan fijo al mes y pónganle nombre.","Quem gostaríamos de ver mais este ano?|Who would we like to see more this year?|¿A quién nos gustaría ver más este año?"]],[["Por três dias, cada um demonstra carinho do jeito que o OUTRO prefere, não do seu.|For three days, show affection the way your PARTNER prefers, not your own way.|Durante tres días, muestren cariño como prefiere el OTRO, no a su manera.","Qual gesto meu você quase não percebe que é carinho?|Which of my gestures do you almost miss as affection?|¿Qué gesto mío casi no notas como cariño?"],["Escrevam um bilhete e façam um favor no mesmo dia. À noite, contem qual tocou mais.|Write a note and do a favor on the same day. That night, share which one meant more.|Escriban una nota y hagan un favor el mismo día. Por la noche, cuenten cuál les llegó más.","O que faz você se sentir cuidado num dia ruim?|What makes you feel cared for on a bad day?|¿Qué te hace sentir bien cuidado en un mal día?"],["Vocês recebem carinho de um jeito parecido. Repitam um gesto que funcionou no começo da relação.|You receive affection in similar ways. Repeat a gesture that worked early in your relationship.|Reciben cariño de forma parecida. Repitan un gesto que funcionó al principio de la relación.","Quando foi a última vez que você se sentiu muito amado?|When did you last feel deeply loved?|¿Cuándo fue la última vez que sentiste mucho amor?"]],[["Um lugar conhecido com uma coisa nova: a mesa de sempre, mas um pede o prato do outro.|A familiar place with one new thing: your usual table, but you order for each other.|Un lugar conocido con algo nuevo: la mesa de siempre, pero cada uno pide por el otro.","O que faz uma novidade parecer divertida, e não cansativa?|What makes something new feel fun instead of tiring?|¿Qué hace que algo nuevo sea divertido y no agotador?"],["Escrevam três ideias novas cada um. Troquem as listas e façam a única que os dois aceitarem.|Each write three new ideas. Swap lists and do the one you both accept.|Escriban tres ideas nuevas cada uno. Intercambien listas y hagan la que ambos acepten.","O que você já quis tentar e nunca me contou?|What have you wanted to try but never told me?|¿Qué has querido probar y nunca me contaste?"],["Vocês combinam no gosto por novidade ou rotina. Troquem uma única coisa na próxima saída.|You match on routine versus novelty. Change just one thing on your next outing.|Coinciden en el gusto por la rutina o la novedad. Cambien una sola cosa en la próxima salida.","Qual foi nossa melhor surpresa até hoje?|What has been our best surprise so far?|¿Cuál ha sido nuestra mejor sorpresa hasta hoy?"]],[["Um planeja o horário e o orçamento. O outro decide o destino na hora. Na próxima, invertam.|One plans the time and budget. The other picks the place on the day. Next time, switch.|Uno planea la hora y el presupuesto. El otro decide el destino en el momento. La próxima vez, cambien.","Qual parte do futuro você prefere deixar em aberto?|Which part of the future would you rather leave open?|¿Qué parte del futuro prefieres dejar abierta?"],["Escolham uma meta para 30 dias e marquem só o primeiro passo.|Pick one 30-day goal and schedule only the first step.|Elijan una meta para 30 días y agenden solo el primer paso.","O que faria você sentir que estamos no caminho certo?|What would make you feel we are on the right track?|¿Qué te haría sentir que vamos por buen camino?"],["Vocês planejam de um jeito parecido. Usem uma hora para desenhar o próximo ano em uma folha.|You plan in similar ways. Take an hour to sketch your next year on one page.|Planean de forma parecida. Dediquen una hora a dibujar el próximo año en una hoja.","O que queremos comemorar daqui a um ano?|What do we want to celebrate a year from now?|¿Qué queremos celebrar dentro de un año?"]]]
function plan(scores){
 return scores.map((points,i)=>{
  const [activity,prompt]=content[i][points<3?0:points<5?1:2]
  return {i,points,activity,prompt}
 }).sort((a,b)=>a.points-b.points)
}
module.exports=function({app,db,limit,appOrigin,live,stripe}){
 db.exec('CREATE TABLE IF NOT EXISTS love(ref TEXT PRIMARY KEY, owner TEXT UNIQUE, scores TEXT, paid TEXT UNIQUE, created INTEGER, lang TEXT)')
 const pairs=require('./pairs.cjs')({app,db,limit,appOrigin,live,stripe})
 const receipt=v=>v.startsWith('claim_')?(db.prepare('SELECT id FROM report_access WHERE token=? AND expiry>?').get(hash(v),Date.now())?.id||''):hash(v)
 const find=db.prepare('SELECT * FROM love WHERE owner=? AND created>?')
 const clean=()=>db.prepare('DELETE FROM love WHERE created<=? OR (paid IS NULL AND created<=?)').run(Date.now()-accessPeriod,Date.now()-7*86400000)
 clean()
 const json=require('express').json({limit:'1kb'})
 app.post('/love/order',limit(12),json,(req,res)=>{
   if(!live||req.get('origin')!==appOrigin(req))return res.sendStatus(403)
   const {scores,lang,payment}=req.body||{}
   if(!Array.isArray(scores)||scores.length!==5||!scores.every(x=>Number.isInteger(x)&&x>=0&&x<=6)||!['pt','en','es'].includes(lang))return res.sendStatus(400)
   clean()
   const key=randomBytes(32).toString('hex'),ref='love_'+randomBytes(16).toString('hex')
   if(payment){
     if(typeof payment!=='string'||!/^(?:cs_live_|claim_)[a-zA-Z0-9]{20,180}$/.test(payment))return res.sendStatus(400)
     if(!db.prepare('UPDATE love SET owner=?,scores=?,lang=? WHERE paid=? AND owner IS NULL').run(hash(key),JSON.stringify(scores),lang,receipt(payment)).changes)return res.sendStatus(409)
   }else db.prepare('INSERT INTO love VALUES(?,?,?,NULL,?,?)').run(ref,hash(key),JSON.stringify(scores),Date.now(),lang)
   res.cookie('__Host-love-'+ref,key,{secure:true,httpOnly:true,sameSite:'lax',path:'/',maxAge:accessPeriod})
   res.json({ref,url:payment?null:buy+'?client_reference_id='+ref+'&locale='+lang})
 })
 app.post('/love/report',limit(50),json,(req,res)=>{
   if(req.get('origin')!==appOrigin(req))return res.sendStatus(403)
   const {ref,payment}=req.body||{}
   if(payment&&typeof payment==='string'&&/^(?:cs_live_|claim_)[a-zA-Z0-9]{20,180}$/.test(payment)){
     const row=db.prepare('SELECT owner,ref FROM love WHERE paid=? AND created>?').get(receipt(payment),Date.now()-accessPeriod)
     if(!row)return res.status(202).json({pending:true})
     if(!row.owner)return res.json({prepaid:true})
     req.body.ref=row.ref
   }
   const id=req.body?.ref
   if(typeof id!=='string'||!/^love_[a-f0-9]{32}$/.test(id))return res.sendStatus(401)
   const key=(req.get('cookie')||'').split(/; */).find(x=>x.startsWith('__Host-love-'+id+'='))?.split('=')[1]
   const pair=pairs.partner(req,id)
   const row=pair||key&&(find.get(hash(key),Date.now()-accessPeriod)||db.prepare('SELECT * FROM love WHERE paid IS NOT NULL AND ref IN (SELECT id FROM report_access WHERE token=? AND expiry>?) AND created>?').get(hash(key),Date.now(),Date.now()-accessPeriod))
   if(!row||row.ref!==id)return res.sendStatus(401)
   if(pair&&!pair.scores)return res.json({pair:id})
   if(!row.paid)return res.status(202).json({pending:true})
   const scores=JSON.parse(row.scores)
   if(req.get('x-document'))return deliverPdf(req,res,'Love-Match',(l,name)=>require('./couple.cjs')(scores,l,name))
   res.json({ref:id,lang:row.lang,scores,plan:plan(scores)})
 })
 function accept(s,stamp,pairPayment){
   if(pairPayment){db.prepare("UPDATE love SET paid=?,created=? WHERE ref=? AND paid IS NULL").run(hash(s.id),stamp,s.client_reference_id);return true}
   if(s.payment_link!==link)return false
   clean()
   const ref=s.client_reference_id
   if(typeof ref==='string'&&!db.prepare('SELECT 1 FROM pairs WHERE ref=?').get(ref)&&/^love_[a-f0-9]{32}$/.test(ref)){
     const saved=db.prepare('UPDATE OR IGNORE love SET paid=?,created=? WHERE ref=? AND paid IS NULL').run(hash(s.id),stamp,ref)
     if(saved.changes)return true
   }
   db.prepare('INSERT OR IGNORE INTO love(ref,paid,created) VALUES(?,?,?)').run('love_'+randomBytes(16).toString('hex'),hash(s.id),stamp)
   return true
 }
 accept.match=pairs.match
 return accept
}
module.exports.link=link
module.exports.plan=plan
