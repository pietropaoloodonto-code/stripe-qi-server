const test=require('node:test'),assert=require('node:assert/strict'),Stripe=require('stripe')
for(const scenario of ['distance','gift','together','guestPays'])test(scenario+' shared purchase',async t=>{
 const mode=scenario==='guestPays'?'distance':scenario
 const secret='whsec_'+'x'.repeat(32),mails=[]
 let session,calls=0
 const stripe={checkout:{sessions:{async create(data){
 calls++;assert.deepEqual(data.allowed_payment_method_types,['card']);assert(!('payment_method_types' in data));assert.equal(data.line_items[0].price,'price_1SIipLAzw2Myu5SqCljgdaQB')
 return session={...data,id:'cs_live_'+'b'.repeat(40),url:'https://checkout.stripe.com/example',status:'open'}
 },async retrieve(){return session}}}}
 const app=require('./server')({RAILWAY_PUBLIC_DOMAIN:'example.org',DB_PATH:':memory:',NEXO_WEBHOOK_LIVE:secret,NEXO_LIVE:'1',REPORT_MAIL_KEY:'re_fake'},null,async(_,o)=>{mails.push(JSON.parse(o.body));return {ok:true}},stripe)
 const server=app.listen(0,'127.0.0.1');await require('events').once(server,'listening');t.after(()=>{server.close();app.locals.close()})
 let ref,guest
 const api=(path,data={},cookie='',headers={})=>fetch('http://127.0.0.1:'+server.address().port+'/'+(path==='webhook/live'?path:'love/'+path),{headers:{origin:'https://example.org','content-type':'application/json',cookie,...headers},method:'POST',body:JSON.stringify({ref,...data})})
 const html=await (await fetch('http://127.0.0.1:'+server.address().port+'/made-by-pipa')).text()
 assert.match(html,/const pairReady=true/)
 const first=await api('new',{mode,lang:'pt'}),owner=first.headers.get('set-cookie').split(';')[0]
 ref=(await first.json()).ref
 const answers=Array(15).fill(0)
 async function pay(){
 const payers=scenario==='guestPays'?[guest,owner]:[owner,guest||owner]
 const responses=await Promise.all(payers.map(c=>api('checkout',{},c)))
 assert.equal(responses[0].status,200);assert.equal(responses[1].status,guest?409:200);assert.equal(calls,1)
 const notify=async amount=>{
 const body={ref,type:'checkout.session.completed',livemode:true,data:{object:{...session,object:'checkout.session',created:Math.floor(Date.now()/1000),payment_link:null,payment_status:'paid',amount_subtotal:amount,amount_total:amount,currency:'usd',livemode:true,customer_details:{email:'qa@example.org'}}}}
 const sig=Stripe.webhooks.generateTestHeaderString({payload:JSON.stringify(body),secret})
 assert.equal((await api('webhook/live',body,'',{'stripe-signature':sig})).status,200)
 }
 await notify(600);assert.equal((await (await api('state',{},owner)).json()).paid,false)
 await notify(699);await notify(699);assert.equal(mails.length,1)
 const token=mails[0].text.split('#')[1]
 const open=await fetch('http://127.0.0.1:'+server.address().port+'/report-open',{method:'POST',headers:{origin:'https://example.org','content-type':'application/json'},body:JSON.stringify({token})})
 assert.equal(open.status,200)
 const restored=open.headers.get('set-cookie').split(';')[0]
 const recovered=await (await api('state',{},restored)).json()
 assert.equal(recovered.paid,true)
 assert.equal(recovered.role,scenario==='guestPays'?'guest':'owner')
 if(mode==='gift')assert.equal((await (await api('report',{},restored)).json()).pair,ref)
 assert.equal((await api('checkout',{},owner)).status,409)
 }
 if(mode==='gift'){assert.equal((await api('answer',{answers},owner)).status,409);await pay()}
 assert.equal((await api('state')).status,401)
 assert.equal((await api('answer',{answers:[3]},owner)).status,400)
 if(mode==='together')assert.equal((await api('answer',{answers:answers.concat(answers)},owner)).status,200)
 else{
 assert.equal((await api('answer',{answers},owner)).status,200)
 const invite=async()=>new URL((await (await api('invite',{},owner)).json()).url).hash.split('=')[1]
 const old=await invite(),code=await invite()
 assert.equal((await api('join',{code:old})).status,409)
 assert.equal((await api('join',{code},owner)).status,409)
 const response=await api('join',{code});guest=response.headers.get('set-cookie').split(';')[0]
 assert(!JSON.stringify(await response.json()).includes('Answers'))
 assert.equal((await api('join',{code})).status,409)
 assert.equal((await api('answer',{answers},owner)).status,409)
 const result=await (await api('answer',{answers:answers.map((_,i)=>i%3)},guest)).json()
 assert.deepEqual(result.scores,[3,3,3,3,3])
 assert.equal((await api('answer',{answers},guest)).status,409)
 }
 if(mode!=='gift'){assert.equal((await api('report',{},owner)).status,202);await pay()}
 for(const cookie of [owner,guest].filter(Boolean)){
 const pdf=await api('report',{},cookie,{'x-document':'report'})
 assert.equal(pdf.headers.get('content-type'),'application/pdf')
 assert.equal((await (await api('report',{},cookie)).json()).plan.length,5)
 }
 assert.equal((await api('report',{},'',{'x-document':'report'})).status,401)
})