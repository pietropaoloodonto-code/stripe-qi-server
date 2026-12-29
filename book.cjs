const latin=s=>String(s).replace(/·/g,'/').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/…/g,'...').replace(/[^\x20-\xff]/gu,' ')
const col=h=>h.match(/../g).map(v=>(parseInt(v,16)/255).toFixed(3)).join(' ')
const W=(s,n)=>[...latin(s)].reduce((a,c)=>a+(/[ ilI'.,:!|]/.test(c)?.3:/[mMwW@%]/.test(c)?.92:/[A-ZÁÉÍÓÚ]/.test(c)?.71:.566),0)*n
module.exports=function book(k,l,who){
const t=s=>s.split('|')[l]??s.split('|')[0],brand=['CREATOR DNA','LOVE MATCH','NEXO','NEXO'][k],bg=['130F2C','341226','081B36','081B36'][k],a=['6136BB','932848','1358BC','1358BC'][k],b=['65EEE1','FFD093','64DCFF','64DCFF'][k],pastel=['F0EBFB','FBEDE9','E9F2FE','E9F2FE'][k],ink='19223B',mut='475470',white='FFFFFF',pages=[]
let q,dark=false
function put(s){q.push(s)}
function rect(x,y,w,h,c){put(col(c)+' rg '+[x,842-y-h,w,h].join(' ')+' re f')}
function line(x,y,X,Y,c,w=1){put(col(c)+' RG '+w+' w '+x+' '+(842-y)+' m '+X+' '+(842-Y)+' l S')}
function txt(s,x,y,n,c=dark?white:ink,f=1,max=495){
 s=latin(s);n=Math.min(n,max*n/(W(s,n)||1))
 put('BT /F'+f+' '+n.toFixed(2)+' Tf '+col(c)+' rg '+x+' '+(842-y)+' Td ('+s.replace(/[()\\]/g,'\\$&')+') Tj ET')
}
function wrap(s,x,y,width,n=14,c=ink,f=1){
 let r='';for(let v of latin(s).split(' ')){if(r&&W(r+' '+v,n)>width){txt(r,x,y,n,c,f,width);y+=n*1.36;r=''}r+=(r?' ':'')+v}txt(r,x,y,n,c,f,width);return y+n*1.36
}
function art(x,y,r,kind=k){
 for(let i=0;i<88;i++){
 let u=i/87,h=u*Math.PI*2,c=i%4?b:white
 if(!kind){let z=(v,m)=>[x+r*.59*Math.cos(v+m),y+r*(v/Math.PI-1)+19*Math.sin(v+m)]
 let p=z(h,0),v=z(h,Math.PI)
 if(!(i%2))line(...p,...v,'62559C',1)
 for(let j of [0,Math.PI])line(...z(h,j),...z(h+.073,j),Math.sin(h+j)>0?b:'A884FF',3)
 }else if(kind===1){for(let j of [-1,1]){
 let point=v=>[x+r*(.35*j+.54*Math.cos(v)),y+r*(.62*Math.sin(v)+.23*j*Math.cos(v))]
 line(...point(h),...point(h+.85),j===1?'F48799':b,.82)
 }}else{let pt=(z,s)=>[x+r*s*Math.cos(z),y+r*s*Math.sin(z)];line(...pt(h,1),...pt(h*2,.51),c,.68)}
 }}
function page(title,tag,night=false){
 q=[];pages.push(q);dark=night;rect(0,0,595,842,dark?bg:'FFFEFC')
 let c=dark?b:a
 txt(brand,43,49,16,c,2);txt('MADE BY PIPA     /     '+['PT','EN','ES'][l],407,48,10,c,4,145)
 line(43,65,552,65,c,.7)
 if(title){txt(tag.toUpperCase(),44,104,11,c,4);txt(title,42,153,34,undefined,2)}
 line(43,784,552,784,c,.6);txt(who,43,808,10,dark?white:mut,2,335)
 txt('PIPA    /    '+String(pages.length).padStart(2,'0'),460,808,10,c,4,90)
}
function cover(title,sub,detail){
 page('','',true);art(299,280,160)
 txt(sub.toUpperCase(),44,514,12,b,4)
 txt(title,41,580,51,white,2);txt(who,43,635,28,b,3)
 wrap(detail,44,691,485,15,white)
}
function note(s){rect(43,675,509,88,bg);wrap(s,60,703,474,13,white)}
function rows(arr,end=657,start=192){
 let step=(end-start)/arr.length
 arr.forEach((v,i)=>{
 let [h,p]=Array.isArray(v)?v:['',v],y=start+i*step
 line(43,y,552,y,'CCD1DE',.6);txt(String(i+1).padStart(2,'0'),44,y+23,12,a,4)
 if(h)txt(h,87,y+24,step>90?18:14,a,2,459)
 let N=Math.min(step<55?12:14,Math.max(10,Math.floor((step-(h?30:7))/1.4/Math.ceil(W(p,14)/440))))
 let bottom=wrap(p,87,y+(h?47:22),458,N)
 if(bottom-N*.9>y+step+1)console.warn('tight',k,l,pages.length,i)
 })
}
function bars(names,val,y=213,step=66,max=100){
 names.forEach((s,i)=>{txt(s,44,y,15,ink,2,395);txt(val[i]+'/'+max,478,y,12,a,4,70);rect(44,y+12,505,7,pastel);rect(44,y+12,505*val[i]/max,7,a);y+=step})
}
function finish(){if(who==='PIPA DEMO')pages.splice(2)
 let objs=['<< /Type /Catalog /Pages 2 0 R >>','',['Helvetica','Helvetica-Bold','Times-Italic','Courier-Bold'].map(x=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+x+' /Encoding /WinAnsiEncoding >>')].flat(),ids=[]
 for(let p of pages){let id=objs.length+1,s=p.join('\n')+'\n';ids.push(id+' 0 R');objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+s.length+' >>\nstream\n'+s+'endstream')}
 objs[1]='<< /Type /Pages /Kids ['+ids.join(' ')+'] /Count '+ids.length+' >>'
 let out='%PDF-1.4\n',x='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n';objs.forEach((v,i)=>{x+=String(out.length).padStart(10,'0')+' 00000 n \n';out+=(i+1)+' 0 obj\n'+v+'\nendobj\n'})
 return Buffer.from(out+x+'trailer\n<< /Root 1 0 R /Size '+(objs.length+1)+' >>\nstartxref\n'+out.length+'\n%%EOF','latin1')
}
return {page,cover,rows,bars,note,finish,t,art,txt,wrap,rect,line,bg,a,b,pastel,ink,mut,white}
}