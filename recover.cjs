const {DatabaseSync}=require('node:sqlite'),{randomBytes,createHash}=require('node:crypto');
const digest=s=>createHash('sha256').update(s).digest('hex'),random=()=>randomBytes(32).toString('hex');
const address=x=>typeof x==='string'&&x.length<=254&&/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(x.trim())?x.trim().toLowerCase():null;
const day=86400000;
function storage(path,mode,origin,env,send=fetch){
 const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=5000;PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS orders(sid TEXT PRIMARY KEY, binding TEXT, answers TEXT, email TEXT, expires INTEGER); CREATE TABLE IF NOT EXISTS links(token TEXT PRIMARY KEY,email TEXT,expires INTEGER); CREATE TABLE IF NOT EXISTS access(token TEXT,sid TEXT,expires INTEGER,PRIMARY KEY(token,sid));');
 const run=(q,...v)=>db.prepare(q).run(...v),get=(q,...v)=>db.prepare(q).get(...v);
 const clean=()=>{for(const t of ['orders','links','access'])run('DELETE FROM '+t+' WHERE expires<=?',Date.now())};
 clean();setInterval(clean,3600000).unref();
 const emailId=x=>digest(mode+':'+x);
 return {
 save(s,answers){run('INSERT OR IGNORE INTO orders VALUES(?,?,?,NULL,?)',s.id,s.metadata.attempt,answers.join(''),Date.now()+2*day)},
 paid(s){const email=address(s.customer_details?.email);if(!email)return false;
 return !!run('UPDATE orders SET email=?, expires=? WHERE sid=? AND binding=? AND email IS NULL AND expires>?',emailId(email),Date.now()+30*day,s.id,s.metadata.attempt,Date.now()).changes},
 allowed(sid,token,a){return !!get('SELECT 1 FROM access JOIN orders USING(sid) WHERE token=? AND sid=? AND answers=? AND access.expires>? AND orders.expires>? AND email IS NOT NULL',digest(mode+token),sid,a.join(''),Date.now(),Date.now())},
 async request(raw,lang,auto=false){
 const email=address(raw);if(!email||(/@resend\.dev$/i.test(env.CREATOR_FROM)&&email!==address(env.CREATOR_TEST_TO)))return;
 const who=emailId(email),now=Date.now();
 if(!get('SELECT 1 FROM orders WHERE email=? AND expires>?',who,now)||get('SELECT 1 FROM links WHERE email=? AND expires>?',who,now+14*60000))return;
 const t=random();run('INSERT INTO links VALUES(?,?,?)',digest(t),who,now+900000);
 const url=origin+'/?lang='+lang+'#recover='+t;
 const [subject,manual]=({pt:['Recuperar relatório','Abra o link em até 15 minutos e confirme o acesso. O link só funciona uma vez. Se não fez o pedido, ignore esta mensagem.'],en:['Recover your report','Open the link within 15 minutes and confirm access. This link works once. Ignore this email if you did not request it.'],es:['Recuperar informe','Abre el enlace en 15 minutos y confirma el acceso. El enlace solo funciona una vez. Si no lo solicitaste, ignora este mensaje.']})[lang];
 const text=auto?({pt:'Pagamento confirmado. Abra o relatório em até 15 minutos. Depois, solicite outro link na página inicial em até 30 dias após o pagamento.',en:'Payment confirmed. Open your report within 15 minutes. You can request a fresh link from the home page within 30 days of payment.',es:'Pago confirmado. Abre tu informe en 15 minutos. Puedes solicitar otro enlace en la página principal durante los 30 días posteriores al pago.'})[lang]:manual
 const html='<div style="max-width:520px;margin:auto;font-family:Arial,sans-serif;padding:30px;border:1px solid #e1dcf0;border-radius:20px;color:#231936"><b style="color:#7241bd">CREATOR DNA</b><h1 style="font-size:26px">'+subject+'</h1><p style="line-height:1.6">'+text+'</p><p style="margin:30px 0"><a style="background:#5829a9;color:white;border-radius:10px;padding:14px 20px;text-decoration:none" href="'+url+'">'+subject+' →</a></p></div>';
 try{const r=await send('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:'Creator DNA <'+env.CREATOR_FROM+'>',to:[email],html,subject:'Creator DNA • '+subject,text:text+'\n\n'+url})});if(!r.ok)throw Error()}catch{run('DELETE FROM links WHERE token=?',digest(t));console.warn('Recovery delivery failed')}
 },
 redeem(t,owner){
 if(typeof t!=='string'||!/^[0-9a-f]{64}$/.test(t))return [];
 const now=Date.now();db.exec('BEGIN IMMEDIATE');
 try{const row=get('DELETE FROM links WHERE token=? AND expires>? RETURNING email',digest(t),now);
 const reports=row?db.prepare('SELECT sid,answers,expires FROM orders WHERE email=? AND expires>? ORDER BY expires DESC LIMIT 30').all(row.email,now):[];
 for(const r of reports){run('INSERT OR REPLACE INTO access VALUES(?,?,?)',digest(mode+owner),r.sid,Math.min(r.expires,now+30*day));r.answers=r.answers.split('').map(Number)}
 db.exec('COMMIT');return reports}catch(err){db.exec('ROLLBACK');throw err}
 }
 }
}
module.exports=storage;