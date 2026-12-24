const test=require('node:test'),assert=require('node:assert/strict'),vm=require('vm'),Stripe=require('stripe'),create=require('./dna-server.cjs'),{local}=require('./locale.cjs');
test('36 questions in three languages',()=>{
for(const lang of ['pt','en','es']){
const html=local(lang),js=html.split('<script>')[1].split('</script>')[0];new vm.Script(js);
const main={style:{},focus(){},querySelectorAll(){return Array(4).fill({focus(){}})}};
let code=js.slice(0,js.indexOf('const canvas='))+js.slice(js.indexOf('function score'));
vm.runInNewContext(code+';start();for(let i=0;i<36;i++){choose(i%3);advance()}assert(main.innerHTML.includes(T[54]));assert(!main.innerHTML.includes("undefined"))',{assert,document:{querySelector:()=>main,body:{classList:{remove(){}}}},sessionStorage:{removeItem(){},setItem(){}},location:{},paused:true,clearInterval,window:{addEventListener(){},scrollTo(){}}})
assert(!html.includes('function calendar'));assert(!html.includes('class="day"'))}})
test('test mode, owner binding, paid webhook and API recovery',async t=>{
 const env={CREATOR_DOMAIN:'test.example',CREATOR_STRIPE_TEST_KEY:'sk_test_fake',CREATOR_WEBHOOK_SECRET:'whsec_example'};
 const s={id:'cs_test_01234567890123456',object:'checkout.session',payment_status:'unpaid',mode:'payment',livemode:false,currency:'usd',amount_total:1499,amount_subtotal:1499,url:'https://checkout.stripe.com/example'};
 const api={webhooks:Stripe.webhooks,checkout:{sessions:{create:async o=>{assert.deepEqual(o.allowed_payment_method_types,['card']);s.metadata=o.metadata;return s},retrieve:async()=>s}}};
 assert.throws(()=>create({...env,CREATOR_STRIPE_TEST_KEY:'sk_live_invalid'}));
 const server=create(env,api).listen(0,'127.0.0.1');await new Promise(done=>server.once('listening',done));t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port,answers=Array(36).fill(1);
 let cookie='';
 const post=(path,body={},extra={})=>fetch(base+path,{method:'POST',headers:{origin:'https://test.example','content-type':'application/json',cookie,...extra},body:JSON.stringify({answers,lang:'pt',id:s.id,...body})});
 assert.equal((await post('/checkout',{answers:[]})).status,400);
 const checkout=await post('/checkout');assert.equal(checkout.status,200);cookie=checkout.headers.get('set-cookie').split(';')[0];
 assert.equal((await post('/report')).status,402);
 assert.equal((await post('/webhook')).status,400);
 const send=async overrides=>{let payload=JSON.stringify({type:'checkout.session.completed',livemode:false,data:{object:{...s,payment_status:'paid',...overrides}}}),sig=Stripe.webhooks.generateTestHeaderString({payload,secret:env.CREATOR_WEBHOOK_SECRET});return fetch(base+'/webhook',{method:'POST',headers:{'stripe-signature':sig,'content-type':'application/json'},body:payload})};
 for(let wrong of [{amount_total:1},{livemode:true},{metadata:{app:'nexo'}}]){await send(wrong);assert.equal((await post('/report')).status,402)}
 s.payment_status='paid';assert.equal((await (await post('/report')).json()).source,'stripe');s.payment_status='unpaid';
 await send({});await send({});
 assert.equal((await post('/report',{},{cookie:''})).status,403);
 assert.equal((await post('/report',{answers:answers.map(()=>2)})).status,403);
 for(let lang of ['en','es','pt']){let r=await (await post('/report',{lang})).json();assert.equal(r.source,'webhook');assert.equal(r.html.match(/class="day"/g).length,30);assert(!r.html.includes('undefined'));assert(r.html.includes(({pt:'Dia',en:'Day',es:'Día'})[lang]+' 30'))}
})
test('paid customer can redeem once in another browser, multiple purchases, expiry and isolation',async()=>{
 const messages=[],send=async(u,options)=>{messages.push(JSON.parse(options.body));return {ok:true}};
 const db=require('./recover.cjs')(':memory:','test','https://example.com',{CREATOR_FROM:'reports@example.com'},send);
 const a=Array(36).fill(1),contact='buyer@example.org',s={id:'cs_test_a',metadata:{attempt:'a'},customer_details:{email:contact}};
 db.save(s,a);await db.request(contact,'pt');assert.equal(messages.length,0);
 assert(db.paid(s));assert(!db.paid(s));s.id='cs_test_b';db.save(s,a);db.paid(s);
 await db.request('unknown@example.org','pt');assert.equal(messages.length,0);
 await db.request(contact,'es');await db.request(contact,'en');assert.equal(messages.length,1);
 const token=messages[0].text.split('#recover=')[1];
 assert.equal(db.redeem('a'.repeat(64),'bad').length,0);
 assert.equal(db.redeem(token,'second').length,2);assert.equal(db.redeem(token,'third').length,0);
 assert(db.allowed(s.id,'second',a));assert(!db.allowed(s.id,'third',a));assert(!db.allowed(s.id,'second',Array(36).fill(0)));
 const now=Date.now;try{Date.now=()=>now()+90000;await db.request(contact,'pt');Date.now=()=>now()+1200000;assert.equal(db.redeem(messages[1].text.split('#recover=')[1],'other').length,0)}finally{Date.now=now}
});
test('production refuses sandbox secrets, missing storage or missing mail',()=>{
 assert.throws(()=>create({CREATOR_LIVE:'1',CREATOR_STRIPE_LIVE_KEY:'sk_test_fake'}));
 assert.throws(()=>create({CREATOR_LIVE:'1',CREATOR_STRIPE_LIVE_KEY:'rk_live_fake'}));
 for(const lang of ['pt','en','es']){let h=local(lang,true,true);assert(!h.includes('Sem cobrança real'));assert(h.includes('live=true,mail=true'));new vm.Script(h.split('<script>')[1].split('</script>')[0])}
})
test('HTTP recovery from a fresh cookie jar with fake Stripe and Resend',async t=>{
 const env={CREATOR_DOMAIN:'dna.example',CREATOR_DB:':memory:',CREATOR_FROM:'support@dna.example',RESEND_API_KEY:'re_fake',CREATOR_WEBHOOK_SECRET:'whsec_testing',CREATOR_STRIPE_TEST_KEY:'sk_test_sandbox'};
 const session={object:'checkout.session',mode:'payment',id:'cs_test_abcdefghijklmnop',url:'https://checkout.stripe.com/example',livemode:false,currency:'usd',amount_total:1499,amount_subtotal:1499,customer_details:{email:'user@example.org'},payment_status:'paid'};
 const client={webhooks:Stripe.webhooks,checkout:{sessions:{create:async o=>({...session,metadata:session.metadata=o.metadata}),retrieve:async()=>session}}};
 let link;const server=create(env,client,async (url,o)=>{link=JSON.parse(o.body).text.split('#recover=')[1];return {ok:true}}).listen(0,'127.0.0.1');
 t.after(()=>server.close());await new Promise(done=>server.once('listening',done));
 const url='http://127.0.0.1:'+server.address().port;
 const req=(route,data,headers={})=>fetch(url+route,{method:'POST',headers:{origin:'https://dna.example','content-type':'application/json',...headers},body:JSON.stringify(data)});
 const body={answers:Array(36).fill(2),lang:'pt',id:session.id};
 assert.equal((await req('/checkout',body)).status,200);
 const event={type:'checkout.session.completed',livemode:false,data:{object:session}};
 const sig=Stripe.webhooks.generateTestHeaderString({payload:JSON.stringify(event),secret:env.CREATOR_WEBHOOK_SECRET});
 assert.equal((await req('/webhook',event,{'stripe-signature':sig})).status,200);
 assert.equal((await req('/report',body)).status,403);
 assert.equal((await req('/recover',{email:'USER@example.org',lang:'en'})).status,202);
 await new Promise(done=>setImmediate(done));assert(link);
 const recovered=await req('/redeem',{token:link,lang:'pt'});assert.equal(recovered.status,200);
 const cookie=recovered.headers.get('set-cookie').split(';')[0];
 const [r]=(await recovered.json()).reports;assert.deepEqual(r.answers,body.answers);
 const paid=await (await req('/report',{id:r.sid,answers:r.answers,lang:'es'},{cookie})).json();
 assert.equal(paid.source,'email');assert(paid.html.includes('Día 30'));
 assert.equal((await req('/redeem',{token:link,lang:'pt'})).status,403);
})
test('production fixture isolates sandbox and old tabs without sending requests to Stripe',async t=>{
 const env={CREATOR_DOMAIN:'dna.example',CREATOR_LIVE:'1',CREATOR_DB:'',CREATOR_FROM:'reports@dna.example',RESEND_API_KEY:'re_mock',CREATOR_WEBHOOK_LIVE:'whsec_mocklive',CREATOR_STRIPE_LIVE_KEY:'rk_live_fixture'};
 const s={id:'cs_live_abcdefghijklmnop',object:'checkout.session',url:'https://checkout.stripe.com/example',livemode:true,payment_status:'paid',currency:'usd',amount_total:1499,amount_subtotal:1499,mode:'payment',customer_details:{email:'example@example.org'}};
 const api={webhooks:Stripe.webhooks,checkout:{sessions:{create:async options=>{assert.equal(options.line_items[0].price_data.unit_amount,1499);assert.equal(options.mode,'payment');s.metadata=options.metadata;return s},retrieve:async()=>s}}};
 const os=require('node:os'),fs=require('node:fs'),path=require('node:path');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dna-case-'));env.CREATOR_DB=path.join(dir,'orders.sqlite');
 const server=create(env,api,async()=>{throw Error('No email in fixture')}).listen(0,'127.0.0.1');
 t.after(()=>server.close());await new Promise(done=>server.once('listening',done));
 const url='http://127.0.0.1:'+server.address().port;
 const data={answers:Array(36).fill(1),lang:'en'};
 const post=(route,body,cookie='')=>fetch(url+route,{method:'POST',headers:{origin:'https://dna.example','content-type':'application/json',cookie},body:JSON.stringify(body)});
 assert.equal((await post('/checkout',data)).status,409);
 const session=await post('/checkout',{...data,live:true});assert.equal(session.status,200);const cookie=session.headers.get('set-cookie').split(';')[0];
 assert.equal((await post('/report',{...data,id:'cs_test_abcdefghijklmnop'},cookie)).status,403);
 assert.equal((await post('/report',{...data,id:s.id},cookie)).status,200);
})
test('sandbox sender cannot be used for live sales or send to other buyers',async()=>{
 const env={CREATOR_FROM:'onboarding@resend.dev',CREATOR_TEST_TO:'owner@example.com',CREATOR_DOMAIN:'dna.example',CREATOR_DB:'test.sqlite',RESEND_API_KEY:'re_mock',CREATOR_LIVE:'1',CREATOR_STRIPE_LIVE_KEY:'rk_live_fixture',CREATOR_WEBHOOK_LIVE:'whsec_example'};
 assert.throws(()=>create(env),/Incomplete production/);
 const sent=[];const store=require('./recover.cjs')(':memory:','test','https://dna.example',env,async(u,o)=>{sent.push(JSON.parse(o.body));return {ok:true}});
 for(const email of ['other@example.com','owner@example.com']){
 const s={id:'cs_test_'+email,metadata:{attempt:'example'},customer_details:{email}};store.save(s,Array(36).fill(1));store.paid(s);await store.request(email,'pt')}
 assert.equal(sent.length,1);assert.deepEqual(sent[0].to,[env.CREATOR_TEST_TO]);assert(sent[0].html.includes(sent[0].text.split('\n\n')[1]));
})