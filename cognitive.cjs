module.exports=function(r,l,who,cert=false){
const {page,cover,rows,bars,note,finish,t,art,txt,wrap,rect,line,bg,a,b,pastel,ink,mut,white}=require('./book.cjs')(cert?3:2,l,who)
const names=t('Padrões,Números,Lógica|Patterns,Numbers,Logic|Patrones,Números,Lógica').split(','),val=names.map((_,i)=>r.review.filter(q=>q.area===i&&q.correct).length),lo=val.indexOf(Math.min(...val)),hi=val.indexOf(Math.max(...val))
const date=r.date.slice(0,10),id='NX-'+require('crypto').createHash('sha256').update(JSON.stringify(r)).digest('hex').slice(0,10).toUpperCase(),score=r.total+' / 30',warning=t('Atividade recreativa. O resultado não mede QI e não tem validade clínica ou acadêmica.|Recreational activity. This result does not measure IQ or carry clinical or academic validity.|Actividad recreativa. El resultado no mide el CI ni tiene validez clínica o académica.')
if(cert){
page('','',true);for(let i=0;i<2;i++){let x=22+5*i;line(x,x,595-x,x,b,.5);line(x,x,x,842-x,b,.5);line(595-x,x,595-x,842-x,b,.5);line(x,842-x,595-x,842-x,b,.5)}
art(296,205,102)
txt(t('Certificado de participação|Certificate of participation|Certificado de participación'),45,373,35,white,2)
txt(who,44,460,43,b,3);line(45,483,548,483,b)
wrap(t('Concluiu os 30 desafios de padrões, números e lógica do NEXO.|Completed all 30 NEXO challenges in patterns, numbers and logic.|Completó los 30 desafíos de patrones, números y lógica de NEXO.'),45,529,493,19,white)
txt(score+'      /      '+date,45,623,22,b,4);txt(id,45,662,12,b,4);wrap(warning,45,722,480,13,white);return finish()}
cover(t('Seu perfil de raciocínio|Your reasoning profile|Tu perfil de razonamiento'),id+'    /    '+date,warning)
const practice=t('Desenhe o próximo símbolo antes de ver as opções. Confira as posições pares e ímpares separadamente.~Anote a diferença entre vizinhos e teste se a diferença também muda.~Substitua um símbolo por vez. Confira o valor em todas as linhas.|Draw the next symbol before looking at the options. Check odd and even positions separately.~Write the gap between neighbors. Test whether that gap also changes.~Replace one symbol at a time. Verify the value in every line.|Dibuja el próximo símbolo antes de ver las opciones. Revisa posiciones pares e impares por separado.~Anota la diferencia entre vecinos y comprueba si también cambia.~Sustituye un símbolo cada vez. Comprueba el valor en todas las filas.').split('~')
page(t('Mapa de habilidades|Skills map|Mapa de habilidades'),score)
function point(i,m){return [292+138*m*Math.sin(i*2*Math.PI/3),360-138*m*Math.cos(i*2*Math.PI/3)]}
for(let z=1;z<=5;z++)for(let i=0;i<3;i++)line(...point(i,z/5),...point(i+1,z/5),'C5D3ED')
for(let i=0;i<3;i++){line(...point(i,val[i]/10),...point(i+1,val[(i+1)%3]/10),a,3);txt(names[i],[261,408,92][i],[204,457,457][i],14,a,2)}
bars(names,val,507,51,10)
note(t('Cada eixo reúne dez questões. Compare suas próprias respostas. A escala não representa percentis da população.|Each axis contains ten items. Compare your own answers. The scale does not represent population percentiles.|Cada eje reúne diez preguntas. Compara tus respuestas. La escala no representa percentiles de la población.'))
page(t('Como usar o resultado|Reading your result|Cómo usar el resultado'),score)
rows([[t('Maior pontuação|Highest score|Mayor puntuación')+'   /   '+names[hi],practice[hi]],[t('Foco de treino|Practice focus|Foco de práctica')+'   /   '+names[lo],practice[lo]],[t('No trabalho|At work|En el trabajo'),t('Compare duas versões de um processo e marque a primeira mudança.~Revise uma projeção e confira se cada variação é absoluta ou percentual.~Ao avaliar uma proposta, escreva qual premissa sustentaria a conclusão.|Compare two versions of a workflow and flag the first change.~Review a forecast. Check whether each change is absolute or relative.~When reviewing a proposal, write down the premise supporting its conclusion.|Compara dos versiones de un proceso y marca el primer cambio.~Revisa una proyección y distingue cambios absolutos y porcentuales.~Al evaluar una propuesta, escribe la premisa que sostiene la conclusión.').split('~')[lo]]])
note(t('Em caso de empate, escolha qualquer área empatada. Use as próximas páginas para reconstruir a regra antes de ler a explicação.|If scores tie, choose any tied area. Rebuild each rule before reading the explanation on the next pages.|Si hay empate, elige cualquier área empatada. Reconstruye la regla antes de leer la explicación.'))
function tile(v,x,y){
 v=v.replace('@','').replace('−','-');let n=+v.slice(1)
 if(v[0]==='g'){for(let i=0;i<4;i++)rect(x+i%2*8,y-13+Math.floor(i/2)*8,7,7,n&(1<<i)?a:'C6D0E6');return}
 if(v[0]==='r'){line(x+7,y-5,x+7+9*Math.sin(n*Math.PI/4),y-5-9*Math.cos(n*Math.PI/4),ink,2);rect(x+5,y-7,4,4,a);return}
 if(v[0]==='b')v=n===5?'?':String(3*2**(n-1))
 let m={o:24,d:4,s:4,t:3}[v];if(!m)return txt(v,x,y,13,ink,2)
 function pt(j){let u=(j+(v==='s'?.5:0))*2*Math.PI/m;return [x+7+7*Math.sin(u),y-5-7*Math.cos(u)]}
 for(let j=0;j<m;j++)line(...pt(j),...pt(j+1),a,1.6)
}
const {items}=require('./quiz')
for(let j=0;j<10;j++){
 page(t('Desafios|Challenges|Desafíos')+'   '+(3*j+1)+' - '+(3*j+3),t('Revisão|Review|Revisión')+'   /   '+score)
 r.review.slice(j*3,j*3+3).forEach((q,i)=>{
 let k=j*3+i,y=181+i*198,[,title,seq,opt]=items[k]
 rect(43,y,510,29,pastel);txt((k+1)+'   /   '+title[l],53,y+20,13,a,2,482)
 seq.slice(1).split('|').forEach((row,u)=>row.split(' ').forEach((v,z)=>tile(v,54+z*33,y+55+u*19)))
 txt(t('Sua resposta|Your answer|Tu respuesta'),342,y+55,12,mut);tile(String(opt[q.chosen]),491,y+55)
 txt(t('Solução|Solution|Solución'),342,y+85,12,a,2);tile(String(opt[q.key]),491,y+85)
 wrap(q.why[l],53,y+139,489,13)
 })
}
page(t('Seu plano de 30 dias|Your 30-day plan|Tu plan de 30 días'),names[lo])
let indices=r.review.map((q,i)=>({q,i})).filter(x=>x.q.area===lo).sort((a,b)=>Number(a.q.correct)-Number(b.q.correct)).map(x=>x.i+1)
rows([['01 - 10   /   '+names[lo],practice[lo]+' '+indices.join(' · ')],['11 - 20',t('Repita a lista na mesma ordem. Mude um valor ou posição por dia e explique como a regra muda.|Repeat the list in order. Change one value or position daily and explain how the rule changes.|Repite la lista en orden. Cambia un valor o posición al día y explica cómo cambia la regla.')],['21 - 30',t('Volte à versão original. Resolva uma questão por dia sem consultar a solução e ensine a regra em voz alta.|Return to the original. Solve one item daily without checking the solution and teach the rule aloud.|Vuelve al original. Resuelve una pregunta diaria sin consultar la solución y explica la regla en voz alta.')]])
note(t('Reserve dez minutos por dia. Anote a estratégia usada e a primeira etapa em que teve dúvida.|Set aside ten minutes daily. Record your strategy and the first step where you hesitated.|Reserva diez minutos al día. Anota la estrategia y el primer paso en que dudaste.'))
page(t('Laboratório de treino|Practice lab|Laboratorio de práctica'),names[lo])
let exercises=[['AB · ABB · ABBB · ?','XY · YX · XY · ?','A1 · B2 · A3 · B4 · ?'],['5 · 9 · 15 · 23 · ?','2 · 6 · 18 · ?','1 · 4 · 9 · 16 · ?'],['A + A = 18    /    A + B = 13    /    B = ?','A = 3B    /    A + B = 20    /    A = ?','A + B = 14    /    A - B = 2    /    B = ?']][lo]
rows(exercises.map(x=>[x,'__________________________________________']))
note(practice[lo])
page(t('Respostas e próximos passos|Answers and next steps|Respuestas y próximos pasos'),names[lo])
rows([['ABBBB   /   + B','YX   /   XY, YX','A5   /   A, B, A, B, A'],['33   /   +4, +6, +8, +10','54   /   18 x 3','25   /   5 x 5'],['4   /   13 - 9','15   /   3 x (20 / 4)','6   /   (14 - 2) / 2']][lo].map((x,i)=>[exercises[i],x]))
note(warning);return finish()
}