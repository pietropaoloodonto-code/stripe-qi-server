const crypto=require('node:crypto'),app=require('express')(),express=require('express'),rate=require('express-rate-limit').rateLimit
const domain=process.env.RAILWAY_PUBLIC_DOMAIN,base='https://'+domain
const sha=x=>crypto.createHash('sha256').update(x).digest('hex')
const active=crypto.randomBytes(30).toString('hex')
let hook,stripe,nx,expires=Date.now()+5400000,stage='setup',mails=0
const ok=r=>r.headers.cookie?.split('; ').includes('__Host-qa='+active)
app.set('trust proxy',1)
app.use((req,res,next)=>{res.set({'Referrer-Policy':'same-origin','Cache-Control':'no-store','X-Frame-Options':'DENY'});next()})
app.get('/qa',(req,res)=>res.send('<meta name="viewport" content="width=device-width"><form method=post action=/unlock><input type=password name=pin autocomplete=off><button>Abrir testes</button></form>'))
app.post('/unlock',rate({limit:8,windowMs:60000}),express.urlencoded({extended:false}),(req,res)=>{
 if(req.get('origin')!==base||sha(String(req.body.pin))!=='1e28746715aee75894432c7025e04543adc3dbcbf74e5d1d071df79ee003a000')return res.sendStatus(403)
 res.cookie('__Host-qa',active,{secure:true,httpOnly:true,sameSite:'lax',path:'/'})
 res.redirect(nx?'/made-by-pipa?lang=pt#love':'/setup')
})
app.use((req,res,next)=>{
 if(Date.now()>=expires)return res.sendStatus(410)
 if(req.path==='/webhook/live'&&req.method==='POST'||ok(req))return next()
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
 hook=await stripe.webhookEndpoints.create({url:base+'/webhook/live',enabled_events:['checkout.session.completed'],description:'TEMP Love Match QA '+domain})
 if(hook.livemode)throw Error()
 nx=require('./server')({RAILWAY_PUBLIC_DOMAIN:domain,DB_PATH:':memory:',NEXO_LIVE:'1',NEXO_WEBHOOK_LIVE:hook.secret,REPORT_MAIL_KEY:mail},null,async(url,options)=>{
 let body=JSON.parse(options.body)
 if(body.to.length!==1||body.to[0]!==email||++mails>4)throw Error()
 body.subject='[TESTE LOVE MATCH] '+body.subject
 options.body=JSON.stringify(body)
 return fetch(url,options)
 },stripe)
 stage='ready';res.redirect('/made-by-pipa?lang=pt#love')
 }catch(e){await clean();stage='setup';res.status(500).send(String(e.code||e.type||'setup error'))}
})
app.get('/qa-status',(req,res)=>res.send('<p>'+stage+' / '+mails+'</p><form method=post action=/close><button>Encerrar</button></form>'))
app.post('/close',async(req,res)=>{if(req.get('origin')!==base)return res.sendStatus(403);await clean();expires=0;res.send('Webhook removido')})
app.use((req,res,next)=>nx&&/^\/(made-by-pipa|love\/(new|answer|state|report|invite|join|checkout)|webhook\/live|report-mail|report-open|recover|sample\/love\/(pt|en|es)|funnel)$/.test(req.path)?nx(req,res,next):res.sendStatus(404))
setInterval(()=>{if(Date.now()>expires)clean().catch(()=>{})},30000)
process.on('SIGTERM',async()=>{await clean().catch(()=>{});process.exit()})
app.listen(process.env.PORT||3000)