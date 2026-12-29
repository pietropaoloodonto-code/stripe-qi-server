const crypto=require('node:crypto'),app=require('express')(),express=require('express'),rate=require('express-rate-limit').rateLimit
const domain=process.env.RAILWAY_PUBLIC_DOMAIN,base='https://'+domain
const sha=x=>crypto.createHash('sha256').update(x).digest('hex')
const active=crypto.randomBytes(30).toString('hex')
let dna,hook,stripe,nx,expires=Date.now()+10800000,stage='setup',mails=0
const ok=r=>r.headers.cookie?.split('; ').includes('__Host-qa='+active)
app.set('trust proxy',1)
app.use((req,res,next)=>{res.set({'Referrer-Policy':'same-origin','Cache-Control':'no-store','X-Frame-Options':'DENY'});next()})
const phone=crypto.randomBytes(28).toString('hex')
app.get('/phone',(req,res)=>res.send('<meta name="viewport" content="width=device-width"><form method="post"><input type="hidden" name="p"><button style="font-size:20px;padding:20px">Abrir testes no Safari</button></form><script>document.querySelector("input").value=location.hash.slice(1);history.replaceState(null,"","/phone")</script>'))
app.post('/phone',rate({limit:10,windowMs:60000}),express.urlencoded({extended:false}),(req,res)=>{
 if(stage!=='ready'||Date.now()>expires||req.get('origin')!==base||req.body.p!==phone)return res.sendStatus(403)
 res.cookie('__Host-phone',phone,{secure:true,httpOnly:true,sameSite:'lax',path:'/',expires:new Date(expires)});res.redirect('/tests')
})
app.get('/qa',(req,res)=>res.send('<meta name="viewport" content="width=device-width"><form method=post action=/unlock><input type=password name=pin autocomplete=off><button>Abrir testes</button></form>'))
app.post('/unlock',rate({limit:8,windowMs:60000}),express.urlencoded({extended:false}),(req,res)=>{
 if(req.get('origin')!==base||sha(String(req.body.pin))!=='1e28746715aee75894432c7025e04543adc3dbcbf74e5d1d071df79ee003a000')return res.sendStatus(403)
 res.cookie('__Host-qa',active,{secure:true,httpOnly:true,sameSite:'lax',path:'/'})
 res.redirect(nx?'/tests':'/setup')
})
app.use((req,res,next)=>{
 if(Date.now()>=expires)return res.sendStatus(410)
 if(req.path==='/webhook/live'&&req.method==='POST'||ok(req)||(!["/close","/setup","/qa-status"].includes(req.path)&&req.headers.cookie?.split("; ").includes("__Host-phone="+phone)))return next()
 res.sendStatus(403)
})
app.get('/setup',(req,res)=>res.send('<form method=post><input name=stripe placeholder="Stripe test" type=password autocomplete=off><input name=mail placeholder="Resend" type=password autocomplete=off><input name=email placeholder="Gmail" type=email><button>Iniciar QA</button></form>'))
async function clean(){
 if(hook){await stripe.webhookEndpoints.del(hook.id);hook=null}
}
app.post('/setup',express.urlencoded({extended:false} ),async(req,res)=>{
 const {stripe:key,mail,email}=req.body
 if(req.get('origin')!==base||!domain.endsWith('.up.railway.app')||stage!=='setup'||!/^sk_test_[a-zA-Z0-9]+$/.test(key)||!/^re_[\w-]+$/.test(mail)||sha(email)!=='a800a726d9da2c0324da8e68b05762aa8fd8c0baeb40888363e0996ea167028f')return res.sendStatus(403)
 stage='creating'
 try{
 stripe=new (require('stripe'))(key)
 hook=await stripe.webhookEndpoints.create({url:base+'/webhook/live',enabled_events:['checkout.session.completed'],description:'TEMP PIPA IPHONE '+domain})
 if(hook.livemode)throw Error()
 const send=async(url,options)=>{
 const b=JSON.parse(options.body)
 if(url!=='https://api.resend.com/emails'||b.to.length!==1||b.to[0]!==email||++mails>18)throw Error()
 b.subject='[TESTE PIPA] '+b.subject
 options.body=JSON.stringify(b)
 return fetch(url,options)
 }
 const client={webhooks:stripe.webhooks,checkout:{sessions:{
 create:async(data,opts)=>{
 delete data.allowed_payment_method_types
 data.payment_method_types=['card']
 data.customer_email=email
 data.metadata={...data.metadata,qa:sha(active)}
 data.line_items[0].price_data.product_data.name='TESTE • '+data.line_items[0].price_data.product_data.name
 if(!data.success_url.startsWith(base+'/')||!data.cancel_url.startsWith(base+'/'))throw Error()
 let s=await stripe.checkout.sessions.create(data,opts)
 if(s.livemode!==false||!s.id.startsWith('cs_test_')||!s.url.startsWith('https://checkout.stripe.com/'))throw Error()
 return s
 },retrieve:async id=>{if(!/^cs_test_/.test(id))throw Error();return stripe.checkout.sessions.retrieve(id)}
 }}}
 nx=require('./server')({RAILWAY_PUBLIC_DOMAIN:domain,DB_PATH:':memory:',NEXO_LIVE:'1',NEXO_WEBHOOK_LIVE:hook.secret,STRIPE_SECRET_KEY:key,STRIPE_WEBHOOK_SECRET:hook.secret,REPORT_MAIL_KEY:mail},client,send,client)
 dna=require('./dna-server.cjs')({CREATOR_DOMAIN:domain,CREATOR_DB:':memory:',CREATOR_STRIPE_TEST_KEY:key,CREATOR_WEBHOOK_SECRET:hook.secret,CREATOR_FROM:'reports@madebypipa.com',RESEND_API_KEY:mail},client,send)
 const r=await send('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+mail,'Content-Type':'application/json'},body:JSON.stringify({from:'Pipa <reports@madebypipa.com>',to:[email],subject:'Seu acesso privado no iPhone',text:'Abra no Safari e mantenha a mesma aba. Acesso por até 3 horas. Não compartilhe.\n'+base+'/phone#'+phone+'\n\nUse apenas o cartão fictício 4242 4242 4242 4242 no checkout identificado como TESTE. Validade 12/34, CVC 123. Nunca informe um cartão real.'})})
 if(!r.ok)throw Error('mail')
 stage='ready';res.redirect('/tests')
 }catch(e){await clean();stage='setup';res.status(500).send(String(e.code||e.type||'setup error'))}
})
app.get('/qa-status',(req,res)=>res.send('<p>'+stage+' / '+mails+'</p><form method=post action=/close><button>Encerrar</button></form>'))
app.post('/close',async(req,res)=>{if(req.get('origin')!==base)return res.sendStatus(403);await clean();expires=0;res.send('Webhook removido')})
app.get('/tests',(req,res)=>res.send('<meta name="viewport" content="width=device-width"><meta charset="utf-8"><style>body{background:#120e24;color:white;font:17px system-ui;max-width:480px;margin:8vh auto;padding:24px}a{display:block;padding:20px;margin:14px 0;background:#d8bcff;color:#140c22;border-radius:18px;font-weight:bold;text-decoration:none}</style><small>MADE BY PIPA · TESTE PRIVADO</small><h1>Teste no iPhone</h1><p>Somente cartão fictício. No Stripe, confira TESTE e use 4242 4242 4242 4242, validade 12/34 e CVC 123.</p><a href="/?lang=pt">Creator DNA →</a><a href="/quiz?lang=pt">NEXO →</a><a href="/made-by-pipa?lang=pt#love">Love Match →</a><p>Volte ao link do e-mail para escolher outro teste. Salve os arquivos antes do fim da sessão.</p>'))
app.post('/webhook/live',express.raw({type:'application/json'}),(req,res,next)=>{
 let e;try{e=stripe.webhooks.constructEvent(req.body,req.get('stripe-signature'),hook.secret)}catch{return res.sendStatus(400)}
 const s=e.data.object
 if(e.livemode!==false||s.metadata?.qa!==sha(active))return res.sendStatus(200)
 if(s.metadata.product!=='love_pair')req.url='/webhook'
 return (s.metadata.app==='creator_dna_v1'?dna:nx)(req,res,next)
})
app.use((req,res,next)=>{
 if(!nx||!dna||stage!=='ready')return res.sendStatus(403)
 if(req.path==='/'||['/checkout','/redeem','/report'].includes(req.path)||req.path==='/recover'&&req.method==='POST'||req.path.startsWith('/sample/creator/'))return dna(req,res,next)
 if(/^\/(quiz|attempt|results|create-checkout-session|made-by-pipa|love\/(new|answer|state|report|invite|join|checkout)|report-mail|report-open|recover|sample\/(love|nexo)\/(pt|en|es)|funnel)$/.test(req.path))return nx(req,res,next)
 res.sendStatus(404)
})
setInterval(()=>{if(Date.now()>expires)clean().catch(()=>{})},30000)
process.on('SIGTERM',async()=>{await clean().catch(()=>{});process.exit()})
app.listen(process.env.PORT||3000)