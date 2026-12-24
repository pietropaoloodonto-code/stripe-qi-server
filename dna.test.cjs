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