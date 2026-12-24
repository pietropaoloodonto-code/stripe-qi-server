const test = require('node:test');
const assert = require('node:assert/strict');
const createApp = require('./server');
const Stripe = require('stripe');

test('Love Match: exact product, signed event, owner, replay and direct link',async t=>{
 const secret='whsec_'+'q'.repeat(25);
 const env={RAILWAY_PUBLIC_DOMAIN:'example.org',DB_PATH:':memory:',NEXO_WEBHOOK_LIVE:secret,NEXO_LIVE:'1'};
 const app=createApp(env),server=app.listen(0,'127.0.0.1');
 await require('node:events').once(server,'listening');
 t.after(()=>{server.close();app.locals.close()});
 const base='http://127.0.0.1:'+server.address().port;
 const stripe=new Stripe('sk_test_dummy');
 const headers={origin:'https://example.org','content-type':'application/json'};
 const call=(path,data,extra={})=>fetch(base+path,{headers:{...headers,...extra},method:data?'POST':'GET',body:data?JSON.stringify(data):undefined});
 const data={lang:'es',scores:[6,0,2,1,4]}
 assert.equal((await call('/love/order',{...data,scores:[8]})).status,400)
 assert.equal((await call('/love/order',data,{origin:'https://wrong.test'})).status,403)
 const first=await call('/love/order',data),checkout=await first.json()
 const owner={cookie:first.headers.get('set-cookie').split(';')[0]},request={ref:checkout.ref}
 const report=()=>call('/love/report',request,owner)
 const payment='cs_live_'+'a'.repeat(48);
 const session={object:'checkout.session',created:Math.floor(Date.now()/1000),id:payment,client_reference_id:new URL(checkout.url).searchParams.get('client_reference_id'),payment_link:'plink_1SIirVAzw2Myu5SqTc86dHcp',mode:'payment',payment_status:'paid',amount_subtotal:699,amount_total:769,total_details:{amount_tax:70},currency:'usd',livemode:true};
 const send=async (diff={},s=secret)=>{
  const event={type:'checkout.session.completed',livemode:true,data:{object:{...session,...diff}}};
  const sig=stripe.webhooks.generateTestHeaderString({payload:JSON.stringify(event),secret:s});
  return call('/webhook/live',event,{'stripe-signature':sig});
 };
 assert.equal((await send({},'whsec_other')).status,400);

 for(const wrong of [{livemode:false},{payment_link:'love'},{amount_subtotal:999},{payment_status:'unpaid'},{currency:'brl'}]){
 await send(wrong);assert.equal((await report()).status,202)}
 await send();await send()
 assert.equal((await call('/love/report',{payment})).status,401)
 assert.equal((await call('/love/report',request)).status,401)
 assert.equal((await (await report()).json()).plan[0].i,1)
 assert.equal((await (await call('/love/report',{payment},owner)).json()).lang,'es')
 assert.equal((await call('/purchase',{payment})).status,202)
 const direct='cs_live_'+'b'.repeat(48)
 await send({id:direct,client_reference_id:null})
 assert.equal((await call('/love/order',{...data,payment:direct})).status,200)
 assert.equal((await call('/love/order',{...data,payment:direct})).status,409)
})