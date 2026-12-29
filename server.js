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
const express = require('express');
const Stripe = require('stripe');
const { rateLimit } = require('express-rate-limit');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes, createHash, timingSafeEqual } = require('node:crypto');

const day = 86400000;
const price = 999;
const digest = value => createHash('sha256').update(value).digest();
const bearer = req => /^Bearer ([A-Za-z0-9_-]+)$/.exec(req.get('authorization'))?.[1] || '';

function createApp(env, client, sendMail, pairClient) {
  if(env.RAILWAY_PUBLIC_DOMAIN){
    env={APP_ORIGIN:'https://'+env.RAILWAY_PUBLIC_DOMAIN,
      QUIZ_SERVICE_KEY:randomBytes(32).toString('base64url'),...env};
  }
  const { STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: secret,
    QUIZ_SERVICE_KEY: service, APP_ORIGIN: origin, DB_PATH: path } = env;
  // Keep existing browser-bound orders accessible on their original host.
  const appOrigin = req => {
    const host = req.hostname.toLowerCase();
    if (env.RAILWAY_PUBLIC_DOMAIN && (host === 'nexo.madebypipa.com' ||
        host === 'stripe-qi-server-production.up.railway.app')) return 'https://' + host;
    return origin;
  };
  const liveSecret=env.NEXO_WEBHOOK_LIVE;
  const live=env.NEXO_LIVE==='1';
  if(live && (!/^whsec_[a-zA-Z0-9]{16,}$/.test(liveSecret||'') || false))throw Error('Missing dedicated live signing secret');
  const enabled=Boolean(key && secret);
  if ((key && !/^sk_test_.+/.test(key)) || (secret && !/^whsec_.+/.test(secret)) ||
      !/^[a-zA-Z0-9_-]{43,}$/.test(service || '') || !path ||
      !origin?.startsWith('https://') || new URL(origin).origin !== origin)
    throw Error('Invalid configuration. See .env.example');
  const stripe = enabled ? (client || new Stripe(key, { timeout: 10000, maxNetworkRetries: 1 })) : null;
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, token BLOB UNIQUE NOT NULL, result TEXT NOT NULL,
    created INTEGER NOT NULL, session TEXT UNIQUE, paid INTEGER DEFAULT 0
  ); CREATE INDEX IF NOT EXISTS expiry ON orders(created)`);
  db.exec(`CREATE TABLE IF NOT EXISTS receipts (
    digest BLOB PRIMARY KEY, attempt TEXT, created INTEGER NOT NULL
  ); CREATE UNIQUE INDEX IF NOT EXISTS paid_attempt ON receipts(attempt)`);
  const purge = () => {
    if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='love'").get())db.prepare("DELETE FROM love WHERE created<=? OR (paid IS NULL AND created<=?)").run(Date.now()-30*day,Date.now()-7*day);
    db.prepare('DELETE FROM receipts WHERE created <= ?').run(Date.now()-30*day);
    db.prepare('DELETE FROM orders WHERE created <= ? OR (paid=0 AND created<=?)').run(Date.now()-30*day,Date.now()-7*day);
  };
  purge();
  const timer = setInterval(()=>{purge();recovery.clean()}, 3600000);
  timer.unref();
  const app = express();
  app.locals.close = () => { clearInterval(timer); db.close(); };
  app.disable('x-powered-by');
  if(env.RAILWAY_PUBLIC_DOMAIN)app.set('trust proxy',1);
  app.use((req, res, next) => {
    res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});
    next();
  });

  const closeFunnel=installFunnel(app,path,['nexo','love'],req=>req.get('origin')===appOrigin(req))
  const closeOrders=app.locals.close
  app.locals.close=()=>{closeFunnel();closeOrders()}
  // Signature verification requires the exact bytes sent by Stripe.
  app.post('/webhook', express.raw({ type: 'application/json', inflate: false }), async (req, res) => {
    if(!stripe)return res.sendStatus(503);
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, req.get('stripe-signature'), secret);
    } catch {
      return res.sendStatus(400);
    }
    if (event.type !== 'checkout.session.completed' ||
        event.livemode !== false) return res.sendStatus(200);
    const s = event.data.object;
    if (s.object !== 'checkout.session' || s.mode !== 'payment' ||
        s.payment_status !== 'paid' || s.amount_total !== price ||
        s.currency !== 'usd' || !s.client_reference_id || !s.id) return res.sendStatus(200);
    const order = db.prepare('SELECT session FROM orders WHERE id=?').get(s.client_reference_id);
    // Ask Stripe to retry if checkout creation has not yet persisted the session.
    if (order && !order.session) return res.sendStatus(503);
    db.prepare('UPDATE orders SET paid=1 WHERE id=? AND session=? AND paid=0')
      .run(s.client_reference_id, s.id);
    if(order?.session===s.id){db.prepare('INSERT OR IGNORE INTO receipts VALUES(?,?,?)').run(digest(s.id),s.client_reference_id,s.created*1000);await recovery.remember(s,'nexo',s.created*1000,appOrigin(req))}
    res.sendStatus(200);
  });

  const limit = n => rateLimit({ windowMs: 60000, limit: n, legacyHeaders: false });
  // The Payment Link only requires its own signing secret. No live API key.
  const love=require('./love.cjs');
  const pairStripe=pairClient||(/^rk_live_[a-zA-Z0-9]+$/.test(env.LOVE_STRIPE_KEY||'')?new Stripe(env.LOVE_STRIPE_KEY,{timeout:10000,maxNetworkRetries:1}):null)
  const fulfillLove=love({app,db,limit,appOrigin,live,stripe:pairStripe});
  const recovery=require('./recovery.cjs')(app,db,env,limit,appOrigin,sendMail);
  const linkId='plink_1SIM9HAzw2Myu5SqgC8jKtKV';
  const buy='/blocked';
  app.post('/webhook/live',express.raw({type:'application/json',inflate:false}),async(req,res)=>{
    if(!liveSecret || false)return res.sendStatus(503);
    let event;
    try{event=Stripe.webhooks.constructEvent(req.body,req.get('stripe-signature'),liveSecret)}
    catch{return res.sendStatus(400)}
    const s=event.data.object;
    const pairPayment=fulfillLove.match(s)
    const expected=pairPayment||s.payment_link===love.link?699:price;
    if(!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type) ||
       event.livemode!==false || s.livemode!==false || s.object!=='checkout.session' ||
       (!pairPayment && s.payment_link!==linkId && s.payment_link!==love.link) || s.mode!=='payment' || s.payment_status!=='paid' ||
       !/^cs_test_[A-Za-z0-9]+$/.test(s.id) || s.currency!=='usd' ||
       s.amount_subtotal!==expected || s.amount_total!==expected+(s.total_details?.amount_tax||0) ||
       s.total_details?.amount_discount || s.total_details?.amount_shipping) return res.sendStatus(200);
    const stamp=s.created*1000;
    if(!Number.isFinite(stamp)||stamp<Date.now()-30*day||stamp>Date.now()+300000)return res.sendStatus(200);
    if(fulfillLove(s,stamp,pairPayment)){await recovery.remember(s,'love',stamp,appOrigin(req));return res.sendStatus(200);}
    const ref=s.client_reference_id;
    const pending=typeof ref==='string' && /^nexo_[a-f0-9]{32}$/.test(ref)
      ?db.prepare('SELECT id FROM orders WHERE session=? AND paid=0').get(ref):null;
    db.exec('BEGIN IMMEDIATE');
    try{
      const saved=db.prepare('INSERT OR IGNORE INTO receipts(digest,attempt,created) VALUES(?,?,?)')
        .run(digest(s.id),pending?.id||null,stamp);
      if(saved.changes && pending)db.prepare('UPDATE orders SET paid=1,created=? WHERE id=?').run(stamp,pending.id);
      db.exec('COMMIT');
    }catch(err){db.exec('ROLLBACK');throw err}
    await recovery.remember(s,'nexo',stamp,appOrigin(req));
    res.sendStatus(200);
  });
  function receipt(req){
    const sid=req.body?.payment;
    if(typeof sid==='string'&&/^claim_[a-f0-9]{64}$/.test(sid)){
      const r=db.prepare('SELECT id FROM report_access WHERE token=? AND expiry>?').get(digest(sid).toString('hex'),Date.now())
      return r&&db.prepare('SELECT * FROM receipts WHERE digest=? AND created>?').get(Buffer.from(r.id,'hex'),Date.now()-30*day)
    }
    if(typeof sid!=='string'||!/^cs_test_[a-zA-Z0-9]{20,180}$/.test(sid))return null;
    return db.prepare('SELECT * FROM receipts WHERE digest=? AND created>?').get(digest(sid),Date.now()-30*day);
  }
  app.post('/purchase',limit(45),express.json({limit:'1kb'}),(req,res)=>{
    if(req.get('origin')!==appOrigin(req))return res.sendStatus(403);
    const row=receipt(req);
    if(!row)return res.status(202).json({pending:true});
    if(!row.attempt)return res.json({prepaid:true});
    // An existing attempt still requires the original browser cookie on /results.
    res.json({id:row.attempt});
  });
  app.post('/orders', limit(120), (req, res, next) => {
    if (!timingSafeEqual(digest(bearer(req)), digest(service))) return res.sendStatus(401);
    next();
  }, express.json({ limit: '32kb' }), (req, res) => {
    const result = req.body?.result;
    if (!result || typeof result !== 'object' || Array.isArray(result)) return res.sendStatus(400);
    const token = randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO orders(id,token,result,created) VALUES(?,?,?,?)')
      .run(randomBytes(16).toString('hex'), digest(token), JSON.stringify(result), Date.now());
    res.status(201).json({ token });
  });

  const html = require('./build')().replace('const isLive=false;', 'const isLive=false;');
  const pdfSamples=new Map()
app.get('/sample/:product/:locale', (req,res)=>{
 const {product,locale}=req.params,l=['pt','en','es'].indexOf(locale)
 if(l<0||!['nexo','love'].includes(product))return res.sendStatus(404)
 const key=product+locale
 if(!pdfSamples.has(key))pdfSamples.set(key,product==='love'?require('./couple.cjs')([5,4,3,2,6],l,'PIPA DEMO'):require('./cognitive.cjs')(require('./quiz').score(Array(30).fill(1)),l,'PIPA DEMO'))
 res.type('application/pdf').send(pdfSamples.get(key))
})
app.get('/healthz', (req,res)=>{
    db.prepare('SELECT 1 FROM orders LIMIT 1').get();
    res.json({status:'ok',stripeMode:live?'live':enabled?'test':'disabled'});
  });
  app.get('/made-by-pipa',(req,res)=>res.send(require('node:fs').readFileSync(require('node:path').join(__dirname,'pipa.html'),'utf8').replace('const pairReady=false','const pairReady='+Boolean(live&&pairStripe)).replace('const mailReady=false','const mailReady='+recovery.enabled)));
  app.get('/love',(req,res)=>res.redirect('/made-by-pipa#love'));
  app.get(['/', '/quiz'], (req,res)=>res.send(html.replace('const mailReady=false','const mailReady='+recovery.enabled)));
  app.post('/attempt', limit(15), express.json({limit:'2kb'}), (req,res)=>{
    if(req.get('origin')!==appOrigin(req)) return res.sendStatus(403);
    const result=require('./quiz').score(req.body?.answers);
    if(!result) return res.sendStatus(400);
    const prepaid=receipt(req);
    if(req.body.payment && (!prepaid || prepaid.attempt))return res.sendStatus(409);
    if(!prepaid&&!live&&!enabled)return res.json({total:result.total,checkoutDisabled:true});
    const id=randomBytes(16).toString('hex');
    const token=randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO orders(id,token,result,created) VALUES(?,?,?,?)')
      .run(id,digest(token),JSON.stringify(result),Date.now());
    res.cookie('__Host-nexo-'+id,token,{secure:true,httpOnly:true,sameSite:'lax',path:'/',maxAge:30*day});
    if(prepaid){
      db.prepare('UPDATE receipts SET attempt=? WHERE digest=? AND attempt IS NULL').run(id,prepaid.digest);
      db.prepare('UPDATE orders SET paid=1,created=? WHERE id=?').run(prepaid.created,id);
      return res.json({...result,id});
    }
    res.json({total:result.total,id});
  });

  function authorize(req, res, next) {
    let token=bearer(req);
    if(!token){
      if(req.method==='POST' && req.get('origin')!==appOrigin(req)) return res.sendStatus(403);
      const id=req.get('x-attempt');
      if(!/^[a-f0-9]{32}$/.test(id||''))return res.sendStatus(401);
      token=(req.get('cookie')||'').split(/; */).find(c=>c.startsWith('__Host-nexo-'+id+'='))?.split('=')[1]||'';
    }
    const order = db.prepare('SELECT id,created,paid,session FROM orders WHERE (token=? OR (paid=1 AND id IN (SELECT id FROM report_access WHERE token=? AND expiry>?))) AND created>?')
      .get(digest(token),digest(token).toString('hex'),Date.now(),Date.now()-30*day);
    if (!order) return res.sendStatus(401);
    res.locals.order = order;
    next();
  }

  app.post('/create-checkout-session', limit(10), authorize, express.json({limit:'1kb'}), async (req, res) => {
    const o = res.locals.order;
    if (o.paid || Date.now() - o.created >= day) return res.sendStatus(409);
    if(false){
      if(req.body?.confirmLive!==true)return res.sendStatus(409);
      if(o.session && !o.session.startsWith('nexo_'))return res.sendStatus(409);
      const ref=o.session||'nexo_'+randomBytes(16).toString('hex');
      db.prepare('UPDATE orders SET session=? WHERE id=? AND paid=0').run(ref,o.id);
      return res.json({url:buy+'?client_reference_id='+ref});
    }
    if(o.session?.startsWith('nexo_'))return res.sendStatus(409);
    if(!stripe)return res.sendStatus(503);
    const lang=['en','es','pt'].includes(req.body?.lang)?req.body.lang:'pt';
    const product={pt:'Nexo • Relatório e certificado',en:'Nexo • Report and certificate',es:'Nexo • Informe y certificado'};
    let session;
    try {
      session = o.session ? await stripe.checkout.sessions.retrieve(o.session) :
        await stripe.checkout.sessions.create({
          locale:lang==='pt'?'pt-BR':lang, mode: 'payment', allowed_payment_method_types: ['card'], client_reference_id: o.id,
          line_items: [{ quantity: 1, price_data: {
            currency: 'usd', unit_amount: price, product_data: { name: product[lang] }
          } }],
          success_url: appOrigin(req) + '/quiz?checkout=returned&id=' + o.id + '&lang=' + lang,
          cancel_url: appOrigin(req) + '/quiz?checkout=cancelled&id=' + o.id + '&lang=' + lang
        }, { idempotencyKey: o.id });
    } catch (err) {
      // Only diagnostic fields. Never log the request, message or credentials.
      console.error('Checkout failure', JSON.stringify({
        type:err.type, status:err.statusCode, code:err.code,
        param:err.param, network:err.detail?.code, request:err.requestId
      }));
      return res.sendStatus(502);
    }
    if (session.status !== 'open' || !session.url) return res.sendStatus(409);
    const saved = db.prepare('UPDATE orders SET session=? WHERE id=? AND paid=0 AND (session IS NULL OR session=?)')
      .run(session.id, o.id, session.id);
    if (!saved.changes) return res.sendStatus(409);
    res.json({ url: session.url });
  });

  app.get('/results', limit(90), authorize, (req, res) => {
    const o = res.locals.order;
    if (!o.paid) return res.status(202).json({ status: 'pending' });
    const row = db.prepare('SELECT result FROM orders WHERE id=?').get(o.id);
    if(req.get('x-document'))return deliverPdf(req,res,'NEXO',(l,name)=>require('./cognitive.cjs')(JSON.parse(row.result),l,name,req.get('x-document')==='cert'))
    res.json({ result: JSON.parse(row.result) });
  });
  app.use((err, req, res, next) => {
    res.sendStatus([400, 413, 415].includes(err.status) ? err.status : 500);
  });
  return app;
}

if (require.main === module) createApp(process.env).listen(Number(process.env.PORT || 3000));
module.exports = createApp;

