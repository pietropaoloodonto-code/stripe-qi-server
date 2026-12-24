const express = require('express');
const Stripe = require('stripe');
const { rateLimit } = require('express-rate-limit');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes, createHash, timingSafeEqual } = require('node:crypto');

const day = 86400000;
const price = 999;
const digest = value => createHash('sha256').update(value).digest();
const bearer = req => /^Bearer ([A-Za-z0-9_-]+)$/.exec(req.get('authorization'))?.[1] || '';

function createApp(env, client) {
  if(env.RAILWAY_PUBLIC_DOMAIN){
    env={APP_ORIGIN:'https://'+env.RAILWAY_PUBLIC_DOMAIN,
      QUIZ_SERVICE_KEY:randomBytes(32).toString('base64url'),...env};
  }
  const { STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: secret,
    QUIZ_SERVICE_KEY: service, APP_ORIGIN: origin, DB_PATH: path } = env;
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
  const purge = () => db.prepare('DELETE FROM orders WHERE created <= ?').run(Date.now() - 7 * day);
  purge();
  const timer = setInterval(purge, 3600000);
  timer.unref();
  const app = express();
  app.locals.close = () => { clearInterval(timer); db.close(); };
  app.disable('x-powered-by');
  if(env.RAILWAY_PUBLIC_DOMAIN)app.set('trust proxy',1);
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // Signature verification requires the exact bytes sent by Stripe.
  app.post('/webhook', express.raw({ type: 'application/json', inflate: false }), (req, res) => {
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
    res.sendStatus(200);
  });

  const limit = n => rateLimit({ windowMs: 60000, limit: n, legacyHeaders: false });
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

  const html = require('./build')();
  app.get('/healthz', (req,res)=>{
    db.prepare('SELECT 1 FROM orders LIMIT 1').get();
    res.json({status:'ok',stripeMode:enabled?'test':'disabled'});
  });
  app.get(['/', '/quiz'], (req,res)=>res.send(html));
  app.post('/attempt', limit(15), express.json({limit:'2kb'}), (req,res)=>{
    if(req.get('origin')!==origin) return res.sendStatus(403);
    const result=require('./quiz').score(req.body?.answers);
    if(!result) return res.sendStatus(400);
    if(!enabled)return res.json({total:result.total,checkoutDisabled:true});
    const id=randomBytes(16).toString('hex');
    const token=randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO orders(id,token,result,created) VALUES(?,?,?,?)')
      .run(id,digest(token),JSON.stringify(result),Date.now());
    res.cookie('__Host-nexo-'+id,token,{secure:true,httpOnly:true,sameSite:'lax',path:'/',maxAge:7*day});
    res.json({total:result.total,id});
  });

  function authorize(req, res, next) {
    let token=bearer(req);
    if(!token){
      if(req.method==='POST' && req.get('origin')!==origin) return res.sendStatus(403);
      const id=req.get('x-attempt');
      if(!/^[a-f0-9]{32}$/.test(id||''))return res.sendStatus(401);
      token=(req.get('cookie')||'').split(/; */).find(c=>c.startsWith('__Host-nexo-'+id+'='))?.split('=')[1]||'';
    }
    const order = db.prepare('SELECT id,created,paid,session FROM orders WHERE token=? AND created>?')
      .get(digest(token), Date.now() - 7 * day);
    if (!order) return res.sendStatus(401);
    res.locals.order = order;
    next();
  }

  app.post('/create-checkout-session', limit(10), authorize, express.json({limit:'1kb'}), async (req, res) => {
    const o = res.locals.order;
    if (o.paid || Date.now() - o.created >= day) return res.sendStatus(409);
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
          success_url: origin + '/quiz?checkout=returned&id=' + o.id + '&lang=' + lang,
          cancel_url: origin + '/quiz?checkout=cancelled&id=' + o.id + '&lang=' + lang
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
    res.json({ result: JSON.parse(row.result) });
  });
  app.use((err, req, res, next) => {
    res.sendStatus([400, 413, 415].includes(err.status) ? err.status : 500);
  });
  return app;
}

if (require.main === module) createApp(process.env).listen(Number(process.env.PORT || 3000));
module.exports = createApp;

