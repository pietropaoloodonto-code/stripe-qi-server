const test = require('node:test');
const assert = require('node:assert/strict');
const createApp = require('./server');
const Stripe = require('stripe');

test('checkout and signed payment gate', async t => {
  const env = { STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_WEBHOOK_SECRET: 'whsec_fake',
    APP_ORIGIN: 'https://quiz.example', DB_PATH: ':memory:', QUIZ_SERVICE_KEY: 'x'.repeat(43) };
  assert.throws(() => createApp({ ...env, QUIZ_SERVICE_KEY: '' }));
  assert.throws(()=>createApp({...env,STRIPE_SECRET_KEY:'sk_live_dummy'}));
  const stripe = new Stripe(env.STRIPE_SECRET_KEY);
  let id;
  const session = { id: 'cs_test', status: 'open', url: 'https://checkout.stripe.com/example' };
  stripe.checkout.sessions.create = async (params, opts) => {
    id = params.client_reference_id;
    assert.deepEqual(params.allowed_payment_method_types,['card']);
    assert.equal(params.payment_method_types,undefined);
    const spanish=session.id==='cs_test_browser';
    assert.equal(params.locale,spanish?'es':'pt-BR');
    assert.ok(params.success_url.endsWith(spanish?'lang=es':'lang=pt'));
    assert.equal(opts.idempotencyKey, id);
    assert.equal(params.line_items[0].price_data.unit_amount, 999);
    return session;
  };
  stripe.checkout.sessions.retrieve = async () => session;
  const app = createApp(env, stripe);
  const server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => { server.close(); app.locals.close(); });
  const call = (path, token, body, sig = '') => fetch('http://127.0.0.1:' + server.address().port + path, {
    method: body ? 'POST' : 'GET', body, headers: { authorization: 'Bearer ' + token,
      'content-type': 'application/json', 'stripe-signature': sig }
  });
  const order = async () => (await (await call('/orders', env.QUIZ_SERVICE_KEY,
    JSON.stringify({ result: { score: 93 } }))).json()).token;
  assert.equal((await call('/orders', 'bad', '{}')).status, 401);
  const token = await order(), other = await order();
  const checkout = () => call('/create-checkout-session', token, '{"price":1}');
  assert.equal((await (await checkout()).json()).url, session.url);
  assert.equal((await checkout()).status, 200);
  const result = () => call('/results?success=true', token);
  assert.equal((await result()).status, 202);
  assert.equal((await call('/results', 'bad')).status, 401);
  const send = (fields = {}, tamper = false) => {
    const payload = JSON.stringify({ type: 'checkout.session.completed', livemode: false,
      data: { object: { object: 'checkout.session', id: session.id, mode: 'payment',
        client_reference_id: id, amount_total: 999, currency: 'usd', payment_status: 'paid', ...fields } } });
    const sig = stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET });
    return call('/webhook', '', payload + (tamper ? ' ' : ''), sig);
  };
  assert.equal((await send({}, true)).status, 400);
  for (const bad of [{ amount_total: 1 }, { currency: 'eur' }, { payment_status: 'unpaid' },
    { id: 'another' }, { client_reference_id: 'unknown' }]) {
    assert.equal((await send(bad)).status, 200);
    assert.equal((await result()).status, 202);
  }
  assert.equal((await send()).status, 200);
  assert.equal((await send()).status, 200);
  assert.equal((await checkout()).status, 409);
  assert.equal((await call('/results', other)).status, 202);
  assert.deepEqual(await (await result()).json(), { result: { score: 93 } });

  session.id='cs_test_browser';
  const url='http://127.0.0.1:'+server.address().port;
  const headers={origin:env.APP_ORIGIN,'content-type':'application/json'};
  assert.deepEqual(await (await fetch(url+'/healthz')).json(),{status:'ok',stripeMode:'test'});
  const html=await (await fetch(url)).text();
  assert.ok(!html.includes('losango, losango'));
  const answers=require('./quiz').items.map(item=>item[4]);
  const response=await fetch(url+'/attempt',{method:'POST',headers,body:JSON.stringify({answers})});
  const payload=await response.json();
  assert.equal(payload.total,30);
  assert.equal(payload.review,undefined);
  assert.match(response.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Lax/);
  headers.cookie=response.headers.get('set-cookie').split(';')[0];
  headers['x-attempt']=payload.id;
  const get=()=>fetch(url+'/results?checkout=returned',{headers});
  assert.equal((await get()).status,202);
  assert.equal((await fetch(url+'/create-checkout-session',{method:'POST',headers,body:JSON.stringify({lang:'es'})})).status,200);
  assert.equal(id,payload.id);
  assert.equal((await send()).status,200);
  const unlocked=(await (await get()).json()).result;
  assert.equal(unlocked.review.length,30);
  const nodes={main:{focus(){}}};
  const context=require('node:vm').createContext({
    document:{documentElement:{},querySelector:k=>nodes[k]??={}},
    location:{search:'?lang=es'},URLSearchParams,unlocked
  });
  require('node:vm').runInContext(html.split('<script>')[1].split('</script>')[0]+
    ";show(unlocked);rename('Alex Silva')",context);
  assert.equal(nodes.main.innerHTML.match(/class="sheet"/g).length,11);
  assert.match(nodes.main.innerHTML,/Certificado de finalización/);
  assert.equal(nodes['.recipient'].textContent,'Alex Silva');
  assert.equal(nodes['#certButton'].disabled,false);
  delete headers.cookie;
  assert.equal((await get()).status,401);
});

