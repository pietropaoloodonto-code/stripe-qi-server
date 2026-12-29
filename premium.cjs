const {data}=require('./locale.cjs');
module.exports=function premium(answers,lang){
const L=['pt','en','es'].indexOf(lang),[topics,style,archetypes]=data[L],t=(a,b,c)=>[a,b,c][L];
function score(a){
if(a.length!==36||Array.from(a).some((x,i)=>!Number.isInteger(x)||x<0||x>(i<24?3:2)))throw Error('Respostas incompletas');
let rank=topics.map(([name,,,idea],i)=>({name,idea,interest:a[i],practice:a[i+12],value:Math.round((a[i]*60+a[i+12]*40)/3)})).sort((x,y)=>y.value-x.value||y.interest-x.interest);
function pref(i){let v=a.slice(i,i+4);return v.sort((x,y)=>a.slice(i,i+4).filter(t=>t===y).length-a.slice(i,i+4).filter(t=>t===x).length)[0]}
return {rank,format:['Em frente à câmera','Narração sobre imagens','Imagens e texto, sem aparecer'][pref(24)],persona:['Educador','Contador de histórias','Comunicador de humor'][pref(28)],pace:Math.min(a[32],a[34],Math.round(a.slice(32).reduce((s,x)=>s+x,0)/4))+1}}
const series=[
 ['um aplicativo que promete poupar tempo','a mesma tarefa feita à mão e com IA','uma resposta da IA que precisou de revisão','um atalho útil para iniciantes'],
 ['uma refeição com três ingredientes','duas versões do mesmo molho','o ponto de cozimento que mudou a textura','uma sobra que virou almoço'],
 ['um look com uma peça esquecida','a mesma roupa com dois acessórios','uma combinação que parecia impossível','um detalhe que mudou o visual'],
 ['um imprevisto na fila do mercado','dois tipos de pessoa no grupo da família','uma mensagem enviada na hora errada','a diferença entre o plano e a realidade'],
 ['um passeio gratuito no bairro','dois caminhos para o mesmo destino','um desvio que rendeu uma descoberta','um roteiro curto para um dia de chuva'],
 ['uma regra pouco conhecida','dois ângulos da mesma jogada','uma decisão de arbitragem difícil de entender','um detalhe que vale observar na próxima partida'],
 ['a vitrine de uma loja local','duas apresentações do mesmo produto','uma descrição que deixou dúvidas','uma pergunta frequente antes da compra'],
 ['um cartaz com duas cores','duas fontes para a mesma capa','um rascunho que ficou confuso','uma mudança de composição'],
 ['um conceito explicado com um objeto','duas formas de memorizar uma ideia','uma confusão comum entre dois termos','um exercício de revisão de um minuto'],
 ['uma manhã com três prioridades','agenda digital e lista de papel','uma distração que atrasou o dia','um hábito fácil de repetir'],
 ['a primeira fase de um jogo','duas estratégias para a mesma missão','uma derrota que ensinou algo','uma mecânica que passa despercebida'],
 ['um canto da casa sem uso','duas posições para o mesmo móvel','uma tentativa de organização que falhou','um objeto reaproveitado']
];
function profile(){
 const p=score(answers),first=p.rank[0],ties=p.rank.filter(r=>r.value===first.value).length;
 const f=['Em frente à câmera','Narração sobre imagens','Imagens e texto, sem aparecer'].indexOf(p.format),v=['Educador','Contador de histórias','Comunicador de humor'].indexOf(p.persona);
 const mix=i=>[0,1,2].map(k=>answers.slice(i,i+4).filter(x=>x===k).length);
 const idx=v*3+f;
 return {...p,first,ties,f,v,idx,arch:archetypes[idx],mix:mix(24),voice:mix(28),title:ties===12?'Perfil em exploração':first.name}
}
function badge(p){
 let paths='';
 for(let j=0;j<8+p.idx;j++)paths+='<ellipse cx="75" cy="75" rx="'+(13+p.idx)+'" ry="62" transform="rotate('+(180*j/(8+p.idx))+' 75 75)" fill="none" stroke="url(#hue)" stroke-width="1.5"/>';
 return '<svg aria-hidden="true" viewBox="0 0 150 150"><defs><linearGradient id="hue"><stop stop-color="#9d83ff"/><stop offset="1" stop-color="#ff65b8"/></linearGradient></defs><circle cx="75" cy="75" r="75" fill="#17102c"/>'+paths+'<circle cx="75" cy="75" r="8" fill="#fff"/></svg>'
}
function bars(rows,max){return '<div class="bars">'+rows.map(([name,num])=>'<div class="row"><b>'+name+'</b><strong>'+num+' / '+max+'</strong></div><div class="track"><div style="width:'+100*num/max+'%"></div></div>').join('')+'</div>'}
function sheet(n,name,body){return '<section class="sheet"><div class="row"><span class="mono">Creator DNA / '+name+'</span><span class="mono">0'+n+' · 06</span></div>'+body+'</section>'}
function calendar(p){
 const {rank,pace,f,v,ties}=p,days=[];
 const medium=['Fale para a câmera','Narre sobre as imagens','Use fotos e legendas'][f];
 const hook=['Como funciona na prática?','O que me surpreendeu?','O que poderia dar errado?'][v];
 const goals=['Apresente uma ideia','Compare duas opções','Mostre o processo','Crie uma série'];
 const actions=[
 ['Escreva quem você quer ajudar e uma dúvida que essa pessoa teria.','Registre a primeira tentativa. Guarde uma imagem do resultado.','Escolha uma frase de abertura que dê para ler em três segundos.','Organize o material em começo, demonstração e conclusão.','Corte uma repetição e revise o texto no celular.','Anote o tempo de produção e o que foi mais fácil.'],
 ['Escolha um critério de comparação que o público possa observar.','Registre as duas opções nas mesmas condições.','Monte uma comparação lado a lado.','Escolha o detalhe que melhor explica a diferença.','Prepare uma pergunta para quem prefere a outra opção.','Compare os comentários com os da semana anterior.'],
 ['Liste três dificuldades reais que surgiram durante a produção.','Mostre o obstáculo e guarde uma imagem da solução.','Separe uma tentativa que você descartou e explique por quê.','Registre uma mudança pequena que facilitou o processo.','Revise as legendas e oculte informações pessoais.','Anote uma pergunta recebida ou uma dúvida ainda sem resposta.'],
 ['Escolha o formato que seria mais fácil repetir por quatro semanas.','Crie um título curto para a série e registre o primeiro exemplo.','Teste uma segunda abertura e escolha a mais clara.','Faça uma capa que possa reutilizar no próximo episódio.','Escolha dois assuntos para a continuação.','Registre o tempo gasto e o que você gostaria de repetir.']];
 for(let w=0;w<4;w++){
 let r=rank[ties===12?w*3:Math.min(w%3,ties-1)],subject=series[topics.findIndex(t=>t[0]===r.name)][w];
 let opener=[hook,['Qual opção é mais simples?','Qual delas mudou minha opinião?','Qual parecia boa só no papel?'][v],['Como corrigir esse erro?','Onde foi que eu errei?','Era para acontecer isso?'][v],['Que detalhe vale repetir?','Por que eu faria de novo?','O que acontece na segunda tentativa?'][v]][w];
 let slots=[[],[5],[3,6],[2,4,6]][pace],tasks=[];
 for(let d=0;d<7;d++){
 let slot=slots.indexOf(d),label='Preparar',body;
 if(slot>=0){label='Publicar';body=[medium+' para apresentar o tema. Abra com a pergunta “'+opener+'” e mostre um exemplo.', ['Publique um recorte do exemplo com um detalhe novo. Pergunte o que o público faria diferente.','Mostre as opções lado a lado e peça um voto. Explique qual critério pesou mais para você.','Compartilhe o antes e o depois da correção. Inclua o que ainda falta testar.','Publique a continuação com o mesmo título e capa. Peça uma sugestão para o próximo episódio.'][w], 'Responda a uma dúvida provável em 20 segundos ou três imagens. Convide o público a sugerir a próxima pauta.'][slot]}
 else if(d===0){label='Pauta';body='Tema da semana — '+subject+'. '+actions[w][0]}
 else if(d===6){label='Revisar';body=actions[w][5]}
 else body=d===5?"Revise o título e escolha uma imagem que explique o tema sem áudio.":actions[w][d];
 tasks.push([w*7+d+1,label,body])}
 days.push({goal:goals[w],name:r.name,subject,tasks})}
 days[3].tasks.push([29,'Avaliar','Compare o tempo gasto, os salvamentos e as conversas geradas. Com pouco alcance, priorize o que você gostou de produzir.'],[30,'Planejar','Escolha uma pauta para repetir, uma para ajustar e outra para abandonar. Reserve a próxima sessão na agenda.']);return days
}



const p=profile(),{rank,format,pace,ties}=p;
const names=t(['Câmera','Narração','Imagens e texto','Ensinar','Narrar','Divertir'],['Camera','Voice-over','Images and text','Teach','Tell stories','Entertain'],['Cámara','Narración','Imágenes y texto','Enseñar','Narrar','Divertir']);
const medium=names[p.f];
let html=sheet(2,t('Respostas','Answers','Respuestas'),'<h2>'+t('Seu jeito de criar','Your creative style','Tu estilo creativo')+'</h2><p>'+t('Cada gráfico reúne quatro escolhas. Em empates, a primeira escolha entre as empatadas define o estilo.','Each chart counts four choices. The first matching choice breaks a tie.','Cada gráfico cuenta cuatro respuestas. En empates se prioriza la primera opción elegida entre las empatadas.')+'</p><div class="grid">'+[p.mix,p.voice].map((a,i)=>'<div><h3>'+(i?t('Intenção','Purpose','Intención'):t('Formato','Format','Formato'))+'</h3>'+bars(a.map((x,j)=>[names[3*i+j],x]),4)+'</div>').join('')+'</div><h3>'+t('Seus 12 nichos','Your 12 niches','Tus 12 nichos')+'</h3>'+bars(rank.map(r=>[r.name,r.value]),100));
let weeks=calendar(p);
if(L){
const en=L===1,phrases=(a,b)=>(en?a:b).split('|');
let goals=phrases('Introduce an idea|Compare two options|Show the process|Launch a series','Presenta una idea|Compara dos opciones|Muestra el proceso|Crea una serie');
let hooks=phrases('Show each step|Tell a personal story|Play with expectations','Muestra cada paso|Cuenta una historia personal|Juega con las expectativas');
let prompts=phrases('Who needs this idea?|Which option works better?|What went wrong?|What would you repeat?','¿Quién necesita esta idea?|¿Qué opción funciona mejor?|¿Qué salió mal?|¿Qué repetirías?');
let prep=phrases('Define the audience and a question.|Record your first attempt.|Write a three-second opening.|Choose a clear example.|Cut a repeated line.|Check the title and captions.|Log time spent and feedback.|Choose a visible difference.|Record both options in the same light.|Edit a side-by-side comparison.|Highlight one deciding factor.|Prepare a poll.|Make a cover showing the contrast.|Compare reactions to last week.|List three challenges.|Record a before and after.|Find a discarded take.|Explain one improvement.|Review captions for privacy.|Choose a thumbnail that tells the story.|Save a question to answer.|Select a repeatable format.|Name the series and record the pilot.|Try a different opening.|Create a reusable cover.|Outline two follow-ups.|Check sound and text size.|Note what you enjoyed.','Define el público y una pregunta.|Graba tu primer intento.|Escribe una apertura de tres segundos.|Elige un ejemplo claro.|Elimina una repetición.|Revisa título y subtítulos.|Anota el tiempo y las reacciones.|Elige una diferencia visible.|Graba las opciones con la misma luz.|Compara ambas opciones en pantalla.|Destaca el factor decisivo.|Prepara una encuesta.|Crea una portada con el contraste.|Compara las reacciones con la semana anterior.|Anota tres dificultades.|Graba el antes y el después.|Recupera una toma descartada.|Explica una mejora.|Revisa la privacidad de los subtítulos.|Elige una imagen que cuente la historia.|Guarda una pregunta para responder.|Elige un formato repetible.|Pon nombre a la serie y graba el piloto.|Prueba otro inicio.|Crea una portada reutilizable.|Prepara dos continuaciones.|Revisa audio y tamaño del texto.|Anota lo que disfrutaste.');
weeks.forEach((w,i)=>{
 w.goal=goals[i];w.subject=prompts[i];let count=0;
 w.tasks.forEach(task=>{let d=task[0],post=task[1]==='Publicar';
 task[1]=post?(en?'Post':'Publicar'):d>=29?(en?'Review':'Revisar'):(en?'Prepare':'Preparar');
 task[2]=post?[hooks[p.v]+'. '+prompts[i],en?'Share a new detail. Ask viewers what they would change.':'Comparte un detalle nuevo. Pregunta qué cambiarían.',en?'Answer one question using three images or a short clip.':'Responde una pregunta con tres imágenes o un vídeo corto.'][count++]:d===29?(en?'Compare saves, comments and effort across the four weeks.':'Compara comentarios, guardados y esfuerzo de las cuatro semanas.'):d===30?(en?'Pick one idea to repeat and schedule your next recording.':'Elige una idea para repetir y reserva la próxima grabación.'):prep[d-1];
 if(d%7===1&&d<29)task[2]=rank.find(x=>x.name===w.name).idea+' '+task[2]
 })})
}
return html+weeks.map((w,i)=>sheet(i+3,t('Semana','Week','Semana')+' '+(i+1),'<h2>'+w.goal+'</h2><p>'+w.name+' · '+medium+'</p><h3>'+w.subject[0].toUpperCase()+w.subject.slice(1)+'</h3>'+w.tasks.map(([d,k,b])=>'<div class="day"><b>'+t('Dia','Day','Día')+' '+d+'</b><div><strong>'+k+'</strong><p>'+b+'</p></div></div>').join(''))).join('')
}