const test=require('node:test'),assert=require('node:assert/strict'),Stripe=require('stripe'),fs=require('fs')
for(const product of ['nexo','love'])test(product+' signed payment to email and private report',async t=>{
 const secret='whsec_'+'x'.repeat(32),mail=[],email='qa@example.org'
 const app=require('./server')({RAILWAY_PUBLIC_DOMAIN:'example.org',DB_PATH:':memory:',NEXO_WEBHOOK_LIVE:secret,NEXO_LIVE:'1',REPORT_MAIL_KEY:'re_fake'},null,async(_,o)=>{mail.push(JSON.parse(o.body));return {ok:true}})
 const server=app.listen(0,'127.0.0.1');await require('events').once(server,'listening');t.after(()=>{server.close();app.locals.close()})
 const api=(path,data,extra={})=>fetch('http://127.0.0.1:'+server.address().port+path,{headers:{origin:'https://example.org','content-type':'application/json',...extra},method:data?'POST':'GET',body:data?JSON.stringify(data):undefined})
 const love=product==='love',price=love?699:999
 const first=await api(love?'/love/order':'/attempt',love?{scores:[6,4,2,5,3],lang:'pt'}:{answers:Array(30).fill(1)})
 const {id,ref,url}=await first.json(),headers=love?{}:{'x-attempt':id},owner=first.headers.get('set-cookie').split(';')[0]
 const checkout=love?url:(await (await api('/create-checkout-session',{lang:'pt',confirmLive:true},{cookie:owner,...headers})).json()).url
 const read=cookie=>api(love?'/love/report':'/results',love?{ref}:null,{cookie,...headers})
 assert.equal((await read(owner)).status,202)
 const request=()=>api('/report-mail',{product,email,lang:'pt'})
 await request();assert.equal(mail.length,0)
 const event={type:'checkout.session.completed',livemode:true,data:{object:{object:'checkout.session',created:Math.floor(Date.now()/1000),id:'cs_live_'+'a'.repeat(48),client_reference_id:new URL(checkout).searchParams.get('client_reference_id'),payment_link:love?require('./love.cjs').link:'plink_1SIM9HAzw2Myu5SqgC8jKtKV',mode:'payment',payment_status:'paid',amount_subtotal:price,amount_total:price,currency:'usd',livemode:true,customer_details:{email}}}}
 const sig=Stripe.webhooks.generateTestHeaderString({payload:JSON.stringify(event),secret})
 assert.equal((await api('/webhook/live',event,{'stripe-signature':sig})).status,200)
 assert.equal((await read('')).status,401)
 assert.equal((await api('/report-mail',{product,email:'other@example.org',lang:'pt'})).status,202)
 assert.equal(mail.length,1);assert.match(mail[0].text,/Pagamento confirmado/)
 assert.equal((await api('/webhook/live',event,{'stripe-signature':sig})).status,200)
 assert.equal(mail.length,1);await request();await request();assert.equal(mail.length,1)
 const token=mail[0].text.split('#')[1]
 const opened=await api('/report-open',{token});assert.equal(opened.status,200)
 const cookie=opened.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/)
 assert.equal((await api('/report-open',{token})).status,410)
 const recovered=await read(cookie.split(';')[0]);assert.equal(recovered.status,200)
 const download=cookie=>api(love?'/love/report':'/results',love?{ref}:null,{cookie,...headers,'x-document':'report','x-pdf-name':'Marina'})
 assert.equal((await download('')).status,401)
 const doc=await download(owner)
 assert.equal(Buffer.from(await doc.arrayBuffer()).subarray(0,5).toString(),'%PDF-')
 const result=await recovered.json();assert.deepEqual(result,await (await read(owner)).json())
 assert.equal(love?result.plan.length:result.result.review.length,love?5:30)
 const direct=structuredClone(event);direct.data.object.client_reference_id=null;direct.data.object.id='cs_live_'+'b'.repeat(48)
 const sign=Stripe.webhooks.generateTestHeaderString({payload:JSON.stringify(direct),secret})
 assert.equal((await api('/webhook/live',direct,{'stripe-signature':sign})).status,200)
 assert.equal(mail.length,2)
 const claim=await (await api('/report-open',{token:mail[1].text.split('#')[1]})).json()
 assert.match(claim.payment,/^claim_/)
 const use=()=>love?api('/love/order',{payment:claim.payment,lang:'pt',scores:[1,2,3,4,5]}):api('/attempt',{answers:Array(30).fill(2),payment:claim.payment})
 assert.equal((await use()).status,200);assert.equal((await use()).status,409)
 const now=Date.now
 try{
 Date.now=()=>now()+29*86400000
 assert.equal((await read(owner)).status,200)
 assert.equal((await read(cookie.split(';')[0])).status,200)
 Date.now=()=>now()+31*86400000
 assert.equal((await read(owner)).status,401)
 assert.equal((await read(cookie.split(';')[0])).status,401)
 }finally{Date.now=now}
 if(process.env.QA_PDF)fs.writeFileSync('qa-'+product+'.json',JSON.stringify(result))
})