test('offline quiz navigation and scoring',async()=>{
  const vm=require('node:vm');
  const main={focus(){},querySelectorAll:()=>Array(6).fill({focus(){}})};
  const nodes={main};
  const ctx=vm.createContext({document:{documentElement:{},querySelector:k=>nodes[k]??=( {})},location:{search:''},URLSearchParams});
  const run=code=>vm.runInContext(code,ctx);
  run(require('./build')(true).split('<script>')[1].split('</script>')[0]);
  run('start();choose(1);next();switchTo(1);back()');
  assert.equal(run('answers[0]'),1);
  assert.match(main.innerHTML,/Which tile/);
  run('switchTo(0)');
  assert.equal(run('step'),0);
  for(const q of require('./quiz').items)await run('choose('+q[4]+');next()');
  assert.match(main.innerHTML,/30 <em>\/ 30/);
  assert.match(main.innerHTML,/Revisão comentada/);
  assert.equal(main.innerHTML.match(/class="sheet"/g).length,11);
  assert.equal(main.innerHTML.match(/Sua escolha/g).length,30);
  run("rename('Ana Duarte');switchTo(1)");
  assert.match(main.innerHTML,/Certificate of completion/);
  assert.equal(nodes['.recipient'].textContent,'Ana Duarte');
  run('switchTo(2)');
  assert.match(main.innerHTML,/Certificado de finalización/);
  assert.ok(!main.innerHTML.includes('undefined'));
});
test('Railway without sandbox keys returns only the free score', async t=>{
  const app=createApp({RAILWAY_PUBLIC_DOMAIN:'example.org',DB_PATH:':memory:'});
  const server=app.listen(0,'127.0.0.1');
  await require('node:events').once(server,'listening');
  t.after(()=>{server.close();app.locals.close()});
  const base='http://127.0.0.1:'+server.address().port;
  const r=await fetch(base+'/attempt',{method:'POST',headers:{origin:'https://example.org','content-type':'application/json'},body:JSON.stringify({answers:Array(30).fill(0)})});
  const value=await r.json();
  assert.equal(value.checkoutDisabled,true);
  assert.equal(value.review,undefined);
  assert.equal((await fetch(base+'/webhook',{method:'POST'})).status,503);
});
test('live Payment Link: exact product, signed event, owner, replay and direct link',async t=>{
 const secret='whsec_'+'q'.repeat(25);
 const env={RAILWAY_PUBLIC_DOMAIN:'example.org',DB_PATH:':memory:',NEXO_WEBHOOK_LIVE:secret,NEXO_LIVE:'1'};
 const app=createApp(env),server=app.listen(0,'127.0.0.1');
 await require('node:events').once(server,'listening');
 t.after(()=>{server.close();app.locals.close()});
 const base='http://127.0.0.1:'+server.address().port;
 const stripe=new Stripe('sk_test_dummy');
 const headers={origin:'https://example.org','content-type':'application/json'};
 const call=(path,data,extra={})=>fetch(base+path,{headers:{...headers,...extra},method:data?'POST':'GET',body:data?JSON.stringify(data):undefined});
 const answers=Array(30).fill(0);
 const first=await call('/attempt',{answers}),{id}=await first.json();
 const owner={cookie:first.headers.get('set-cookie').split(';')[0],'x-attempt':id};
 assert.equal((await call('/create-checkout-session',{lang:'pt'},owner)).status,409);
 const checkout=await (await call('/create-checkout-session',{lang:'pt',confirmLive:true},owner)).json();
 assert.ok(checkout.url.startsWith('https://buy.stripe.com/7sYeVc6WD9QQa5ka5Kg7e00?'));
 const payment='cs_live_'+'a'.repeat(48);
 const session={object:'checkout.session',created:Math.floor(Date.now()/1000),id:payment,client_reference_id:new URL(checkout.url).searchParams.get('client_reference_id'),payment_link:'plink_1SIM9HAzw2Myu5SqgC8jKtKV',mode:'payment',payment_status:'paid',amount_subtotal:999,amount_total:1069,total_details:{amount_tax:70},currency:'usd',livemode:true};
 const send=async (diff={},s=secret)=>{
  const event={type:'checkout.session.completed',livemode:true,data:{object:{...session,...diff}}};
  const sig=stripe.webhooks.generateTestHeaderString({payload:JSON.stringify(event),secret:s});
  return call('/webhook/live',event,{'stripe-signature':sig});
 };
 assert.equal((await send({},'whsec_other')).status,400);
 for(const wrong of [{livemode:false},{payment_link:'love'},{amount_subtotal:998},{payment_status:'unpaid'},{currency:'brl'}]){
  await send(wrong);assert.equal((await call('/results',null,owner)).status,202);
 }
 assert.equal((await send()).status,200);
 assert.equal((await send()).status,200);
 assert.equal((await (await call('/purchase',{payment})).json()).id,id);
 assert.equal((await call('/results',null,{'x-attempt':id})).status,401);
 assert.equal((await (await call('/results',null,owner)).json()).result.review.length,30);
 assert.equal((await call('/attempt',{payment,answers})).status,409);
 const direct='cs_live_'+'b'.repeat(48);
 await send({id:direct,client_reference_id:null});
 assert.ok((await (await call('/purchase',{payment:direct})).json()).prepaid);
 assert.equal((await (await call('/attempt',{answers,payment:direct})).json()).review.length,30);
 assert.equal((await call('/attempt',{answers,payment:direct})).status,409);
});