const express=require('express'),Stripe=require('stripe'),{rateLimit}=require('express-rate-limit'),{randomBytes,createHash}=require('node:crypto'),fs=require('node:fs');
const premium=require('./premium.cjs');
const hash=s=>createHash('sha256').update(s).digest('hex');
function create(env,client){
const key=env.CREATOR_STRIPE_TEST_KEY,wh=env.CREATOR_WEBHOOK_SECRET,domain=env.RAILWAY_PUBLIC_DOMAIN||env.CREATOR_DOMAIN;
if(key&&!/^sk_test_[a-zA-Z0-9]+$/.test(key))throw Error('Test credentials required');
const stripe=key&&(client||new Stripe(key,{timeout:10000,maxNetworkRetries:1})),ready=!!(stripe&&/^whsec_\w+$/.test(wh||'')&&/^[a-z0-9.-]+$/.test(domain||''));
const origin='https://'+domain,app=express(),verified=new Map();
app.disable('x-powered-by');app.set('trust proxy',1);
app.use((req,res,next)=>{res.set({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'"});next()});
app.get('/healthz',(req,res)=>res.json({app:'creator-dna',mode:'test',ready}));
app.get('/',(req,res)=>res.type('html').send(require('./locale.cjs').local(['en','es'].includes(req.query.lang)?req.query.lang:'pt')));
const valid=s=>s?.object==='checkout.session'&&s.livemode===false&&s.id?.startsWith('cs_test_')&&s.mode==='payment'&&s.payment_status==='paid'&&s.currency==='usd'&&s.amount_total===1499&&s.amount_subtotal===1499&&s.metadata?.app==='creator_dna_v1'&&/^[0-9a-f]{64}$/.test(s.metadata.attempt);
app.post('/webhook',express.raw({type:'application/json',inflate:false}), (req,res)=>{
 if(!ready)return res.sendStatus(503);
 let e;try{e=stripe.webhooks.constructEvent(req.body,req.get('stripe-signature'),wh)}catch{return res.sendStatus(400)}
 if(e.livemode===false&&['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(e.type)&&valid(e.data.object)){
 const s=e.data.object;if(verified.size>=1000)verified.delete(verified.keys().next().value);
 verified.set(s.id,{attempt:s.metadata.attempt,until:Date.now()+600000});
 console.log('Creator DNA sandbox payment verified')}
 res.sendStatus(200)
});
app.use(express.json({limit:'2kb'}));
app.use((req,res,next)=>{
 if(!ready)return res.sendStatus(503);
 if(req.get('origin')!==origin)return res.sendStatus(403);
 const {answers:a,lang}=req.body||{};
 if(!Array.isArray(a)||a.length!==36||a.some((n,i)=>!Number.isInteger(n)||n<0||n>(i<24?3:2))||!['en','es','pt'].includes(lang))return res.sendStatus(400);
 req.token=(req.headers.cookie||'').match(/(?:^|; *)__Host-creator=([a-f0-9]{64})(?:;|$)/)?.[1];
 req.bind=()=>hash('creator-v1:'+req.token+':'+a.join(''));
 next()
});
const limit=n=>rateLimit({windowMs:60000,limit:n,standardHeaders:true,legacyHeaders:false});
app.post('/checkout',limit(8),async(req,res)=>{
 req.token ||=randomBytes(32).toString('hex');
 res.cookie('__Host-creator',req.token,{secure:true,httpOnly:true,sameSite:'lax',maxAge:604800000,path:'/'});
 const lang=req.body.lang,attempt=req.bind();
 const s=await stripe.checkout.sessions.create({mode:'payment',locale:lang,allowed_payment_method_types:['card'],metadata:{app:'creator_dna_v1',attempt},
 line_items:[{quantity:1,price_data:{currency:'usd',unit_amount:1499,product_data:{name:'Creator DNA • '+({pt:'Relatório premium',en:'Premium report',es:'Informe premium'})[lang]}}}],
 success_url:origin+'/?lang='+lang+'&return=paid',cancel_url:origin+'/?lang='+lang+'&return=cancel'},{idempotencyKey:'v2'+attempt+lang+Math.floor(Date.now()/600000)});
 if(s.livemode!==false||!s.url?.startsWith('https://checkout.stripe.com/')){console.warn('DNA invalid checkout response');return res.sendStatus(502)}
 res.json({url:s.url,id:s.id})
});
app.post('/report',limit(30),async(req,res)=>{
 const id=req.body.id;
 if(!req.token||!/^cs_test_[A-Za-z0-9]{10,200}$/.test(id))return res.sendStatus(403);
 const cached=verified.get(id);
 if(cached&&cached.until>Date.now()){if(cached.attempt!==req.bind())return res.sendStatus(403)}
 else{
 const s=await stripe.checkout.sessions.retrieve(id);
 if(s.id!==id||s.metadata?.attempt!==req.bind())return res.sendStatus(403);
 if(!valid(s))return res.sendStatus(402);
 }
 res.json({html:premium(req.body.answers,req.body.lang),source:cached?.until>Date.now()?'webhook':'stripe'})
});
app.use((err,req,res,next)=>{
 const safe=x=>typeof x==='string'&&/^[a-zA-Z_]{1,45}$/.test(x)?x:'-';
 console.warn('DNA sandbox request',safe(err.name),safe(err.type),safe(err.code),safe(err.param),Number(err.statusCode)||0);
 res.sendStatus(err.status===400?400:502)
});return app
}
module.exports=create;if(require.main===module)create(process.env).listen(Number(process.env.PORT||3000));