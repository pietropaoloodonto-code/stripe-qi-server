const express=require('express'),crypto=require('crypto'),fs=require('fs'),app=express()
const key=process.env.QA_TEST_KEY,domain=process.env.RAILWAY_PUBLIC_DOMAIN
const base='https://'+domain
const ids=[],hooks=[],secret=crypto.randomBytes(30).toString('hex')
const ok=req=>req.headers.cookie?.split('; ').includes('__Host-qa='+secret)
const alive=()=>Date.now()<expiry
let expiry=Date.now()+60*60*1000
const state={stage:'aguardando configuração'}
app.set('trust proxy',1)
app.use((req,res,next)=>{res.set({'Referrer-Policy':'same-origin','Cache-Control':'no-store','X-Frame-Options':'DENY'});next()})
app.get('/ready',(req,res)=>res.json(state))
app.get('/qa',(req,res)=>res.send('<form method=post action=/unlock><input type=password name=pin autocomplete=off><button>Abrir testes</button></form>'))
app.post('/unlock',require('express-rate-limit').rateLimit({windowMs:60000,limit:4}),express.urlencoded({extended:false}),(req,res)=>{
 if(crypto.createHash('sha256').update(String(req.body.pin)).digest('hex')!=='010039a07dfaa27b6b29c90f8a5cc9493878da8abd898fd9842e01bfa0a21867')return res.sendStatus(403)
 res.cookie('__Host-qa',secret,{secure:true,httpOnly:true,sameSite:'lax',path:'/'});res.redirect('/panel')
})
app.use((req,res,next)=>{if(req.method==='POST'&&['/webhook/live','/webhook'].includes(req.path))return next()
 if(!ok(req))return res.sendStatus(403)
 next()})
app.get('/panel',(req,res)=>res.send(fs.readFileSync('panel.html','utf8')))
let stripe
async function close(){
 if(!stripe)return
 for(const id of [...ids]){await stripe.paymentLinks.update(id,{active:false});ids.splice(ids.indexOf(id),1)}
 for(const id of [...hooks]){await stripe.webhookEndpoints.del(id);hooks.splice(hooks.indexOf(id),1)}
 state.stage='encerrado';expiry=0
}
function fail(e){state.error=[e.type,e.code,e.param,e.statusCode].map(x=>String(x).replace(/[^A-Za-z0-9_]/g,'').slice(0,35)).join(' ');console.log(state.error)}
app.post('/close',async(req,res)=>{if(req.get('origin')!==base)return res.sendStatus(403);try{await close();res.send('Encerrado')}catch(e){fail(e);res.sendStatus(500)}})
app.use((req,res,next)=>alive()?next():res.sendStatus(410))
app.get('/approved',(req,res)=>res.redirect('/panel?paid=1'))
app.listen(process.env.PORT||3000)
async function start(){
 if(!/^sk_test_[a-zA-Z0-9]+$/.test(key||'')||!domain?.endsWith('.up.railway.app'))return
 stripe=new (require('stripe'))(key)
 state.stage='configurando'
 const hook=async path=>{const w=await stripe.webhookEndpoints.create({url:base+path,enabled_events:['checkout.session.completed'],description:'PIPA QA TEMP '+domain});hooks.push(w.id);return w.secret}
 const n=await hook('/webhook/live'),d=await hook('/webhook')
 for(const [name,amount] of [['NEXO',999],['LOVE',699]]){
 const p=await stripe.prices.create({unit_amount:amount,currency:'usd',product_data:{name:'[QA] '+name}})
 const l=await stripe.paymentLinks.create({line_items:[{price:p.id,quantity:1}],after_completion:{type:'redirect',redirect:{url:base+'/approved'}}})
 ids.push(l.id);if(l.livemode||!l.url.startsWith('https://buy.stripe.com/test_'))throw Error()
 process.env[name+'_LINK']=l.id;process.env[name+'_BUY']=l.url
 }
 const nx=require('./server')({RAILWAY_PUBLIC_DOMAIN:domain,DB_PATH:':memory:',NEXO_LIVE:'1',NEXO_WEBHOOK_LIVE:n})
 const dna=require('./dna-server.cjs')({CREATOR_DOMAIN:domain,CREATOR_STRIPE_TEST_KEY:key,CREATOR_WEBHOOK_SECRET:d})
 app.use((req,res,next)=>['/webhook','/checkout','/report'].includes(req.path)?dna(req,res,next):nx(req,res,next))
 state.stage='teste'
}
start().catch(async e=>{fail(e);await close().catch(fail)})
setInterval(()=>{if(!alive()&&(ids.length||hooks.length))close().catch(fail)},20000)
process.on('SIGTERM',async()=>{await close().catch(fail);process.exit()})