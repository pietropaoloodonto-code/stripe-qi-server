function deliverPdf(req,res,file,render){
 const name=decodeURIComponent(req.get('x-pdf-name')||'').trim().slice(0,55)||'Made by Pipa'
 const l=['pt','en','es'].indexOf(req.get('x-pdf-lang'))
 return res.set('Cache-Control','private, no-store').attachment(file+'.pdf').type('application/pdf').send(render(l<0?0:l,name==='PIPA DEMO'?'Pipa':name))
}
function installFunnel(app,file,apps,allowed){
 const crypto=require('node:crypto'),sql=new (require('node:sqlite').DatabaseSync)(file)
 const verifier=crypto.createPublicKey({key:Buffer.from('MCowBQYDK2VwAyEALPsaMGwgkBA85WMQB2qrVbkOwC2CgJ7zb+q6AWtLiZ0=','base64'),type:'spki',format:'der'})
 sql.exec('PRAGMA busy_timeout=2000;CREATE TABLE IF NOT EXISTS funnel_v1(day TEXT,product TEXT,stage TEXT,n INTEGER NOT NULL,PRIMARY KEY(day,product,stage))')
 const add=sql.prepare('INSERT INTO funnel_v1 VALUES(date("now"),?,?,1) ON CONFLICT(day,product,stage) DO UPDATE SET n=n+1'.replace('"now"',"'now'"))
 const stages=['visit','start','third','twoThirds','finish','checkout']
 const throttle=rateLimit({windowMs:60000,limit:180,legacyHeaders:false})
 app.post('/funnel',throttle,express.json({limit:'256b'}),(req,res)=>{
   const {product,stage}=req.body||{}
   if(!allowed(req)||!apps.includes(product)||!stages.includes(stage))return res.sendStatus(400)
   add.run(product,stage);res.sendStatus(204)
 })
 app.get('/funnel',throttle,(req,res)=>{
   const ts=req.get('x-pipa-time')||'',sig=req.get('x-pipa-signature')||''
   if(!/^\d{13}$/.test(ts)||Math.abs(Date.now()-Number(ts))>60000||!crypto.verify(null,Buffer.from('funnel:'+apps[0]+':'+ts),verifier,Buffer.from(sig,'base64')))return res.sendStatus(403)
   sql.exec("DELETE FROM funnel_v1 WHERE day<date('now','-89 day')")
   res.json({days:sql.prepare("SELECT day,product,stage,n FROM funnel_v1 WHERE day>=date('now','-29 day') ORDER BY day").all()})
 })
 return ()=>sql.close()
}
const express=require('express'),Stripe=require('stripe'),{rateLimit}=require('express-rate-limit'),{randomBytes,createHash}=require('node:crypto'),fs=require('node:fs');
const premium=require('./premium.cjs');
const hash=s=>createHash('sha256').update(s).digest('hex');
function create(env,client,send){
const live=env.CREATOR_LIVE==='1',mode=live?'live':'test';
const key=live?env.CREATOR_STRIPE_LIVE_KEY:env.CREATOR_STRIPE_TEST_KEY,wh=live?env.CREATOR_WEBHOOK_LIVE:env.CREATOR_WEBHOOK_SECRET,domain=env.CREATOR_DOMAIN||env.RAILWAY_PUBLIC_DOMAIN;
const demoSender=/@resend\.dev$/i.test(env.CREATOR_FROM||'');
const mail=!!((!demoSender||(!live&&env.CREATOR_TEST_TO?.includes('@')))&&env.CREATOR_DB&&env.RESEND_API_KEY?.startsWith('re_')&&/^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(env.CREATOR_FROM||''));
if(key&&!(live?/^rk_live_[a-zA-Z0-9]+$/:/^sk_test_[a-zA-Z0-9]+$/).test(key))throw Error('Wrong key mode');
if(live&&(!mail||!key||!wh||wh===env.CREATOR_WEBHOOK_SECRET||!domain||env.CREATOR_DB===':memory:'))throw Error('Incomplete production configuration');
const stripe=key&&(client||new Stripe(key,{timeout:10000,maxNetworkRetries:1})),ready=!!(stripe&&/^whsec_\w+$/.test(wh||'')&&/^[a-z0-9.-]+$/.test(domain||''));
const origin='https://'+domain,app=express(),verified=new Map();
const db=mail?require('./recover.cjs')(env.CREATOR_DB,mode,origin,env,send):null;
async function confirm(s){
 if(!db?.paid(s))return
 const lang=['pt','en','es'].includes(s.metadata?.lang)?s.metadata.lang:'pt'
 await db.request(s.customer_details.email,lang,true)
}
app.disable('x-powered-by');app.set('trust proxy',1);
app.use((req,res,next)=>{res.set({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'"});next()});
const pdfSamples=new Map()
app.get('/sample/:product/:locale', (req,res)=>{
 const {product,locale}=req.params,l=['pt','en','es'].indexOf(locale)
 if(l<0||!['creator'].includes(product))return res.sendStatus(404)
 const key=product+locale
 if(!pdfSamples.has(key))pdfSamples.set(key,premium(Array(36).fill(1),locale,'PIPA DEMO'))
 res.type('application/pdf').send(pdfSamples.get(key))
})
app.get('/healthz',(req,res)=>res.json({app:'creator-dna',mode,ready,recovery:mail,sender:mail?(demoSender?'sandbox':'custom'):'off'}));
app.get('/',(req,res)=>res.type('html').send(require('./locale.cjs').local(['en','es'].includes(req.query.lang)?req.query.lang:'pt',live,mail)));
const valid=s=>(!s?.created||s.created*1000>Date.now()-2592000000)&&s?.object==='checkout.session'&&s.livemode===live&&s.id?.startsWith('cs_'+mode+'_')&&s.mode==='payment'&&s.payment_status==='paid'&&s.currency==='usd'&&s.amount_total===1499&&s.amount_subtotal===1499&&s.metadata?.app==='creator_dna_v1'&&/^[0-9a-f]{64}$/.test(s.metadata.attempt);
if(!live&&env.CREATOR_WEBHOOK_LIVE&&env.CREATOR_WEBHOOK_LIVE!==wh)app.post('/webhook/live',express.raw({type:'application/json',inflate:false}),(req,res)=>{
 try{Stripe.webhooks.constructEvent(req.body,req.get('stripe-signature'),env.CREATOR_WEBHOOK_LIVE);res.sendStatus(200)}catch{res.sendStatus(400)}
});
app.post(live?'/webhook/live':'/webhook',express.raw({type:'application/json',inflate:false}), async(req,res)=>{
 if(!ready)return res.sendStatus(503);
 let e;try{e=stripe.webhooks.constructEvent(req.body,req.get('stripe-signature'),wh)}catch{return res.sendStatus(400)}
 if(e.livemode===live&&['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(e.type)&&valid(e.data.object)){
 const s=e.data.object;await confirm(s);if(verified.size>=1000)verified.delete(verified.keys().next().value);
 verified.set(s.id,{attempt:s.metadata.attempt,until:Date.now()+600000});
 console.log('Creator DNA payment verified')}
 res.sendStatus(200)
});
app.locals.closeFunnel=installFunnel(app,env.CREATOR_DB||':memory:',['creator'],req=>req.get('origin')===origin)
app.use(express.json({limit:'2kb'}));
app.use((req,res,next)=>{
 if(!ready)return res.sendStatus(503);
 if(req.get('origin')!==origin)return res.sendStatus(403);
 const {answers:a,lang}=req.body||{};
 if(!['pt','en','es'].includes(lang))return res.sendStatus(400);
 if(req.path==='/recover'||req.path==='/redeem')return next();
 if(!Array.isArray(a)||a.length!==36||a.some((n,i)=>!Number.isInteger(n)||n<0||n>(i<24?3:2))||!['en','es','pt'].includes(lang))return res.sendStatus(400);
 req.token=(req.headers.cookie||'').match(/(?:^|; *)__Host-creator=([a-f0-9]{64})(?:;|$)/)?.[1];
 req.bind=()=>hash('creator-v1:'+req.token+':'+a.join(''));
 next()
});
const limit=n=>rateLimit({windowMs:60000,limit:n,standardHeaders:true,legacyHeaders:false});
const cookie=(res,t)=>res.cookie('__Host-creator',t,{secure:true,httpOnly:true,sameSite:'lax',maxAge:2592000000,path:'/'});
app.post('/recover',limit(4),(req,res)=>{
 if(!mail)return res.sendStatus(503);
 res.sendStatus(202);setImmediate(()=>db.request(req.body.email,req.body.lang).catch(()=>console.warn('Recovery unavailable')))
});
app.post('/redeem',limit(10),(req,res)=>{
 if(!mail)return res.sendStatus(503);
 const owner=randomBytes(32).toString('hex'),reports=db.redeem(req.body.token,owner);
 if(!reports.length)return res.sendStatus(403);
 cookie(res,owner);res.json({reports})
});
app.post('/checkout',limit(8),async(req,res)=>{
 if(live&&req.body.live!==true)return res.sendStatus(409);
 req.token ||=randomBytes(32).toString('hex');
 res.cookie('__Host-creator',req.token,{secure:true,httpOnly:true,sameSite:'lax',maxAge:2592000000,path:'/'});
 const lang=req.body.lang,attempt=req.bind();
 const s=await stripe.checkout.sessions.create({mode:'payment',locale:lang,allowed_payment_method_types:['card'],metadata:{app:'creator_dna_v1',attempt,lang},
 line_items:[{quantity:1,price_data:{currency:'usd',unit_amount:1499,product_data:{name:'Creator DNA • '+({pt:'Relatório premium',en:'Premium report',es:'Informe premium'})[lang]}}}],
 success_url:origin+'/?lang='+lang+'&return=paid',cancel_url:origin+'/?lang='+lang+'&return=cancel'},{idempotencyKey:'v2'+attempt+lang+Math.floor(Date.now()/600000)});
 if(s.livemode!==live||!s.url?.startsWith('https://checkout.stripe.com/')){console.warn('DNA invalid checkout response');return res.sendStatus(502)}
 db?.save(s,req.body.answers);
 res.json({url:s.url,id:s.id})
});
app.post('/report',limit(30),async(req,res)=>{
 const respond=source=>req.get('x-document')?deliverPdf(req,res,'Creator-DNA',(_,name)=>premium(req.body.answers,req.body.lang,name)):res.json({html:premium(req.body.answers,req.body.lang),source})
 const id=req.body.id;
 if(!req.token||typeof id!=='string'||!id.startsWith('cs_'+mode+'_')||!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id))return res.sendStatus(403);
 if(db?.allowed(id,req.token,req.body.answers))return respond('email');
 const cached=verified.get(id);
 if(cached&&cached.until>Date.now()){if(cached.attempt!==req.bind())return res.sendStatus(403)}
 else{
 const s=await stripe.checkout.sessions.retrieve(id);
 if(s.id!==id||s.metadata?.attempt!==req.bind())return res.sendStatus(403);
 if(!valid(s))return res.sendStatus(402);await confirm(s);
 }
 respond(cached?.until>Date.now()?'webhook':'stripe')
});
app.use((err,req,res,next)=>{
 const safe=x=>typeof x==='string'&&/^[a-zA-Z_]{1,45}$/.test(x)?x:'-';
 console.warn('DNA request',safe(err.name),safe(err.type),safe(err.code),safe(err.param),Number(err.statusCode)||0);
 res.sendStatus(err.status===400?400:502)
});return app
}
module.exports=create;if(require.main===module)create(process.env).listen(Number(process.env.PORT||3000));